import type { Session } from '@supabase/supabase-js';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { ALLOWED_EMAIL_DOMAIN, AUTH_MESSAGES } from '@/constants/app';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import type { ProfileCompletionInfo, Role, UserProfile } from '@/types/rbac';
import { isAllowedCompanyEmail } from '@/utils/domain';

WebBrowser.maybeCompleteAuthSession();

export type AuthResolution =
  | 'unauthenticated'
  | 'domain_restricted'
  | 'pending_email_verification'
  | 'needs_role_selection'
  | 'pending_approval'
  | 'approved_profile_incomplete'
  | 'rejected'
  | 'suspended'
  | 'active';

interface RpcAuthContext {
  profile: UserProfile | null;
  roles: Role[];
  permissions: string[];
  profile_completion: ProfileCompletionInfo | null;
}

export async function hydrateSessionContext(
  session: Session | null
): Promise<AuthResolution> {
  const authStore = useAuthStore.getState();
  const uiStore = useUiStore.getState();

  if (!supabase || !session?.user) {
    authStore.setSession(null);
    authStore.setAuthContext({
      profile: null,
      roles: [],
      permissions: [],
      profileCompletion: null,
    });
    uiStore.setUnreadNotifications(0);
    return 'unauthenticated';
  }

  const email = session.user.email?.trim().toLowerCase() ?? '';
  const isVerified = Boolean(session.user.email_confirmed_at);

  if (!isAllowedCompanyEmail(email)) {
    try {
      await supabase.rpc('record_auth_event', {
        action_name: 'auth.domain_rejected',
        outcome_text: 'denied',
        meta: { email },
      });
    } catch {
      // Ignore if offline or schema missing
    }
    await supabase.auth.signOut();
    authStore.reset();
    authStore.setAuthError(AUTH_MESSAGES.DOMAIN_RESTRICTED);
    return 'domain_restricted';
  }

  authStore.setSession(session);

  if (!isVerified) {
    authStore.setAuthContext({
      profile: null,
      roles: [],
      permissions: [],
      profileCompletion: null,
    });
    return 'pending_email_verification';
  }

  const { data, error } = await supabase.rpc('get_my_auth_context');
  if (error) {
    authStore.setAuthError(
      'Unable to load your RBAC profile. Ensure Supabase database migrations (001–005) are applied.'
    );
    return 'pending_approval';
  }

  const ctx = (data ?? {}) as RpcAuthContext;
  const profile = ctx.profile ?? null;
  const roles = Array.isArray(ctx.roles) ? ctx.roles : [];
  const permissions = Array.isArray(ctx.permissions) ? ctx.permissions : [];
  const profileCompletion = ctx.profile_completion ?? null;

  authStore.setAuthContext({
    profile,
    roles,
    permissions,
    profileCompletion,
  });

  if (!profile || profile.status === 'pending_email_verification') {
    return 'pending_email_verification';
  }

  if (
    profile.status === 'rejected' ||
    profile.status === 'suspended' ||
    profile.status === 'deactivated'
  ) {
    const msg =
      profile.status === 'rejected'
        ? AUTH_MESSAGES.ACCOUNT_REJECTED
        : profile.status === 'suspended'
          ? AUTH_MESSAGES.ACCOUNT_SUSPENDED
          : AUTH_MESSAGES.ACCOUNT_DEACTIVATED;
    await supabase.auth.signOut();
    authStore.reset();
    authStore.setAuthError(msg);
    return profile.status === 'rejected' ? 'rejected' : 'suspended';
  }

  // Google OAuth sign-ups that haven't selected Coach or Nutritionist yet
  if (
    roles.length === 0 &&
    !profile.requested_role_slug &&
    profile.status === 'pending_approval'
  ) {
    return 'needs_role_selection';
  }

  // Fetch unread notification count for workspace-readable users
  const { count } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', profile.id)
    .eq('is_read', false);

  uiStore.setUnreadNotifications(count ?? 0);
  authStore.setAuthError(null);

  if (profile.status === 'pending_approval') return 'pending_approval';
  if (profile.status === 'approved_profile_incomplete') {
    return 'approved_profile_incomplete';
  }
  return 'active';
}

export async function signInWithGoogle(): Promise<{
  ok: boolean;
  resolution?: AuthResolution;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Supabase is not configured. Check your .env file.',
    };
  }

  const redirectTo =
    Platform.OS === 'web'
      ? `${window.location.origin}/callback`
      : AuthSession.makeRedirectUri({ scheme: 'hbpluspulse', path: 'callback' });

  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: {
          hd: ALLOWED_EMAIL_DOMAIN,
          prompt: 'select_account',
        },
      },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: {
        hd: ALLOWED_EMAIL_DOMAIN,
        prompt: 'select_account',
      },
    },
  });

  if (error || !data?.url) {
    return { ok: false, error: error?.message ?? AUTH_MESSAGES.GENERIC_AUTH_ERROR };
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success' || !result.url) {
    return { ok: false, error: 'Google sign-in was cancelled.' };
  }

  const parsed = new URL(result.url);
  const code = parsed.searchParams.get('code');
  if (code) {
    const { data: exchanged, error: exchangeErr } =
      await supabase.auth.exchangeCodeForSession(code);
    if (exchangeErr) {
      return { ok: false, error: exchangeErr.message };
    }
    const resolution = await hydrateSessionContext(exchanged.session);
    return {
      ok:
        resolution === 'active' ||
        resolution === 'pending_approval' ||
        resolution === 'approved_profile_incomplete',
      resolution,
    };
  }

  return { ok: false, error: AUTH_MESSAGES.GENERIC_AUTH_ERROR };
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<{ ok: boolean; resolution?: AuthResolution; error?: string }> {
  if (!isAllowedCompanyEmail(email)) {
    return { ok: false, error: AUTH_MESSAGES.DOMAIN_RESTRICTED };
  }

  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    if (error.message.toLowerCase().includes('email not confirmed')) {
      return {
        ok: false,
        resolution: 'pending_email_verification',
        error: AUTH_MESSAGES.PENDING_EMAIL_VERIFICATION,
      };
    }
    return { ok: false, error: error.message };
  }

  const resolution = await hydrateSessionContext(data.session);
  return {
    ok:
      resolution === 'active' ||
      resolution === 'pending_approval' ||
      resolution === 'approved_profile_incomplete',
    resolution,
  };
}

export async function signUpWithEmailPassword(params: {
  fullName: string;
  email: string;
  password: string;
  requestedRole: 'coach' | 'nutritionist';
}): Promise<{
  ok: boolean;
  resolution?: AuthResolution;
  message?: string;
  error?: string;
}> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (!isAllowedCompanyEmail(cleanEmail)) {
    return { ok: false, error: AUTH_MESSAGES.DOMAIN_RESTRICTED };
  }

  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: params.password,
    options: {
      data: {
        full_name: params.fullName.trim(),
        requested_role: params.requestedRole,
      },
      emailRedirectTo:
        Platform.OS === 'web' ? `${window.location.origin}/callback` : undefined,
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  if (data.session) {
    const resolution = await hydrateSessionContext(data.session);
    return { ok: true, resolution };
  }

  return {
    ok: true,
    resolution: 'pending_email_verification',
    message:
      'Account created! Please verify your @hbplus.fit email address using the link sent to your inbox, then sign in to enter your workspace.',
  };
}

export async function selectRequestedRole(
  roleSlug: 'coach' | 'nutritionist'
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const { error } = await supabase.rpc('select_requested_role', {
    role_slug: roleSlug,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  await hydrateSessionContext(session);
  return { ok: true };
}

export async function saveMyProfile(
  payload: Record<string, string | number | null | undefined>
): Promise<{ ok: boolean; status?: string; completionPct?: number; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase.rpc('save_my_profile', { payload });
  if (error) {
    return { ok: false, error: error.message };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  await hydrateSessionContext(session);

  const res = (data ?? {}) as { status?: string; completion_pct?: number };
  return {
    ok: true,
    status: res.status,
    completionPct: res.completion_pct,
  };
}

export async function signOutUser(): Promise<void> {
  if (supabase) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session) {
      try {
        await supabase.rpc('record_auth_event', {
          action_name: 'auth.logout',
          outcome_text: 'success',
        });
      } catch {
        // Ignore if RPC not yet deployed
      }
      await supabase.auth.signOut();
    }
  }
  useAuthStore.getState().reset();
  useUiStore.getState().setUnreadNotifications(0);
}

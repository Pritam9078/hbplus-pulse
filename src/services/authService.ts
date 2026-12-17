import type { Session } from '@supabase/supabase-js';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { ALLOWED_EMAIL_DOMAIN, AUTH_MESSAGES } from '@/constants/app';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import type { Role, UserProfile } from '@/types/rbac';
import { isAllowedCompanyEmail } from '@/utils/domain';

WebBrowser.maybeCompleteAuthSession();

export type AuthResolution =
  | 'unauthenticated'
  | 'domain_restricted'
  | 'pending'
  | 'suspended'
  | 'active';

interface RpcAuthContext {
  profile: UserProfile | null;
  roles: Role[];
  permissions: string[];
}

export async function hydrateSessionContext(
  session: Session | null
): Promise<AuthResolution> {
  const authStore = useAuthStore.getState();
  const uiStore = useUiStore.getState();

  if (!supabase || !session?.user) {
    authStore.setSession(null);
    authStore.setAuthContext({ profile: null, roles: [], permissions: [] });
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
      // Ignore if schema not applied yet
    }
    await supabase.auth.signOut();
    authStore.reset();
    authStore.setAuthError(AUTH_MESSAGES.DOMAIN_RESTRICTED);
    return 'domain_restricted';
  }

  if (!isVerified) {
    await supabase.auth.signOut();
    authStore.reset();
    authStore.setAuthError(AUTH_MESSAGES.UNVERIFIED_EMAIL);
    return 'domain_restricted';
  }

  authStore.setSession(session);

  const { data, error } = await supabase.rpc('get_my_auth_context');
  if (error) {
    authStore.setAuthError(
      'Unable to load your RBAC profile. Ensure Supabase database migrations are applied.'
    );
    return 'pending';
  }

  const ctx = (data ?? {}) as RpcAuthContext;
  const profile = ctx.profile ?? null;
  const roles = Array.isArray(ctx.roles) ? ctx.roles : [];
  const permissions = Array.isArray(ctx.permissions) ? ctx.permissions : [];

  authStore.setAuthContext({ profile, roles, permissions });

  if (!profile || profile.status === 'pending') {
    return 'pending';
  }

  if (profile.status === 'suspended' || profile.status === 'deactivated') {
    const msg =
      profile.status === 'suspended'
        ? AUTH_MESSAGES.ACCOUNT_SUSPENDED
        : AUTH_MESSAGES.ACCOUNT_DEACTIVATED;
    await supabase.auth.signOut();
    authStore.reset();
    authStore.setAuthError(msg);
    return 'suspended';
  }

  // Fetch unread notification count for active user
  const { count } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', profile.id)
    .eq('is_read', false);

  uiStore.setUnreadNotifications(count ?? 0);
  authStore.setAuthError(null);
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
    return { ok: resolution === 'active', resolution };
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
    return { ok: false, error: error.message };
  }

  const resolution = await hydrateSessionContext(data.session);
  return { ok: resolution === 'active', resolution };
}

export async function requestAccessWithEmailPassword(
  email: string,
  password: string,
  fullName?: string
): Promise<{ ok: boolean; message?: string; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!isAllowedCompanyEmail(cleanEmail)) {
    return { ok: false, error: AUTH_MESSAGES.DOMAIN_RESTRICTED };
  }

  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const inferredName =
    fullName?.trim() ||
    cleanEmail
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: { full_name: inferredName },
      emailRedirectTo:
        Platform.OS === 'web' ? `${window.location.origin}/callback` : undefined,
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  if (data.session) {
    await hydrateSessionContext(data.session);
  }

  return {
    ok: true,
    message:
      'Access request created. Check your @hbplus.fit inbox if email confirmation is enabled, then wait for administrator approval.',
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

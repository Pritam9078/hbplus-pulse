import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';
import type { AuthContextUser, Role, UserProfile } from '../types/rbac';

interface AuthState {
  session: Session | null;
  profile: UserProfile | null;
  roles: Role[];
  permissions: string[];
  isLoading: boolean;
  isInitialized: boolean;
  authError: string | null;
  setSession: (session: Session | null) => void;
  setAuthContext: (ctx: {
    profile: UserProfile | null;
    roles: Role[];
    permissions: string[];
  }) => void;
  setLoading: (loading: boolean) => void;
  setInitialized: (initialized: boolean) => void;
  setAuthError: (error: string | null) => void;
  reset: () => void;
  getAuthUser: () => AuthContextUser | null;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  profile: null,
  roles: [],
  permissions: [],
  isLoading: false,
  isInitialized: false,
  authError: null,

  setSession: (session) => set({ session }),
  setAuthContext: ({ profile, roles, permissions }) =>
    set({ profile, roles, permissions }),
  setLoading: (isLoading) => set({ isLoading }),
  setInitialized: (isInitialized) => set({ isInitialized }),
  setAuthError: (authError) => set({ authError }),
  reset: () =>
    set({
      session: null,
      profile: null,
      roles: [],
      permissions: [],
      isLoading: false,
      authError: null,
    }),
  getAuthUser: () => {
    const { profile, roles, permissions } = get();
    if (!profile) return null;
    return { profile, roles, permissions };
  },
}));

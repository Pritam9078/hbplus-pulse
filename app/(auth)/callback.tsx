import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { LoadingState } from '@/components/common';
import { AUTH_MESSAGES } from '@/constants/app';
import { supabase } from '@/lib/supabase';
import { hydrateSessionContext } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';

export default function AuthCallbackScreen() {
  const params = useLocalSearchParams<{
    code?: string;
    error?: string;
    error_description?: string;
  }>();

  useEffect(() => {
    let active = true;

    async function completeAuth() {
      if (params.error) {
        useAuthStore
          .getState()
          .setAuthError(
            params.error_description || AUTH_MESSAGES.GENERIC_AUTH_ERROR
          );
        router.replace('/(auth)/restricted');
        return;
      }

      if (!supabase) {
        router.replace('/(auth)/login');
        return;
      }

      let {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session && params.code) {
        const exchanged = await supabase.auth.exchangeCodeForSession(params.code);
        session = exchanged.data.session;
      } else if (!session && Platform.OS === 'web') {
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get('code');
        if (code) {
          const exchanged = await supabase.auth.exchangeCodeForSession(code);
          session = exchanged.data.session;
        }
      }

      if (!active) return;

      const resolution = await hydrateSessionContext(session);
      if (!active) return;

      if (
        resolution === 'active' ||
        resolution === 'pending_approval' ||
        resolution === 'approved_profile_incomplete'
      ) {
        router.replace('/(workspace)');
      } else if (resolution === 'needs_role_selection') {
        router.replace('/(auth)/select-role');
      } else if (resolution === 'pending_email_verification') {
        router.replace('/(auth)/verify-email');
      } else if (
        resolution === 'domain_restricted' ||
        resolution === 'suspended' ||
        resolution === 'rejected'
      ) {
        router.replace('/(auth)/restricted');
      } else {
        router.replace('/(auth)/login');
      }
    }

    completeAuth();
    return () => {
      active = false;
    };
  }, [params.code, params.error, params.error_description]);

  return (
    <LoadingState
      fullScreen
      message="Verifying @hbplus.fit credentials and onboarding state..."
    />
  );
}

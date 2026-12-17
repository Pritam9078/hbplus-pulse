import { Redirect } from 'expo-router';
import React from 'react';
import { WORKSPACE_READABLE_STATUSES } from '@/constants/app';
import { useAuthStore } from '@/store/authStore';

export default function LegacyPendingRedirect() {
  const { session, profile, roles } = useAuthStore();

  if (!session) return <Redirect href="/(auth)/login" />;
  if (!profile || profile.status === 'pending_email_verification') {
    return <Redirect href="/(auth)/verify-email" />;
  }
  if (roles.length === 0 && !profile.requested_role_slug) {
    return <Redirect href="/(auth)/select-role" />;
  }
  if (WORKSPACE_READABLE_STATUSES.includes(profile.status)) {
    return <Redirect href="/(workspace)" />;
  }
  return <Redirect href="/(auth)/restricted" />;
}

import { Redirect } from 'expo-router';
import React from 'react';
import { LoadingState } from '@/components/common';
import { ProtectedRoute } from '@/features/rbac/components';
import { PERMISSIONS } from '@/features/rbac/permissions';
import { useAuthStore } from '@/store/authStore';

/**
 * Convenience alias route `/admin` inside the unified application shell.
 * Unauthenticated users are redirected to `/login`, and non-privileged users
 * see Access Denied (403) while authorized admins land in Team & Access.
 */
export default function AdminAliasRoute() {
  const { session, profile, isInitialized } = useAuthStore();

  if (!isInitialized) {
    return <LoadingState fullScreen message="Checking permissions..." />;
  }

  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!profile || profile.status === 'pending') {
    return <Redirect href="/(auth)/pending" />;
  }

  if (profile.status !== 'active') {
    return <Redirect href="/(auth)/restricted" />;
  }

  return (
    <ProtectedRoute permission={PERMISSIONS.USERS_READ}>
      <Redirect href="/(workspace)/team" />
    </ProtectedRoute>
  );
}

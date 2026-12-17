import { Redirect } from 'expo-router';
import React from 'react';
import { LoadingState } from '@/components/common';
import { WORKSPACE_READABLE_STATUSES } from '@/constants/app';
import { ProtectedRoute } from '@/features/rbac/components';
import { PERMISSIONS } from '@/features/rbac/permissions';
import { useAuthStore } from '@/store/authStore';

export default function AdminAliasRoute() {
  const { session, profile, roles, isInitialized } = useAuthStore();

  if (!isInitialized) {
    return <LoadingState fullScreen message="Checking permissions..." />;
  }

  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!profile || profile.status === 'pending_email_verification') {
    return <Redirect href="/(auth)/verify-email" />;
  }

  if (
    roles.length === 0 &&
    !profile.requested_role_slug &&
    profile.status === 'pending_approval'
  ) {
    return <Redirect href="/(auth)/select-role" />;
  }

  if (!WORKSPACE_READABLE_STATUSES.includes(profile.status)) {
    return <Redirect href="/(auth)/restricted" />;
  }

  return (
    <ProtectedRoute permission={PERMISSIONS.USERS_READ}>
      <Redirect href="/(workspace)/team" />
    </ProtectedRoute>
  );
}

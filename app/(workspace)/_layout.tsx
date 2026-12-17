import { Redirect, Slot } from 'expo-router';
import React from 'react';
import { LoadingState } from '@/components/common';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { useAuthStore } from '@/store/authStore';

export default function WorkspaceLayout() {
  const { session, profile, isInitialized } = useAuthStore();

  if (!isInitialized) {
    return <LoadingState fullScreen message="Checking workspace access..." />;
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
    <WorkspaceShell>
      <Slot />
    </WorkspaceShell>
  );
}

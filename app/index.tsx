import { Redirect } from 'expo-router';
import React from 'react';
import { LoadingState } from '@/components/common';
import { useAuthStore } from '@/store/authStore';

export default function IndexRoute() {
  const { session, profile, isInitialized } = useAuthStore();

  if (!isInitialized) {
    return <LoadingState fullScreen message="Verifying HB+ session..." />;
  }

  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!profile || profile.status === 'pending') {
    return <Redirect href="/(auth)/pending" />;
  }

  if (profile.status === 'suspended' || profile.status === 'deactivated') {
    return <Redirect href="/(auth)/restricted" />;
  }

  return <Redirect href="/(workspace)" />;
}

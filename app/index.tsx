import { Redirect } from 'expo-router';
import React from 'react';
import { LoadingState } from '@/components/common';
import { LandingPage } from '@/features/landing/LandingPage';
import { useAuthStore } from '@/store/authStore';

export default function IndexRoute() {
  const { session, profile, roles, isInitialized } = useAuthStore();

  if (!isInitialized) {
    return <LoadingState fullScreen message="Verifying HB+ session..." />;
  }

  if (!session) {
    return <LandingPage />;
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

  if (profile.status === 'pending_approval') {
    return <Redirect href="/(workspace)" />;
  }

  if (profile.status === 'approved_profile_incomplete') {
    return <Redirect href="/(workspace)/profile-completion" />;
  }

  if (profile.status === 'active') {
    return <Redirect href="/(workspace)" />;
  }

  return <Redirect href="/(auth)/restricted" />;
}

import { Stack } from 'expo-router';
import React from 'react';
import { colors } from '@/theme';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="signup" />
      <Stack.Screen name="callback" />
      <Stack.Screen name="select-role" />
      <Stack.Screen name="verify-email" />
      <Stack.Screen name="restricted" />
      <Stack.Screen name="pending" />
    </Stack>
  );
}

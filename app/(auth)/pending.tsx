import { router } from 'expo-router';
import { Clock, RefreshCw } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, BrandLogo, Button, Card } from '@/components/common';
import { AUTH_MESSAGES } from '@/constants/app';
import { hydrateSessionContext, signOutUser } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { colors, radii, spacing, typography } from '@/theme';

export default function PendingApprovalScreen() {
  const { session, profile } = useAuthStore();
  const [checking, setChecking] = useState(false);

  const handleCheckApproval = async () => {
    setChecking(true);
    const resolution = await hydrateSessionContext(session);
    setChecking(false);
    if (resolution === 'active') {
      router.replace('/(workspace)');
    } else if (resolution === 'suspended' || resolution === 'domain_restricted') {
      router.replace('/(auth)/restricted');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.center}>
        <BrandLogo size="md" />
        <Card variant="elevated" padding="xxl" style={styles.card}>
          <View style={styles.iconWrap}>
            <Clock size={28} color={colors.primary} />
          </View>
          <Badge label="Account Status: Pending Approval" tone="warning" />
          <Text style={styles.title}>Access Pending Review</Text>
          {profile?.email && (
            <Text style={styles.emailText}>{profile.email}</Text>
          )}
          <Text style={styles.message}>{AUTH_MESSAGES.ACCESS_PENDING}</Text>
          <Button
            title="Check Approval Status"
            variant="primary"
            fullWidth
            loading={checking}
            leftIcon={<RefreshCw size={16} color={colors.textOnPrimary} />}
            onPress={handleCheckApproval}
          />
          <Button
            title="Sign Out"
            variant="outline"
            fullWidth
            onPress={handleSignOut}
          />
        </Card>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    gap: spacing.md,
  },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emailText: {
    ...typography.caption,
    color: colors.primary,
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
});

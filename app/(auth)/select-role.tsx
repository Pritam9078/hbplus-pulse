import { router } from 'expo-router';
import { ArrowRight, ShieldCheck } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  type OnboardingRole,
  RoleSelectorCards,
} from '@/components/auth/RoleSelectorCards';
import { Badge, BrandLogo, Button, Card } from '@/components/common';
import { selectRequestedRole, signOutUser } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { colors, spacing, typography } from '@/theme';

export default function SelectRoleScreen() {
  const { session, profile, roles } = useAuthStore();
  const { width } = useWindowDimensions();
  const isMobile = width < 720;
  const [selectedRole, setSelectedRole] = useState<OnboardingRole | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!session) {
      router.replace('/(auth)/login');
      return;
    }
    if (profile?.requested_role_slug || roles.length > 0) {
      router.replace('/(workspace)');
    }
  }, [session, profile?.requested_role_slug, roles.length]);

  const handleContinue = async () => {
    if (!selectedRole) {
      setError('Please select Coach or Nutritionist to continue.');
      return;
    }
    setError(null);
    setSubmitting(true);
    const res = await selectRequestedRole(selectedRole);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? 'Unable to save role selection.');
      return;
    }
    router.replace('/(workspace)');
  };

  const handleSignOut = async () => {
    await signOutUser();
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={[styles.center, isMobile && styles.centerMobile]}>
        <BrandLogo size="md" showTagline />
        <Card variant="elevated" padding={isMobile ? 'lg' : 'xxl'} style={styles.card}>
          <Badge label="Step 2 of Onboarding" tone="cyan" />
          <Text style={styles.title}>Choose Your HB+ Role</Text>
          <Text style={styles.subtitle}>
            Welcome, {profile?.full_name ?? profile?.email}. Select your specialist
            role to preview your workspace while awaiting Admin approval.
          </Text>

          <RoleSelectorCards
            value={selectedRole}
            onChange={(r) => {
              setSelectedRole(r);
              setError(null);
            }}
            error={error ?? undefined}
          />

          <View style={styles.infoBox}>
            <ShieldCheck size={16} color={colors.primary} />
            <Text style={styles.infoText}>
              You will enter your role workspace immediately in read-only mode. Editing
              unlocks after Admin approval and 100% profile completion.
            </Text>
          </View>

          <Button
            title="Enter My Workspace"
            variant="primary"
            size="lg"
            fullWidth
            loading={submitting}
            rightIcon={<ArrowRight size={16} color={colors.textOnPrimary} />}
            onPress={handleContinue}
          />

          <Button
            title="Sign Out"
            variant="ghost"
            fullWidth
            onPress={handleSignOut}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  center: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.xl,
  },
  centerMobile: {
    padding: spacing.md,
    gap: spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 540,
    gap: spacing.md,
  },
  title: { ...typography.h1, color: colors.textPrimary },
  subtitle: { ...typography.body, color: colors.textSecondary },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.surfaceSoft,
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  infoText: { ...typography.caption, flex: 1, color: colors.textSecondary, lineHeight: 17 },
});

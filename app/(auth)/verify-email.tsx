import { router } from 'expo-router';
import { MailCheck, RefreshCw } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, BrandLogo, Button, Card } from '@/components/common';
import { AUTH_MESSAGES } from '@/constants/app';
import { supabase } from '@/lib/supabase';
import { hydrateSessionContext, signOutUser } from '@/services/authService';
import { colors, radii, spacing, typography } from '@/theme';

export default function VerifyEmailScreen() {
  const [checking, setChecking] = useState(false);
  const { width } = useWindowDimensions();
  const isMobile = width < 720;

  const handleRefresh = async () => {
    if (!supabase) return;
    setChecking(true);
    await supabase.auth.refreshSession();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const resolution = await hydrateSessionContext(session);
    setChecking(false);

    if (resolution === 'needs_role_selection') {
      router.replace('/(auth)/select-role');
    } else if (
      resolution === 'active' ||
      resolution === 'pending_approval' ||
      resolution === 'approved_profile_incomplete'
    ) {
      router.replace('/(workspace)');
    }
  };

  const handleBack = async () => {
    await signOutUser();
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[styles.center, isMobile && styles.centerMobile]}
        showsVerticalScrollIndicator={false}
      >
        <BrandLogo size="md" />
        <Card variant="elevated" padding={isMobile ? 'lg' : 'xxl'} style={styles.card}>
          <View style={styles.iconWrap}>
            <MailCheck size={28} color={colors.primary} />
          </View>
          <Badge
            label="Email Verification Required"
            tone="warning"
            style={{ alignSelf: 'center' }}
          />
          <Text style={styles.title}>Verify Your @hbplus.fit Email</Text>
          <Text style={styles.message}>{AUTH_MESSAGES.PENDING_EMAIL_VERIFICATION}</Text>
          <Button
            title="I've Verified — Continue"
            variant="primary"
            fullWidth
            loading={checking}
            leftIcon={<RefreshCw size={16} color={colors.textOnPrimary} />}
            onPress={handleRefresh}
          />
          <Button
            title="Return to Login"
            variant="outline"
            fullWidth
            onPress={handleBack}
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
    maxWidth: 450,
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
  title: { ...typography.h1, color: colors.textPrimary, textAlign: 'center' },
  message: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
});

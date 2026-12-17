import { router } from 'expo-router';
import { ArrowLeft, ShieldAlert } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandLogo, Button, Card } from '@/components/common';
import { AUTH_MESSAGES } from '@/constants/app';
import { useResponsive } from '@/hooks/useResponsive';
import { signOutUser } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { colors, radii, spacing, typography } from '@/theme';

export default function RestrictedScreen() {
  const { isMobile } = useResponsive();
  const { authError, setAuthError } = useAuthStore();

  const handleReturn = async () => {
    await signOutUser();
    setAuthError(null);
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[styles.center, isMobile && styles.centerMobile]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logoWrap}>
          <BrandLogo size={isMobile ? 'md' : 'lg'} showTagline />
        </View>
        <Card
          variant="elevated"
          padding={isMobile ? 'lg' : 'xxl'}
          style={styles.card}
        >
          <View style={styles.iconWrap}>
            <ShieldAlert size={30} color={colors.danger} />
          </View>
          <Text style={styles.title}>Access Restricted</Text>
          <Text style={styles.message}>
            {authError || AUTH_MESSAGES.DOMAIN_RESTRICTED}
          </Text>
          <Button
            title="Return to Login"
            variant="primary"
            size="lg"
            fullWidth
            leftIcon={<ArrowLeft size={16} color={colors.textOnPrimary} />}
            onPress={handleReturn}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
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
  logoWrap: {
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    gap: spacing.md,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: radii.pill,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
});

import { router } from 'expo-router';
import { ArrowLeft, ShieldAlert } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, BrandLogo, Button, Card } from '@/components/common';
import { ALLOWED_EMAIL_DOMAIN, AUTH_MESSAGES } from '@/constants/app';
import { signOutUser } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { colors, radii, spacing, typography } from '@/theme';

export default function RestrictedScreen() {
  const { authError, setAuthError } = useAuthStore();

  const handleReturn = async () => {
    await signOutUser();
    setAuthError(null);
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.center}>
        <View style={styles.logoWrap}>
          <BrandLogo size="lg" showTagline />
        </View>
        <Card variant="elevated" padding="xxl" style={styles.card}>
          <View style={styles.iconWrap}>
            <ShieldAlert size={30} color={colors.danger} />
          </View>
          <Badge label={`@${ALLOWED_EMAIL_DOMAIN} Domain Guard`} tone="danger" />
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

import { router } from 'expo-router';
import { ShieldAlert } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandLogo, Button, Card } from '@/components/common';
import { AUTH_MESSAGES } from '@/constants/app';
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
        <BrandLogo size="md" />
        <Card variant="elevated" padding="xxl" style={styles.card}>
          <View style={styles.iconWrap}>
            <ShieldAlert size={28} color={colors.danger} />
          </View>
          <Text style={styles.title}>Access Restricted</Text>
          <Text style={styles.message}>
            {authError || AUTH_MESSAGES.DOMAIN_RESTRICTED}
          </Text>
          <Button
            title="Return to Login"
            variant="primary"
            fullWidth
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
  card: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    gap: spacing.lg,
  },
  iconWrap: {
    width: 60,
    height: 60,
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
  },
});

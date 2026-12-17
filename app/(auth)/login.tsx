import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { z } from 'zod';
import { Badge, BrandLogo, Button, Card, Input } from '@/components/common';
import { ALLOWED_EMAIL_DOMAIN, AUTH_MESSAGES } from '@/constants/app';
import { useResponsive } from '@/hooks/useResponsive';
import {
  requestAccessWithEmailPassword,
  signInWithEmailPassword,
  signInWithGoogle,
} from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme';
import { isAllowedCompanyEmail } from '@/utils/domain';

const emailAuthSchema = z.object({
  fullName: z.string().optional(),
  email: z
    .string()
    .trim()
    .min(1, 'Official HB+ email is required.')
    .email('Enter a valid email address.')
    .refine((val) => isAllowedCompanyEmail(val), {
      message: AUTH_MESSAGES.DOMAIN_RESTRICTED,
    }),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

type EmailAuthValues = z.infer<typeof emailAuthSchema>;

function GoogleGlyph() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.31-2.04 3.02l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.41-.18-2.08H12z"
      />
      <Path
        fill="#34A853"
        d="M12 22c2.76 0 5.08-.91 6.77-2.47l-3.3-2.56c-.91.61-2.08.98-3.47.98-2.66 0-4.92-1.8-5.72-4.22H2.87v2.64A10.002 10.002 0 0 0 12 22z"
      />
      <Path
        fill="#4A90E2"
        d="M6.28 13.73A6.01 6.01 0 0 1 5.96 12c0-.6.11-1.18.32-1.73V7.63H2.87A10.002 10.002 0 0 0 2 12c0 1.61.39 3.13 1.07 4.37l3.21-2.64z"
      />
      <Path
        fill="#FBBC05"
        d="M12 6.05c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.07 2.99 14.75 2 12 2 8.09 2 4.71 4.24 3.07 7.63l3.21 2.64C7.08 7.85 9.34 6.05 12 6.05z"
      />
    </Svg>
  );
}

export default function LoginScreen() {
  const { isDesktop } = useResponsive();
  const { session, profile, authError, setAuthError } = useAuthStore();
  const [authMode, setAuthMode] = useState<'signin' | 'request'>('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [statusNote, setStatusNote] = useState<{
    tone: 'info' | 'error';
    title: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (session && profile?.status === 'active') {
      router.replace('/(workspace)');
    } else if (session && profile?.status === 'pending') {
      router.replace('/(auth)/pending');
    }
  }, [session, profile?.status]);

  useEffect(() => {
    if (authError) {
      setStatusNote({
        tone: 'error',
        title: 'Access Notice',
        message: authError,
      });
    }
  }, [authError]);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<EmailAuthValues>({
    resolver: zodResolver(emailAuthSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
    },
  });

  const routeByResolution = (
    resolution?: string
  ) => {
    if (resolution === 'active') {
      router.replace('/(workspace)');
    } else if (resolution === 'pending') {
      router.replace('/(auth)/pending');
    } else if (
      resolution === 'domain_restricted' ||
      resolution === 'suspended'
    ) {
      router.replace('/(auth)/restricted');
    }
  };

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    setStatusNote(null);
    setAuthError(null);

    const res = await signInWithGoogle();
    setIsGoogleLoading(false);

    if (res.error) {
      setStatusNote({
        tone: 'error',
        title: 'Google Sign-In Error',
        message: res.error,
      });
      return;
    }

    if (res.resolution) {
      routeByResolution(res.resolution);
    }
  };

  const onEmailSubmit = async (values: EmailAuthValues) => {
    setIsEmailLoading(true);
    setStatusNote(null);
    setAuthError(null);

    if (authMode === 'signin') {
      const res = await signInWithEmailPassword(values.email, values.password);
      setIsEmailLoading(false);

      if (res.resolution) {
        routeByResolution(res.resolution);
        return;
      }

      if (!res.ok) {
        setStatusNote({
          tone: 'error',
          title: 'Sign-In Failed',
          message: res.error ?? AUTH_MESSAGES.GENERIC_AUTH_ERROR,
        });
      }
      return;
    }

    const reqRes = await requestAccessWithEmailPassword(
      values.email,
      values.password,
      values.fullName
    );
    setIsEmailLoading(false);

    if (!reqRes.ok) {
      setStatusNote({
        tone: 'error',
        title: 'Access Request Failed',
        message: reqRes.error ?? AUTH_MESSAGES.GENERIC_AUTH_ERROR,
      });
      return;
    }

    setStatusNote({
      tone: 'info',
      title: 'Access Request Submitted',
      message: reqRes.message ?? AUTH_MESSAGES.ACCESS_PENDING,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isDesktop && styles.scrollContentDesktop,
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.shell, isDesktop && styles.shellDesktop]}>
          <View style={[styles.brandColumn, isDesktop && styles.brandColumnDesktop]}>
            <BrandLogo size="lg" showTagline />

            <View style={styles.heroCopy}>
              <Badge label={`@${ALLOWED_EMAIL_DOMAIN} Internal Hub`} tone="cyan" />
              <Text style={styles.heroTitle}>
                Unified Wellness Operations, Built for HB+.
              </Text>
              <Text style={styles.heroSubtitle}>
                One secure cross-platform workspace connecting HB+ administrators,
                coaches, nutritionists, and operational staff with dynamic role-based
                access control.
              </Text>
            </View>

            <View style={styles.pillarGrid}>
              <Card variant="soft" padding="lg" style={styles.pillarCard}>
                <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
                  <ShieldCheck size={18} color={colors.primary} />
                </View>
                <Text style={styles.pillarTitle}>Domain & RLS Guarded</Text>
                <Text style={styles.pillarBody}>
                  Verified @{ALLOWED_EMAIL_DOMAIN} Google OAuth & email credentials
                  protected by PostgreSQL RLS.
                </Text>
              </Card>

              <Card variant="soft" padding="lg" style={styles.pillarCard}>
                <View style={[styles.iconCircle, { backgroundColor: colors.secondarySoft }]}>
                  <Users size={18} color={colors.secondaryDark} />
                </View>
                <Text style={styles.pillarTitle}>Dynamic RBAC Shell</Text>
                <Text style={styles.pillarBody}>
                  Modules, clients, sessions, and team controls adapt to your live role.
                </Text>
              </Card>
            </View>
          </View>

          <Card variant="elevated" padding="xxl" style={styles.authCard}>
            <View style={styles.authHeader}>
              <View style={styles.authHeaderTop}>
                <View style={styles.lockPill}>
                  <Lock size={13} color={colors.primary} />
                  <Text style={styles.lockPillText}>Supabase Auth • PKCE</Text>
                </View>
                <View style={styles.modeSwitch}>
                  <Pressable
                    onPress={() => {
                      setAuthMode('signin');
                      setStatusNote(null);
                    }}
                    style={[
                      styles.modeChip,
                      authMode === 'signin' && styles.modeChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.modeChipText,
                        authMode === 'signin' && styles.modeChipTextActive,
                      ]}
                    >
                      Sign In
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setAuthMode('request');
                      setStatusNote(null);
                    }}
                    style={[
                      styles.modeChip,
                      authMode === 'request' && styles.modeChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.modeChipText,
                        authMode === 'request' && styles.modeChipTextActive,
                      ]}
                    >
                      Request Access
                    </Text>
                  </Pressable>
                </View>
              </View>

              <Text style={styles.cardTitle}>
                {authMode === 'signin' ? 'Sign in to HB+ Pulse' : 'Request HB+ Access'}
              </Text>
              <Text style={styles.cardSubtitle}>
                Use your official{' '}
                <Text style={styles.domainHighlight}>@{ALLOWED_EMAIL_DOMAIN}</Text>{' '}
                Google account or credentials.
              </Text>
            </View>

            <Button
              title="Login with Google"
              variant="primary"
              size="lg"
              fullWidth
              loading={isGoogleLoading}
              leftIcon={
                <View style={styles.googleIconWrap}>
                  <GoogleGlyph />
                </View>
              }
              onPress={handleGoogleLogin}
            />

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or with official email & password</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.form}>
              {authMode === 'request' && (
                <Controller
                  control={control}
                  name="fullName"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <Input
                      label="Full Name"
                      placeholder="Your full name"
                      value={value ?? ''}
                      onBlur={onBlur}
                      onChangeText={onChange}
                    />
                  )}
                />
              )}

              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Official HB+ Email"
                    placeholder={`name@${ALLOWED_EMAIL_DOMAIN}`}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    leftIcon={<Mail size={16} color={colors.textMuted} />}
                    value={value}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    error={errors.email?.message}
                  />
                )}
              />

              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <View style={styles.passwordWrap}>
                    <Input
                      label="Password"
                      placeholder="Minimum 8 characters"
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      leftIcon={<Lock size={16} color={colors.textMuted} />}
                      value={value}
                      onBlur={onBlur}
                      onChangeText={onChange}
                      error={errors.password?.message}
                      style={{ paddingRight: 36 }}
                    />
                    <Pressable
                      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                      onPress={() => setShowPassword((prev) => !prev)}
                      style={styles.eyeButton}
                    >
                      {showPassword ? (
                        <EyeOff size={17} color={colors.textSecondary} />
                      ) : (
                        <Eye size={17} color={colors.textSecondary} />
                      )}
                    </Pressable>
                  </View>
                )}
              />

              {statusNote && (
                <View
                  style={[
                    styles.noticeBox,
                    statusNote.tone === 'error' && styles.noticeBoxError,
                  ]}
                >
                  <Text
                    style={[
                      styles.noticeTitle,
                      statusNote.tone === 'error' && styles.noticeTitleError,
                    ]}
                  >
                    {statusNote.title}
                  </Text>
                  <Text
                    style={[
                      styles.noticeText,
                      statusNote.tone === 'error' && styles.noticeTextError,
                    ]}
                  >
                    {statusNote.message}
                  </Text>
                </View>
              )}

              <Button
                title={
                  authMode === 'signin'
                    ? 'Sign in with Email'
                    : 'Submit Access Request'
                }
                variant="outline"
                size="md"
                fullWidth
                loading={isEmailLoading}
                onPress={() => handleSubmit(onEmailSubmit)()}
              />
            </View>

            <View style={styles.instructionsBox}>
              <View style={styles.instructionRow}>
                <Sparkles size={14} color={colors.primary} />
                <Text style={styles.instructionText}>
                  Personal domains (Gmail, Yahoo) are rejected across both Google &
                  email login.
                </Text>
              </View>
              <View style={styles.instructionRow}>
                <ShieldCheck size={14} color={colors.secondaryDark} />
                <Text style={styles.instructionText}>
                  New @{ALLOWED_EMAIL_DOMAIN} accounts stay pending until approved by an
                  HB+ administrator.
                </Text>
              </View>
            </View>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.xl,
    justifyContent: 'center',
  },
  scrollContentDesktop: {
    padding: spacing.xxxl,
  },
  shell: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    gap: spacing.xxl,
  },
  shellDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.section,
  },
  brandColumn: {
    gap: spacing.xl,
  },
  brandColumnDesktop: {
    flex: 1.1,
  },
  heroCopy: {
    gap: spacing.md,
  },
  heroTitle: {
    ...typography.editorialHero,
    color: colors.textPrimary,
  },
  heroSubtitle: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 23,
    color: colors.textSecondary,
    maxWidth: 500,
  },
  pillarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  pillarCard: {
    flex: 1,
    minWidth: 210,
    gap: spacing.xs,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  pillarTitle: {
    ...typography.h3,
    fontSize: 15,
    color: colors.textPrimary,
  },
  pillarBody: {
    ...typography.caption,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  authCard: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    gap: spacing.lg,
  },
  authHeader: {
    gap: spacing.xs,
  },
  authHeaderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  lockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  lockPillText: {
    ...typography.caption,
    color: colors.primary,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.pill,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  modeChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  modeChipActive: {
    backgroundColor: colors.secondary,
  },
  modeChipText: {
    ...typography.caption,
    fontFamily: fontFamilies.heading,
    color: colors.textSecondary,
  },
  modeChipTextActive: {
    color: colors.textOnSecondary,
  },
  cardTitle: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  cardSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  domainHighlight: {
    fontFamily: typography.bodySemiBold.fontFamily,
    color: colors.primary,
  },
  googleIconWrap: {
    width: 26,
    height: 26,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.borderSubtle,
  },
  dividerText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  form: {
    gap: spacing.md,
  },
  passwordWrap: {
    position: 'relative',
  },
  eyeButton: {
    position: 'absolute',
    right: 12,
    top: 33,
    padding: 4,
  },
  noticeBox: {
    backgroundColor: colors.secondarySoft,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.secondaryTint,
    gap: spacing.xxs,
  },
  noticeBoxError: {
    backgroundColor: colors.dangerSoft,
    borderColor: '#FECACA',
  },
  noticeTitle: {
    ...typography.caption,
    fontFamily: fontFamilies.heading,
    color: colors.textOnSecondary,
  },
  noticeTitleError: {
    color: colors.danger,
  },
  noticeText: {
    ...typography.caption,
    color: colors.textOnSecondary,
    lineHeight: 17,
  },
  noticeTextError: {
    color: colors.danger,
  },
  instructionsBox: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  instructionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  instructionText: {
    ...typography.caption,
    flex: 1,
    color: colors.textSecondary,
    lineHeight: 17,
  },
});

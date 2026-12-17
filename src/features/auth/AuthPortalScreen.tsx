import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { z } from 'zod';
import {
  type OnboardingRole,
  RoleSelectorCards,
} from '@/components/auth/RoleSelectorCards';
import { Badge, BrandLogo, Button, Card, Input } from '@/components/common';
import {
  ALLOWED_EMAIL_DOMAIN,
  AUTH_MESSAGES,
  WORKSPACE_READABLE_STATUSES,
} from '@/constants/app';
import { useResponsive } from '@/hooks/useResponsive';
import {
  signInWithEmailPassword,
  signInWithGoogle,
  signUpWithEmailPassword,
} from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme';
import { isAllowedCompanyEmail } from '@/utils/domain';

const signInSchema = z.object({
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

const signUpSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.'),
    email: z
      .string()
      .trim()
      .min(1, 'Official HB+ email is required.')
      .email('Enter a valid email address.')
      .refine((val) => isAllowedCompanyEmail(val), {
        message: AUTH_MESSAGES.DOMAIN_RESTRICTED,
      }),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Z]/, 'Include at least one uppercase letter.')
      .regex(/[a-z]/, 'Include at least one lowercase letter.')
      .regex(/[0-9!@#$%^&*]/, 'Include at least one number or symbol.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
    role: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'Passwords do not match.',
      });
    }
    if (data.role !== 'coach' && data.role !== 'nutritionist') {
      ctx.addIssue({
        code: 'custom',
        path: ['role'],
        message: 'Please select Coach or Nutritionist.',
      });
    }
  });

type SignInValues = z.infer<typeof signInSchema>;
type SignUpValues = z.infer<typeof signUpSchema>;

interface AuthPortalScreenProps {
  initialMode?: 'signin' | 'signup';
}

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

export function AuthPortalScreen({ initialMode = 'signin' }: AuthPortalScreenProps) {
  const { isDesktop, isMobile } = useResponsive();
  const params = useLocalSearchParams<{ role?: string }>();
  const { session, profile, roles, authError, setAuthError } = useAuthStore();
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [statusNote, setStatusNote] = useState<{
    tone: 'info' | 'error';
    title: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    setAuthMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (!session || !profile) return;
    if (profile.status === 'pending_email_verification') {
      router.replace('/(auth)/verify-email');
      return;
    }
    if (
      roles.length === 0 &&
      !profile.requested_role_slug &&
      profile.status === 'pending_approval'
    ) {
      router.replace('/(auth)/select-role');
      return;
    }
    if (profile.status === 'approved_profile_incomplete') {
      router.replace('/(workspace)/profile-completion');
      return;
    }
    if (WORKSPACE_READABLE_STATUSES.includes(profile.status)) {
      router.replace('/(workspace)');
      return;
    }
    router.replace('/(auth)/restricted');
  }, [session, profile, roles.length]);

  useEffect(() => {
    if (authError) {
      setStatusNote({
        tone: 'error',
        title: 'Access Notice',
        message: authError,
      });
    }
  }, [authError]);

  const signInForm = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const preselectedRole =
    params.role === 'coach' || params.role === 'nutritionist'
      ? (params.role as OnboardingRole)
      : (undefined as unknown as OnboardingRole);

  const signUpForm = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: preselectedRole,
    },
  });

  useEffect(() => {
    if (params.role === 'coach' || params.role === 'nutritionist') {
      signUpForm.setValue('role', params.role);
    }
  }, [params.role, signUpForm]);

  const routeByResolution = (resolution?: string) => {
    if (resolution === 'approved_profile_incomplete') {
      router.replace('/(workspace)/profile-completion');
    } else if (resolution === 'active' || resolution === 'pending_approval') {
      router.replace('/(workspace)');
    } else if (resolution === 'needs_role_selection') {
      router.replace('/(auth)/select-role');
    } else if (resolution === 'pending_email_verification') {
      router.replace('/(auth)/verify-email');
    } else if (
      resolution === 'domain_restricted' ||
      resolution === 'suspended' ||
      resolution === 'rejected'
    ) {
      router.replace('/(auth)/restricted');
    }
  };

  const handleGoogleAuth = async () => {
    setIsGoogleLoading(true);
    setStatusNote(null);
    setAuthError(null);

    const res = await signInWithGoogle();
    setIsGoogleLoading(false);

    if (res.error) {
      setStatusNote({
        tone: 'error',
        title: 'Google Auth Error',
        message: res.error,
      });
      return;
    }

    if (res.resolution) {
      routeByResolution(res.resolution);
    }
  };

  const onSignInSubmit = async (values: SignInValues) => {
    setIsEmailLoading(true);
    setStatusNote(null);
    setAuthError(null);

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
  };

  const onSignUpSubmit = async (values: SignUpValues) => {
    setIsEmailLoading(true);
    setStatusNote(null);
    setAuthError(null);

    const res = await signUpWithEmailPassword({
      fullName: values.fullName,
      email: values.email,
      password: values.password,
      requestedRole: values.role as OnboardingRole,
    });
    setIsEmailLoading(false);

    if (!res.ok) {
      setStatusNote({
        tone: 'error',
        title: 'Sign Up Failed',
        message: res.error ?? AUTH_MESSAGES.GENERIC_AUTH_ERROR,
      });
      return;
    }

    if (res.resolution && res.resolution !== 'pending_email_verification') {
      routeByResolution(res.resolution);
      return;
    }

    setStatusNote({
      tone: 'info',
      title: 'Verify Your HB+ Email',
      message: res.message ?? AUTH_MESSAGES.PENDING_EMAIL_VERIFICATION,
    });
  };

  const switchMode = (nextMode: 'signin' | 'signup') => {
    setAuthMode(nextMode);
    setStatusNote(null);
    router.replace(nextMode === 'signup' ? '/(auth)/signup' : '/(auth)/login');
  };

  const renderPillarCards = () => (
    <View style={styles.pillarGrid}>
      <Card
        variant="soft"
        padding="lg"
        style={isMobile ? styles.pillarCardMobile : styles.pillarCard}
      >
        <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
          <ShieldCheck size={18} color={colors.primary} />
        </View>
        <Text style={styles.pillarTitle}>Domain & RLS Guarded</Text>
        <Text style={styles.pillarBody}>
          Verified @{ALLOWED_EMAIL_DOMAIN} Google OAuth & email credentials
          enforced by PostgreSQL RLS.
        </Text>
      </Card>

      <Card
        variant="soft"
        padding="lg"
        style={isMobile ? styles.pillarCardMobile : styles.pillarCard}
      >
        <View style={[styles.iconCircle, { backgroundColor: colors.secondarySoft }]}>
          <Users size={18} color={colors.secondaryDark} />
        </View>
        <Text style={styles.pillarTitle}>Instant Workspace Preview</Text>
        <Text style={styles.pillarBody}>
          Explore your Coach or Nutritionist workspace in read-only mode while
          awaiting approval & 100% profile activation.
        </Text>
      </Card>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isMobile && styles.scrollContentMobile,
          isDesktop && styles.scrollContentDesktop,
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.shell, isDesktop && styles.shellDesktop]}>
          {!isDesktop && (
            <View style={styles.mobileHeaderBar}>
              <BrandLogo size="sm" showTagline />
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Back to HB+ Pulse homepage"
                onPress={() => router.push('/')}
                style={styles.backHomeLink}
              >
                <ArrowLeft size={14} color={colors.primary} />
                <Text style={styles.backHomeText}>Home</Text>
              </Pressable>
            </View>
          )}

          {isDesktop && (
            <View style={[styles.brandColumn, styles.brandColumnDesktop]}>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Back to HB+ Pulse homepage"
                onPress={() => router.push('/')}
                style={styles.backHomeLink}
              >
                <ArrowLeft size={14} color={colors.primary} />
                <Text style={styles.backHomeText}>Back to HB+ Pulse Overview</Text>
              </Pressable>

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

              {renderPillarCards()}
            </View>
          )}

          <Card
            variant="elevated"
            padding={isMobile ? 'lg' : 'xxl'}
            style={styles.authCard}
          >
            <View style={styles.authHeader}>
              <View style={styles.authHeaderTop}>
                <View style={styles.lockPill}>
                  <Lock size={13} color={colors.primary} />
                  <Text style={styles.lockPillText}>HB+ Secure Access</Text>
                </View>
                <View style={styles.modeSwitch}>
                  <Pressable
                    accessibilityRole="tab"
                    accessibilityState={{ selected: authMode === 'signin' }}
                    onPress={() => switchMode('signin')}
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
                    accessibilityRole="tab"
                    accessibilityState={{ selected: authMode === 'signup' }}
                    onPress={() => switchMode('signup')}
                    style={[
                      styles.modeChip,
                      authMode === 'signup' && styles.modeChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.modeChipText,
                        authMode === 'signup' && styles.modeChipTextActive,
                      ]}
                    >
                      Sign Up
                    </Text>
                  </Pressable>
                </View>
              </View>

              <Text style={styles.cardTitle}>
                {authMode === 'signin' ? 'Sign in to HB+ Pulse' : 'Create your HB+ Account'}
              </Text>
              <Text style={styles.cardSubtitle}>
                {authMode === 'signin'
                  ? 'Use your official '
                  : 'Register with your official '}
                <Text style={styles.domainHighlight}>@{ALLOWED_EMAIL_DOMAIN}</Text>{' '}
                Google account or email.
              </Text>
            </View>

            <Button
              title={authMode === 'signin' ? 'Login with Google' : 'Sign up with Google'}
              variant="primary"
              size="lg"
              fullWidth
              loading={isGoogleLoading}
              leftIcon={
                <View style={styles.googleIconWrap}>
                  <GoogleGlyph />
                </View>
              }
              onPress={handleGoogleAuth}
            />

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>
                {authMode === 'signin'
                  ? 'or sign in with official email'
                  : 'or register with official email'}
              </Text>
              <View style={styles.dividerLine} />
            </View>

            {authMode === 'signin' ? (
              <View style={styles.form}>
                <Controller
                  control={signInForm.control}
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
                      error={signInForm.formState.errors.email?.message}
                    />
                  )}
                />

                <Controller
                  control={signInForm.control}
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
                        error={signInForm.formState.errors.password?.message}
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
                  title="Sign in with Email"
                  variant="secondary"
                  size="md"
                  fullWidth
                  loading={isEmailLoading}
                  onPress={() => signInForm.handleSubmit(onSignInSubmit)()}
                />
              </View>
            ) : (
              <View style={styles.form}>
                <Controller
                  control={signUpForm.control}
                  name="fullName"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <Input
                      label="Full Name"
                      placeholder="Your full name"
                      leftIcon={<User size={16} color={colors.textMuted} />}
                      value={value}
                      onBlur={onBlur}
                      onChangeText={onChange}
                      error={signUpForm.formState.errors.fullName?.message}
                    />
                  )}
                />

                <Controller
                  control={signUpForm.control}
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
                      error={signUpForm.formState.errors.email?.message}
                    />
                  )}
                />

                <View style={styles.passwordRow}>
                  <Controller
                    control={signUpForm.control}
                    name="password"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <View
                        style={[
                          styles.passwordWrap,
                          isMobile ? styles.fullBasis : styles.passwordHalf,
                        ]}
                      >
                        <Input
                          label="Password"
                          placeholder="8+ chars, A-z, 0-9"
                          secureTextEntry={!showPassword}
                          autoCapitalize="none"
                          leftIcon={<Lock size={16} color={colors.textMuted} />}
                          value={value}
                          onBlur={onBlur}
                          onChangeText={onChange}
                          error={signUpForm.formState.errors.password?.message}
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

                  <Controller
                    control={signUpForm.control}
                    name="confirmPassword"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <View
                        style={[
                          styles.passwordWrap,
                          isMobile ? styles.fullBasis : styles.passwordHalf,
                        ]}
                      >
                        <Input
                          label="Confirm Password"
                          placeholder="Re-enter password"
                          secureTextEntry={!showConfirmPassword}
                          autoCapitalize="none"
                          leftIcon={<Lock size={16} color={colors.textMuted} />}
                          value={value}
                          onBlur={onBlur}
                          onChangeText={onChange}
                          error={signUpForm.formState.errors.confirmPassword?.message}
                          style={{ paddingRight: 36 }}
                        />
                        <Pressable
                          accessibilityLabel={
                            showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                          }
                          onPress={() => setShowConfirmPassword((prev) => !prev)}
                          style={styles.eyeButton}
                        >
                          {showConfirmPassword ? (
                            <EyeOff size={17} color={colors.textSecondary} />
                          ) : (
                            <Eye size={17} color={colors.textSecondary} />
                          )}
                        </Pressable>
                      </View>
                    )}
                  />
                </View>

                <Controller
                  control={signUpForm.control}
                  name="role"
                  render={({ field: { onChange, value } }) => (
                    <RoleSelectorCards
                      value={(value as OnboardingRole) ?? null}
                      onChange={onChange}
                      error={signUpForm.formState.errors.role?.message}
                    />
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
                  title="Create HB+ Account"
                  variant="secondary"
                  size="md"
                  fullWidth
                  loading={isEmailLoading}
                  onPress={() => signUpForm.handleSubmit(onSignUpSubmit)()}
                />
              </View>
            )}

            <View style={styles.instructionsBox}>
              <View style={styles.instructionRow}>
                <Sparkles size={14} color={colors.primary} />
                <Text style={styles.instructionText}>
                  Personal domains (Gmail, Yahoo) are rejected across Google and email
                  authentication.
                </Text>
              </View>
              <View style={styles.instructionRow}>
                <ShieldCheck size={14} color={colors.secondaryDark} />
                <Text style={styles.instructionText}>
                  New Coach & Nutritionist accounts get immediate read-only workspace
                  access; editing unlocks after Admin approval + 100% profile completion.
                </Text>
              </View>
            </View>
          </Card>

          {!isDesktop && (
            <View style={styles.mobileBelowWrap}>
              {renderPillarCards()}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  scrollContent: { flexGrow: 1, padding: spacing.xl, justifyContent: 'center' },
  scrollContentMobile: { padding: spacing.md },
  scrollContentDesktop: { padding: spacing.xxxl },
  shell: { width: '100%', maxWidth: 1140, alignSelf: 'center', gap: spacing.lg },
  shellDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.section,
  },
  mobileHeaderBar: {
    width: '100%',
    maxWidth: 490,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  mobileBelowWrap: {
    width: '100%',
    maxWidth: 490,
    alignSelf: 'center',
  },
  brandColumn: { gap: spacing.xl },
  brandColumnDesktop: { flex: 1.05 },
  backHomeLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  backHomeText: {
    ...typography.caption,
    fontFamily: fontFamilies.heading,
    color: colors.primary,
  },
  heroCopy: { gap: spacing.md },
  heroTitle: { ...typography.editorialHero, color: colors.textPrimary },
  heroTitleMobile: { fontSize: 30, lineHeight: 36 },
  heroSubtitle: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 23,
    color: colors.textSecondary,
    maxWidth: 500,
  },
  pillarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  pillarCard: { flex: 1, minWidth: 210, gap: spacing.xs },
  pillarCardMobile: { width: '100%', gap: spacing.xs },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  pillarTitle: { ...typography.h3, fontSize: 15, color: colors.textPrimary },
  pillarBody: { ...typography.caption, lineHeight: 18, color: colors.textSecondary },
  authCard: { width: '100%', maxWidth: 490, alignSelf: 'center', gap: spacing.lg },
  authHeader: { gap: spacing.xs },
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
  lockPillText: { ...typography.caption, color: colors.primary },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.pill,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  modeChip: { paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: radii.pill },
  modeChipActive: { backgroundColor: colors.secondary },
  modeChipText: {
    ...typography.caption,
    fontFamily: fontFamilies.heading,
    color: colors.textSecondary,
  },
  modeChipTextActive: { color: colors.textOnSecondary },
  cardTitle: { ...typography.h1, color: colors.textPrimary },
  cardSubtitle: { ...typography.body, color: colors.textSecondary },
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
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.borderSubtle },
  dividerText: { ...typography.caption, color: colors.textMuted },
  form: { gap: spacing.md },
  passwordRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  passwordHalf: { flex: 1, minWidth: 185 },
  fullBasis: { width: '100%' },
  passwordWrap: { position: 'relative' },
  eyeButton: { position: 'absolute', right: 12, top: 33, padding: 4 },
  noticeBox: {
    backgroundColor: colors.secondarySoft,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.secondaryTint,
    gap: spacing.xxs,
  },
  noticeBoxError: { backgroundColor: colors.dangerSoft, borderColor: '#FECACA' },
  noticeTitle: {
    ...typography.caption,
    fontFamily: fontFamilies.heading,
    color: colors.textOnSecondary,
  },
  noticeTitleError: { color: colors.danger },
  noticeText: { ...typography.caption, color: colors.textOnSecondary, lineHeight: 17 },
  noticeTextError: { color: colors.danger },
  instructionsBox: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  instructionRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  instructionText: { ...typography.caption, flex: 1, color: colors.textSecondary, lineHeight: 17 },
});

import { Apple, CheckCircle2, Dumbbell } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useResponsive } from '@/hooks/useResponsive';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme';

export type OnboardingRole = 'coach' | 'nutritionist';

interface RoleSelectorCardsProps {
  value: OnboardingRole | null;
  onChange: (role: OnboardingRole) => void;
  error?: string;
}

const ROLE_OPTIONS: Array<{
  slug: OnboardingRole;
  title: string;
  description: string;
  accentBg: string;
  accentColor: string;
}> = [
  {
    slug: 'coach',
    title: 'Coach',
    description: 'Fitness coaching, client progress and training operations.',
    accentBg: colors.primarySoft,
    accentColor: colors.primary,
  },
  {
    slug: 'nutritionist',
    title: 'Nutritionist',
    description:
      'Nutrition planning, consultations and client nutrition progress.',
    accentBg: colors.secondarySoft,
    accentColor: colors.secondaryDark,
  },
];

export function RoleSelectorCards({
  value,
  onChange,
  error,
}: RoleSelectorCardsProps) {
  const { isMobile } = useResponsive();
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>Select Your Role</Text>
      <Text style={styles.helper}>
        Choosing your role sets up your initial HB+ workspace (read-only until Admin
        approval).
      </Text>

      <View style={styles.grid}>
        {ROLE_OPTIONS.map((opt) => {
          const selected = value === opt.slug;
          return (
            <Pressable
              key={opt.slug}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(opt.slug)}
              style={({ pressed }) => [
                styles.card,
                isMobile && styles.cardMobile,
                selected && styles.cardSelected,
                pressed && styles.cardPressed,
              ]}
            >
              <View style={styles.cardTop}>
                <View style={[styles.iconBox, { backgroundColor: opt.accentBg }]}>
                  {opt.slug === 'coach' ? (
                    <Dumbbell size={18} color={opt.accentColor} />
                  ) : (
                    <Apple size={18} color={opt.accentColor} />
                  )}
                </View>
                {selected && <CheckCircle2 size={18} color={colors.primary} />}
              </View>

              <Text style={[styles.title, selected && styles.titleSelected]}>
                {opt.title}
              </Text>
              <Text style={styles.description}>{opt.description}</Text>
            </Pressable>
          );
        })}
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xs,
  },
  label: {
    ...typography.caption,
    fontFamily: fontFamilies.heading,
    color: colors.textHeading,
  },
  helper: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  card: {
    flex: 1,
    minWidth: 165,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1.5,
    borderColor: colors.borderSubtle,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.xs,
  },
  cardMobile: {
    minWidth: 135,
  },
  cardSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  cardPressed: {
    opacity: 0.92,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xxs,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h3,
    fontSize: 15,
    color: colors.textPrimary,
  },
  titleSelected: {
    color: colors.primary,
  },
  description: {
    ...typography.caption,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
  },
});

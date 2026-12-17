import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/common';
import { useResponsive } from '@/hooks/useResponsive';
import { colors, radii, spacing, typography } from '@/theme';

interface StatCardProps {
  label: string;
  value: number | string;
  hint?: string;
  icon: React.ReactNode;
  accent?: 'violet' | 'cyan' | 'blush';
}

const ACCENT_BG = {
  violet: colors.primarySoft,
  cyan: colors.secondarySoft,
  blush: colors.blush,
} as const;

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = 'violet',
}: StatCardProps) {
  const { isMobile } = useResponsive();
  return (
    <Card
      variant="elevated"
      padding={isMobile ? 'md' : 'lg'}
      style={[styles.card, isMobile && styles.cardMobile]}
    >
      <View style={styles.topRow}>
        <Text style={styles.label}>{label}</Text>
        <View style={[styles.iconBox, { backgroundColor: ACCENT_BG[accent] }]}>
          {icon}
        </View>
      </View>
      <Text style={styles.value}>{value}</Text>
      {hint && <Text style={styles.hint}>{hint}</Text>}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 195,
    gap: spacing.xs,
  },
  cardMobile: {
    minWidth: 142,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    ...typography.metric,
    color: colors.primary,
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted,
  },
});

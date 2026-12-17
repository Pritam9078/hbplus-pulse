import { router } from 'expo-router';
import { AlertCircle, ArrowRight, CheckCircle2, Lock } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Button } from '@/components/common';
import { AUTH_MESSAGES } from '@/constants/app';
import { useResponsive } from '@/hooks/useResponsive';
import { useAuthStore } from '@/store/authStore';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme';

export function ApprovalStatusBanner() {
  const { isMobile } = useResponsive();
  const { profile, roles, profileCompletion } = useAuthStore();

  if (!profile || profile.status === 'active') {
    return null;
  }

  if (
    profile.status !== 'pending_approval' &&
    profile.status !== 'approved_profile_incomplete'
  ) {
    return null;
  }

  const isPendingApproval = profile.status === 'pending_approval';
  const pct =
    profileCompletion?.completion_pct ?? profile.profile_completion_pct ?? 0;
  const roleLabel =
    roles[0]?.name ??
    (profile.requested_role_slug
      ? profile.requested_role_slug.replace('_', ' ')
      : 'Specialist');

  return (
    <View
      style={[
        styles.banner,
        isMobile && styles.bannerMobile,
        isPendingApproval ? styles.bannerPending : styles.bannerApproved,
      ]}
    >
      <View style={[styles.left, isMobile && styles.leftMobile]}>
        <View style={styles.topMeta}>
          <View style={styles.iconRow}>
            {isPendingApproval ? (
              <AlertCircle size={16} color={colors.warning} />
            ) : (
              <CheckCircle2 size={16} color={colors.primary} />
            )}
            <Badge
              label={isPendingApproval ? 'Pending Approval' : 'Approved • Action Required'}
              tone={isPendingApproval ? 'warning' : 'cyan'}
            />
          </View>
          <Badge label={`Role: ${roleLabel}`} tone="primary" />
          <Badge label={`Profile: ${pct}%`} tone={pct === 100 ? 'success' : 'neutral'} />
          <View style={styles.readOnlyTag}>
            <Lock size={11} color={colors.textSecondary} />
            <Text style={styles.readOnlyTagText}>Read-Only Workspace</Text>
          </View>
        </View>

        <Text style={styles.message}>
          {isPendingApproval
            ? AUTH_MESSAGES.BANNER_PENDING_APPROVAL
            : AUTH_MESSAGES.BANNER_APPROVED_INCOMPLETE}
        </Text>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.max(4, pct)}%`,
                backgroundColor: isPendingApproval ? colors.warning : colors.primary,
              },
            ]}
          />
        </View>
      </View>

      <Button
        title={pct < 100 ? `Complete Profile (${pct}%)` : 'Review Profile'}
        variant={isPendingApproval ? 'outline' : 'primary'}
        size="sm"
        fullWidth={isMobile}
        rightIcon={
          <ArrowRight
            size={14}
            color={isPendingApproval ? colors.textPrimary : colors.textOnPrimary}
          />
        }
        onPress={() => router.push('/(workspace)/profile-completion' as never)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  bannerMobile: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  bannerPending: {
    backgroundColor: '#FFFBEB',
    borderBottomColor: '#FDE68A',
  },
  bannerApproved: {
    backgroundColor: colors.primarySoft,
    borderBottomColor: colors.border,
  },
  left: {
    flex: 1,
    minWidth: 260,
    gap: spacing.xs,
  },
  leftMobile: {
    minWidth: 0,
    flexBasis: '100%',
  },
  topMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  readOnlyTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  readOnlyTagText: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 11,
    color: colors.textSecondary,
  },
  message: {
    ...typography.caption,
    color: colors.textPrimary,
    lineHeight: 18,
  },
  progressTrack: {
    height: 6,
    maxWidth: 320,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    marginTop: 2,
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
  },
});

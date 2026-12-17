import { router } from 'expo-router';
import {
  Apple,
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  ShieldAlert,
} from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card } from '@/components/common';
import { useResponsive } from '@/hooks/useResponsive';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme';
import { ROLE_WORKSPACES } from './landingData';
import { RevealBlock } from './RevealBlock';

interface RoleWorkspacesSectionProps {
  onLayoutY?: (y: number) => void;
}

export function RoleWorkspacesSection({ onLayoutY }: RoleWorkspacesSectionProps) {
  const { isMobile } = useResponsive();

  return (
    <RevealBlock
      onLayoutY={onLayoutY}
      style={[styles.section, isMobile && styles.sectionMobile]}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Badge label="Tailored Experiences" tone="cyan" />
          <Text style={[styles.heading, isMobile && styles.headingMobile]}>
            Designed Around Your Role.
          </Text>
          <Text style={styles.description}>
            Every team member gets a workspace designed around their responsibilities
            and assigned permissions.
          </Text>
        </View>

        <View style={styles.cardsRow}>
          {ROLE_WORKSPACES.map((role) => {
            const isCoach = role.id === 'coach';

            return (
              <Card
                key={role.id}
                variant="elevated"
                padding={isMobile ? 'lg' : 'xxl'}
                style={[styles.roleCard, isMobile && styles.roleCardMobile]}
              >
                <View style={styles.roleTop}>
                  <View
                    style={[
                      styles.roleIconWrap,
                      {
                        backgroundColor: isCoach
                          ? colors.primarySoft
                          : colors.secondarySoft,
                      },
                    ]}
                  >
                    {isCoach ? (
                      <Dumbbell size={22} color={colors.primary} />
                    ) : (
                      <Apple size={22} color={colors.secondaryDark} />
                    )}
                  </View>
                  <Badge
                    label={role.badge}
                    tone={isCoach ? 'primary' : 'cyan'}
                  />
                </View>

                <View style={styles.roleHeadingWrap}>
                  <Text style={styles.roleTitle}>{role.title}</Text>
                  <Text style={styles.roleSummary}>{role.summary}</Text>
                </View>

                {/* Distinct Visual Mini-Preview Card */}
                <View
                  style={[
                    styles.miniPreview,
                    isCoach ? styles.miniPreviewCoach : styles.miniPreviewNutrition,
                  ]}
                >
                  <View style={styles.miniPreviewHead}>
                    <Text style={styles.miniPreviewTitle}>{role.previewTitle}</Text>
                    <View
                      style={[
                        styles.miniDot,
                        {
                          backgroundColor: isCoach
                            ? colors.primary
                            : colors.secondaryDark,
                        },
                      ]}
                    />
                  </View>
                  <View style={styles.miniMetricsRow}>
                    {role.previewMetrics.map((m) => (
                      <View key={m.label} style={styles.miniMetricBox}>
                        <Text style={styles.miniMetricVal}>{m.value}</Text>
                        <Text style={styles.miniMetricLabel}>{m.label}</Text>
                      </View>
                    ))}
                  </View>
                  <View style={styles.miniItemsList}>
                    {role.previewItems.map((line) => (
                      <View key={line} style={styles.miniItemLine}>
                        <View
                          style={[
                            styles.miniBullet,
                            {
                              backgroundColor: isCoach
                                ? colors.primary
                                : colors.secondaryDark,
                            },
                          ]}
                        />
                        <Text numberOfLines={1} style={styles.miniItemText}>
                          {line}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Role Feature List */}
                <View style={styles.highlightsList}>
                  {role.highlights.map((h) => (
                    <View key={h} style={styles.highlightRow}>
                      <CheckCircle2
                        size={16}
                        color={isCoach ? colors.primary : colors.secondaryDark}
                      />
                      <Text style={styles.highlightText}>{h}</Text>
                    </View>
                  ))}
                </View>

                <Button
                  title={role.ctaLabel}
                  variant={isCoach ? 'primary' : 'secondary'}
                  size="lg"
                  fullWidth
                  rightIcon={
                    <ArrowRight
                      size={16}
                      color={isCoach ? colors.textOnPrimary : colors.textOnSecondary}
                    />
                  }
                  onPress={() =>
                    router.push(`/(auth)/signup?role=${role.id}` as never)
                  }
                />
              </Card>
            );
          })}
        </View>

        <View style={styles.permissionNote}>
          <ShieldAlert size={15} color={colors.primary} />
          <Text style={styles.permissionNoteText}>
            Note: Actual workspace capabilities, client visibility, and write actions
            inside HB+ Pulse are controlled server-side by assigned RBAC permissions and
            account approval status.
          </Text>
        </View>
      </View>
    </RevealBlock>
  );
}

const styles = StyleSheet.create({
  section: {
    width: '100%',
    paddingVertical: 56,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.surfaceSoft,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.borderSubtle,
  },
  sectionMobile: {
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.md,
  },
  container: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    gap: spacing.xxl,
  },
  header: {
    alignItems: 'center',
    gap: spacing.md,
    maxWidth: 640,
    alignSelf: 'center',
  },
  heading: {
    fontFamily: fontFamilies.editorial,
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: -0.6,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  headingMobile: {
    fontSize: 30,
    lineHeight: 36,
  },
  description: {
    ...typography.body,
    fontSize: 15.5,
    lineHeight: 24,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  cardsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xl,
  },
  roleCard: {
    flex: 1,
    minWidth: 320,
    gap: spacing.lg,
  },
  roleCardMobile: {
    minWidth: 0,
    flexBasis: '100%',
  },
  roleTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  roleIconWrap: {
    width: 48,
    height: 48,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleHeadingWrap: {
    gap: spacing.xs,
  },
  roleTitle: {
    ...typography.h1,
    fontSize: 24,
    color: colors.textPrimary,
  },
  roleSummary: {
    ...typography.body,
    color: colors.textSecondary,
  },
  miniPreview: {
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  miniPreviewCoach: {
    backgroundColor: '#F5F4FD',
    borderColor: '#DFDBF6',
  },
  miniPreviewNutrition: {
    backgroundColor: '#EDF9FC',
    borderColor: colors.secondaryTint,
  },
  miniPreviewHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  miniPreviewTitle: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 11.5,
    color: colors.textHeading,
  },
  miniDot: {
    width: 7,
    height: 7,
    borderRadius: radii.pill,
  },
  miniMetricsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  miniMetricBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  miniMetricVal: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  miniMetricLabel: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 10,
    color: colors.textSecondary,
  },
  miniItemsList: {
    gap: 5,
  },
  miniItemLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  miniBullet: {
    width: 5,
    height: 5,
    borderRadius: radii.pill,
  },
  miniItemText: {
    flex: 1,
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 11.5,
    color: colors.textHeading,
  },
  highlightsList: {
    gap: spacing.sm,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  highlightText: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  permissionNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    maxWidth: 820,
  },
  permissionNoteText: {
    ...typography.caption,
    flex: 1,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

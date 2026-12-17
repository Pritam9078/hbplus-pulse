import { KeyRound, Lock, ShieldCheck, UserCheck } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Card } from '@/components/common';
import { useResponsive } from '@/hooks/useResponsive';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme';
import { SECURITY_HIGHLIGHTS } from './landingData';
import { RevealBlock } from './RevealBlock';

interface SecuritySectionProps {
  onLayoutY?: (y: number) => void;
}

const SEC_ICONS = {
  domain: ShieldCheck,
  auth: Lock,
  rbac: KeyRound,
  activation: UserCheck,
} as const;

export function SecuritySection({ onLayoutY }: SecuritySectionProps) {
  const { isDesktop, isMobile } = useResponsive();

  return (
    <RevealBlock
      onLayoutY={onLayoutY}
      style={[styles.section, isMobile && styles.sectionMobile]}
    >
      <View style={[styles.container, isDesktop && styles.containerDesktop]}>
        <View style={[styles.leftCol, isDesktop && styles.leftColDesktop]}>
          <Badge label="Security & Access Control" tone="cyan" />
          <Text style={[styles.heading, isMobile && styles.headingMobile]}>
            Your Workspace.{'\n'}Your Permissions.{'\n'}Your Security.
          </Text>
          <Text style={styles.description}>
            Built around verified @hbplus.fit organizational identity, Supabase PKCE
            session handling, and PostgreSQL Row Level Security so users only interact
            with records authorized for their role and activation state.
          </Text>

          <Card variant="elevated" padding="lg" style={styles.architectureCard}>
            <View style={styles.archHeader}>
              <View style={styles.archIcon}>
                <ShieldCheck size={18} color={colors.primary} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.archTitle}>Multi-Layer Enforcement</Text>
                <Text style={styles.archSub}>
                  Domain Gate + RLS + Server-Computed Profile Completion
                </Text>
              </View>
            </View>
            <View style={styles.archPills}>
              <View style={styles.archPill}>
                <Text style={styles.archPillText}>@hbplus.fit Only</Text>
              </View>
              <View style={styles.archPill}>
                <Text style={styles.archPillText}>PostgreSQL RLS</Text>
              </View>
              <View style={styles.archPill}>
                <Text style={styles.archPillText}>100% Profile Gate</Text>
              </View>
            </View>
          </Card>
        </View>

        <View style={[styles.rightGrid, isDesktop && styles.rightGridDesktop]}>
          {SECURITY_HIGHLIGHTS.map((item, idx) => {
            const Icon = SEC_ICONS[item.id];
            return (
              <Card
                key={item.id}
                variant="elevated"
                padding="xl"
                style={[styles.secCard, isMobile && styles.secCardMobile]}
              >
                <View
                  style={[
                    styles.secIconWrap,
                    {
                      backgroundColor:
                        idx % 2 === 0 ? colors.primarySoft : colors.secondarySoft,
                    },
                  ]}
                >
                  <Icon
                    size={20}
                    color={idx % 2 === 0 ? colors.primary : colors.secondaryDark}
                  />
                </View>
                <Text style={styles.secTitle}>{item.title}</Text>
                <Text style={styles.secDesc}>{item.description}</Text>
              </Card>
            );
          })}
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
  containerDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.section,
  },
  leftCol: {
    gap: spacing.md,
  },
  leftColDesktop: {
    flex: 0.9,
  },
  heading: {
    fontFamily: fontFamilies.editorial,
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  headingMobile: {
    fontSize: 30,
    lineHeight: 36,
  },
  description: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 23,
    color: colors.textSecondary,
  },
  architectureCard: {
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  archHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  archIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  archTitle: {
    ...typography.h3,
    fontSize: 15,
    color: colors.textPrimary,
  },
  archSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  archPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  archPill: {
    backgroundColor: colors.secondarySoft,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.secondaryTint,
  },
  archPillText: {
    fontFamily: fontFamilies.heading,
    fontSize: 11,
    color: colors.textOnSecondary,
  },
  rightGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  rightGridDesktop: {
    flex: 1.1,
  },
  secCard: {
    flex: 1,
    minWidth: 235,
    gap: spacing.sm,
  },
  secCardMobile: {
    minWidth: 0,
    flexBasis: '100%',
  },
  secIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  secTitle: {
    ...typography.h3,
    fontSize: 17,
    color: colors.textPrimary,
  },
  secDesc: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 21,
  },
});

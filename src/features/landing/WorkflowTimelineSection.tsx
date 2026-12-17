import { CheckCircle2, Clock3, Layers, UserPlus } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Card } from '@/components/common';
import { useResponsive } from '@/hooks/useResponsive';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme';
import { WORKFLOW_STEPS } from './landingData';
import { RevealBlock } from './RevealBlock';

interface WorkflowTimelineSectionProps {
  onLayoutY?: (y: number) => void;
}

const STEP_ICONS = [UserPlus, Layers, Clock3, CheckCircle2] as const;

export function WorkflowTimelineSection({ onLayoutY }: WorkflowTimelineSectionProps) {
  const { isDesktop, isMobile } = useResponsive();

  return (
    <RevealBlock
      onLayoutY={onLayoutY}
      style={[styles.section, isMobile && styles.sectionMobile]}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Badge label="How It Works" tone="primary" />
          <Text style={[styles.heading, isMobile && styles.headingMobile]}>
            How HB+ Pulse Works
          </Text>
          <Text style={styles.description}>
            A structured four-step onboarding pipeline combining instant workspace
            visibility with governed Super Admin activation.
          </Text>
        </View>

        <View style={styles.timelineWrap}>
          {/* Connected horizontal connector line on desktop */}
          {isDesktop && <View style={styles.desktopConnector} />}

          <View style={styles.stepsGrid}>
            {WORKFLOW_STEPS.map((item, idx) => {
              const Icon = STEP_ICONS[idx];
              return (
                <Card
                  key={item.step}
                  variant="elevated"
                  padding="xl"
                  style={[styles.stepCard, isMobile && styles.stepCardMobile]}
                >
                  <View style={styles.stepTop}>
                    <View style={styles.stepBadge}>
                      <Text style={styles.stepNum}>Step {item.step}</Text>
                    </View>
                    <View
                      style={[
                        styles.stepIcon,
                        {
                          backgroundColor:
                            idx % 2 === 0 ? colors.primarySoft : colors.secondarySoft,
                        },
                      ]}
                    >
                      <Icon
                        size={17}
                        color={idx % 2 === 0 ? colors.primary : colors.secondaryDark}
                      />
                    </View>
                  </View>
                  <Text style={styles.stepTitle}>{item.title}</Text>
                  <Text style={styles.stepDesc}>{item.description}</Text>
                </Card>
              );
            })}
          </View>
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
  },
  sectionMobile: {
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.md,
  },
  container: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    gap: spacing.xxxl,
  },
  header: {
    alignItems: 'center',
    gap: spacing.md,
    maxWidth: 660,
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
  timelineWrap: {
    position: 'relative',
  },
  desktopConnector: {
    position: 'absolute',
    top: 44,
    left: 60,
    right: 60,
    height: 2,
    backgroundColor: colors.border,
    zIndex: 0,
  },
  stepsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
    zIndex: 1,
  },
  stepCard: {
    flex: 1,
    minWidth: 240,
    gap: spacing.md,
  },
  stepCardMobile: {
    minWidth: 0,
    flexBasis: '100%',
  },
  stepTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  stepNum: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 11.5,
    color: colors.textOnPrimary,
  },
  stepIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTitle: {
    ...typography.h3,
    fontSize: 17,
    color: colors.textPrimary,
  },
  stepDesc: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 21,
  },
});

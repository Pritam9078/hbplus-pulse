import {
  Apple,
  BarChart3,
  CalendarDays,
  CheckSquare,
  Dumbbell,
  Users,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, Card } from '@/components/common';
import { useResponsive } from '@/hooks/useResponsive';
import { colors, fontFamilies, radii, shadows, spacing, typography } from '@/theme';
import { PLATFORM_FEATURES } from './landingData';
import { RevealBlock, webHoverTransitionStyle } from './RevealBlock';

interface PlatformOverviewSectionProps {
  onLayoutY?: (y: number) => void;
}

const FEATURE_ICONS = {
  clients: Users,
  coaches: Dumbbell,
  nutrition: Apple,
  sessions: CalendarDays,
  tasks: CheckSquare,
  reports: BarChart3,
} as const;

export function PlatformOverviewSection({ onLayoutY }: PlatformOverviewSectionProps) {
  const { isMobile, isTablet } = useResponsive();
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <RevealBlock
      onLayoutY={onLayoutY}
      style={[styles.section, isMobile && styles.sectionMobile]}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Badge label="Platform Modules" tone="primary" />
          <Text style={[styles.heading, isMobile && styles.headingMobile]}>
            Everything Your Wellness Team Needs, In One Place.
          </Text>
          <Text style={styles.description}>
            From client coordination to fitness progress and nutrition planning, HB+
            Pulse brings everyday operations into a unified workspace.
          </Text>
        </View>

        <View style={styles.grid}>
          {PLATFORM_FEATURES.map((item) => {
            const Icon = FEATURE_ICONS[item.id];
            const isHovered = hoveredId === item.id;
            const iconBg =
              item.accent === 'cyan'
                ? colors.secondarySoft
                : item.accent === 'blush'
                  ? colors.blush
                  : colors.primarySoft;
            const iconColor =
              item.accent === 'cyan'
                ? colors.secondaryDark
                : item.accent === 'blush'
                  ? colors.textPrimary
                  : colors.primary;

            return (
              <Pressable
                key={item.id}
                onHoverIn={() => setHoveredId(item.id)}
                onHoverOut={() => setHoveredId(null)}
                style={[
                  isMobile ? styles.cardSlotMobile : styles.cardSlot,
                  !isMobile && isTablet && styles.cardSlotTablet,
                  webHoverTransitionStyle(),
                  isHovered && styles.cardSlotHovered,
                ]}
              >
                <Card
                  variant="elevated"
                  padding="xl"
                  style={[
                    styles.card,
                    isHovered && styles.cardHovered,
                  ]}
                >
                  <View style={styles.cardTopRow}>
                    <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
                      <Icon size={20} color={iconColor} />
                    </View>
                    <View style={styles.tagPill}>
                      <Text style={styles.tagText}>{item.tag}</Text>
                    </View>
                  </View>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardDesc}>{item.description}</Text>
                </Card>
              </Pressable>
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
    maxWidth: 680,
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  cardSlot: {
    flex: 1,
    minWidth: 320,
    borderRadius: radii.card,
  },
  cardSlotTablet: {
    minWidth: 280,
  },
  cardSlotMobile: {
    width: '100%',
    borderRadius: radii.card,
  },
  cardSlotHovered: {
    transform: [{ translateY: -3 }],
  },
  card: {
    flex: 1,
    height: '100%',
    gap: spacing.md,
  },
  cardHovered: {
    borderColor: colors.primaryGlow,
    ...shadows.primaryGlow,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagPill: {
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  tagText: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 11,
    color: colors.textSecondary,
  },
  cardTitle: {
    ...typography.h3,
    fontSize: 18,
    color: colors.textPrimary,
  },
  cardDesc: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 22,
  },
});

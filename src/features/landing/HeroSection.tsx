import { router } from 'expo-router';
import {
  Activity,
  Apple,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Dumbbell,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Badge, Button, Card } from '@/components/common';
import { useResponsive } from '@/hooks/useResponsive';
import { colors, fontFamilies, radii, shadows, spacing, typography } from '@/theme';
import { HERO_PREVIEW_DATA, TRUST_INDICATORS } from './landingData';
import { RevealBlock } from './RevealBlock';

interface HeroSectionProps {
  onExplorePlatform: () => void;
  onLayoutY?: (y: number) => void;
}

export function HeroSection({ onExplorePlatform, onLayoutY }: HeroSectionProps) {
  const { isDesktop, isMobile } = useResponsive();
  const floatAnim = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(Boolean(enabled));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -5,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim, reduceMotion]);

  return (
    <View
      onLayout={onLayoutY ? (e) => onLayoutY(e.nativeEvent.layout.y) : undefined}
      style={[styles.sectionWrap, isMobile && styles.sectionWrapMobile]}
    >
      {/* Subtle Ambient Aura */}
      <View style={styles.auraContainer} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 1200 620" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id="heroPurpleAura" cx="72%" cy="38%" r="48%">
              <Stop offset="0%" stopColor={colors.primaryGlow} stopOpacity="0.16" />
              <Stop offset="100%" stopColor={colors.canvas} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="heroCyanAura" cx="25%" cy="22%" r="42%">
              <Stop offset="0%" stopColor={colors.secondary} stopOpacity="0.22" />
              <Stop offset="100%" stopColor={colors.canvas} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="1200" height="620" fill="url(#heroPurpleAura)" />
          <Rect width="1200" height="620" fill="url(#heroCyanAura)" />
        </Svg>
      </View>

      <View style={[styles.container, isDesktop && styles.containerDesktop]}>
        {/* Left Hero Column */}
        <RevealBlock delay={40} style={[styles.leftCol, isDesktop && styles.leftColDesktop]}>
          <View style={styles.eyebrowPill}>
            <Sparkles size={13} color={colors.primary} />
            <Text style={styles.eyebrowText}>THE WELLNESS OPERATIONS PLATFORM</Text>
          </View>

          <Text style={[styles.headline, isMobile && styles.headlineMobile]}>
            One Connected Workspace.{'\n'}
            <Text style={styles.headlineAccent}>Better Wellness Operations.</Text>
          </Text>

          <Text style={[styles.supportingText, isMobile && styles.supportingTextMobile]}>
            HB+ Pulse brings coaches, nutritionists and operational teams together in
            one secure workspace to coordinate clients, manage sessions, track progress
            and simplify everyday wellness operations.
          </Text>

          <View style={[styles.ctaRow, isMobile && styles.ctaRowMobile]}>
            <Button
              title="Get Started"
              variant="primary"
              size="lg"
              fullWidth={isMobile}
              rightIcon={<ArrowRight size={17} color={colors.textOnPrimary} />}
              onPress={() => router.push('/(auth)/signup')}
            />
            <Button
              title="Explore Platform"
              variant="outline"
              size="lg"
              fullWidth={isMobile}
              onPress={onExplorePlatform}
            />
          </View>

          <View style={styles.trustRow}>
            {TRUST_INDICATORS.map((item, idx) => (
              <View key={item.id} style={styles.trustChip}>
                {idx === 0 ? (
                  <ShieldCheck size={14} color={colors.primary} />
                ) : idx === 1 ? (
                  <Users size={14} color={colors.secondaryDark} />
                ) : (
                  <Layers size={14} color={colors.primary} />
                )}
                <Text style={styles.trustText}>{item.label}</Text>
              </View>
            ))}
          </View>
        </RevealBlock>

        {/* Right Product Dashboard Preview */}
        <RevealBlock
          delay={140}
          translateY={18}
          style={[styles.rightCol, isDesktop && styles.rightColDesktop]}
        >
          <View style={styles.mockupStage}>
            {isDesktop && (
              <Animated.View
                style={[
                  styles.floatPill,
                  styles.floatTopRight,
                  !reduceMotion && { transform: [{ translateY: floatAnim }] },
                ]}
              >
                <View style={[styles.floatIcon, { backgroundColor: colors.primarySoft }]}>
                  <Dumbbell size={14} color={colors.primary} />
                </View>
                <View>
                  <Text style={styles.floatTitle}>Coach Workspace</Text>
                  <Text style={styles.floatSub}>6 sessions scheduled</Text>
                </View>
              </Animated.View>
            )}

            {/* Main Floating Dashboard Mockup */}
            <Card variant="elevated" padding={isMobile ? 'md' : 'lg'} style={styles.mockupFrame}>
              {/* Mockup Window Top Bar */}
              <View style={styles.windowChrome}>
                <View style={styles.windowDots}>
                  <View style={[styles.dot, { backgroundColor: '#F59E0B' }]} />
                  <View style={[styles.dot, { backgroundColor: colors.secondary }]} />
                  <View style={[styles.dot, { backgroundColor: colors.primary }]} />
                </View>
                <View style={styles.windowUrlPill}>
                  <Text numberOfLines={1} style={styles.windowUrlText}>
                    hbplus-pulse.netlify.app
                  </Text>
                </View>
                <Badge label="Illustrative" tone="cyan" />
              </View>

              {/* Welcome Header Inside Mockup */}
              <View style={styles.mockWelcome}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.mockWelcomeTitle}>{HERO_PREVIEW_DATA.greeting}</Text>
                  <Text style={styles.mockWelcomeSub}>
                    Unified Daily Hub • Read/Write synced to assigned permissions
                  </Text>
                </View>
                <View style={styles.mockLivePill}>
                  <View style={styles.liveDot} />
                  <Text style={styles.mockLiveText}>Unified Hub</Text>
                </View>
              </View>

              {/* 4 Compact Stat Cards */}
              <View style={styles.mockStatGrid}>
                {HERO_PREVIEW_DATA.stats.map((stat) => (
                  <View key={stat.label} style={styles.mockStatCard}>
                    <Text style={styles.mockStatLabel}>{stat.label}</Text>
                    <Text style={styles.mockStatValue}>{stat.value}</Text>
                    <Text
                      style={[
                        styles.mockStatDelta,
                        stat.tone === 'success' && { color: colors.success },
                        stat.tone === 'cyan' && { color: colors.secondaryDark },
                      ]}
                    >
                      {stat.delta}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Chart + Nutrition Overview Row */}
              <View style={styles.mockMiddleRow}>
                <View style={styles.mockChartCard}>
                  <View style={styles.mockCardHeader}>
                    <Activity size={13} color={colors.primary} />
                    <Text style={styles.mockCardTitle}>Weekly Session Momentum</Text>
                  </View>
                  <View style={styles.chartBarsWrap}>
                    {HERO_PREVIEW_DATA.chartBars.map((bar, i) => (
                      <View key={`${bar.day}-${i}`} style={styles.chartCol}>
                        <View style={styles.chartBarTrack}>
                          <View
                            style={[
                              styles.chartBarFill,
                              {
                                height: `${bar.pct}%`,
                                backgroundColor:
                                  i === 4 ? colors.secondaryDark : colors.primary,
                              },
                            ]}
                          />
                        </View>
                        <Text style={styles.chartDayLabel}>{bar.day}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                <View style={styles.mockNutritionCard}>
                  <View style={styles.mockCardHeader}>
                    <Apple size={13} color={colors.secondaryDark} />
                    <Text style={styles.mockCardTitle}>Nutrition Overview</Text>
                  </View>
                  <Text style={styles.mockNutritionBig}>
                    {HERO_PREVIEW_DATA.nutritionSummary.adherence}
                  </Text>
                  <Text style={styles.mockNutritionMeta}>
                    {HERO_PREVIEW_DATA.nutritionSummary.activePlans}
                  </Text>
                  <View style={styles.consultTag}>
                    <CalendarClock size={12} color={colors.primary} />
                    <Text style={styles.consultTagText}>
                      {HERO_PREVIEW_DATA.nutritionSummary.nextConsult}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Recent Activities Feed */}
              <View style={styles.mockActivityCard}>
                <Text style={styles.mockCardTitle}>Recent Activities</Text>
                <View style={styles.mockActivityList}>
                  {HERO_PREVIEW_DATA.recentActivities.map((act) => (
                    <View key={act.title} style={styles.mockActivityRow}>
                      <CheckCircle2 size={13} color={colors.success} />
                      <Text numberOfLines={1} style={styles.mockActivityTitle}>
                        {act.title}
                      </Text>
                      <Text numberOfLines={1} style={styles.mockActivityMeta}>
                        {act.meta}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </Card>

            {/* Subtle Floating Accent Cards framing the dashboard without overlapping content */}
            <View
              style={[
                styles.floatingWrap,
                styles.floatingWrapCompact,
                isDesktop && styles.floatingWrapDesktopRow,
              ]}
            >
              {!isDesktop && (
                <View style={styles.floatPill}>
                  <View style={[styles.floatIcon, { backgroundColor: colors.primarySoft }]}>
                    <Dumbbell size={14} color={colors.primary} />
                  </View>
                  <View>
                    <Text style={styles.floatTitle}>Coach Workspace</Text>
                    <Text style={styles.floatSub}>6 sessions scheduled</Text>
                  </View>
                </View>
              )}

              <Animated.View
                style={[
                  styles.floatPill,
                  !reduceMotion && isDesktop && { transform: [{ translateY: floatAnim }] },
                ]}
              >
                <View style={[styles.floatIcon, { backgroundColor: colors.secondarySoft }]}>
                  <Apple size={14} color={colors.secondaryDark} />
                </View>
                <View>
                  <Text style={styles.floatTitle}>Nutrition Plans</Text>
                  <Text style={styles.floatSub}>18 active plans</Text>
                </View>
              </Animated.View>

              <Animated.View
                style={[
                  styles.floatPill,
                  !reduceMotion && isDesktop && { transform: [{ translateY: floatAnim }] },
                ]}
              >
                <View style={[styles.floatIcon, { backgroundColor: colors.blush }]}>
                  <Users size={14} color={colors.textPrimary} />
                </View>
                <View>
                  <Text style={styles.floatTitle}>Team Activity</Text>
                  <Text style={styles.floatSub}>Role-scoped live feed</Text>
                </View>
              </Animated.View>
            </View>
          </View>
        </RevealBlock>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrap: {
    position: 'relative',
    width: '100%',
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.section,
    paddingHorizontal: spacing.xl,
    overflow: 'hidden',
  },
  sectionWrapMobile: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
    paddingHorizontal: spacing.md,
  },
  auraContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  container: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    gap: spacing.xxxl,
  },
  containerDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.section,
  },
  leftCol: {
    gap: spacing.lg,
  },
  leftColDesktop: {
    flex: 0.95,
  },
  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: colors.secondarySoft,
    borderWidth: 1,
    borderColor: colors.secondaryTint,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  eyebrowText: {
    ...typography.overline,
    color: colors.textOnSecondary,
    fontSize: 10.5,
  },
  headline: {
    fontFamily: fontFamilies.editorial,
    fontSize: 48,
    lineHeight: 54,
    letterSpacing: -0.9,
    color: colors.textPrimary,
  },
  headlineMobile: {
    fontSize: 34,
    lineHeight: 40,
  },
  headlineAccent: {
    color: colors.primary,
  },
  supportingText: {
    ...typography.body,
    fontSize: 16,
    lineHeight: 25,
    color: colors.textSecondary,
    maxWidth: 540,
  },
  supportingTextMobile: {
    fontSize: 14.5,
    lineHeight: 22,
  },
  ctaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  ctaRowMobile: {
    width: '100%',
  },
  trustRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  trustChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  trustText: {
    ...typography.caption,
    color: colors.textHeading,
  },
  rightCol: {
    width: '100%',
  },
  rightColDesktop: {
    flex: 1.05,
  },
  mockupStage: {
    position: 'relative',
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    gap: spacing.md,
  },
  mockupFrame: {
    gap: spacing.md,
    borderColor: colors.border,
  },
  windowChrome: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  windowDots: {
    flexDirection: 'row',
    gap: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
  },
  windowUrlPill: {
    flex: 1,
    backgroundColor: colors.surfaceSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  windowUrlText: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  mockWelcome: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    backgroundColor: colors.surfaceSoft,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  mockWelcomeTitle: {
    ...typography.h3,
    fontSize: 14.5,
    color: colors.textPrimary,
  },
  mockWelcomeSub: {
    fontFamily: fontFamilies.body,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  mockLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  mockLiveText: {
    fontFamily: fontFamilies.heading,
    fontSize: 11,
    color: colors.primary,
  },
  mockStatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  mockStatCard: {
    flex: 1,
    minWidth: 115,
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: 2,
  },
  mockStatLabel: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 10.5,
    color: colors.textSecondary,
  },
  mockStatValue: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  mockStatDelta: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 10.5,
    color: colors.primary,
  },
  mockMiddleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  mockChartCard: {
    flex: 1.25,
    minWidth: 195,
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.sm,
  },
  mockNutritionCard: {
    flex: 1,
    minWidth: 175,
    backgroundColor: colors.secondarySoft,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.secondaryTint,
    gap: 4,
    justifyContent: 'space-between',
  },
  mockCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mockCardTitle: {
    fontFamily: fontFamilies.heading,
    fontSize: 12,
    color: colors.textHeading,
  },
  chartBarsWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 62,
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  chartCol: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    gap: 4,
  },
  chartBarTrack: {
    flex: 1,
    width: '100%',
    maxWidth: 18,
    backgroundColor: colors.primarySoft,
    borderRadius: radii.pill,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  chartBarFill: {
    width: '100%',
    borderRadius: radii.pill,
  },
  chartDayLabel: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 10,
    color: colors.textMuted,
  },
  mockNutritionBig: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 14,
    color: colors.textOnSecondary,
    marginTop: 4,
  },
  mockNutritionMeta: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 11,
    color: colors.secondaryDark,
  },
  consultTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  consultTagText: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 10.5,
    color: colors.textPrimary,
  },
  mockActivityCard: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.xs,
  },
  mockActivityList: {
    gap: 6,
  },
  mockActivityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  mockActivityTitle: {
    flex: 1,
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 11.5,
    color: colors.textPrimary,
  },
  mockActivityMeta: {
    fontFamily: fontFamilies.body,
    fontSize: 10.5,
    color: colors.textMuted,
  },
  floatingWrap: {
    position: 'relative',
  },
  floatingWrapCompact: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  floatingWrapDesktopRow: {
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
  },
  floatTopRight: {
    alignSelf: 'flex-end',
    marginRight: spacing.md,
  },
  floatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...shadows.card,
  },
  floatIcon: {
    width: 30,
    height: 30,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatTitle: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 11.5,
    color: colors.textPrimary,
  },
  floatSub: {
    fontFamily: fontFamilies.body,
    fontSize: 10.5,
    color: colors.textSecondary,
  },
});

import {
  Activity,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  LayoutDashboard,
} from 'lucide-react-native';
import React, { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Circle, Stop } from 'react-native-svg';
import { Badge, BrandLogo, Card } from '@/components/common';
import { useResponsive } from '@/hooks/useResponsive';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme';
import { FULL_PREVIEW_DATA } from './landingData';
import { RevealBlock } from './RevealBlock';

interface FullDashboardPreviewSectionProps {
  onLayoutY?: (y: number) => void;
}

export function FullDashboardPreviewSection({
  onLayoutY,
}: FullDashboardPreviewSectionProps) {
  const { isDesktop, isMobile } = useResponsive();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const areaGradId = `areaGrad_${uid}`;

  return (
    <RevealBlock
      onLayoutY={onLayoutY}
      style={[styles.section, isMobile && styles.sectionMobile]}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Badge label="Unified Product Experience" tone="primary" />
          <Text style={[styles.heading, isMobile && styles.headingMobile]}>
            One Platform. Connected Operations.
          </Text>
          <Text style={styles.description}>
            A unified operational workspace built around consistent navigation, clear
            metrics, coordinated sessions, and actionable team updates.
          </Text>
        </View>

        <Card variant="elevated" padding={isMobile ? 'md' : 'lg'} style={styles.frame}>
          {/* Frame Chrome */}
          <View style={styles.frameTopBar}>
            <View style={styles.dotsRow}>
              <View style={[styles.dot, { backgroundColor: '#F59E0B' }]} />
              <View style={[styles.dot, { backgroundColor: colors.secondary }]} />
              <View style={[styles.dot, { backgroundColor: colors.primary }]} />
            </View>
            <Text style={styles.frameTitle}>HB+ Pulse • Unified Workspace Preview</Text>
            <Badge label="Illustrative" tone="cyan" />
          </View>

          <View style={[styles.workspaceBody, isDesktop && styles.workspaceBodyDesktop]}>
            {/* Deep Navy / Editorial Sidebar Preview */}
            <View
              style={[
                styles.mockSidebar,
                isDesktop ? styles.mockSidebarDesktop : styles.mockSidebarCompact,
              ]}
            >
              {isDesktop && (
                <View style={styles.sidebarLogoRow}>
                  <BrandLogo size="sm" variant="compact" />
                  <Text style={styles.sidebarBrandName}>HB+ Pulse</Text>
                </View>
              )}
              <View
                style={[
                  styles.sidebarNavList,
                  !isDesktop && styles.sidebarNavListCompact,
                ]}
              >
                {FULL_PREVIEW_DATA.sidebarItems.map((nav) => (
                  <View
                    key={nav.label}
                    style={[
                      styles.sidebarNavItem,
                      nav.active && styles.sidebarNavItemActive,
                    ]}
                  >
                    <LayoutDashboard
                      size={12}
                      color={nav.active ? colors.textPrimary : '#C4C2E8'}
                    />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.sidebarNavText,
                        nav.active && styles.sidebarNavTextActive,
                      ]}
                    >
                      {nav.label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Main Mock Workspace Canvas */}
            <View style={styles.mockMain}>
              {/* Overview Cards */}
              <View style={styles.overviewRow}>
                {[
                  { label: 'Active Clients', value: '64', sub: 'Assigned across 12 teams' },
                  { label: 'Sessions Today', value: '18', sub: '11 Coach • 7 Nutrition' },
                  { label: 'Open Tasks', value: '9', sub: '4 due before 5:00 PM' },
                  { label: 'Completion Rate', value: '94%', sub: 'Illustrative weekly KPI' },
                ].map((kpi) => (
                  <View
                    key={kpi.label}
                    style={[styles.kpiBox, isMobile && styles.kpiBoxMobile]}
                  >
                    <Text style={styles.kpiLabel}>{kpi.label}</Text>
                    <Text style={styles.kpiVal}>{kpi.value}</Text>
                    <Text style={styles.kpiSub}>{kpi.sub}</Text>
                  </View>
                ))}
              </View>

              {/* Chart + Session Calendar */}
              <View style={styles.midGrid}>
                <View style={isMobile ? styles.panelCardMobile : styles.panelCard}>
                  <View style={styles.panelHead}>
                    <Activity size={14} color={colors.primary} />
                    <Text style={styles.panelTitle}>Client Activity Trend</Text>
                    <Text style={styles.panelMeta}>Mon – Sun</Text>
                  </View>
                  <View style={styles.svgChartBox}>
                    <Svg width="100%" height={112} viewBox="0 0 360 110" preserveAspectRatio="none">
                      <Defs>
                        <LinearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
                          <Stop offset="0%" stopColor={colors.primary} stopOpacity="0.28" />
                          <Stop offset="100%" stopColor={colors.secondary} stopOpacity="0.02" />
                        </LinearGradient>
                      </Defs>
                      <Path
                        d="M 8 88 C 56 76, 86 64, 128 60 C 172 56, 206 32, 248 36 C 288 40, 322 18, 352 14 L 352 104 L 8 104 Z"
                        fill={`url(#${areaGradId})`}
                      />
                      <Path
                        d="M 8 88 C 56 76, 86 64, 128 60 C 172 56, 206 32, 248 36 C 288 40, 322 18, 352 14"
                        stroke={colors.primary}
                        strokeWidth={3}
                        fill="none"
                      />
                      <Circle cx="128" cy="60" r="4" fill={colors.surface} stroke={colors.primary} strokeWidth={2.5} />
                      <Circle cx="248" cy="36" r="4" fill={colors.surface} stroke={colors.secondaryDark} strokeWidth={2.5} />
                      <Circle cx="352" cy="14" r="4.5" fill={colors.secondary} stroke={colors.primary} strokeWidth={2} />
                    </Svg>
                  </View>
                </View>

                <View style={isMobile ? styles.panelCardMobile : styles.panelCard}>
                  <View style={styles.panelHead}>
                    <CalendarDays size={14} color={colors.secondaryDark} />
                    <Text style={styles.panelTitle}>Session Calendar</Text>
                    <Text style={styles.panelMeta}>Today</Text>
                  </View>
                  <View style={styles.listStack}>
                    {FULL_PREVIEW_DATA.calendarSlots.map((slot) => (
                      <View key={slot.time} style={styles.calendarRow}>
                        <View style={styles.timeBadge}>
                          <Text style={styles.timeText}>{slot.time}</Text>
                        </View>
                        <Text numberOfLines={1} style={styles.slotTitle}>
                          {slot.title}
                        </Text>
                        <Badge label={slot.tag} tone="neutral" />
                      </View>
                    ))}
                  </View>
                </View>
              </View>

              {/* Task List + Recent Updates */}
              <View style={styles.midGrid}>
                <View style={isMobile ? styles.panelCardMobile : styles.panelCard}>
                  <View style={styles.panelHead}>
                    <CheckSquare size={14} color={colors.primary} />
                    <Text style={styles.panelTitle}>Task List</Text>
                  </View>
                  <View style={styles.listStack}>
                    {FULL_PREVIEW_DATA.tasks.map((task) => (
                      <View key={task.title} style={styles.taskRow}>
                        <View style={styles.taskBullet} />
                        <Text numberOfLines={1} style={styles.taskTitle}>
                          {task.title}
                        </Text>
                        <Text style={styles.taskStatus}>{task.status}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                <View style={isMobile ? styles.panelCardMobile : styles.panelCard}>
                  <View style={styles.panelHead}>
                    <CheckCircle2 size={14} color={colors.success} />
                    <Text style={styles.panelTitle}>Recent Updates</Text>
                  </View>
                  <View style={styles.listStack}>
                    {FULL_PREVIEW_DATA.updates.map((upd) => (
                      <View key={upd} style={styles.updateRow}>
                        <CheckCircle2 size={13} color={colors.success} />
                        <Text style={styles.updateText}>{upd}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            </View>
          </View>
        </Card>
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
  frame: {
    gap: spacing.md,
    borderColor: colors.border,
  },
  frameTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
  },
  frameTitle: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
    textAlign: 'center',
  },
  workspaceBody: {
    gap: spacing.md,
  },
  workspaceBodyDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  mockSidebar: {
    backgroundColor: '#1E1B3A',
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.md,
  },
  mockSidebarDesktop: {
    width: 210,
  },
  mockSidebarCompact: {
    width: '100%',
  },
  sidebarLogoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  sidebarBrandName: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  sidebarNavList: {
    gap: 4,
  },
  sidebarNavListCompact: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  sidebarNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radii.sm,
  },
  sidebarNavItemActive: {
    backgroundColor: colors.secondary,
  },
  sidebarNavText: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 12,
    color: '#D9D7F5',
  },
  sidebarNavTextActive: {
    fontFamily: fontFamilies.headingBold,
    color: colors.textPrimary,
  },
  mockMain: {
    flex: 1,
    gap: spacing.md,
  },
  overviewRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  kpiBox: {
    flex: 1,
    minWidth: 165,
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: 2,
  },
  kpiBoxMobile: {
    minWidth: 138,
  },
  kpiLabel: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 11,
    color: colors.textSecondary,
  },
  kpiVal: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 22,
    color: colors.textPrimary,
  },
  kpiSub: {
    fontFamily: fontFamilies.body,
    fontSize: 10.5,
    color: colors.primary,
  },
  midGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  panelCard: {
    flex: 1,
    minWidth: 260,
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.sm,
  },
  panelCardMobile: {
    width: '100%',
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.sm,
  },
  panelHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  panelTitle: {
    ...typography.h3,
    fontSize: 14,
    color: colors.textPrimary,
    flex: 1,
  },
  panelMeta: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 11,
    color: colors.textMuted,
  },
  svgChartBox: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingTop: spacing.xs,
    overflow: 'hidden',
  },
  listStack: {
    gap: spacing.xs,
  },
  calendarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  timeBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.xs,
  },
  timeText: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 11,
    color: colors.primary,
  },
  slotTitle: {
    flex: 1,
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 12.5,
    color: colors.textPrimary,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  taskBullet: {
    width: 7,
    height: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  taskTitle: {
    flex: 1,
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 12.5,
    color: colors.textPrimary,
  },
  taskStatus: {
    fontFamily: fontFamilies.heading,
    fontSize: 11,
    color: colors.secondaryDark,
  },
  updateRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  updateText: {
    flex: 1,
    fontFamily: fontFamilies.body,
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
});

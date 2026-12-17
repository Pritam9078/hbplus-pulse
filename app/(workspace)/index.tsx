import { router } from 'expo-router';
import {
  Activity,
  Apple,
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Clock,
  Dumbbell,
  Shield,
  UserCheck,
  Users,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, EmptyState, LoadingState } from '@/components/common';
import { StatCard } from '@/components/dashboard/StatCard';
import { PermissionGate, RoleBadge } from '@/features/rbac/components';
import { hasPermission, PERMISSIONS } from '@/features/rbac/permissions';
import { useResponsive } from '@/hooks/useResponsive';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme';

interface DashboardData {
  totalClients: number;
  todaySessionsCount: number;
  completedSessionsCount: number;
  pendingTasksCount: number;
  pendingFollowUpsCount: number;
  totalUsersCount: number;
  activeUsersCount: number;
  pendingApprovalsCount: number;
  coachesCount: number;
  nutritionistsCount: number;
  upcomingSessions: Array<{
    id: string;
    session_code: string;
    category: string;
    session_date: string;
    start_time: string;
    status: string;
    client_name?: string;
  }>;
  pendingTasks: Array<{
    id: string;
    task_code: string;
    title: string;
    priority: string;
    status: string;
    due_date: string | null;
  }>;
  recentNotifications: Array<{
    id: string;
    title: string;
    body: string;
    is_read: boolean;
    created_at: string;
  }>;
  weeklySessionCounts: number[];
}

const INITIAL_DATA: DashboardData = {
  totalClients: 0,
  todaySessionsCount: 0,
  completedSessionsCount: 0,
  pendingTasksCount: 0,
  pendingFollowUpsCount: 0,
  totalUsersCount: 0,
  activeUsersCount: 0,
  pendingApprovalsCount: 0,
  coachesCount: 0,
  nutritionistsCount: 0,
  upcomingSessions: [],
  pendingTasks: [],
  recentNotifications: [],
  weeklySessionCounts: [0, 0, 0, 0, 0, 0, 0],
};

export default function UnifiedDashboardScreen() {
  const { isMobile } = useResponsive();
  const { profile, roles, permissions } = useAuthStore();
  const [data, setData] = useState<DashboardData>(INITIAL_DATA);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const authUser = useMemo(
    () => (profile ? { profile, roles, permissions } : null),
    [profile, roles, permissions]
  );

  const loadDashboard = useCallback(async () => {
    if (!supabase || !profile) {
      setLoading(false);
      return;
    }

    const today = new Date().toISOString().slice(0, 10);

    const [
      clientsRes,
      sessionsRes,
      tasksRes,
      followUpsRes,
      notifRes,
      usersRes,
      coachesRes,
      nutriRes,
    ] = await Promise.all([
      hasPermission(authUser, PERMISSIONS.CLIENTS_READ)
        ? supabase.from('clients').select('id', { count: 'exact', head: true })
        : Promise.resolve({ count: 0 }),
      hasPermission(authUser, PERMISSIONS.SESSIONS_READ)
        ? supabase
            .from('sessions')
            .select('id, session_code, category, session_date, start_time, status, clients(full_name)')
            .order('session_date', { ascending: true })
            .limit(20)
        : Promise.resolve({ data: [] }),
      hasPermission(authUser, PERMISSIONS.TASKS_READ)
        ? supabase
            .from('tasks')
            .select('id, task_code, title, priority, status, due_date')
            .order('created_at', { ascending: false })
            .limit(15)
        : Promise.resolve({ data: [] }),
      hasPermission(authUser, PERMISSIONS.FOLLOW_UPS_READ)
        ? supabase
            .from('follow_ups')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'pending')
        : Promise.resolve({ count: 0 }),
      supabase
        .from('notifications')
        .select('id, title, body, is_read, created_at')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(4),
      hasPermission(authUser, PERMISSIONS.USERS_READ)
        ? supabase.from('profiles').select('id, status')
        : Promise.resolve({ data: [] }),
      hasPermission(authUser, PERMISSIONS.COACHES_READ)
        ? supabase.from('coaches').select('id', { count: 'exact', head: true })
        : Promise.resolve({ count: 0 }),
      hasPermission(authUser, PERMISSIONS.NUTRITIONISTS_READ)
        ? supabase.from('nutritionists').select('id', { count: 'exact', head: true })
        : Promise.resolve({ count: 0 }),
    ]);

    const sessions = (sessionsRes.data ?? []) as Array<{
      id: string;
      session_code: string;
      category: string;
      session_date: string;
      start_time: string;
      status: string;
      clients?: { full_name?: string } | null;
    }>;

    const tasks = (tasksRes.data ?? []) as DashboardData['pendingTasks'];
    const users = (usersRes.data ?? []) as Array<{ id: string; status: string }>;

    const weekly = [0, 0, 0, 0, 0, 0, 0];
    sessions.forEach((s) => {
      const day = new Date(s.session_date).getDay();
      if (!Number.isNaN(day)) {
        weekly[(day + 6) % 7] += 1;
      }
    });

    setData({
      totalClients: clientsRes.count ?? 0,
      todaySessionsCount: sessions.filter((s) => s.session_date === today).length,
      completedSessionsCount: sessions.filter((s) => s.status === 'completed').length,
      pendingTasksCount: tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress').length,
      pendingFollowUpsCount: followUpsRes.count ?? 0,
      totalUsersCount: users.length,
      activeUsersCount: users.filter((u) => u.status === 'active').length,
      pendingApprovalsCount: users.filter((u) => u.status === 'pending_approval').length,
      coachesCount: coachesRes.count ?? 0,
      nutritionistsCount: nutriRes.count ?? 0,
      upcomingSessions: sessions
        .filter((s) => s.status === 'scheduled' || s.status === 'rescheduled')
        .slice(0, 5)
        .map((s) => ({
          id: s.id,
          session_code: s.session_code,
          category: s.category,
          session_date: s.session_date,
          start_time: s.start_time,
          status: s.status,
          client_name: s.clients?.full_name ?? 'Assigned Client',
        })),
      pendingTasks: tasks
        .filter((t) => t.status !== 'completed' && t.status !== 'cancelled')
        .slice(0, 5),
      recentNotifications: (notifRes.data ?? []) as DashboardData['recentNotifications'],
      weeklySessionCounts: weekly,
    });
    setLoading(false);
    setRefreshing(false);
  }, [authUser, profile]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return <LoadingState message="Loading your HB+ Pulse workspace..." />;
  }

  const maxWeekly = Math.max(...data.weeklySessionCounts, 1);
  const weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, isMobile && styles.containerMobile]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadDashboard();
          }}
        />
      }
    >
      {/* Welcome Banner */}
      <Card variant="elevated" padding={isMobile ? 'lg' : 'xl'} style={styles.welcomeCard}>
        <View style={styles.welcomeRow}>
          <View style={isMobile ? styles.fullMobile : styles.welcomeCopy}>
            <View style={styles.roleRow}>
              {roles.map((role) => (
                <RoleBadge key={role.id} slug={role.slug} name={role.name} />
              ))}
              <Badge label={`${permissions.length} Active Permissions`} tone="neutral" />
            </View>
            <Text style={styles.welcomeTitle}>
              Welcome back, {profile?.full_name ?? 'Team Member'}
            </Text>
            <Text style={styles.welcomeSub}>
              {profile?.email} • Modules and operational records below reflect your live
              Supabase RBAC permissions.
            </Text>
          </View>

          <View style={isMobile ? styles.fullQuickActions : styles.quickActions}>
            <PermissionGate permission={PERMISSIONS.USERS_APPROVE} mode="write">
              <Button
                title={
                  data.pendingApprovalsCount > 0
                    ? `Review Approvals (${data.pendingApprovalsCount})`
                    : 'Manage Team'
                }
                variant="primary"
                size="sm"
                rightIcon={<ArrowRight size={14} color={colors.textOnPrimary} />}
                onPress={() => router.push('/(workspace)/team')}
              />
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.SESSIONS_CREATE} mode="write">
              <Button
                title="Schedule Session"
                variant="secondary"
                size="sm"
                onPress={() => router.push('/(workspace)/sessions')}
              />
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.TASKS_CREATE} mode="write">
              <Button
                title="New Task"
                variant="outline"
                size="sm"
                onPress={() => router.push('/(workspace)/tasks')}
              />
            </PermissionGate>
          </View>
        </View>
      </Card>

      {/* Permission-Driven KPI Row */}
      <View style={styles.kpiGrid}>
        <PermissionGate permission={PERMISSIONS.USERS_READ}>
          <StatCard
            label="Total Team Users"
            value={data.totalUsersCount}
            hint={`${data.activeUsersCount} active • ${data.pendingApprovalsCount} pending`}
            accent="violet"
            icon={<UserCheck size={17} color={colors.primary} />}
          />
        </PermissionGate>

        <PermissionGate permission={PERMISSIONS.CLIENTS_READ}>
          <StatCard
            label="Assigned / Active Clients"
            value={data.totalClients}
            hint="Scoped by your role RLS"
            accent="cyan"
            icon={<Users size={17} color={colors.secondaryDark} />}
          />
        </PermissionGate>

        <PermissionGate permission={PERMISSIONS.SESSIONS_READ}>
          <StatCard
            label="Today's Sessions"
            value={data.todaySessionsCount}
            hint={`${data.completedSessionsCount} completed total`}
            accent="violet"
            icon={<CalendarDays size={17} color={colors.primary} />}
          />
        </PermissionGate>

        <PermissionGate permission={PERMISSIONS.TASKS_READ}>
          <StatCard
            label="Pending Tasks"
            value={data.pendingTasksCount}
            hint={`${data.pendingFollowUpsCount} pending follow-ups`}
            accent="blush"
            icon={<CheckSquare size={17} color="#6D2856" />}
          />
        </PermissionGate>

        <PermissionGate permission={PERMISSIONS.COACHES_READ}>
          <StatCard
            label="Coaches"
            value={data.coachesCount}
            hint="Fitness & Rehab specialists"
            accent="cyan"
            icon={<Dumbbell size={17} color={colors.secondaryDark} />}
          />
        </PermissionGate>

        <PermissionGate permission={PERMISSIONS.NUTRITIONISTS_READ}>
          <StatCard
            label="Nutritionists"
            value={data.nutritionistsCount}
            hint="Clinical & gut health"
            accent="blush"
            icon={<Apple size={17} color="#6D2856" />}
          />
        </PermissionGate>
      </View>

      {/* Main Content Two-Column Grid */}
      <View style={styles.splitRow}>
        {/* Upcoming Sessions */}
        <PermissionGate permission={PERMISSIONS.SESSIONS_READ}>
          <Card
            variant="elevated"
            padding={isMobile ? 'lg' : 'xl'}
            style={isMobile ? styles.panelCardMobile : styles.panelCard}
          >
            <View style={styles.panelHeader}>
              <View style={styles.panelTitleRow}>
                <CalendarDays size={18} color={colors.primary} />
                <Text style={styles.panelTitle}>Upcoming Sessions</Text>
              </View>
              <Pressable onPress={() => router.push('/(workspace)/sessions')}>
                <Text style={styles.linkText}>View all</Text>
              </Pressable>
            </View>

            {data.upcomingSessions.length === 0 ? (
              <EmptyState
                title="No upcoming sessions"
                description="Scheduled sessions assigned to your scope will appear here."
              />
            ) : (
              <View style={styles.listStack}>
                {data.upcomingSessions.map((session) => (
                  <View key={session.id} style={styles.listRow}>
                    <View style={styles.listLeft}>
                      <Text style={styles.listPrimary}>{session.client_name}</Text>
                      <Text style={styles.listSecondary}>
                        {session.session_code} • {session.category} • {session.session_date} at{' '}
                        {session.start_time.slice(0, 5)}
                      </Text>
                    </View>
                    <Badge label={session.status} tone="cyan" />
                  </View>
                ))}
              </View>
            )}
          </Card>
        </PermissionGate>

        {/* Pending Tasks */}
        <PermissionGate permission={PERMISSIONS.TASKS_READ}>
          <Card
            variant="elevated"
            padding={isMobile ? 'lg' : 'xl'}
            style={isMobile ? styles.panelCardMobile : styles.panelCard}
          >
            <View style={styles.panelHeader}>
              <View style={styles.panelTitleRow}>
                <CheckCircle2 size={18} color={colors.primary} />
                <Text style={styles.panelTitle}>Pending Operational Tasks</Text>
              </View>
              <Pressable onPress={() => router.push('/(workspace)/tasks')}>
                <Text style={styles.linkText}>Open tasks</Text>
              </Pressable>
            </View>

            {data.pendingTasks.length === 0 ? (
              <EmptyState
                title="All caught up"
                description="No pending tasks assigned right now."
              />
            ) : (
              <View style={styles.listStack}>
                {data.pendingTasks.map((task) => (
                  <View key={task.id} style={styles.listRow}>
                    <View style={styles.listLeft}>
                      <Text style={styles.listPrimary}>{task.title}</Text>
                      <Text style={styles.listSecondary}>
                        {task.task_code} {task.due_date ? `• Due ${task.due_date}` : ''}
                      </Text>
                    </View>
                    <Badge
                      label={task.priority}
                      tone={
                        task.priority === 'urgent' || task.priority === 'high'
                          ? 'danger'
                          : 'primary'
                      }
                    />
                  </View>
                ))}
              </View>
            )}
          </Card>
        </PermissionGate>
      </View>

      {/* Bottom Row: Weekly Activity + Notifications / RBAC Quick Glance */}
      <View style={styles.splitRow}>
        <Card
          variant="elevated"
          padding={isMobile ? 'lg' : 'xl'}
          style={[styles.panelCard, isMobile && styles.fullMobile]}
        >
          <View style={styles.panelHeader}>
            <View style={styles.panelTitleRow}>
              <Activity size={18} color={colors.primary} />
              <Text style={styles.panelTitle}>Weekly Session Activity</Text>
            </View>
            <Badge label="Live DB" tone="cyan" />
          </View>
          <View style={styles.chartRow}>
            {data.weeklySessionCounts.map((count, idx) => {
              const barHeight = Math.max(12, Math.round((count / maxWeekly) * 96));
              return (
                <View key={weekdayLabels[idx]} style={styles.barCol}>
                  <Text style={styles.barCount}>{count}</Text>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: barHeight,
                          backgroundColor:
                            count > 0 ? colors.primary : colors.secondarySoft,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.barDay}>{weekdayLabels[idx]}</Text>
                </View>
              );
            })}
          </View>
        </Card>

        <Card
          variant="elevated"
          padding={isMobile ? 'lg' : 'xl'}
          style={[styles.panelCard, isMobile && styles.fullMobile]}
        >
          <View style={styles.panelHeader}>
            <View style={styles.panelTitleRow}>
              <Bell size={18} color={colors.primary} />
              <Text style={styles.panelTitle}>Recent Notifications</Text>
            </View>
            <Pressable onPress={() => router.push('/(workspace)/notifications')}>
              <Text style={styles.linkText}>Center</Text>
            </Pressable>
          </View>
          {data.recentNotifications.length === 0 ? (
            <EmptyState
              icon={<Clock size={22} color={colors.secondaryDark} />}
              title="No new notifications"
              description="Role assignments, approvals, and session updates appear here."
            />
          ) : (
            <View style={styles.listStack}>
              {data.recentNotifications.map((notif) => (
                <View key={notif.id} style={styles.listRow}>
                  <View style={styles.listLeft}>
                    <Text style={styles.listPrimary}>{notif.title}</Text>
                    <Text style={styles.listSecondary}>{notif.body}</Text>
                  </View>
                  <Badge
                    label={notif.is_read ? 'Read' : 'New'}
                    tone={notif.is_read ? 'neutral' : 'primary'}
                  />
                </View>
              ))}
            </View>
          )}
        </Card>
      </View>

      <PermissionGate permission={PERMISSIONS.ROLES_READ}>
        <Card variant="cyan" padding="lg" style={styles.rbacBanner}>
          <View style={isMobile ? styles.fullRbacLeft : styles.rbacBannerLeft}>
            <Shield size={20} color={colors.textOnSecondary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rbacBannerTitle}>
                Centralized RBAC Active ({roles.map((r) => r.name).join(', ')})
              </Text>
              <Text style={styles.rbacBannerSub}>
                Configure custom roles, permission matrices, and team approvals directly
                inside this unified workspace.
              </Text>
            </View>
          </View>
          <Button
            title="Open Roles & Permissions"
            variant="primary"
            size="sm"
            fullWidth={isMobile}
            onPress={() => router.push('/(workspace)/roles')}
          />
        </Card>
      </PermissionGate>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  container: {
    padding: spacing.xl,
    gap: spacing.xl,
    paddingBottom: spacing.section,
    width: '100%',
    maxWidth: 1280,
    alignSelf: 'center',
  },
  containerMobile: {
    padding: spacing.md,
    gap: spacing.md,
  },
  fullMobile: {
    width: '100%',
    gap: spacing.xs,
  },
  fullQuickActions: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  fullRbacLeft: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  panelCardMobile: {
    width: '100%',
    gap: spacing.md,
  },
  welcomeCard: {
    gap: spacing.md,
  },
  welcomeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.lg,
  },
  welcomeCopy: {
    flex: 1,
    minWidth: 260,
    gap: spacing.xs,
  },
  roleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.xxs,
  },
  welcomeTitle: {
    ...typography.editorialTitle,
    color: colors.textPrimary,
  },
  welcomeSub: {
    ...typography.body,
    color: colors.textSecondary,
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    maxWidth: '100%',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  splitRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  panelCard: {
    flex: 1,
    minWidth: 300,
    gap: spacing.md,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  panelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  panelTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  linkText: {
    ...typography.caption,
    fontFamily: fontFamilies.heading,
    color: colors.primary,
  },
  listStack: {
    gap: spacing.sm,
  },
  listRow: {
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
  listLeft: {
    flex: 1,
    minWidth: 180,
    gap: 2,
  },
  listPrimary: {
    ...typography.bodySemiBold,
    color: colors.textPrimary,
  },
  listSecondary: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 145,
    paddingTop: spacing.md,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  barCount: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  barTrack: {
    height: 96,
    width: 24,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSoft,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: radii.pill,
  },
  barDay: {
    ...typography.caption,
    color: colors.textMuted,
  },
  rbacBanner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  rbacBannerLeft: {
    flex: 1,
    minWidth: 240,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rbacBannerTitle: {
    ...typography.h3,
    fontSize: 15,
    color: colors.textOnSecondary,
  },
  rbacBannerSub: {
    ...typography.caption,
    color: colors.textOnSecondary,
  },
});

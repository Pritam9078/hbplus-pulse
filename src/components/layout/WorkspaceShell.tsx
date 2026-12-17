import { router, usePathname } from 'expo-router';
import {
  Activity,
  Apple,
  BarChart3,
  Bell,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Dumbbell,
  FileClock,
  LayoutDashboard,
  LogOut,
  Menu,
  Repeat,
  Search,
  Settings,
  Shield,
  UserCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, BrandLogo } from '@/components/common';
import { ApprovalStatusBanner } from '@/components/layout/ApprovalStatusBanner';
import { RoleBadge } from '@/features/rbac/components';
import {
  NAV_GROUP_LABELS,
  type NavGroup,
  type NavItemConfig,
  WORKSPACE_NAV_ITEMS,
} from '@/features/rbac/navigation';
import { hasPermission } from '@/features/rbac/permissions';
import { useResponsive } from '@/hooks/useResponsive';
import { signOutUser } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { colors, fontFamilies, radii, shadows, spacing, typography } from '@/theme';

const ICONS = {
  LayoutDashboard,
  Users,
  Dumbbell,
  Apple,
  CalendarDays,
  Activity,
  ClipboardList,
  CheckSquare,
  Repeat,
  BarChart3,
  Bell,
  UserCog,
  Shield,
  FileClock,
  Settings,
  UserCheck,
};

function isPathActive(pathname: string, href: string): boolean {
  const cleanHref = href.replace('/(workspace)', '') || '/';
  if (cleanHref === '/') {
    return pathname === '/' || pathname === '/index';
  }
  return pathname === cleanHref || pathname.startsWith(`${cleanHref}/`);
}

interface WorkspaceShellProps {
  children: React.ReactNode;
}

export function WorkspaceShell({ children }: WorkspaceShellProps) {
  const { width, isDesktop, isTablet, isMobile } = useResponsive();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { profile, roles, permissions } = useAuthStore();
  const {
    sidebarCollapsed,
    toggleSidebar,
    globalSearch,
    setGlobalSearch,
    unreadNotifications,
  } = useUiStore();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const authUser = useMemo(
    () => (profile ? { profile, roles, permissions } : null),
    [profile, roles, permissions]
  );

  const visibleNavItems = useMemo(
    () =>
      WORKSPACE_NAV_ITEMS.filter((item) =>
        hasPermission(authUser, item.requiredPermission)
      ),
    [authUser]
  );

  const groupedItems = useMemo(() => {
    const groups: NavGroup[] = ['workspace', 'operations', 'governance', 'account'];
    return groups
      .map((group) => ({
        group,
        label: NAV_GROUP_LABELS[group],
        items: visibleNavItems.filter((item) => item.group === group),
      }))
      .filter((section) => section.items.length > 0);
  }, [visibleNavItems]);

  const activeNav = visibleNavItems.find((item) => isPathActive(pathname, item.href));

  const mobileBottomTabs = useMemo(() => {
    const priorityIds = ['dashboard', 'sessions', 'clients', 'tasks', 'profile-completion', 'team', 'settings'];
    const picked: NavItemConfig[] = [];
    for (const id of priorityIds) {
      const match = visibleNavItems.find((item) => item.id === id);
      if (match && !picked.some((p) => p.id === match.id)) {
        picked.push(match);
      }
      if (picked.length === 3) break;
    }
    return picked;
  }, [visibleNavItems]);

  const handleNavigate = (href: string) => {
    setMobileDrawerOpen(false);
    router.push(href as never);
  };

  const handleLogout = async () => {
    setMobileDrawerOpen(false);
    await signOutUser();
    router.replace('/(auth)/login');
  };

  const renderSidebarContent = (collapsed: boolean) => (
    <View style={styles.sidebarInner}>
      <View style={[styles.sidebarHeader, collapsed && styles.sidebarHeaderCollapsed]}>
        <BrandLogo size="sm" variant={collapsed ? 'compact' : 'default'} />
        {isDesktop && (
          <Pressable
            accessibilityLabel={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onPress={toggleSidebar}
            style={styles.collapseBtn}
          >
            {collapsed ? (
              <ChevronRight size={16} color={colors.textSecondary} />
            ) : (
              <ChevronLeft size={16} color={colors.textSecondary} />
            )}
          </Pressable>
        )}
        {!isDesktop && (
          <Pressable
            accessibilityLabel="Close menu"
            onPress={() => setMobileDrawerOpen(false)}
            style={styles.collapseBtn}
          >
            <X size={18} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>

      <ScrollView
        style={styles.navScroll}
        contentContainerStyle={styles.navList}
        showsVerticalScrollIndicator={false}
      >
        {groupedItems.map((section) => (
          <View key={section.group} style={styles.navGroup}>
            {!collapsed && (
              <Text style={styles.navGroupLabel}>{section.label}</Text>
            )}
            {section.items.map((item: NavItemConfig) => {
              const Icon = ICONS[item.iconName];
              const active = isPathActive(pathname, item.href);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => handleNavigate(item.href)}
                  style={({ pressed }) => [
                    styles.navItem,
                    collapsed && styles.navItemCollapsed,
                    active && styles.navItemActive,
                    pressed && !active && styles.navItemPressed,
                  ]}
                >
                  <Icon
                    size={18}
                    color={active ? colors.primary : colors.textSecondary}
                  />
                  {!collapsed && (
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.navLabel,
                        active && styles.navLabelActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  )}
                  {item.id === 'notifications' && unreadNotifications > 0 && (
                    <View style={styles.navDot}>
                      <Text style={styles.navDotText}>{unreadNotifications}</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>

      <View
        style={[
          styles.sidebarFooter,
          !isDesktop && insets.bottom > 0 && { paddingBottom: insets.bottom },
        ]}
      >
        {!collapsed && profile && (
          <View style={styles.userMiniCard}>
            <Avatar name={profile.full_name} uri={profile.avatar_url} size={34} />
            <View style={styles.userMiniMeta}>
              <Text numberOfLines={1} style={styles.userMiniName}>
                {profile.full_name}
              </Text>
              <View style={styles.rolesWrap}>
                {roles.slice(0, 1).map((r) => (
                  <RoleBadge key={r.id} slug={r.slug} name={r.name} />
                ))}
              </View>
            </View>
          </View>
        )}

        <Pressable
          onPress={handleLogout}
          style={[styles.logoutBtn, collapsed && styles.logoutBtnCollapsed]}
        >
          <LogOut size={17} color={colors.danger} />
          {!collapsed && <Text style={styles.logoutText}>Sign Out</Text>}
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.shellRow}>
        {/* Desktop Persistent Collapsible Sidebar */}
        {isDesktop && (
          <View
            style={[
              styles.sidebar,
              sidebarCollapsed ? styles.sidebarCollapsed : styles.sidebarExpanded,
            ]}
          >
            {renderSidebarContent(sidebarCollapsed)}
          </View>
        )}

        {/* Main Content Column */}
        <View style={styles.mainColumn}>
          {/* Top Header Bar */}
          <View style={[styles.topBar, isMobile && styles.topBarMobile]}>
            <View style={styles.topBarLeft}>
              {!isDesktop && (
                <Pressable
                  accessibilityLabel="Open navigation menu"
                  onPress={() => setMobileDrawerOpen(true)}
                  style={styles.menuBtn}
                >
                  <Menu size={20} color={colors.textPrimary} />
                </Pressable>
              )}
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  numberOfLines={1}
                  style={[styles.pageTitle, isMobile && styles.pageTitleMobile]}
                >
                  {activeNav?.label ?? 'HB+ Pulse'}
                </Text>
                {isDesktop && profile?.department_name && (
                  <Text style={styles.pageSubtitle}>
                    {profile.department_name} Department
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.topBarRight}>
              {(isDesktop || isTablet) && (
                <View style={[styles.searchBox, isTablet && styles.searchBoxTablet]}>
                  <Search size={15} color={colors.textMuted} />
                  <TextInput
                    placeholder={isTablet ? 'Search...' : 'Search modules, clients, tasks...'}
                    placeholderTextColor={colors.textMuted}
                    value={globalSearch}
                    onChangeText={setGlobalSearch}
                    style={styles.searchInput}
                  />
                </View>
              )}

              {isMobile && (
                <Pressable
                  accessibilityLabel={mobileSearchOpen ? 'Close search' : 'Search workspace'}
                  onPress={() => setMobileSearchOpen((s) => !s)}
                  style={[styles.iconActionBtn, mobileSearchOpen && styles.iconActionBtnActive]}
                >
                  <Search size={18} color={mobileSearchOpen ? colors.primary : colors.textHeading} />
                </Pressable>
              )}

              <Pressable
                accessibilityLabel="Notifications"
                onPress={() => handleNavigate('/(workspace)/notifications')}
                style={styles.iconActionBtn}
              >
                <Bell size={18} color={colors.textHeading} />
                {unreadNotifications > 0 && (
                  <View style={styles.bellBadge}>
                    <Text style={styles.bellBadgeText}>
                      {unreadNotifications > 9 ? '9+' : unreadNotifications}
                    </Text>
                  </View>
                )}
              </Pressable>

              <Pressable
                onPress={() => handleNavigate('/(workspace)/settings')}
                style={styles.profilePill}
              >
                <Avatar
                  name={profile?.full_name ?? 'HB+'}
                  uri={profile?.avatar_url}
                  size={30}
                />
                {isDesktop && profile && (
                  <View style={styles.profilePillText}>
                    <Text numberOfLines={1} style={styles.profileName}>
                      {profile.full_name}
                    </Text>
                    <Text numberOfLines={1} style={styles.profileRole}>
                      {roles[0]?.name ?? 'Authorized Staff'}
                    </Text>
                  </View>
                )}
              </Pressable>
            </View>
          </View>

          {/* Expandable Mobile Search Bar */}
          {isMobile && mobileSearchOpen && (
            <View style={styles.mobileSearchBar}>
              <View style={styles.mobileSearchInputWrap}>
                <Search size={15} color={colors.textMuted} />
                <TextInput
                  placeholder="Search clients, tasks, sessions..."
                  placeholderTextColor={colors.textMuted}
                  value={globalSearch}
                  onChangeText={setGlobalSearch}
                  style={styles.searchInput}
                  autoFocus
                />
                {globalSearch.length > 0 && (
                  <Pressable onPress={() => setGlobalSearch('')} style={styles.clearSearchBtn}>
                    <X size={14} color={colors.textSecondary} />
                  </Pressable>
                )}
              </View>
            </View>
          )}

          {/* Persistent Onboarding & Approval Status Banner */}
          <ApprovalStatusBanner />

          {/* Active Route Content */}
          <View style={styles.contentArea}>{children}</View>

          {/* Dedicated Mobile Bottom Quick-Navigation Bar */}
          {isMobile && (
            <View
              style={[
                styles.bottomTabBar,
                { paddingBottom: Math.max(spacing.sm, insets.bottom) },
              ]}
            >
              {mobileBottomTabs.map((item) => {
                const Icon = ICONS[item.iconName];
                const active = isPathActive(pathname, item.href);
                const shortLabel =
                  item.id === 'profile-completion'
                    ? 'Profile'
                    : item.label.split(' ')[0];
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => handleNavigate(item.href)}
                    style={[styles.bottomTabItem, active && styles.bottomTabItemActive]}
                  >
                    <Icon
                      size={18}
                      color={active ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.bottomTabLabel,
                        active && styles.bottomTabLabelActive,
                      ]}
                    >
                      {shortLabel}
                    </Text>
                  </Pressable>
                );
              })}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open all navigation modules"
                onPress={() => setMobileDrawerOpen(true)}
                style={[styles.bottomTabItem, mobileDrawerOpen && styles.bottomTabItemActive]}
              >
                <Menu
                  size={18}
                  color={mobileDrawerOpen ? colors.primary : colors.textSecondary}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.bottomTabLabel,
                    mobileDrawerOpen && styles.bottomTabLabelActive,
                  ]}
                >
                  Menu
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>

      {/* Mobile & Tablet Slide-Over Navigation Drawer */}
      {!isDesktop && (
        <Modal
          visible={mobileDrawerOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setMobileDrawerOpen(false)}
        >
          <View style={styles.drawerBackdrop}>
            <View
              style={[
                styles.drawerPanel,
                { width: Math.min(296, Math.round(width * 0.84)) },
              ]}
            >
              {renderSidebarContent(false)}
            </View>
            <Pressable
              style={styles.drawerDismiss}
              onPress={() => setMobileDrawerOpen(false)}
            />
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  shellRow: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    backgroundColor: colors.surface,
    borderRightWidth: 1,
    borderRightColor: colors.borderSubtle,
    ...shadows.soft,
  },
  sidebarExpanded: {
    width: 264,
  },
  sidebarCollapsed: {
    width: 78,
  },
  sidebarInner: {
    flex: 1,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  sidebarHeaderCollapsed: {
    justifyContent: 'center',
    gap: spacing.xs,
  },
  collapseBtn: {
    width: 30,
    height: 30,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navScroll: {
    flex: 1,
    marginTop: spacing.md,
  },
  navList: {
    gap: spacing.lg,
    paddingBottom: spacing.xl,
  },
  navGroup: {
    gap: spacing.xs,
  },
  navGroupLabel: {
    ...typography.overline,
    color: colors.textMuted,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.xxs,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
  },
  navItemCollapsed: {
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  navItemActive: {
    backgroundColor: colors.primarySoft,
  },
  navItemPressed: {
    backgroundColor: colors.surfaceHover,
  },
  navLabel: {
    ...typography.bodyMedium,
    flex: 1,
    color: colors.textSecondary,
  },
  navLabelActive: {
    fontFamily: fontFamilies.heading,
    color: colors.primary,
  },
  navDot: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navDotText: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 11,
    color: colors.textOnPrimary,
  },
  sidebarFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  userMiniCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceSoft,
    padding: spacing.sm,
    borderRadius: radii.md,
  },
  userMiniMeta: {
    flex: 1,
    gap: 3,
  },
  userMiniName: {
    ...typography.caption,
    fontFamily: fontFamilies.heading,
    color: colors.textPrimary,
  },
  rolesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 9,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: '#FEF2F2',
  },
  logoutBtnCollapsed: {
    justifyContent: 'center',
  },
  logoutText: {
    ...typography.caption,
    fontFamily: fontFamilies.heading,
    color: colors.danger,
  },
  mainColumn: {
    flex: 1,
    minWidth: 0,
  },
  topBar: {
    height: 66,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  topBarMobile: {
    height: 58,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
    minWidth: 0,
  },
  menuBtn: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  pageTitleMobile: {
    fontSize: 17,
    lineHeight: 22,
  },
  pageSubtitle: {
    ...typography.caption,
    color: colors.textMuted,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.md,
    height: 38,
    width: 240,
  },
  searchBoxTablet: {
    width: 190,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontFamily: fontFamilies.body,
    fontSize: 13,
    color: colors.textPrimary,
    ...(Platform.OS === 'web'
      ? ({ outlineStyle: 'none', outlineWidth: 0 } as object)
      : {}),
  },
  iconActionBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconActionBtnActive: {
    backgroundColor: colors.primarySoft,
  },
  mobileSearchBar: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  mobileSearchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 40,
  },
  clearSearchBtn: {
    padding: 4,
  },
  bellBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 17,
    height: 17,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bellBadgeText: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 10,
    color: colors.textOnPrimary,
  },
  profilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceSoft,
    paddingVertical: 4,
    paddingHorizontal: 6,
    paddingRight: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  profilePillText: {
    maxWidth: 140,
  },
  profileName: {
    ...typography.caption,
    fontFamily: fontFamilies.heading,
    color: colors.textPrimary,
  },
  profileRole: {
    fontFamily: fontFamilies.body,
    fontSize: 11,
    color: colors.textMuted,
  },
  contentArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  bottomTabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.xs,
    ...shadows.soft,
  },
  bottomTabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    paddingVertical: 6,
    borderRadius: radii.md,
    gap: 3,
  },
  bottomTabItemActive: {
    backgroundColor: colors.primarySoft,
  },
  bottomTabLabel: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 11,
    color: colors.textSecondary,
  },
  bottomTabLabelActive: {
    fontFamily: fontFamilies.headingBold,
    color: colors.primary,
  },
  drawerBackdrop: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(26, 26, 36, 0.35)',
  },
  drawerPanel: {
    width: 280,
    height: '100%',
    backgroundColor: colors.surface,
  },
  drawerDismiss: {
    flex: 1,
  },
});

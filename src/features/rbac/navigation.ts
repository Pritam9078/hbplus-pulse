import type { PermissionKey } from './permissions';
import { PERMISSIONS } from './permissions';

export type NavGroup = 'workspace' | 'operations' | 'governance' | 'account';

export interface NavItemConfig {
  id: string;
  label: string;
  href: string;
  group: NavGroup;
  iconName:
    | 'LayoutDashboard'
    | 'Users'
    | 'Dumbbell'
    | 'Apple'
    | 'CalendarDays'
    | 'Activity'
    | 'ClipboardList'
    | 'CheckSquare'
    | 'Repeat'
    | 'BarChart3'
    | 'Bell'
    | 'UserCog'
    | 'Shield'
    | 'FileClock'
    | 'Settings'
    | 'UserCheck';
  requiredPermission: PermissionKey;
}

export const NAV_GROUP_LABELS: Record<NavGroup, string> = {
  workspace: 'Workspace',
  operations: 'Wellness Operations',
  governance: 'Access & Insights',
  account: 'System & Account',
};

export const WORKSPACE_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    href: '/(workspace)',
    group: 'workspace',
    iconName: 'LayoutDashboard',
    requiredPermission: PERMISSIONS.DASHBOARD_READ,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    href: '/(workspace)/notifications',
    group: 'workspace',
    iconName: 'Bell',
    requiredPermission: PERMISSIONS.DASHBOARD_READ,
  },
  {
    id: 'clients',
    label: 'Clients',
    href: '/(workspace)/clients',
    group: 'operations',
    iconName: 'Users',
    requiredPermission: PERMISSIONS.CLIENTS_READ,
  },
  {
    id: 'coaches',
    label: 'Coaches',
    href: '/(workspace)/coaches',
    group: 'operations',
    iconName: 'Dumbbell',
    requiredPermission: PERMISSIONS.COACHES_READ,
  },
  {
    id: 'nutritionists',
    label: 'Nutritionists',
    href: '/(workspace)/nutritionists',
    group: 'operations',
    iconName: 'Apple',
    requiredPermission: PERMISSIONS.NUTRITIONISTS_READ,
  },
  {
    id: 'sessions',
    label: 'Sessions',
    href: '/(workspace)/sessions',
    group: 'operations',
    iconName: 'CalendarDays',
    requiredPermission: PERMISSIONS.SESSIONS_READ,
  },
  {
    id: 'fitness',
    label: 'Fitness Progress',
    href: '/(workspace)/fitness',
    group: 'operations',
    iconName: 'Activity',
    requiredPermission: PERMISSIONS.FITNESS_PROGRESS_READ,
  },
  {
    id: 'nutrition',
    label: 'Nutrition Plans',
    href: '/(workspace)/nutrition',
    group: 'operations',
    iconName: 'ClipboardList',
    requiredPermission: PERMISSIONS.NUTRITION_PLANS_READ,
  },
  {
    id: 'tasks',
    label: 'Tasks',
    href: '/(workspace)/tasks',
    group: 'operations',
    iconName: 'CheckSquare',
    requiredPermission: PERMISSIONS.TASKS_READ,
  },
  {
    id: 'follow-ups',
    label: 'Follow-ups',
    href: '/(workspace)/follow-ups',
    group: 'operations',
    iconName: 'Repeat',
    requiredPermission: PERMISSIONS.FOLLOW_UPS_READ,
  },
  {
    id: 'reports',
    label: 'Reports & Analytics',
    href: '/(workspace)/reports',
    group: 'governance',
    iconName: 'BarChart3',
    requiredPermission: PERMISSIONS.REPORTS_READ,
  },
  {
    id: 'team',
    label: 'Team & Access',
    href: '/(workspace)/team',
    group: 'governance',
    iconName: 'UserCog',
    requiredPermission: PERMISSIONS.USERS_READ,
  },
  {
    id: 'roles',
    label: 'Roles & Permissions',
    href: '/(workspace)/roles',
    group: 'governance',
    iconName: 'Shield',
    requiredPermission: PERMISSIONS.ROLES_READ,
  },
  {
    id: 'audit',
    label: 'Audit Logs',
    href: '/(workspace)/audit',
    group: 'governance',
    iconName: 'FileClock',
    requiredPermission: PERMISSIONS.AUDIT_READ,
  },
  {
    id: 'profile-completion',
    label: 'Complete Profile',
    href: '/(workspace)/profile-completion',
    group: 'account',
    iconName: 'UserCheck',
    requiredPermission: PERMISSIONS.DASHBOARD_READ,
  },
  {
    id: 'settings',
    label: 'Settings & Profile',
    href: '/(workspace)/settings',
    group: 'account',
    iconName: 'Settings',
    requiredPermission: PERMISSIONS.DASHBOARD_READ,
  },
];

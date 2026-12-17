import type { AuthContextUser } from '../../types/rbac';

export const PERMISSIONS = {
  DASHBOARD_READ: 'dashboard.read',
  CLIENTS_READ: 'clients.read',
  CLIENTS_CREATE: 'clients.create',
  CLIENTS_UPDATE: 'clients.update',
  CLIENTS_DELETE: 'clients.delete',
  COACHES_READ: 'coaches.read',
  COACHES_MANAGE: 'coaches.manage',
  NUTRITIONISTS_READ: 'nutritionists.read',
  NUTRITIONISTS_MANAGE: 'nutritionists.manage',
  SESSIONS_READ: 'sessions.read',
  SESSIONS_CREATE: 'sessions.create',
  SESSIONS_UPDATE: 'sessions.update',
  SESSIONS_DELETE: 'sessions.delete',
  FITNESS_PROGRESS_READ: 'fitness_progress.read',
  FITNESS_PROGRESS_MANAGE: 'fitness_progress.manage',
  NUTRITION_PLANS_READ: 'nutrition_plans.read',
  NUTRITION_PLANS_MANAGE: 'nutrition_plans.manage',
  TASKS_READ: 'tasks.read',
  TASKS_CREATE: 'tasks.create',
  TASKS_UPDATE: 'tasks.update',
  TASKS_ASSIGN: 'tasks.assign',
  FOLLOW_UPS_READ: 'follow_ups.read',
  FOLLOW_UPS_MANAGE: 'follow_ups.manage',
  USERS_READ: 'users.read',
  USERS_INVITE: 'users.invite',
  USERS_APPROVE: 'users.approve',
  USERS_UPDATE: 'users.update',
  USERS_SUSPEND: 'users.suspend',
  ROLES_READ: 'roles.read',
  ROLES_CREATE: 'roles.create',
  ROLES_UPDATE: 'roles.update',
  PERMISSIONS_MANAGE: 'permissions.manage',
  REPORTS_READ: 'reports.read',
  REPORTS_EXPORT: 'reports.export',
  AUDIT_READ: 'audit.read',
  SETTINGS_MANAGE: 'settings.manage',
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export function hasPermission(
  user: AuthContextUser | null | undefined,
  permission: PermissionKey | string
): boolean {
  if (!user || user.profile.status !== 'active') return false;
  return user.permissions.includes(permission);
}

export function hasAnyPermission(
  user: AuthContextUser | null | undefined,
  required: string[]
): boolean {
  if (!user || user.profile.status !== 'active') return false;
  return required.some((perm) => user.permissions.includes(perm));
}

export function hasRole(
  user: AuthContextUser | null | undefined,
  slug: string
): boolean {
  if (!user || user.profile.status !== 'active') return false;
  return user.roles.some((role) => role.slug === slug);
}

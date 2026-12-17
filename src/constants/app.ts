export const APP_NAME = 'HB+ Pulse';
export const APP_TAGLINE = 'Wellness Operations & Management Platform';

export const ALLOWED_EMAIL_DOMAIN =
  (process.env.EXPO_PUBLIC_ALLOWED_EMAIL_DOMAIN ?? 'hbplus.fit').toLowerCase();

export const AUTH_MESSAGES = {
  DOMAIN_RESTRICTED:
    'Access restricted. Please login using your official HB+ email address.',
  ACCESS_PENDING:
    'Your access request has been submitted. Please contact your HB+ administrator for approval.',
  ACCOUNT_SUSPENDED:
    'Your HB+ Pulse account has been suspended. Please contact an administrator.',
  ACCOUNT_DEACTIVATED:
    'Your HB+ Pulse account has been deactivated. Access is no longer permitted.',
  UNVERIFIED_EMAIL:
    'Your Google email address must be verified before accessing HB+ Pulse.',
  GENERIC_AUTH_ERROR:
    'Unable to complete Google sign-in. Please try again.',
} as const;

export const SYSTEM_ROLE_SLUGS = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  COACH: 'coach',
  NUTRITIONIST: 'nutritionist',
  STAFF: 'staff',
} as const;

export type SystemRoleSlug =
  (typeof SYSTEM_ROLE_SLUGS)[keyof typeof SYSTEM_ROLE_SLUGS];

export type AccountStatus = 'pending' | 'active' | 'suspended' | 'deactivated';

export type SessionCategory =
  | 'fitness'
  | 'nutrition'
  | 'yoga'
  | 'rehabilitation'
  | 'mental_wellness';

export type SessionStatus =
  | 'scheduled'
  | 'completed'
  | 'cancelled'
  | 'rescheduled';

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export const APP_NAME = 'HB+ Pulse';
export const APP_TAGLINE = 'Wellness Operations & Management Platform';

export const ALLOWED_EMAIL_DOMAIN =
  (process.env.EXPO_PUBLIC_ALLOWED_EMAIL_DOMAIN ?? 'hbplus.fit').toLowerCase();

export const AUTH_MESSAGES = {
  DOMAIN_RESTRICTED:
    'Access restricted. Please login using your official HB+ email address.',
  ACCESS_PENDING:
    'Your account is awaiting Admin approval. You can explore your workspace, but actions and editing features will become available after your account is approved and your profile is completed.',
  BANNER_PENDING_APPROVAL:
    'Your account is awaiting Admin approval. You can explore your workspace, but actions and editing features will become available after your account is approved and your profile is completed.',
  BANNER_APPROVED_INCOMPLETE:
    'Your account has been approved! Complete your profile to 100% to unlock your workspace features.',
  PENDING_EMAIL_VERIFICATION:
    'Please verify your @hbplus.fit email address using the verification link sent to your inbox before accessing your workspace.',
  ACCOUNT_REJECTED:
    'Your HB+ Pulse access request was rejected. Please contact your HB+ administrator.',
  ACCOUNT_SUSPENDED:
    'Your HB+ Pulse account has been suspended. Please contact an administrator.',
  ACCOUNT_DEACTIVATED:
    'Your HB+ Pulse account has been deactivated. Access is no longer permitted.',
  UNVERIFIED_EMAIL:
    'Your email address must be verified before accessing HB+ Pulse.',
  READ_ONLY_ACTION_BLOCKED:
    'Read-only mode: Operational actions unlock once Admin approves your account and your profile reaches 100%.',
  GENERIC_AUTH_ERROR:
    'Unable to complete authentication. Please try again.',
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

export type AccountStatus =
  | 'pending_email_verification'
  | 'pending_approval'
  | 'approved_profile_incomplete'
  | 'active'
  | 'rejected'
  | 'suspended'
  | 'deactivated';

export const WORKSPACE_READABLE_STATUSES: AccountStatus[] = [
  'pending_approval',
  'approved_profile_incomplete',
  'active',
];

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

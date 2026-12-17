import { AUTH_MESSAGES } from '../constants/app';
import {
  canPerformWriteAction,
  hasPermission,
  isFullyActivatedUser,
  isReadOnlyAccount,
  PERMISSIONS,
} from '../features/rbac/permissions';
import type { AuthContextUser, UserProfile } from '../types/rbac';
import { extractEmailDomain, isAllowedCompanyEmail } from '../utils/domain';

function assertEqual<T>(actual: T, expected: T, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message} (expected ${String(expected)}, got ${String(actual)})`);
  }
}

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'user-1',
    email: 'coach@hbplus.fit',
    full_name: 'HB+ Coach',
    avatar_url: 'https://example.com/avatar.png',
    department_id: null,
    status: 'active',
    requested_role_slug: 'coach',
    approved_by: 'admin-1',
    approved_at: '2026-12-17T00:00:00Z',
    email_verified: true,
    phone: '+91-9000000000',
    date_of_birth: null,
    gender: null,
    address: '123 Wellness St',
    city: 'Bengaluru',
    state: 'KA',
    country: 'India',
    emergency_contact_name: 'Alex',
    emergency_contact_phone: '+91-9000000001',
    professional_title: 'Strength Coach',
    qualifications: 'B.Sc Sports Science',
    certifications: 'ACE-CPT',
    years_experience: 4,
    specializations: 'Mobility',
    professional_bio: 'Certified movement coach.',
    availability: 'Mon-Fri',
    working_hours: '09:00-18:00',
    profile_completion_pct: 100,
    is_profile_complete: true,
    last_login_at: '2026-12-17T00:00:00Z',
    created_at: '2026-12-17T00:00:00Z',
    updated_at: '2026-12-17T00:00:00Z',
    ...overrides,
  };
}

function makeAuthUser(
  profileOverrides: Partial<UserProfile> = {},
  permissions: string[] = [
    PERMISSIONS.DASHBOARD_READ,
    PERMISSIONS.SESSIONS_READ,
    PERMISSIONS.SESSIONS_CREATE,
  ]
): AuthContextUser {
  return {
    profile: makeProfile(profileOverrides),
    roles: [],
    permissions,
  };
}

export function runAuthRbacUnitTests(): number {
  const cases: Array<{ name: string; fn: () => void }> = [
    {
      name: 'domain validation accepts @hbplus.fit case-insensitively and rejects external domains',
      fn: () => {
        assertEqual(extractEmailDomain('Coach.One@HBPLUS.FIT'), 'hbplus.fit', 'extract domain');
        assertEqual(isAllowedCompanyEmail('pritam@hbplus.fit'), true, 'valid lowercase');
        assertEqual(isAllowedCompanyEmail('PRITAM@HBPLUS.FIT '), true, 'valid uppercase trimmed');
        assertEqual(isAllowedCompanyEmail('pritam@gmail.com'), false, 'reject gmail');
        assertEqual(isAllowedCompanyEmail('employee@yahoo.com'), false, 'reject yahoo');
        assertEqual(isAllowedCompanyEmail('attacker@hbplus.fit.evil.com'), false, 'reject suffix spoof');
        assertEqual(isAllowedCompanyEmail('attacker@sub.hbplus.fit'), false, 'reject subdomain');
        assertEqual(isAllowedCompanyEmail(''), false, 'reject empty');
        assertEqual(isAllowedCompanyEmail(null), false, 'reject null');
      },
    },
    {
      name: 'restriction error message matches official assessment domain text',
      fn: () => {
        assertEqual(
          AUTH_MESSAGES.DOMAIN_RESTRICTED,
          'Access restricted. Please login using your official domain email.',
          'domain error message'
        );
      },
    },
    {
      name: 'pending_approval user can read permitted views but cannot execute write actions',
      fn: () => {
        const pendingUser = makeAuthUser({
          status: 'pending_approval',
          is_profile_complete: false,
          profile_completion_pct: 0,
        });
        assertEqual(isReadOnlyAccount(pendingUser.profile), true, 'pending read-only');
        assertEqual(isFullyActivatedUser(pendingUser), false, 'pending not fully active');
        assertEqual(hasPermission(pendingUser, PERMISSIONS.SESSIONS_READ), true, 'pending can read');
        assertEqual(canPerformWriteAction(pendingUser, PERMISSIONS.SESSIONS_CREATE), false, 'pending blocked write');
      },
    },
    {
      name: 'approved_profile_incomplete user remains read-only until 100% profile completion',
      fn: () => {
        const incompleteUser = makeAuthUser({
          status: 'approved_profile_incomplete',
          is_profile_complete: false,
          profile_completion_pct: 60,
        });
        assertEqual(isReadOnlyAccount(incompleteUser.profile), true, 'incomplete read-only');
        assertEqual(hasPermission(incompleteUser, PERMISSIONS.SESSIONS_READ), true, 'incomplete can read');
        assertEqual(canPerformWriteAction(incompleteUser, PERMISSIONS.SESSIONS_CREATE), false, 'incomplete blocked write');
      },
    },
    {
      name: 'active verified 100% complete user unlocks granted write actions only',
      fn: () => {
        const activeUser = makeAuthUser({
          status: 'active',
          email_verified: true,
          is_profile_complete: true,
          profile_completion_pct: 100,
        });
        assertEqual(isReadOnlyAccount(activeUser.profile), false, 'active not read-only');
        assertEqual(isFullyActivatedUser(activeUser), true, 'active verified 100%');
        assertEqual(canPerformWriteAction(activeUser, PERMISSIONS.SESSIONS_CREATE), true, 'granted write allowed');
        assertEqual(canPerformWriteAction(activeUser, PERMISSIONS.USERS_APPROVE), false, 'ungranted write denied');
      },
    },
    {
      name: 'suspended, rejected, deactivated, and unverified users are blocked from all read/write permissions',
      fn: () => {
        for (const status of ['pending_email_verification', 'suspended', 'rejected', 'deactivated'] as const) {
          const blocked = makeAuthUser({ status });
          assertEqual(hasPermission(blocked, PERMISSIONS.DASHBOARD_READ), false, `${status} read denied`);
          assertEqual(canPerformWriteAction(blocked, PERMISSIONS.SESSIONS_CREATE), false, `${status} write denied`);
        }
        const unverified = makeAuthUser({ status: 'active', email_verified: false });
        assertEqual(isFullyActivatedUser(unverified), false, 'unverified not active');
        assertEqual(canPerformWriteAction(unverified, PERMISSIONS.SESSIONS_CREATE), false, 'unverified write denied');
      },
    },
  ];

  for (const c of cases) {
    c.fn();
    console.log(`PASS: ${c.name}`);
  }
  console.log(`\n${cases.length}/${cases.length} unit tests passed.`);
  return cases.length;
}

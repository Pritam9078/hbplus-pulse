export type LandingSectionId =
  | 'home'
  | 'platform'
  | 'features'
  | 'how-it-works'
  | 'about';

export const NAV_LINKS: Array<{ id: LandingSectionId; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'platform', label: 'Platform' },
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'about', label: 'About' },
];

export const TRUST_INDICATORS = [
  { id: 'access', label: 'Secure Team Access' },
  { id: 'rbac', label: 'Role-Based Workspaces' },
  { id: 'ops', label: 'Unified Operations' },
] as const;

export const PLATFORM_FEATURES = [
  {
    id: 'clients',
    title: 'Client Management',
    description:
      'Organize client information, specialist assignments, wellness categories, and longitudinal progress in one structured record.',
    accent: 'primary',
    tag: 'Directory & Assignments',
  },
  {
    id: 'coaches',
    title: 'Coach Management',
    description:
      'Coordinate fitness coaches, training activities, client caseloads, and weekly availability across teams.',
    accent: 'cyan',
    tag: 'Training Operations',
  },
  {
    id: 'nutrition',
    title: 'Nutrition Management',
    description:
      'Manage nutrition plans, consultation schedules, dietary milestones, and specialist feedback effortlessly.',
    accent: 'blush',
    tag: 'Consultations & Plans',
  },
  {
    id: 'sessions',
    title: 'Session Management',
    description:
      'Schedule, reschedule, and track Fitness, Yoga, Rehabilitation, Mental Wellness, and Nutrition sessions.',
    accent: 'primary',
    tag: 'Calendar & Attendance',
  },
  {
    id: 'tasks',
    title: 'Task & Follow-up Management',
    description:
      'Keep specialists and operational staff aligned with prioritized tasks, client follow-ups, and overdue reminders.',
    accent: 'cyan',
    tag: 'Team Alignment',
  },
  {
    id: 'reports',
    title: 'Reports & Analytics',
    description:
      'Understand operational cadence through live activity trends, role distributions, and permission-scoped exports.',
    accent: 'primary',
    tag: 'Live Insights',
  },
] as const;

export const ROLE_WORKSPACES = [
  {
    id: 'coach' as const,
    title: 'Coach',
    badge: 'Fitness & Training Operations',
    summary:
      'Focused daily workflow for strength, movement, rehabilitation, and yoga specialists.',
    highlights: [
      'Coach-specific dashboard',
      'Assigned client overview',
      'Fitness progress tracking',
      'Training sessions',
      'Follow-ups and tasks',
    ],
    ctaLabel: 'Explore Coach Workspace',
    previewTitle: 'Coach Workspace • Illustrative',
    previewMetrics: [
      { label: 'Assigned Clients', value: '18' },
      { label: 'Training Today', value: '5' },
      { label: 'Milestones Logged', value: '32' },
    ],
    previewItems: [
      '09:30 AM • Mobility & Core Block — A. Mehta',
      '11:15 AM • Strength Check-in — R. Nair',
      'Goal Logged • +12% weekly consistency',
    ],
  },
  {
    id: 'nutritionist' as const,
    title: 'Nutritionist',
    badge: 'Consultations & Meal Strategy',
    summary:
      'Dedicated clinical nutrition workflow tailored for dietary planning and client adherence.',
    highlights: [
      'Nutritionist-specific dashboard',
      'Assigned client overview',
      'Nutrition plans',
      'Consultations',
      'Nutrition progress and follow-ups',
    ],
    ctaLabel: 'Explore Nutritionist Workspace',
    previewTitle: 'Nutritionist Workspace • Illustrative',
    previewMetrics: [
      { label: 'Assigned Clients', value: '22' },
      { label: 'Consultations', value: '4' },
      { label: 'Active Plans', value: '19' },
    ],
    previewItems: [
      '10:00 AM • Metabolic Nutrition Review — K. Rao',
      '02:30 PM • Macro Plan Adjustment — N. Kapoor',
      'Plan Updated • High-Protein Recovery v3',
    ],
  },
] as const;

export const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Join HB+',
    description:
      'Register using your official verified @hbplus.fit email through Google or email and password.',
  },
  {
    step: '02',
    title: 'Choose Your Workspace',
    description: 'Select Coach or Nutritionist during registration.',
  },
  {
    step: '03',
    title: 'Get Approved',
    description:
      'Explore your permitted workspace in read-only mode while waiting for Super Admin approval.',
  },
  {
    step: '04',
    title: 'Complete Your Profile',
    description:
      'After approval, complete all required profile information to unlock your authorized workspace features.',
  },
] as const;

export const SECURITY_HIGHLIGHTS = [
  {
    id: 'domain',
    title: 'Official Domain Access',
    description:
      'Registration restricted to verified @hbplus.fit accounts across both Google OAuth and credential sign-up.',
  },
  {
    id: 'auth',
    title: 'Secure Authentication',
    description:
      'Google OAuth 2.0 and Supabase PKCE authentication with server-side session verification.',
  },
  {
    id: 'rbac',
    title: 'Dynamic RBAC',
    description:
      'Access determined by assigned roles and granular permissions stored in PostgreSQL and enforced via RLS.',
  },
  {
    id: 'activation',
    title: 'Controlled Activation',
    description:
      'Admin approval and 100% mandatory profile completion before operational write access is unlocked.',
  },
] as const;

export const HERO_PREVIEW_DATA = {
  greeting: 'Welcome back, Priya • Coach',
  stats: [
    { label: 'Active Clients', value: '28', delta: '+4 this wk', tone: 'primary' as const },
    { label: 'Upcoming Sessions', value: '6', delta: '2 next up', tone: 'cyan' as const },
    { label: 'Tasks to Complete', value: '4', delta: 'On track', tone: 'blush' as const },
    { label: 'Fitness Progress', value: '92%', delta: '+14% mo', tone: 'success' as const },
  ],
  chartBars: [
    { day: 'M', pct: 54 },
    { day: 'T', pct: 72 },
    { day: 'W', pct: 66 },
    { day: 'T', pct: 88 },
    { day: 'F', pct: 95 },
    { day: 'S', pct: 78 },
  ],
  nutritionSummary: {
    activePlans: '18 Active Plans',
    adherence: '89% Weekly Adherence',
    nextConsult: '11:30 AM Consultation',
  },
  recentActivities: [
    { title: 'Strength Block Completed', meta: 'Coach Priya • 18m ago' },
    { title: 'Macro Plan Updated', meta: 'Nutritionist Kabir • 42m ago' },
    { title: 'Client Follow-up Scheduled', meta: 'Operations • 1h ago' },
  ],
} as const;

export const FULL_PREVIEW_DATA = {
  sidebarItems: [
    { label: 'Overview', active: true },
    { label: 'Clients', active: false },
    { label: 'Sessions', active: false },
    { label: 'Fitness Progress', active: false },
    { label: 'Nutrition Plans', active: false },
    { label: 'Tasks & Follow-ups', active: false },
    { label: 'Reports', active: false },
    { label: 'Team & RBAC', active: false },
  ],
  calendarSlots: [
    { time: '09:00', title: 'HIIT Conditioning Block', tag: 'Fitness' },
    { time: '10:30', title: 'Metabolic Nutrition Review', tag: 'Nutrition' },
    { time: '12:00', title: 'Post-Injury Mobility Care', tag: 'Rehab' },
  ],
  tasks: [
    { title: 'Review 4-week body composition delta', status: 'In Progress' },
    { title: 'Finalize hydration & macro targets', status: 'Due Today' },
    { title: 'Confirm Friday team calibration call', status: 'Scheduled' },
  ],
  updates: [
    'Role permission matrix synced via Supabase RBAC',
    '3 nutrition follow-ups marked completed today',
    'Weekly attendance trend steady at 91%',
  ],
} as const;

export const POLICY_SUMMARIES = {
  privacy: {
    title: 'HB+ Pulse — Internal Privacy Notice',
    points: [
      'Access to HB+ Pulse is restricted exclusively to verified @hbplus.fit team accounts via Google OAuth and Supabase Auth.',
      'Profile, assignment, session, and wellness operational records are protected with PostgreSQL Row Level Security (RLS) scoped by assigned roles and permissions.',
      'Super Admins review pending registration requests and maintain an immutable audit trail of account approvals and permission updates.',
    ],
  },
  terms: {
    title: 'HB+ Pulse — Platform Usage Guidelines',
    points: [
      'Newly registered Coach and Nutritionist accounts operate in read-only mode until approved by a Super Admin and 100% of mandatory profile details are completed.',
      'Team members must only access client and operational records relevant to their assigned HB+ responsibilities and granted permissions.',
      'Administrative role changes, account suspensions, and data exports are governed by centralized RBAC policies.',
    ],
  },
} as const;

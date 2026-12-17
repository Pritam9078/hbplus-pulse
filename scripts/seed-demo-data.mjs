/**
 * HB+ Pulse: Idempotent Demo Data Seeder (Server-side only)
 * Populates realistic role-scoped operational data across every workspace page & role.
 *
 * Usage:
 *   SUPABASE_URL=https://xxx.supabase.co SUPABASE_SECRET_KEY=<your-secret-key> node scripts/seed-demo-data.mjs
 *
 * Never commit SUPABASE_SECRET_KEY or expose it in EXPO_PUBLIC_* variables.
 */
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const demoPassword = process.env.DEMO_USER_PASSWORD || 'HBPlusDemo!123';

if (!supabaseUrl || !secretKey) {
  console.error('Missing required env vars: SUPABASE_URL, SUPABASE_SECRET_KEY');
  process.exit(1);
}

const admin = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function isoDate(offsetDays = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

async function ensureDemoAuthUser({ email, fullName, roleSlug }) {
  const { data: listData, error: listErr } = await admin.auth.admin.listUsers({ perPage: 200 });
  if (listErr) throw listErr;
  let user = listData.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (!user) {
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password: demoPassword,
      email_confirm: true,
      user_metadata: { full_name: fullName, requested_role_slug: roleSlug },
    });
    if (createErr) throw createErr;
    user = created.user;
  }
  return user;
}

async function run() {
  const [{ data: depts }, { data: roles }, { data: profiles }] = await Promise.all([
    admin.from('departments').select('id, slug'),
    admin.from('roles').select('id, slug'),
    admin.from('profiles').select('id, email, full_name, status'),
  ]);

  const deptBySlug = Object.fromEntries((depts ?? []).map((d) => [d.slug, d.id]));
  const roleBySlug = Object.fromEntries((roles ?? []).map((r) => [r.slug, r.id]));
  const profileByEmail = Object.fromEntries(
    (profiles ?? []).map((p) => [p.email.toLowerCase(), p])
  );

  const superAdmin = profileByEmail['admin@hbplus.fit'];
  const opsAdmin = profileByEmail['ops.admin@hbplus.fit'];
  const coach = profileByEmail['coach@hbplus.fit'];
  const nutri = profileByEmail['nutrition@hbplus.fit'];
  const staff = profileByEmail['staff@hbplus.fit'];

  if (!superAdmin || !coach || !nutri) {
    throw new Error('Core @hbplus.fit role accounts must exist before running seed-demo-data.');
  }

  // 1. Enrich the 5 active role profiles so /team & /profile-completion show complete records
  const profileUpdates = [
    {
      id: superAdmin.id,
      phone: '+91-98100-10001',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      address: '14 Indiranagar 100 Feet Rd',
      emergency_contact_name: 'Asha Rao',
      emergency_contact_phone: '+91-98100-10099',
      professional_title: 'Director of Wellness Operations',
      qualifications: 'MBA Healthcare Operations',
      certifications: 'Certified Wellness Program Governance Lead',
      years_experience: 9,
      specializations: 'Clinical Operations, RBAC Governance, Team Scaling',
      professional_bio: 'Oversees HB+ Pulse clinical operations, platform security, and team access governance.',
      availability: 'Mon-Fri 09:00-18:30',
      working_hours: '09:00 AM - 06:30 PM IST',
      profile_completion_pct: 100,
      is_profile_complete: true,
      email_verified: true,
    },
    opsAdmin && {
      id: opsAdmin.id,
      phone: '+91-98100-10002',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      address: '42 Koramangala 4th Block',
      emergency_contact_name: 'Vikash Verma',
      emergency_contact_phone: '+91-98100-10098',
      professional_title: 'Lead Operations Manager',
      qualifications: 'MHA Health Administration',
      certifications: 'Lean Healthcare Operations Specialist',
      years_experience: 7,
      specializations: 'Specialist Scheduling, Client Onboarding, QA Audits',
      professional_bio: 'Coordinates daily client onboarding, specialist allocations, and service quality reviews.',
      availability: 'Mon-Sat 09:00-18:00',
      working_hours: '09:00 AM - 06:00 PM IST',
      profile_completion_pct: 100,
      is_profile_complete: true,
      email_verified: true,
    },
    {
      id: coach.id,
      phone: '+91-98100-10003',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      address: '208 Bandra West Perry Rd',
      emergency_contact_name: 'Neha Sen',
      emergency_contact_phone: '+91-98100-10097',
      professional_title: 'Senior Strength & Rehab Coach',
      qualifications: 'B.P.Ed, M.Sc Sports Biomechanics',
      certifications: 'CSCS (NSCA), FRCms Mobility Specialist',
      years_experience: 6,
      specializations: 'Strength Conditioning, Post-ACL Rehab, Thoracic Mobility',
      professional_bio: 'Designs progressive strength and joint rehabilitation programs for active wellness tracks.',
      availability: 'Mon-Sat 07:00-16:00',
      working_hours: '07:00 AM - 04:00 PM IST',
      profile_completion_pct: 100,
      is_profile_complete: true,
      email_verified: true,
    },
    {
      id: nutri.id,
      phone: '+91-98100-10004',
      city: 'Hyderabad',
      state: 'Telangana',
      country: 'India',
      address: '19 Jubilee Hills Road No. 36',
      emergency_contact_name: 'Suresh Iyer',
      emergency_contact_phone: '+91-98100-10096',
      professional_title: 'Lead Clinical Nutritionist',
      qualifications: 'M.Sc Clinical Nutrition & Dietetics',
      certifications: 'Registered Dietitian (RD), Monash Low-FODMAP Certified',
      years_experience: 8,
      specializations: 'Gut Health Reset, Metabolic Nutrition, Endurance Fueling',
      professional_bio: 'Specializes in gut restoration, glycemic balance, and evidence-based micronutrient protocols.',
      availability: 'Mon-Fri 09:00-18:00',
      working_hours: '09:00 AM - 06:00 PM IST',
      profile_completion_pct: 100,
      is_profile_complete: true,
      email_verified: true,
    },
    staff && {
      id: staff.id,
      phone: '+91-98100-10005',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      address: '88 HSR Layout Sector 2',
      emergency_contact_name: 'Deepak Nair',
      emergency_contact_phone: '+91-98100-10095',
      professional_title: 'Client Experience Coordinator',
      qualifications: 'B.Sc Health Sciences',
      certifications: 'Care Coordination & Studio Operations Certified',
      years_experience: 4,
      specializations: 'Session Logistics, Client Intake, Follow-up Coordination',
      professional_bio: 'Manages daily studio readiness, client reminders, and cross-team coordination tasks.',
      availability: 'Mon-Sat 08:30-17:30',
      working_hours: '08:30 AM - 05:30 PM IST',
      profile_completion_pct: 100,
      is_profile_complete: true,
      email_verified: true,
    },
  ].filter(Boolean);

  for (const row of profileUpdates) {
    const { id, ...fields } = row;
    await admin.from('profiles').update(fields).eq('id', id);
    await admin.from('profile_completion').upsert(
      {
        user_id: id,
        completion_pct: 100,
        missing_fields: [],
        completed_sections: [
          'Identity & Contact',
          'Location',
          'Emergency Contact',
          'Professional Credentials',
          'Schedule & Availability',
        ],
      },
      { onConflict: 'user_id' }
    );
  }

  // 2. Demo onboarding accounts: 1 pending approval Coach + 1 approved incomplete Nutritionist
  const pendingCoachUser = await ensureDemoAuthUser({
    email: 'kiran.das@hbplus.fit',
    fullName: 'Kiran Das',
    roleSlug: 'coach',
  });
  await admin.from('profiles').update({
    full_name: 'Kiran Das',
    department_id: deptBySlug.fitness ?? null,
    status: 'pending_approval',
    requested_role_slug: 'coach',
    email_verified: true,
    phone: '+91-98200-44110',
    city: 'Pune',
    state: 'Maharashtra',
    country: 'India',
    professional_title: 'Functional Movement Coach',
    years_experience: 4,
    specializations: 'Mobility, Kettlebell Conditioning',
    profile_completion_pct: 44,
    is_profile_complete: false,
  }).eq('id', pendingCoachUser.id);
  if (roleBySlug.coach) {
    await admin.from('user_roles').upsert(
      { user_id: pendingCoachUser.id, role_id: roleBySlug.coach, assigned_by: superAdmin.id },
      { onConflict: 'user_id,role_id' }
    );
  }
  await admin.from('access_requests').upsert(
    {
      user_id: pendingCoachUser.id,
      email: 'kiran.das@hbplus.fit',
      full_name: 'Kiran Das',
      requested_role_slug: 'coach',
      status: 'pending_approval',
      notes: 'Requested Coach workspace access for Pune mobility & strength studio.',
    },
    { onConflict: 'user_id' }
  );
  await admin.from('profile_completion').upsert(
    {
      user_id: pendingCoachUser.id,
      completion_pct: 44,
      missing_fields: [
        'avatar_url',
        'address',
        'emergency_contact_name',
        'emergency_contact_phone',
        'qualifications',
        'certifications',
        'professional_bio',
        'availability',
        'working_hours',
      ],
      completed_sections: ['Identity & Contact'],
    },
    { onConflict: 'user_id' }
  );

  const incompleteNutriUser = await ensureDemoAuthUser({
    email: 'sneha.menon@hbplus.fit',
    fullName: 'Sneha Menon',
    roleSlug: 'nutritionist',
  });
  await admin.from('profiles').update({
    full_name: 'Sneha Menon',
    department_id: deptBySlug.nutrition ?? null,
    status: 'approved_profile_incomplete',
    requested_role_slug: 'nutritionist',
    approved_by: superAdmin.id,
    approved_at: new Date().toISOString(),
    email_verified: true,
    phone: '+91-98450-33221',
    address: '12 Panampilly Nagar',
    city: 'Kochi',
    state: 'Kerala',
    country: 'India',
    emergency_contact_name: 'Rajesh Menon',
    emergency_contact_phone: '+91-98450-33299',
    professional_title: 'Sports & Recovery Nutritionist',
    profile_completion_pct: 55,
    is_profile_complete: false,
  }).eq('id', incompleteNutriUser.id);
  if (roleBySlug.nutritionist) {
    await admin.from('user_roles').upsert(
      { user_id: incompleteNutriUser.id, role_id: roleBySlug.nutritionist, assigned_by: superAdmin.id },
      { onConflict: 'user_id,role_id' }
    );
  }
  await admin.from('access_requests').upsert(
    {
      user_id: incompleteNutriUser.id,
      email: 'sneha.menon@hbplus.fit',
      full_name: 'Sneha Menon',
      requested_role_slug: 'nutritionist',
      status: 'approved',
      reviewed_by: superAdmin.id,
      reviewed_at: new Date().toISOString(),
      notes: 'Approved by Super Admin; completing specialist credentials to reach 100%.',
    },
    { onConflict: 'user_id' }
  );
  await admin.from('profile_completion').upsert(
    {
      user_id: incompleteNutriUser.id,
      completion_pct: 55,
      missing_fields: [
        'avatar_url',
        'qualifications',
        'certifications',
        'years_experience',
        'specializations',
        'professional_bio',
        'availability',
        'working_hours',
      ],
      completed_sections: ['Location', 'Emergency Contact'],
    },
    { onConflict: 'user_id' }
  );

  // 3. Clients & Assignments
  await admin.from('clients').upsert(
    [
      {
        client_code: 'CL-1001',
        full_name: 'Aarav Mehta',
        email: 'aarav.mehta@example.com',
        contact_number: '+91-98765-43001',
        wellness_category: 'Fitness & Mobility',
        status: 'active',
        notes: 'Morning strength conditioning and posture rehabilitation track.',
      },
      {
        client_code: 'CL-1002',
        full_name: 'Nisha Kapoor',
        email: 'nisha.kapoor@example.com',
        contact_number: '+91-98765-43002',
        wellness_category: 'Clinical Nutrition',
        status: 'active',
        notes: 'Gut health reset and metabolic nutrition protocol.',
      },
      {
        client_code: 'CL-1003',
        full_name: 'Rohan Verma',
        email: 'rohan.verma@example.com',
        contact_number: '+91-98765-43003',
        wellness_category: 'Holistic Wellness',
        status: 'active',
        notes: 'Combined physiotherapy, yoga, and stress recovery program.',
      },
      {
        client_code: 'CL-1004',
        full_name: 'Ananya Nair',
        email: 'ananya.nair@example.com',
        contact_number: '+91-98765-43004',
        wellness_category: 'Rehabilitation',
        status: 'paused',
        notes: 'Post-ACL knee recovery program resuming next week.',
      },
      {
        client_code: 'CL-1005',
        full_name: 'Kavya Sharma',
        email: 'kavya.sharma@example.com',
        contact_number: '+91-98765-43005',
        wellness_category: 'Metabolic Balance',
        status: 'active',
        notes: 'Low-glycemic nutrition paired with endurance conditioning.',
      },
      {
        client_code: 'CL-1006',
        full_name: 'Vikram Joshi',
        email: 'vikram.joshi@example.com',
        contact_number: '+91-98765-43006',
        wellness_category: 'Athletic Conditioning',
        status: 'active',
        notes: 'Half-marathon strength block and recovery carb periodization.',
      },
    ],
    { onConflict: 'client_code' }
  );

  const { data: clients } = await admin.from('clients').select('id, client_code');
  const clientByCode = Object.fromEntries((clients ?? []).map((c) => [c.client_code, c.id]));

  await admin.from('client_assignments').upsert(
    [
      { client_id: clientByCode['CL-1001'], coach_profile_id: coach.id, nutritionist_profile_id: null, assigned_by: superAdmin.id, is_active: true },
      { client_id: clientByCode['CL-1002'], coach_profile_id: null, nutritionist_profile_id: nutri.id, assigned_by: superAdmin.id, is_active: true },
      { client_id: clientByCode['CL-1003'], coach_profile_id: coach.id, nutritionist_profile_id: nutri.id, assigned_by: superAdmin.id, is_active: true },
      { client_id: clientByCode['CL-1004'], coach_profile_id: coach.id, nutritionist_profile_id: null, assigned_by: superAdmin.id, is_active: true },
      { client_id: clientByCode['CL-1005'], coach_profile_id: coach.id, nutritionist_profile_id: nutri.id, assigned_by: superAdmin.id, is_active: true },
      { client_id: clientByCode['CL-1006'], coach_profile_id: coach.id, nutritionist_profile_id: nutri.id, assigned_by: superAdmin.id, is_active: true },
    ],
    { onConflict: 'client_id' }
  );

  // 4. Sessions across past, today, and upcoming days for Coach & Nutritionist
  await admin.from('sessions').upsert(
    [
      { session_code: 'SES-2001', client_id: clientByCode['CL-1001'], specialist_profile_id: coach.id, category: 'fitness', session_date: isoDate(-2), start_time: '07:30', end_time: '08:30', status: 'completed', attendance_status: 'attended', notes: 'Baseline squat mechanics and thoracic mobility assessment.', created_by: superAdmin.id },
      { session_code: 'SES-2002', client_id: clientByCode['CL-1003'], specialist_profile_id: coach.id, category: 'yoga', session_date: isoDate(-1), start_time: '08:00', end_time: '09:00', status: 'completed', attendance_status: 'attended', notes: 'Restorative breathwork and spinal decompression sequence.', created_by: superAdmin.id },
      { session_code: 'SES-2003', client_id: clientByCode['CL-1006'], specialist_profile_id: coach.id, category: 'fitness', session_date: isoDate(0), start_time: '07:30', end_time: '08:30', status: 'completed', attendance_status: 'attended', notes: 'VO2 threshold interval conditioning completed cleanly.', created_by: superAdmin.id },
      { session_code: 'SES-2004', client_id: clientByCode['CL-1001'], specialist_profile_id: coach.id, category: 'rehabilitation', session_date: isoDate(0), start_time: '10:00', end_time: '11:00', status: 'scheduled', attendance_status: 'pending', notes: 'Scapular stability and rotator cuff progression.', created_by: superAdmin.id },
      { session_code: 'SES-2005', client_id: clientByCode['CL-1005'], specialist_profile_id: coach.id, category: 'fitness', session_date: isoDate(1), start_time: '09:00', end_time: '10:00', status: 'scheduled', attendance_status: 'pending', notes: 'Low-impact metabolic strength circuit.', created_by: superAdmin.id },
      { session_code: 'SES-2006', client_id: clientByCode['CL-1004'], specialist_profile_id: coach.id, category: 'rehabilitation', session_date: isoDate(2), start_time: '11:00', end_time: '12:00', status: 'rescheduled', attendance_status: 'pending', notes: 'Post-ACL knee extension and balance progression.', created_by: superAdmin.id },
      { session_code: 'SES-2007', client_id: clientByCode['CL-1002'], specialist_profile_id: nutri.id, category: 'nutrition', session_date: isoDate(-2), start_time: '10:00', end_time: '11:00', status: 'completed', attendance_status: 'attended', notes: 'Elimination phase gut-health review and hydration markers.', created_by: superAdmin.id },
      { session_code: 'SES-2008', client_id: clientByCode['CL-1003'], specialist_profile_id: nutri.id, category: 'mental_wellness', session_date: isoDate(-1), start_time: '15:00', end_time: '16:00', status: 'cancelled', attendance_status: 'no_show', notes: 'Rescheduled per client travel itinerary.', created_by: superAdmin.id },
      { session_code: 'SES-2009', client_id: clientByCode['CL-1005'], specialist_profile_id: nutri.id, category: 'nutrition', session_date: isoDate(0), start_time: '11:30', end_time: '12:30', status: 'scheduled', attendance_status: 'pending', notes: 'Macro adherence and glycemic response consultation.', created_by: superAdmin.id },
      { session_code: 'SES-2010', client_id: clientByCode['CL-1002'], specialist_profile_id: nutri.id, category: 'nutrition', session_date: isoDate(1), start_time: '14:00', end_time: '15:00', status: 'scheduled', attendance_status: 'pending', notes: 'Probiotic reintroduction and micronutrient protocol.', created_by: superAdmin.id },
      { session_code: 'SES-2011', client_id: clientByCode['CL-1006'], specialist_profile_id: nutri.id, category: 'nutrition', session_date: isoDate(2), start_time: '16:00', end_time: '17:00', status: 'scheduled', attendance_status: 'pending', notes: 'Race-week carbohydrate periodization plan.', created_by: superAdmin.id },
    ],
    { onConflict: 'session_code' }
  );

  // 5. Tasks across every role
  await admin.from('tasks').upsert(
    [
      { task_code: 'TSK-1002', title: 'Audit Q4 specialist workload & client assignment balance', description: 'Review coach and nutritionist active caseload distribution.', assigned_to: opsAdmin?.id ?? superAdmin.id, department_id: deptBySlug.operations, priority: 'high', status: 'in_progress', due_date: isoDate(1), created_by: superAdmin.id },
      { task_code: 'TSK-1003', title: 'Verify pending onboarding requests in Access & Team', description: 'Coordinate credential verification for new @hbplus.fit applicants.', assigned_to: opsAdmin?.id ?? superAdmin.id, department_id: deptBySlug.operations, priority: 'medium', status: 'pending', due_date: isoDate(2), created_by: superAdmin.id },
      { task_code: 'TSK-1004', title: 'Upload Week 4 mobility drill progression for Aarav Mehta', description: 'Attach shoulder external rotation and thoracic drill notes.', assigned_to: coach.id, department_id: deptBySlug.fitness, priority: 'high', status: 'pending', due_date: isoDate(0), created_by: opsAdmin?.id ?? superAdmin.id },
      { task_code: 'TSK-1005', title: 'Prepare post-ACL readiness checklist for Ananya Nair', description: 'Coordinate physiotherapy clearance notes ahead of rescheduled session.', assigned_to: coach.id, department_id: deptBySlug.fitness, priority: 'medium', status: 'in_progress', due_date: isoDate(2), created_by: superAdmin.id },
      { task_code: 'TSK-1006', title: 'Complete baseline VO2 calibration log for Vikram Joshi', description: 'Document interval heart-rate recovery metrics.', assigned_to: coach.id, department_id: deptBySlug.fitness, priority: 'low', status: 'completed', due_date: isoDate(0), created_by: coach.id },
      { task_code: 'TSK-1007', title: 'Finalize low-FODMAP Phase 2 meal swaps for Nisha Kapoor', description: 'Update grocery list with probiotic-friendly snacks.', assigned_to: nutri.id, department_id: deptBySlug.nutrition, priority: 'high', status: 'pending', due_date: isoDate(0), created_by: opsAdmin?.id ?? superAdmin.id },
      { task_code: 'TSK-1008', title: 'Review hydration & glycemic logs for Kavya Sharma', description: 'Assess 2-week meal timing response before consultation.', assigned_to: nutri.id, department_id: deptBySlug.nutrition, priority: 'medium', status: 'in_progress', due_date: isoDate(1), created_by: nutri.id },
      { task_code: 'TSK-1009', title: 'Confirm tomorrow morning session room & studio readiness', description: 'Ensure resistance bands and rehab mats are sanitized for 09:00 block.', assigned_to: staff?.id ?? superAdmin.id, department_id: deptBySlug.operations, priority: 'urgent', status: 'pending', due_date: isoDate(0), created_by: opsAdmin?.id ?? superAdmin.id },
      { task_code: 'TSK-1010', title: 'Update emergency contact sheets for new active clients', description: 'Verify phone numbers for CL-1005 and CL-1006 intake records.', assigned_to: staff?.id ?? superAdmin.id, department_id: deptBySlug.operations, priority: 'medium', status: 'in_progress', due_date: isoDate(1), created_by: opsAdmin?.id ?? superAdmin.id },
      { task_code: 'TSK-1011', title: 'Send welcome orientation guide to holistic wellness cohort', description: 'Deliver digital onboarding pack and studio schedule.', assigned_to: staff?.id ?? superAdmin.id, department_id: deptBySlug.operations, priority: 'low', status: 'completed', due_date: isoDate(-1), created_by: staff?.id ?? superAdmin.id },
      { task_code: 'TSK-1012', title: 'Complete Coach orientation checklist (Read-Only)', description: 'Awaiting Super Admin approval and 100% profile verification.', assigned_to: pendingCoachUser.id, department_id: deptBySlug.fitness, priority: 'medium', status: 'pending', due_date: isoDate(0), created_by: superAdmin.id },
      { task_code: 'TSK-1013', title: 'Upload RD certifications & working hours to reach 100%', description: 'Approved Nutritionist onboarding task to unlock operational editing.', assigned_to: incompleteNutriUser.id, department_id: deptBySlug.nutrition, priority: 'high', status: 'pending', due_date: isoDate(0), created_by: superAdmin.id },
    ],
    { onConflict: 'task_code' }
  );

  // 6. Notifications for every role
  const { count: existingNotifCount } = await admin
    .from('notifications')
    .select('id', { count: 'exact', head: true });

  if ((existingNotifCount ?? 0) === 0) {
    const notifRows = [
      { user_id: superAdmin.id, title: 'Pending Onboarding Request', body: 'Kiran Das (kiran.das@hbplus.fit) requested Coach workspace access.', category: 'approval', is_read: false },
      { user_id: superAdmin.id, title: 'Profile 55% Complete', body: 'Sneha Menon completed personal details; specialist credentials remaining.', category: 'onboarding', is_read: false },
      { user_id: superAdmin.id, title: 'Weekly Operations Ready', body: '6 clients and 11 wellness sessions synced in PostgreSQL.', category: 'system', is_read: true },
      opsAdmin && { user_id: opsAdmin.id, title: 'Access Queue Requires Review', body: '1 new Coach applicant is waiting in Access & Team Management.', category: 'approval', is_read: false },
      opsAdmin && { user_id: opsAdmin.id, title: 'High-Priority Task Due', body: 'Audit Q4 specialist workload & client assignment balance is in progress.', category: 'tasks', is_read: false },
      { user_id: coach.id, title: 'Today Rehabilitation Session', body: 'Aarav Mehta rehabilitation session scheduled at 10:00-11:00.', category: 'sessions', is_read: false },
      { user_id: coach.id, title: 'Follow-up Due Today', body: 'Check shoulder range & post-rehab soreness with Aarav Mehta.', category: 'follow_ups', is_read: false },
      { user_id: coach.id, title: 'New Client Assigned', body: 'Vikram Joshi has been assigned to your Athletic Conditioning roster.', category: 'clients', is_read: true },
      { user_id: nutri.id, title: 'Consultation Today at 11:30', body: 'Kavya Sharma macro adherence consultation scheduled today.', category: 'sessions', is_read: false },
      { user_id: nutri.id, title: 'Phase 2 Meal Plan Task', body: 'Finalize low-FODMAP Phase 2 meal swaps for Nisha Kapoor.', category: 'tasks', is_read: false },
      { user_id: nutri.id, title: 'Consultation Record Logged', body: 'Cleared Nisha Kapoor for Phase 2 gut reintroduction.', category: 'nutrition', is_read: true },
      staff && { user_id: staff.id, title: 'Urgent Studio Readiness Task', body: 'Confirm resistance bands and rehab mats for tomorrow morning block.', category: 'tasks', is_read: false },
      staff && { user_id: staff.id, title: 'Follow-up Scheduled', body: 'Send rescheduled mental wellness invite to Rohan Verma.', category: 'follow_ups', is_read: false },
      { user_id: pendingCoachUser.id, title: 'Read-Only Preview Active', body: 'Your Coach access request is pending Super Admin review.', category: 'onboarding', is_read: false },
      { user_id: incompleteNutriUser.id, title: 'Account Approved — Complete Profile', body: 'Your Nutritionist account is approved. Finish remaining 45% profile fields.', category: 'onboarding', is_read: false },
    ].filter(Boolean);
    await admin.from('notifications').insert(notifRows);
  }

  // 7. Fitness Progress, Nutrition Plans, Consultations, Follow-ups, Invitations
  const { count: fpCount } = await admin.from('fitness_progress').select('id', { count: 'exact', head: true });
  if ((fpCount ?? 0) === 0) {
    await admin.from('fitness_progress').insert([
      { client_id: clientByCode['CL-1001'], coach_profile_id: coach.id, recorded_date: isoDate(-2), milestone: 'Week 3 Upper-Body Stability & Posture Baseline', workout_completed: true, observations: 'Maintained neutral spine through 3x10 goblet squats and scapular wall slides.', metrics_json: { rpe: 7, squat_kg: 75 } },
      { client_id: clientByCode['CL-1006'], coach_profile_id: coach.id, recorded_date: isoDate(0), milestone: 'Threshold Running & VO2 Calibration Block', workout_completed: true, observations: 'Heart-rate recovery dropped 28 bpm within 60 seconds post-interval.', metrics_json: { rpe: 8, hr_recovery_bpm: 28 } },
      { client_id: clientByCode['CL-1005'], coach_profile_id: coach.id, recorded_date: isoDate(0), milestone: 'Core Endurance Circuit (Phase 1 Check-in)', workout_completed: false, observations: 'Scheduled form check for side-plank endurance and hip hinge control.', metrics_json: { rpe: 6 } },
      { client_id: clientByCode['CL-1003'], coach_profile_id: coach.id, recorded_date: isoDate(-1), milestone: 'Restorative Spinal Mobility Sequence', workout_completed: true, observations: 'Reported noticeable reduction in lower-back morning stiffness.', metrics_json: { mobility_score: 8.5 } },
    ]);
  }

  const { count: npCount } = await admin.from('nutrition_plans').select('id', { count: 'exact', head: true });
  if ((npCount ?? 0) === 0) {
    await admin.from('nutrition_plans').insert([
      { client_id: clientByCode['CL-1002'], nutritionist_profile_id: nutri.id, title: 'Gut Health Low-FODMAP Phase 2 Protocol', daily_calories: 1750, macros_summary: 'P: 105g | C: 185g | F: 60g', milestones: 'Reintroduce fermented foods & track bloating score < 2/10', status: 'active', notes: 'Pair soluble fiber intake with 2.8L daily electrolyte hydration.' },
      { client_id: clientByCode['CL-1005'], nutritionist_profile_id: nutri.id, title: 'Metabolic Balance & Glycemic Control Plan', daily_calories: 1850, macros_summary: 'P: 120g | C: 170g | F: 65g', milestones: 'Achieve steady post-prandial energy and 4h meal spacing', status: 'active', notes: 'Prioritize 30g protein within 45 minutes of morning conditioning.' },
      { client_id: clientByCode['CL-1006'], nutritionist_profile_id: nutri.id, title: 'Endurance Carb Periodization Draft', daily_calories: 2650, macros_summary: 'P: 155g | C: 340g | F: 72g', milestones: 'Race-week glycogen load & post-run recovery shake timing', status: 'draft', notes: 'Pending final weekly mileage update from Coach Kabir.' },
      { client_id: clientByCode['CL-1003'], nutritionist_profile_id: nutri.id, title: 'Anti-Inflammatory Stress Recovery Menu', daily_calories: 2100, macros_summary: 'P: 115g | C: 225g | F: 75g', milestones: 'Completed 4-week magnesium & omega-3 baseline targets', status: 'completed', notes: 'Transitioning to maintenance check-ins next month.' },
    ]);
  }

  const { count: fuCount } = await admin.from('follow_ups').select('id', { count: 'exact', head: true });
  if ((fuCount ?? 0) === 0) {
    await admin.from('follow_ups').insert([
      { client_id: clientByCode['CL-1001'], assigned_to: coach.id, due_date: isoDate(0), status: 'pending', notes: '48-hour post-rehab soreness & shoulder range check-in.', created_by: superAdmin.id },
      { client_id: clientByCode['CL-1004'], assigned_to: coach.id, due_date: isoDate(1), status: 'pending', notes: 'Confirm knee swelling resolved before Friday rehabilitation session.', created_by: opsAdmin?.id ?? superAdmin.id },
      { client_id: clientByCode['CL-1002'], assigned_to: nutri.id, due_date: isoDate(0), status: 'pending', notes: 'Verify fermented food tolerance during Phase 2 gut protocol.', created_by: superAdmin.id },
      { client_id: clientByCode['CL-1005'], assigned_to: nutri.id, due_date: isoDate(-1), status: 'completed', notes: 'Confirmed morning protein timing target met 6/7 days.', created_by: nutri.id },
      { client_id: clientByCode['CL-1003'], assigned_to: staff?.id ?? superAdmin.id, due_date: isoDate(1), status: 'pending', notes: 'Send rescheduled mental wellness invite and calendar link.', created_by: opsAdmin?.id ?? superAdmin.id },
      { client_id: clientByCode['CL-1006'], assigned_to: opsAdmin?.id ?? superAdmin.id, due_date: isoDate(2), status: 'pending', notes: 'Collect race-day pacing target for integrated conditioning plan.', created_by: superAdmin.id },
    ]);
  }

  if (roleBySlug.coach && roleBySlug.nutritionist) {
    await admin.from('access_invitations').upsert(
      [
        { email: 'priya.verma@hbplus.fit', full_name: 'Priya Verma', department_id: deptBySlug.fitness ?? null, role_id: roleBySlug.coach, status: 'pending', invited_by: superAdmin.id },
        { email: 'dev.kapoor@hbplus.fit', full_name: 'Dev Kapoor', department_id: deptBySlug.nutrition ?? null, role_id: roleBySlug.nutritionist, status: 'pending', invited_by: opsAdmin?.id ?? superAdmin.id },
      ],
      { onConflict: 'email' }
    );
  }

  console.log('HB+ Pulse demo dataset seeded cleanly across all modules and roles.');
}

run().catch((err) => {
  console.error('Seed failed:', err.message ?? err);
  process.exit(1);
});

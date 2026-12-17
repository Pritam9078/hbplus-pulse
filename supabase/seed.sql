-- HB+ Pulse: Seed Data (Roles, Permissions, Role-Permission Matrix, Departments, Sample Operations)
-- Note: Uses fictional sample operational records (clients, departments, sessions, tasks).
-- No real HB+ employee/customer data is included.

insert into public.organization_settings (org_name, allowed_domain, require_admin_approval)
select 'HB+ Wellness Operations', 'hbplus.fit', true
where not exists (select 1 from public.organization_settings);

-- 1. Departments
insert into public.departments (name, slug, description) values
  ('Administration', 'administration', 'Executive operations, access control, and compliance'),
  ('Fitness', 'fitness', 'Strength, conditioning, yoga, and rehabilitation coaching'),
  ('Nutrition', 'nutrition', 'Clinical nutrition, meal planning, and gut health'),
  ('Wellness', 'wellness', 'Mental wellness and holistic recovery programs'),
  ('Operations', 'operations', 'Client coordination, scheduling, and support')
on conflict (slug) do nothing;

-- 2. Roles
insert into public.roles (slug, name, description, is_system, is_protected) values
  ('super_admin', 'Super Admin', 'Full system administration, role governance, security, and audit oversight', true, true),
  ('admin', 'Admin', 'Operational administration across clients, specialists, sessions, tasks, and reports', true, true),
  ('coach', 'Coach', 'Fitness coaching workspace: assigned clients, sessions, fitness progress, and follow-ups', true, false),
  ('nutritionist', 'Nutritionist', 'Nutrition workspace: assigned clients, consultations, plans, and follow-ups', true, false),
  ('staff', 'Staff', 'General operational staff: assigned tasks, coordination, and permitted directories', true, false)
on conflict (slug) do nothing;

-- 3. Permissions
insert into public.permissions (key, module, label, description) values
  ('dashboard.read', 'dashboard', 'View Dashboard', 'Access the unified HB+ Pulse operational dashboard'),
  ('clients.read', 'clients', 'View Clients', 'View client directory and profiles'),
  ('clients.create', 'clients', 'Create Clients', 'Create new client records'),
  ('clients.update', 'clients', 'Update Clients', 'Edit client details and specialist assignments'),
  ('clients.delete', 'clients', 'Delete Clients', 'Archive or remove client records'),
  ('coaches.read', 'coaches', 'View Coaches', 'View coach directory and availability'),
  ('coaches.manage', 'coaches', 'Manage Coaches', 'Create, update, and manage coach profiles'),
  ('nutritionists.read', 'nutritionists', 'View Nutritionists', 'View nutritionist directory and availability'),
  ('nutritionists.manage', 'nutritionists', 'Manage Nutritionists', 'Create, update, and manage nutritionist profiles'),
  ('sessions.read', 'sessions', 'View Sessions', 'View wellness sessions and schedule calendar'),
  ('sessions.create', 'sessions', 'Create Sessions', 'Schedule new wellness sessions'),
  ('sessions.update', 'sessions', 'Update Sessions', 'Update session status, attendance, and notes'),
  ('sessions.delete', 'sessions', 'Cancel/Delete Sessions', 'Remove or cancel scheduled sessions'),
  ('fitness_progress.read', 'fitness', 'View Fitness Progress', 'View client workout milestones and fitness logs'),
  ('fitness_progress.manage', 'fitness', 'Manage Fitness Progress', 'Record workout progress and coaching notes'),
  ('nutrition_plans.read', 'nutrition', 'View Nutrition Plans', 'View client meal plans and consultations'),
  ('nutrition_plans.manage', 'nutrition', 'Manage Nutrition Plans', 'Create and update nutrition plans and consultations'),
  ('tasks.read', 'tasks', 'View Tasks', 'View operational tasks'),
  ('tasks.create', 'tasks', 'Create Tasks', 'Create new operational tasks'),
  ('tasks.update', 'tasks', 'Update Tasks', 'Update task status and add comments'),
  ('tasks.assign', 'tasks', 'Assign Tasks', 'Assign tasks across team members and departments'),
  ('follow_ups.read', 'follow_ups', 'View Follow-ups', 'View scheduled client follow-ups'),
  ('follow_ups.manage', 'follow_ups', 'Manage Follow-ups', 'Create and complete client follow-ups'),
  ('users.read', 'team', 'View Team Members', 'View team directory and user profiles'),
  ('users.invite', 'team', 'Invite Members', 'Send @hbplus.fit team access invitations'),
  ('users.approve', 'team', 'Approve Access Requests', 'Approve or reject pending @hbplus.fit accounts'),
  ('users.update', 'team', 'Update Team Users', 'Assign roles and update user departments'),
  ('users.suspend', 'team', 'Suspend/Deactivate Users', 'Suspend or deactivate user accounts'),
  ('roles.read', 'roles', 'View Roles', 'View system and custom roles'),
  ('roles.create', 'roles', 'Create Custom Roles', 'Create new configurable RBAC roles'),
  ('roles.update', 'roles', 'Update Custom Roles', 'Modify non-protected role definitions'),
  ('permissions.manage', 'roles', 'Configure Permissions', 'Modify role-permission matrix assignments'),
  ('reports.read', 'reports', 'View Reports & Analytics', 'View operational analytics and charts'),
  ('reports.export', 'reports', 'Export Reports', 'Export CSV operational reports'),
  ('audit.read', 'audit', 'View Audit Logs', 'Review immutable security and operational audit logs'),
  ('settings.manage', 'settings', 'Manage System Settings', 'Configure organization settings and departments')
on conflict (key) do nothing;

-- 4. Default Role-Permission Matrix
-- Super Admin -> ALL permissions
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.slug = 'super_admin'
on conflict do nothing;

-- Admin -> Operational administration (excludes protected super-admin-only roles.create/permissions.manage by default, configurable)
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard.read',
  'clients.read', 'clients.create', 'clients.update',
  'coaches.read', 'coaches.manage',
  'nutritionists.read', 'nutritionists.manage',
  'sessions.read', 'sessions.create', 'sessions.update', 'sessions.delete',
  'tasks.read', 'tasks.create', 'tasks.update', 'tasks.assign',
  'follow_ups.read', 'follow_ups.manage',
  'users.read', 'users.invite', 'users.approve', 'users.update', 'users.suspend',
  'roles.read',
  'reports.read', 'reports.export',
  'audit.read'
)
where r.slug = 'admin'
on conflict do nothing;

-- Coach -> Fitness workspace
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard.read',
  'clients.read',
  'coaches.read',
  'sessions.read', 'sessions.update',
  'fitness_progress.read', 'fitness_progress.manage',
  'tasks.read', 'tasks.update',
  'follow_ups.read', 'follow_ups.manage',
  'reports.read'
)
where r.slug = 'coach'
on conflict do nothing;

-- Nutritionist -> Nutrition workspace
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard.read',
  'clients.read',
  'nutritionists.read',
  'sessions.read', 'sessions.update',
  'nutrition_plans.read', 'nutrition_plans.manage',
  'tasks.read', 'tasks.update',
  'follow_ups.read', 'follow_ups.manage',
  'reports.read'
)
where r.slug = 'nutritionist'
on conflict do nothing;

-- Staff -> Operational coordination workspace
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in (
  'dashboard.read',
  'clients.read',
  'sessions.read',
  'tasks.read', 'tasks.create', 'tasks.update',
  'follow_ups.read'
)
where r.slug = 'staff'
on conflict do nothing;

-- 5. Sample Wellness Clients (fictional demo records)
insert into public.clients (client_code, full_name, email, contact_number, wellness_category, status, notes) values
  ('CL-1001', 'Aarav Mehta', 'aarav.mehta@example.com', '+91-98765-43001', 'Fitness & Mobility', 'active', 'Morning strength conditioning and posture rehabilitation track.'),
  ('CL-1002', 'Nisha Kapoor', 'nisha.kapoor@example.com', '+91-98765-43002', 'Clinical Nutrition', 'active', 'Gut health reset and metabolic nutrition protocol.'),
  ('CL-1003', 'Rohan Verma', 'rohan.verma@example.com', '+91-98765-43003', 'Holistic Wellness', 'active', 'Combined physiotherapy, yoga, and stress recovery program.'),
  ('CL-1004', 'Ananya Nair', 'ananya.nair@example.com', '+91-98765-43004', 'Rehabilitation', 'paused', 'Post-ACL knee recovery program resuming next week.'),
  ('CL-1005', 'Kavya Sharma', 'kavya.sharma@example.com', '+91-98765-43005', 'Metabolic Balance', 'active', 'Low-glycemic nutrition paired with endurance conditioning.'),
  ('CL-1006', 'Vikram Joshi', 'vikram.joshi@example.com', '+91-98765-43006', 'Athletic Conditioning', 'active', 'Half-marathon strength block and recovery carb periodization.')
on conflict (client_code) do nothing;

-- 6. Role-Scoped Operational Demo Records (idempotent when role accounts exist)
do $$
declare
  v_super_admin uuid;
  v_ops_admin uuid;
  v_coach uuid;
  v_nutri uuid;
  v_staff uuid;
  v_c1 uuid;
  v_c2 uuid;
  v_c3 uuid;
  v_c4 uuid;
  v_c5 uuid;
  v_c6 uuid;
  v_dept_ops uuid;
  v_dept_fit uuid;
  v_dept_nutri uuid;
  v_role_coach uuid;
  v_role_nutri uuid;
  v_s_nisha uuid;
  v_s_kavya uuid;
  v_t_coach uuid;
begin
  select id into v_super_admin from public.profiles where lower(email) = 'admin@hbplus.fit' limit 1;
  select id into v_ops_admin from public.profiles where lower(email) = 'ops.admin@hbplus.fit' limit 1;
  select id into v_coach from public.profiles where lower(email) = 'coach@hbplus.fit' limit 1;
  select id into v_nutri from public.profiles where lower(email) = 'nutrition@hbplus.fit' limit 1;
  select id into v_staff from public.profiles where lower(email) = 'staff@hbplus.fit' limit 1;

  select id into v_c1 from public.clients where client_code = 'CL-1001' limit 1;
  select id into v_c2 from public.clients where client_code = 'CL-1002' limit 1;
  select id into v_c3 from public.clients where client_code = 'CL-1003' limit 1;
  select id into v_c4 from public.clients where client_code = 'CL-1004' limit 1;
  select id into v_c5 from public.clients where client_code = 'CL-1005' limit 1;
  select id into v_c6 from public.clients where client_code = 'CL-1006' limit 1;

  select id into v_dept_ops from public.departments where slug = 'operations' limit 1;
  select id into v_dept_fit from public.departments where slug = 'fitness' limit 1;
  select id into v_dept_nutri from public.departments where slug = 'nutrition' limit 1;
  select id into v_role_coach from public.roles where slug = 'coach' limit 1;
  select id into v_role_nutri from public.roles where slug = 'nutritionist' limit 1;

  if v_coach is not null and v_nutri is not null then
    insert into public.client_assignments (client_id, coach_profile_id, nutritionist_profile_id, assigned_by, is_active) values
      (v_c1, v_coach, null, v_super_admin, true),
      (v_c2, null, v_nutri, v_super_admin, true),
      (v_c3, v_coach, v_nutri, v_super_admin, true),
      (v_c4, v_coach, null, v_super_admin, true),
      (v_c5, v_coach, v_nutri, v_super_admin, true),
      (v_c6, v_coach, v_nutri, v_super_admin, true)
    on conflict (client_id) do update
      set coach_profile_id = excluded.coach_profile_id,
          nutritionist_profile_id = excluded.nutritionist_profile_id;

    insert into public.sessions (session_code, client_id, specialist_profile_id, category, session_date, start_time, end_time, status, attendance_status, notes, created_by) values
      ('SES-2001', v_c1, v_coach, 'fitness', current_date - 2, '07:30', '08:30', 'completed', 'attended', 'Baseline squat mechanics and thoracic mobility assessment.', v_super_admin),
      ('SES-2002', v_c3, v_coach, 'yoga', current_date - 1, '08:00', '09:00', 'completed', 'attended', 'Restorative breathwork and spinal decompression sequence.', v_super_admin),
      ('SES-2003', v_c6, v_coach, 'fitness', current_date, '07:30', '08:30', 'completed', 'attended', 'VO2 threshold interval conditioning completed cleanly.', v_super_admin),
      ('SES-2004', v_c1, v_coach, 'rehabilitation', current_date, '10:00', '11:00', 'scheduled', 'pending', 'Scapular stability and rotator cuff progression.', v_super_admin),
      ('SES-2005', v_c5, v_coach, 'fitness', current_date + 1, '09:00', '10:00', 'scheduled', 'pending', 'Low-impact metabolic strength circuit.', v_super_admin),
      ('SES-2006', v_c4, v_coach, 'rehabilitation', current_date + 2, '11:00', '12:00', 'rescheduled', 'pending', 'Post-ACL knee extension and balance progression.', v_super_admin),
      ('SES-2007', v_c2, v_nutri, 'nutrition', current_date - 2, '10:00', '11:00', 'completed', 'attended', 'Elimination phase gut-health review and hydration markers.', v_super_admin),
      ('SES-2008', v_c3, v_nutri, 'mental_wellness', current_date - 1, '15:00', '16:00', 'cancelled', 'no_show', 'Rescheduled per client travel itinerary.', v_super_admin),
      ('SES-2009', v_c5, v_nutri, 'nutrition', current_date, '11:30', '12:30', 'scheduled', 'pending', 'Macro adherence and glycemic response consultation.', v_super_admin),
      ('SES-2010', v_c2, v_nutri, 'nutrition', current_date + 1, '14:00', '15:00', 'scheduled', 'pending', 'Probiotic reintroduction and micronutrient protocol.', v_super_admin),
      ('SES-2011', v_c6, v_nutri, 'nutrition', current_date + 2, '16:00', '17:00', 'scheduled', 'pending', 'Race-week carbohydrate periodization plan.', v_super_admin)
    on conflict (session_code) do nothing;

    insert into public.fitness_progress (client_id, coach_profile_id, recorded_date, milestone, workout_completed, observations, metrics_json)
    select v_c1, v_coach, current_date - 2, 'Week 3 Upper-Body Stability & Posture Baseline', true, 'Maintained neutral spine through 3x10 goblet squats and scapular wall slides.', '{"rpe": 7, "squat_kg": 75}'::jsonb
    where not exists (select 1 from public.fitness_progress where client_id = v_c1 and milestone = 'Week 3 Upper-Body Stability & Posture Baseline');

    insert into public.fitness_progress (client_id, coach_profile_id, recorded_date, milestone, workout_completed, observations, metrics_json)
    select v_c6, v_coach, current_date, 'Threshold Running & VO2 Calibration Block', true, 'Heart-rate recovery dropped 28 bpm within 60 seconds post-interval.', '{"rpe": 8, "hr_recovery_bpm": 28}'::jsonb
    where not exists (select 1 from public.fitness_progress where client_id = v_c6 and milestone = 'Threshold Running & VO2 Calibration Block');

    insert into public.fitness_progress (client_id, coach_profile_id, recorded_date, milestone, workout_completed, observations, metrics_json)
    select v_c5, v_coach, current_date, 'Core Endurance Circuit (Phase 1 Check-in)', false, 'Scheduled form check for side-plank endurance and hip hinge control.', '{"rpe": 6}'::jsonb
    where not exists (select 1 from public.fitness_progress where client_id = v_c5 and milestone = 'Core Endurance Circuit (Phase 1 Check-in)');

    insert into public.fitness_progress (client_id, coach_profile_id, recorded_date, milestone, workout_completed, observations, metrics_json)
    select v_c3, v_coach, current_date - 1, 'Restorative Spinal Mobility Sequence', true, 'Reported noticeable reduction in lower-back morning stiffness.', '{"mobility_score": 8.5}'::jsonb
    where not exists (select 1 from public.fitness_progress where client_id = v_c3 and milestone = 'Restorative Spinal Mobility Sequence');

    insert into public.nutrition_plans (client_id, nutritionist_profile_id, title, daily_calories, macros_summary, milestones, status, notes)
    select v_c2, v_nutri, 'Gut Health Low-FODMAP Phase 2 Protocol', 1750, 'P: 105g | C: 185g | F: 60g', 'Reintroduce fermented foods & track bloating score < 2/10', 'active', 'Pair soluble fiber intake with 2.8L daily electrolyte hydration.'
    where not exists (select 1 from public.nutrition_plans where client_id = v_c2 and title = 'Gut Health Low-FODMAP Phase 2 Protocol');

    insert into public.nutrition_plans (client_id, nutritionist_profile_id, title, daily_calories, macros_summary, milestones, status, notes)
    select v_c5, v_nutri, 'Metabolic Balance & Glycemic Control Plan', 1850, 'P: 120g | C: 170g | F: 65g', 'Achieve steady post-prandial energy and 4h meal spacing', 'active', 'Prioritize 30g protein within 45 minutes of morning conditioning.'
    where not exists (select 1 from public.nutrition_plans where client_id = v_c5 and title = 'Metabolic Balance & Glycemic Control Plan');

    insert into public.nutrition_plans (client_id, nutritionist_profile_id, title, daily_calories, macros_summary, milestones, status, notes)
    select v_c6, v_nutri, 'Endurance Carb Periodization Draft', 2650, 'P: 155g | C: 340g | F: 72g', 'Race-week glycogen load & post-run recovery shake timing', 'draft', 'Pending final weekly mileage update from Coach Kabir.'
    where not exists (select 1 from public.nutrition_plans where client_id = v_c6 and title = 'Endurance Carb Periodization Draft');

    insert into public.nutrition_plans (client_id, nutritionist_profile_id, title, daily_calories, macros_summary, milestones, status, notes)
    select v_c3, v_nutri, 'Anti-Inflammatory Stress Recovery Menu', 2100, 'P: 115g | C: 225g | F: 75g', 'Completed 4-week magnesium & omega-3 baseline targets', 'completed', 'Transitioning to maintenance check-ins next month.'
    where not exists (select 1 from public.nutrition_plans where client_id = v_c3 and title = 'Anti-Inflammatory Stress Recovery Menu');

    select id into v_s_nisha from public.sessions where session_code = 'SES-2007' limit 1;
    select id into v_s_kavya from public.sessions where session_code = 'SES-2009' limit 1;

    insert into public.consultation_records (client_id, nutritionist_profile_id, session_id, consultation_date, outcome, observations)
    select v_c2, v_nutri, v_s_nisha, current_date - 2, 'Cleared for Phase 2 Reintroduction', 'Digestive comfort score improved from 4/10 to 8/10 over 14 days.'
    where not exists (select 1 from public.consultation_records where client_id = v_c2 and outcome = 'Cleared for Phase 2 Reintroduction');

    insert into public.consultation_records (client_id, nutritionist_profile_id, session_id, consultation_date, outcome, observations)
    select v_c5, v_nutri, v_s_kavya, current_date, 'Macro Targets Maintained', 'High weekday compliance; adjusting evening recovery snack timing.'
    where not exists (select 1 from public.consultation_records where client_id = v_c5 and outcome = 'Macro Targets Maintained');
  end if;

  insert into public.tasks (task_code, title, description, assigned_to, department_id, priority, status, due_date, created_by) values
    ('TSK-1002', 'Audit Q4 specialist workload & client assignment balance', 'Review coach and nutritionist active caseload distribution.', v_ops_admin, v_dept_ops, 'high', 'in_progress', current_date + 1, v_super_admin),
    ('TSK-1003', 'Verify pending onboarding requests in Access & Team', 'Coordinate credential verification for new @hbplus.fit applicants.', v_ops_admin, v_dept_ops, 'medium', 'pending', current_date + 2, v_super_admin),
    ('TSK-1004', 'Upload Week 4 mobility drill progression for Aarav Mehta', 'Attach shoulder external rotation and thoracic drill notes.', v_coach, v_dept_fit, 'high', 'pending', current_date, v_ops_admin),
    ('TSK-1005', 'Prepare post-ACL readiness checklist for Ananya Nair', 'Coordinate physiotherapy clearance notes ahead of rescheduled session.', v_coach, v_dept_fit, 'medium', 'in_progress', current_date + 2, v_super_admin),
    ('TSK-1006', 'Complete baseline VO2 calibration log for Vikram Joshi', 'Document interval heart-rate recovery metrics.', v_coach, v_dept_fit, 'low', 'completed', current_date, v_coach),
    ('TSK-1007', 'Finalize low-FODMAP Phase 2 meal swaps for Nisha Kapoor', 'Update grocery list with probiotic-friendly snacks.', v_nutri, v_dept_nutri, 'high', 'pending', current_date, v_ops_admin),
    ('TSK-1008', 'Review hydration & glycemic logs for Kavya Sharma', 'Assess 2-week meal timing response before consultation.', v_nutri, v_dept_nutri, 'medium', 'in_progress', current_date + 1, v_nutri),
    ('TSK-1009', 'Confirm tomorrow morning session room & studio readiness', 'Ensure resistance bands and rehab mats are sanitized for 09:00 block.', v_staff, v_dept_ops, 'urgent', 'pending', current_date, v_ops_admin),
    ('TSK-1010', 'Update emergency contact sheets for new active clients', 'Verify phone numbers for CL-1005 and CL-1006 intake records.', v_staff, v_dept_ops, 'medium', 'in_progress', current_date + 1, v_ops_admin),
    ('TSK-1011', 'Send welcome orientation guide to holistic wellness cohort', 'Deliver digital onboarding pack and studio schedule.', v_staff, v_dept_ops, 'low', 'completed', current_date - 1, v_staff)
  on conflict (task_code) do nothing;

  select id into v_t_coach from public.tasks where task_code = 'TSK-1004' limit 1;
  if v_t_coach is not null and v_coach is not null then
    insert into public.task_comments (task_id, author_id, body)
    select v_t_coach, v_coach, 'Mobility progression video notes drafted; uploading right after morning block.'
    where not exists (select 1 from public.task_comments where task_id = v_t_coach and author_id = v_coach);
  end if;

  if v_coach is not null and v_nutri is not null and v_staff is not null then
    insert into public.follow_ups (client_id, assigned_to, due_date, status, notes, created_by)
    select v_c1, v_coach, current_date, 'pending', '48-hour post-rehab soreness & shoulder range check-in.', v_super_admin
    where not exists (select 1 from public.follow_ups where client_id = v_c1 and assigned_to = v_coach and notes = '48-hour post-rehab soreness & shoulder range check-in.');

    insert into public.follow_ups (client_id, assigned_to, due_date, status, notes, created_by)
    select v_c4, v_coach, current_date + 1, 'pending', 'Confirm knee swelling resolved before Friday rehabilitation session.', v_ops_admin
    where not exists (select 1 from public.follow_ups where client_id = v_c4 and assigned_to = v_coach and notes = 'Confirm knee swelling resolved before Friday rehabilitation session.');

    insert into public.follow_ups (client_id, assigned_to, due_date, status, notes, created_by)
    select v_c2, v_nutri, current_date, 'pending', 'Verify fermented food tolerance during Phase 2 gut protocol.', v_super_admin
    where not exists (select 1 from public.follow_ups where client_id = v_c2 and assigned_to = v_nutri and notes = 'Verify fermented food tolerance during Phase 2 gut protocol.');

    insert into public.follow_ups (client_id, assigned_to, due_date, status, notes, created_by)
    select v_c5, v_nutri, current_date - 1, 'completed', 'Confirmed morning protein timing target met 6/7 days.', v_nutri
    where not exists (select 1 from public.follow_ups where client_id = v_c5 and assigned_to = v_nutri and notes = 'Confirmed morning protein timing target met 6/7 days.');

    insert into public.follow_ups (client_id, assigned_to, due_date, status, notes, created_by)
    select v_c3, v_staff, current_date + 1, 'pending', 'Send rescheduled mental wellness Zoom link and calendar invite.', v_ops_admin
    where not exists (select 1 from public.follow_ups where client_id = v_c3 and assigned_to = v_staff and notes = 'Send rescheduled mental wellness Zoom link and calendar invite.');

    insert into public.follow_ups (client_id, assigned_to, due_date, status, notes, created_by)
    select v_c6, coalesce(v_ops_admin, v_staff), current_date + 2, 'pending', 'Collect race-day pacing target for integrated nutrition/conditioning plan.', v_super_admin
    where not exists (select 1 from public.follow_ups where client_id = v_c6 and notes = 'Collect race-day pacing target for integrated nutrition/conditioning plan.');
  end if;

  if v_role_coach is not null and v_role_nutri is not null then
    insert into public.access_invitations (email, full_name, department_id, role_id, status, invited_by) values
      ('priya.verma@hbplus.fit', 'Priya Verma', v_dept_fit, v_role_coach, 'pending', v_super_admin),
      ('dev.kapoor@hbplus.fit', 'Dev Kapoor', v_dept_nutri, v_role_nutri, 'pending', v_ops_admin)
    on conflict (email) do nothing;
  end if;
end $$;

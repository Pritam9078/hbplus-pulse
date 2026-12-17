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
  ('CL-1004', 'Ananya Nair', 'ananya.nair@example.com', '+91-98765-43004', 'Rehabilitation', 'paused', 'Post-ACL knee recovery program resuming next week.')
on conflict (client_code) do nothing;

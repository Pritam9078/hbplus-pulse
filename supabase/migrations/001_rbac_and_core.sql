-- HB+ Pulse: Migration 001 - Core Schema, RBAC, and Wellness Operations Tables
-- Run in Supabase SQL Editor or via Supabase CLI (`supabase db push`)

create extension if not exists "pgcrypto";

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Organization Settings
create table if not exists public.organization_settings (
  id uuid primary key default gen_random_uuid(),
  org_name text not null default 'HB+ Wellness Operations',
  allowed_domain text not null default 'hbplus.fit',
  require_admin_approval boolean not null default true,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_organization_settings_updated_at
  before update on public.organization_settings
  for each row execute function public.set_updated_at();

-- 2. Departments
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_departments_updated_at
  before update on public.departments
  for each row execute function public.set_updated_at();

-- 3. Profiles (linked 1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  avatar_url text,
  department_id uuid references public.departments(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'active', 'suspended', 'deactivated')),
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_email on public.profiles(lower(email));
create index if not exists idx_profiles_status on public.profiles(status);
create index if not exists idx_profiles_department on public.profiles(department_id);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 4. RBAC Tables: Roles, Permissions, Role-Permissions, User-Roles
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  description text,
  is_system boolean not null default false,
  is_protected boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_roles_updated_at
  before update on public.roles
  for each row execute function public.set_updated_at();

create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  module text not null,
  label text not null,
  description text,
  created_at timestamptz not null default now()
);

create index if not exists idx_permissions_module on public.permissions(module);

create table if not exists public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_id)
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, role_id)
);

create index if not exists idx_user_roles_user on public.user_roles(user_id);
create index if not exists idx_user_roles_role on public.user_roles(role_id);

-- 5. Access Invitations & Department Members
create table if not exists public.access_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text not null,
  department_id uuid references public.departments(id) on delete set null,
  role_id uuid not null references public.roles(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  invited_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_access_invitations_updated_at
  before update on public.access_invitations
  for each row execute function public.set_updated_at();

create table if not exists public.department_members (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (department_id, user_id)
);

-- 6. Wellness Operations: Clients, Coaches, Nutritionists, Assignments
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  client_code text not null unique,
  full_name text not null,
  email text,
  contact_number text,
  wellness_category text not null default 'Fitness',
  status text not null default 'active' check (status in ('active', 'inactive', 'paused')),
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_clients_status on public.clients(status);
create index if not exists idx_clients_category on public.clients(wellness_category);

create trigger trg_clients_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

create table if not exists public.coaches (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  specialist_code text not null unique,
  specialization text not null default 'Strength & Conditioning',
  availability text not null default 'Mon-Fri 08:00-17:00',
  status text not null default 'active' check (status in ('active', 'inactive', 'on_leave')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_coaches_updated_at
  before update on public.coaches
  for each row execute function public.set_updated_at();

create table if not exists public.nutritionists (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  specialist_code text not null unique,
  specialization text not null default 'Clinical & Sports Nutrition',
  availability text not null default 'Mon-Fri 09:00-18:00',
  status text not null default 'active' check (status in ('active', 'inactive', 'on_leave')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_nutritionists_updated_at
  before update on public.nutritionists
  for each row execute function public.set_updated_at();

create table if not exists public.client_assignments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  coach_profile_id uuid references public.profiles(id) on delete set null,
  nutritionist_profile_id uuid references public.profiles(id) on delete set null,
  assigned_by uuid references public.profiles(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (client_id)
);

create index if not exists idx_client_assignments_coach on public.client_assignments(coach_profile_id);
create index if not exists idx_client_assignments_nutri on public.client_assignments(nutritionist_profile_id);

create trigger trg_client_assignments_updated_at
  before update on public.client_assignments
  for each row execute function public.set_updated_at();

-- 7. Sessions (with overlap validation trigger)
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  session_code text not null unique,
  client_id uuid not null references public.clients(id) on delete cascade,
  specialist_profile_id uuid not null references public.profiles(id) on delete restrict,
  category text not null check (category in ('fitness', 'nutrition', 'yoga', 'rehabilitation', 'mental_wellness')),
  session_date date not null,
  start_time time not null,
  end_time time not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled', 'rescheduled')),
  attendance_status text default 'pending' check (attendance_status in ('pending', 'attended', 'no_show')),
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time)
);

create index if not exists idx_sessions_date on public.sessions(session_date);
create index if not exists idx_sessions_specialist on public.sessions(specialist_profile_id);
create index if not exists idx_sessions_client on public.sessions(client_id);

create trigger trg_sessions_updated_at
  before update on public.sessions
  for each row execute function public.set_updated_at();

create or replace function public.prevent_overlapping_sessions()
returns trigger
language plpgsql
as $$
begin
  if new.status in ('scheduled', 'rescheduled') then
    if exists (
      select 1
      from public.sessions s
      where s.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
        and s.specialist_profile_id = new.specialist_profile_id
        and s.session_date = new.session_date
        and s.status in ('scheduled', 'rescheduled')
        and (new.start_time, new.end_time) overlaps (s.start_time, s.end_time)
    ) then
      raise exception 'Specialist already has an overlapping session during this time slot.';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_sessions_no_overlap
  before insert or update on public.sessions
  for each row execute function public.prevent_overlapping_sessions();

-- 8. Sensitive Specialist Records: Fitness Progress, Nutrition Plans, Consultations
create table if not exists public.fitness_progress (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  coach_profile_id uuid not null references public.profiles(id) on delete restrict,
  recorded_date date not null default current_date,
  milestone text not null,
  workout_completed boolean not null default false,
  observations text,
  metrics_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_fitness_progress_updated_at
  before update on public.fitness_progress
  for each row execute function public.set_updated_at();

create table if not exists public.nutrition_plans (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  nutritionist_profile_id uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  daily_calories integer,
  macros_summary text,
  milestones text,
  status text not null default 'active' check (status in ('draft', 'active', 'completed', 'archived')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_nutrition_plans_updated_at
  before update on public.nutrition_plans
  for each row execute function public.set_updated_at();

create table if not exists public.consultation_records (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  nutritionist_profile_id uuid not null references public.profiles(id) on delete restrict,
  session_id uuid references public.sessions(id) on delete set null,
  consultation_date date not null default current_date,
  outcome text not null,
  observations text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_consultation_records_updated_at
  before update on public.consultation_records
  for each row execute function public.set_updated_at();

-- 9. Tasks, Task Comments, Follow-ups
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  task_code text not null unique,
  title text not null,
  description text,
  assigned_to uuid references public.profiles(id) on delete set null,
  department_id uuid references public.departments(id) on delete set null,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed', 'cancelled')),
  due_date date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tasks_assigned_to on public.tasks(assigned_to);
create index if not exists idx_tasks_status on public.tasks(status);

create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

create table if not exists public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  assigned_to uuid not null references public.profiles(id) on delete cascade,
  due_date date not null,
  status text not null default 'pending' check (status in ('pending', 'completed', 'cancelled')),
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_follow_ups_updated_at
  before update on public.follow_ups
  for each row execute function public.set_updated_at();

-- 10. Notifications & Immutable Audit Logs
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  category text not null default 'system',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_read on public.notifications(user_id, is_read);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_table text not null,
  target_id text,
  outcome text not null default 'success' check (outcome in ('success', 'denied', 'failure')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at on public.audit_logs(created_at desc);
create index if not exists idx_audit_logs_actor on public.audit_logs(actor_id);

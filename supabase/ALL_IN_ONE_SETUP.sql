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
-- HB+ Pulse: Migration 002 - Non-Recursive RBAC Helpers, Auth Triggers, and RLS Policies

-- 1. Domain validation helper
create or replace function public.is_allowed_hb_email(email_text text)
returns boolean
language sql
immutable
as $$
  select lower(split_part(coalesce(email_text, ''), '@', 2)) = 'hbplus.fit';
$$;

-- 2. Non-recursive Security Definer RBAC helpers
create or replace function public.is_active_user(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = uid
      and p.status = 'active'
      and public.is_allowed_hb_email(p.email)
  );
$$;

create or replace function public.is_super_admin(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    join public.user_roles ur on ur.user_id = p.id
    join public.roles r on r.id = ur.role_id
    where p.id = uid
      and p.status = 'active'
      and public.is_allowed_hb_email(p.email)
      and r.slug = 'super_admin'
  );
$$;

create or replace function public.has_permission(perm_key text, uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    join public.user_roles ur on ur.user_id = p.id
    join public.role_permissions rp on rp.role_id = ur.role_id
    join public.permissions perm on perm.id = rp.permission_id
    where p.id = uid
      and p.status = 'active'
      and public.is_allowed_hb_email(p.email)
      and perm.key = perm_key
  );
$$;

create or replace function public.is_assigned_to_client(cid uuid, uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.client_assignments ca
    where ca.client_id = cid
      and ca.is_active = true
      and (ca.coach_profile_id = uid or ca.nutritionist_profile_id = uid)
  );
$$;

-- 3. Auth User Creation Hook (Server-Side Domain Enforcement & Invitation Check)
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_name text;
  v_avatar text;
  v_invite record;
  v_require_approval boolean;
  v_staff_role_id uuid;
  v_initial_status text;
begin
  v_email := lower(trim(coalesce(new.email, '')));

  -- Strict server-side domain enforcement: never provision profile for non-@hbplus.fit
  if not public.is_allowed_hb_email(v_email) then
    return new;
  end if;

  v_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(v_email, '@', 1)
  );
  v_avatar := new.raw_user_meta_data ->> 'avatar_url';

  -- Check if there is a pending admin invitation for this @hbplus.fit email
  select * into v_invite
  from public.access_invitations
  where lower(email) = v_email
    and status = 'pending'
  limit 1;

  if found then
    v_initial_status := 'active';
  else
    select require_admin_approval into v_require_approval
    from public.organization_settings
    limit 1;

    v_initial_status := case when coalesce(v_require_approval, true) then 'pending' else 'active' end;
  end if;

  insert into public.profiles (id, email, full_name, avatar_url, department_id, status)
  values (
    new.id,
    v_email,
    coalesce(v_invite.full_name, v_name),
    v_avatar,
    v_invite.department_id,
    v_initial_status
  )
  on conflict (id) do nothing;

  if found and v_invite.role_id is not null then
    insert into public.user_roles (user_id, role_id, assigned_by)
    values (new.id, v_invite.role_id, v_invite.invited_by)
    on conflict (user_id, role_id) do nothing;

    update public.access_invitations
    set status = 'accepted'
    where id = v_invite.id;
  elsif v_initial_status = 'active' then
    select id into v_staff_role_id from public.roles where slug = 'staff' limit 1;
    if v_staff_role_id is not null then
      insert into public.user_roles (user_id, role_id)
      values (new.id, v_staff_role_id)
      on conflict (user_id, role_id) do nothing;
    end if;
  end if;

  insert into public.audit_logs (actor_id, action, target_table, target_id, outcome, metadata)
  values (
    new.id,
    'user.registered',
    'profiles',
    new.id::text,
    'success',
    jsonb_build_object('email', v_email, 'initial_status', v_initial_status)
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 4. Enable RLS on ALL application tables
alter table public.organization_settings enable row level security;
alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;
alter table public.access_invitations enable row level security;
alter table public.department_members enable row level security;
alter table public.clients enable row level security;
alter table public.coaches enable row level security;
alter table public.nutritionists enable row level security;
alter table public.client_assignments enable row level security;
alter table public.sessions enable row level security;
alter table public.fitness_progress enable row level security;
alter table public.nutrition_plans enable row level security;
alter table public.consultation_records enable row level security;
alter table public.tasks enable row level security;
alter table public.task_comments enable row level security;
alter table public.follow_ups enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

-- 5. RLS Policies

-- Organization Settings
create policy "Active users can view organization settings"
  on public.organization_settings for select
  using (public.is_active_user());

create policy "Authorized admins can update organization settings"
  on public.organization_settings for update
  using (public.has_permission('settings.manage'))
  with check (public.has_permission('settings.manage'));

-- Departments
create policy "Active users can view departments"
  on public.departments for select
  using (public.is_active_user());

create policy "Authorized admins manage departments"
  on public.departments for all
  using (public.has_permission('settings.manage') or public.has_permission('users.update'))
  with check (public.has_permission('settings.manage') or public.has_permission('users.update'));

-- Profiles (Users see own profile even if pending; admins see all; users cannot self-promote status)
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.has_permission('users.read'));

create policy "Users can update own safe profile fields"
  on public.profiles for update
  using (auth.uid() = id and public.is_active_user())
  with check (
    auth.uid() = id
    and status = (select status from public.profiles where id = auth.uid())
  );

-- Roles, Permissions, Role-Permissions, User-Roles
create policy "Active users can read roles"
  on public.roles for select
  using (public.is_active_user());

create policy "Authorized users can create custom roles"
  on public.roles for insert
  with check (public.has_permission('roles.create') and is_system = false and is_protected = false);

create policy "Authorized users can update non-protected roles"
  on public.roles for update
  using (public.has_permission('roles.update') and is_protected = false)
  with check (public.has_permission('roles.update') and is_protected = false);

create policy "Active users can read permissions"
  on public.permissions for select
  using (public.is_active_user());

create policy "Active users can read role permissions"
  on public.role_permissions for select
  using (public.is_active_user());

create policy "Super admins manage role permissions"
  on public.role_permissions for all
  using (public.has_permission('permissions.manage'))
  with check (public.has_permission('permissions.manage'));

create policy "Users read own roles or admins read all"
  on public.user_roles for select
  using (user_id = auth.uid() or public.has_permission('users.read'));

-- Invitations & Department Members
create policy "Authorized team managers view invitations"
  on public.access_invitations for select
  using (public.has_permission('users.read') or public.has_permission('users.invite'));

create policy "Authorized team managers create invitations"
  on public.access_invitations for insert
  with check (public.has_permission('users.invite'));

create policy "Authorized team managers update invitations"
  on public.access_invitations for update
  using (public.has_permission('users.invite'))
  with check (public.has_permission('users.invite'));

create policy "Active users read department members"
  on public.department_members for select
  using (public.is_active_user());

-- Clients & Client Assignments
create policy "Authorized users read clients"
  on public.clients for select
  using (
    public.has_permission('clients.read')
    and (
      public.has_permission('clients.create')
      or public.has_permission('users.read')
      or public.is_assigned_to_client(id)
    )
  );

create policy "Authorized admins create clients"
  on public.clients for insert
  with check (public.has_permission('clients.create'));

create policy "Authorized admins update clients"
  on public.clients for update
  using (public.has_permission('clients.update'))
  with check (public.has_permission('clients.update'));

create policy "Authorized admins delete clients"
  on public.clients for delete
  using (public.has_permission('clients.delete'));

create policy "Authorized users read client assignments"
  on public.client_assignments for select
  using (
    public.has_permission('clients.read')
    and (
      public.has_permission('clients.create')
      or coach_profile_id = auth.uid()
      or nutritionist_profile_id = auth.uid()
    )
  );

create policy "Authorized admins manage client assignments"
  on public.client_assignments for all
  using (public.has_permission('clients.update'))
  with check (public.has_permission('clients.update'));

-- Coaches & Nutritionists
create policy "Authorized users read coaches"
  on public.coaches for select
  using (public.has_permission('coaches.read') or profile_id = auth.uid());

create policy "Authorized admins manage coaches"
  on public.coaches for all
  using (public.has_permission('coaches.manage'))
  with check (public.has_permission('coaches.manage'));

create policy "Authorized users read nutritionists"
  on public.nutritionists for select
  using (public.has_permission('nutritionists.read') or profile_id = auth.uid());

create policy "Authorized admins manage nutritionists"
  on public.nutritionists for all
  using (public.has_permission('nutritionists.manage'))
  with check (public.has_permission('nutritionists.manage'));

-- Sessions
create policy "Authorized users read permitted sessions"
  on public.sessions for select
  using (
    public.has_permission('sessions.read')
    and (
      public.has_permission('clients.create')
      or specialist_profile_id = auth.uid()
      or public.is_assigned_to_client(client_id)
    )
  );

create policy "Authorized users create sessions"
  on public.sessions for insert
  with check (
    public.has_permission('sessions.create')
    and (
      public.has_permission('clients.create')
      or specialist_profile_id = auth.uid()
    )
  );

create policy "Authorized users update permitted sessions"
  on public.sessions for update
  using (
    public.has_permission('sessions.update')
    and (
      public.has_permission('clients.create')
      or specialist_profile_id = auth.uid()
    )
  )
  with check (
    public.has_permission('sessions.update')
    and (
      public.has_permission('clients.create')
      or specialist_profile_id = auth.uid()
    )
  );

create policy "Authorized admins delete sessions"
  on public.sessions for delete
  using (public.has_permission('sessions.delete'));

-- Sensitive Specialist Records: Fitness Progress, Nutrition Plans, Consultations
create policy "Authorized fitness specialists read fitness progress"
  on public.fitness_progress for select
  using (
    public.has_permission('fitness_progress.read')
    and (
      public.is_super_admin()
      or coach_profile_id = auth.uid()
      or public.is_assigned_to_client(client_id)
    )
  );

create policy "Authorized coaches manage fitness progress"
  on public.fitness_progress for all
  using (
    public.has_permission('fitness_progress.manage')
    and (public.is_super_admin() or coach_profile_id = auth.uid() or public.is_assigned_to_client(client_id))
  )
  with check (
    public.has_permission('fitness_progress.manage')
    and (public.is_super_admin() or coach_profile_id = auth.uid() or public.is_assigned_to_client(client_id))
  );

create policy "Authorized nutrition specialists read nutrition plans"
  on public.nutrition_plans for select
  using (
    public.has_permission('nutrition_plans.read')
    and (
      public.is_super_admin()
      or nutritionist_profile_id = auth.uid()
      or public.is_assigned_to_client(client_id)
    )
  );

create policy "Authorized nutritionists manage nutrition plans"
  on public.nutrition_plans for all
  using (
    public.has_permission('nutrition_plans.manage')
    and (public.is_super_admin() or nutritionist_profile_id = auth.uid() or public.is_assigned_to_client(client_id))
  )
  with check (
    public.has_permission('nutrition_plans.manage')
    and (public.is_super_admin() or nutritionist_profile_id = auth.uid() or public.is_assigned_to_client(client_id))
  );

create policy "Authorized nutritionists read consultations"
  on public.consultation_records for select
  using (
    public.has_permission('nutrition_plans.read')
    and (
      public.is_super_admin()
      or nutritionist_profile_id = auth.uid()
      or public.is_assigned_to_client(client_id)
    )
  );

create policy "Authorized nutritionists manage consultations"
  on public.consultation_records for all
  using (
    public.has_permission('nutrition_plans.manage')
    and (public.is_super_admin() or nutritionist_profile_id = auth.uid())
  )
  with check (
    public.has_permission('nutrition_plans.manage')
    and (public.is_super_admin() or nutritionist_profile_id = auth.uid())
  );

-- Tasks, Comments & Follow-ups
create policy "Authorized users read permitted tasks"
  on public.tasks for select
  using (
    public.has_permission('tasks.read')
    and (
      public.has_permission('tasks.assign')
      or assigned_to = auth.uid()
      or created_by = auth.uid()
    )
  );

create policy "Authorized users create tasks"
  on public.tasks for insert
  with check (public.has_permission('tasks.create'));

create policy "Authorized users update permitted tasks"
  on public.tasks for update
  using (
    public.has_permission('tasks.update')
    and (public.has_permission('tasks.assign') or assigned_to = auth.uid() or created_by = auth.uid())
  )
  with check (
    public.has_permission('tasks.update')
    and (public.has_permission('tasks.assign') or assigned_to = auth.uid() or created_by = auth.uid())
  );

create policy "Authorized users read task comments"
  on public.task_comments for select
  using (public.has_permission('tasks.read'));

create policy "Authorized users insert task comments"
  on public.task_comments for insert
  with check (public.has_permission('tasks.update') and author_id = auth.uid());

create policy "Authorized users read permitted follow-ups"
  on public.follow_ups for select
  using (
    public.has_permission('follow_ups.read')
    and (
      public.has_permission('clients.create')
      or assigned_to = auth.uid()
      or public.is_assigned_to_client(client_id)
    )
  );

create policy "Authorized users manage follow-ups"
  on public.follow_ups for all
  using (
    public.has_permission('follow_ups.manage')
    and (public.has_permission('clients.create') or assigned_to = auth.uid())
  )
  with check (
    public.has_permission('follow_ups.manage')
    and (public.has_permission('clients.create') or assigned_to = auth.uid())
  );

-- Notifications (strictly private to user_id)
create policy "Users view own notifications"
  on public.notifications for select
  using (user_id = auth.uid() and public.is_active_user());

create policy "Users mark own notifications read"
  on public.notifications for update
  using (user_id = auth.uid() and public.is_active_user())
  with check (user_id = auth.uid());

-- Audit Logs (immutable: read only for authorized auditors, no client update/delete)
create policy "Authorized auditors read audit logs"
  on public.audit_logs for select
  using (public.has_permission('audit.read'));
-- HB+ Pulse: Migration 003 - Trusted Server-Side RPC Operations for Auth & RBAC

-- 1. Fetch unified auth context (profile + roles + permissions) in one call
create or replace function public.get_my_auth_context()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile jsonb;
  v_roles jsonb;
  v_permissions jsonb;
begin
  if v_uid is null then
    return null;
  end if;

  update public.profiles
  set last_login_at = now()
  where id = v_uid
    and status = 'active';

  select to_jsonb(p.*) || jsonb_build_object('department_name', d.name)
  into v_profile
  from public.profiles p
  left join public.departments d on d.id = p.department_id
  where p.id = v_uid;

  select coalesce(jsonb_agg(distinct to_jsonb(r.*)), '[]'::jsonb)
  into v_roles
  from public.user_roles ur
  join public.roles r on r.id = ur.role_id
  where ur.user_id = v_uid;

  select coalesce(jsonb_agg(distinct perm.key), '[]'::jsonb)
  into v_permissions
  from public.user_roles ur
  join public.role_permissions rp on rp.role_id = ur.role_id
  join public.permissions perm on perm.id = rp.permission_id
  where ur.user_id = v_uid;

  return jsonb_build_object(
    'profile', v_profile,
    'roles', v_roles,
    'permissions', v_permissions
  );
end;
$$;

-- 2. Record immutable auth/security audit event
create or replace function public.record_auth_event(
  action_name text,
  outcome_text text default 'success',
  meta jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_logs (actor_id, action, target_table, target_id, outcome, metadata)
  values (
    auth.uid(),
    action_name,
    'auth',
    coalesce(auth.uid()::text, meta ->> 'email'),
    outcome_text,
    coalesce(meta, '{}'::jsonb)
  );
end;
$$;

-- 3. Approve pending user & assign role (server-verified permission + anti-escalation)
create or replace function public.admin_approve_user(
  target_user_id uuid,
  new_role_id uuid,
  dept_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role record;
  v_target record;
begin
  if not public.has_permission('users.approve') then
    raise exception 'Permission denied: users.approve required';
  end if;

  select * into v_role from public.roles where id = new_role_id;
  if not found then
    raise exception 'Role not found';
  end if;

  if v_role.is_protected and not public.is_super_admin() then
    raise exception 'Only Super Admin can assign protected administrative roles';
  end if;

  select * into v_target from public.profiles where id = target_user_id;
  if not found then
    raise exception 'Target user profile not found';
  end if;

  update public.profiles
  set status = 'active',
      department_id = coalesce(dept_id, department_id)
  where id = target_user_id;

  delete from public.user_roles where user_id = target_user_id;
  insert into public.user_roles (user_id, role_id, assigned_by)
  values (target_user_id, new_role_id, auth.uid());

  insert into public.notifications (user_id, title, body, category)
  values (
    target_user_id,
    'HB+ Pulse Access Approved',
    format('Your account has been approved with role %s.', v_role.name),
    'account'
  );

  insert into public.audit_logs (actor_id, action, target_table, target_id, outcome, metadata)
  values (
    auth.uid(),
    'user.approved',
    'profiles',
    target_user_id::text,
    'success',
    jsonb_build_object('role_slug', v_role.slug, 'email', v_target.email)
  );
end;
$$;

-- 4. Update user account status (active / suspended / deactivated)
create or replace function public.admin_update_user_status(
  target_user_id uuid,
  new_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target_is_super boolean;
begin
  if new_status not in ('pending', 'active', 'suspended', 'deactivated') then
    raise exception 'Invalid account status';
  end if;

  if new_status in ('suspended', 'deactivated') and not public.has_permission('users.suspend') then
    raise exception 'Permission denied: users.suspend required';
  end if;

  if new_status in ('active', 'pending') and not public.has_permission('users.update') then
    raise exception 'Permission denied: users.update required';
  end if;

  if target_user_id = auth.uid() then
    raise exception 'You cannot change your own account status';
  end if;

  v_target_is_super := public.is_super_admin(target_user_id);
  if v_target_is_super and not public.is_super_admin() then
    raise exception 'Only Super Admin can modify a Super Admin account';
  end if;

  update public.profiles
  set status = new_status
  where id = target_user_id;

  insert into public.audit_logs (actor_id, action, target_table, target_id, outcome, metadata)
  values (
    auth.uid(),
    'user.status_changed',
    'profiles',
    target_user_id::text,
    'success',
    jsonb_build_object('new_status', new_status)
  );
end;
$$;

-- 5. Assign user roles (prevents self-elevation and protected role tampering)
create or replace function public.admin_assign_user_roles(
  target_user_id uuid,
  role_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_has_protected boolean;
begin
  if not public.has_permission('users.update') then
    raise exception 'Permission denied: users.update required';
  end if;

  if target_user_id = auth.uid() and not public.is_super_admin() then
    raise exception 'Users cannot modify their own roles';
  end if;

  if public.is_super_admin(target_user_id) and not public.is_super_admin() then
    raise exception 'Only Super Admin can modify a Super Admin account';
  end if;

  select exists (
    select 1 from public.roles where id = any(role_ids) and is_protected = true
  ) into v_has_protected;

  if v_has_protected and not public.is_super_admin() then
    raise exception 'Only Super Admin can assign protected roles';
  end if;

  delete from public.user_roles where user_id = target_user_id;

  insert into public.user_roles (user_id, role_id, assigned_by)
  select target_user_id, unnest(role_ids), auth.uid();

  insert into public.audit_logs (actor_id, action, target_table, target_id, outcome, metadata)
  values (
    auth.uid(),
    'user.roles_updated',
    'user_roles',
    target_user_id::text,
    'success',
    jsonb_build_object('role_ids', role_ids)
  );
end;
$$;

-- 6. Toggle role permission dynamically (Super Admin & permission managers)
create or replace function public.admin_toggle_role_permission(
  target_role_id uuid,
  target_permission_id uuid,
  enable boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role record;
  v_perm record;
begin
  if not public.has_permission('permissions.manage') then
    raise exception 'Permission denied: permissions.manage required';
  end if;

  select * into v_role from public.roles where id = target_role_id;
  if not found then
    raise exception 'Role not found';
  end if;

  if v_role.slug = 'super_admin' then
    raise exception 'Super Admin permissions are immutable and protected';
  end if;

  if v_role.is_protected and not public.is_super_admin() then
    raise exception 'Only Super Admin can edit protected system roles';
  end if;

  select * into v_perm from public.permissions where id = target_permission_id;
  if not found then
    raise exception 'Permission not found';
  end if;

  if enable then
    insert into public.role_permissions (role_id, permission_id)
    values (target_role_id, target_permission_id)
    on conflict do nothing;
  else
    delete from public.role_permissions
    where role_id = target_role_id and permission_id = target_permission_id;
  end if;

  insert into public.audit_logs (actor_id, action, target_table, target_id, outcome, metadata)
  values (
    auth.uid(),
    'role.permission_updated',
    'role_permissions',
    target_role_id::text,
    'success',
    jsonb_build_object('role_slug', v_role.slug, 'permission_key', v_perm.key, 'enabled', enable)
  );
end;
$$;
-- HB+ Pulse: Migration 004 - Strict Official @hbplus.fit Email Guards for All Role Assignments

-- 1. Enforce @hbplus.fit email domain on profiles and invitations at the table constraint level
alter table public.profiles
  drop constraint if exists chk_profiles_official_email;
alter table public.profiles
  add constraint chk_profiles_official_email
  check (public.is_allowed_hb_email(email));

alter table public.access_invitations
  drop constraint if exists chk_invitations_official_email;
alter table public.access_invitations
  add constraint chk_invitations_official_email
  check (public.is_allowed_hb_email(email));

-- 2. Trigger on user_roles guaranteeing roles can NEVER be assigned to non-@hbplus.fit accounts
create or replace function public.enforce_official_email_for_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  select email into v_email from public.profiles where id = new.user_id;
  if v_email is null or not public.is_allowed_hb_email(v_email) then
    raise exception 'Roles can only be assigned to verified @hbplus.fit official email accounts.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_user_roles_official_email on public.user_roles;
create trigger trg_user_roles_official_email
  before insert or update on public.user_roles
  for each row execute function public.enforce_official_email_for_role();

-- 3. Trusted RPC to assign a role strictly by official @hbplus.fit email
create or replace function public.admin_assign_role_by_email(
  target_email text,
  target_role_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(coalesce(target_email, '')));
  v_role record;
  v_profile record;
begin
  if not public.has_permission('users.update') then
    raise exception 'Permission denied: users.update required';
  end if;

  if not public.is_allowed_hb_email(v_email) then
    raise exception 'Access restricted. Roles can only be assigned to official @hbplus.fit email addresses.';
  end if;

  select * into v_role from public.roles where id = target_role_id;
  if not found then
    raise exception 'Selected role does not exist.';
  end if;

  if v_role.is_protected and not public.is_super_admin() then
    raise exception 'Only Super Admin can assign protected administrative roles.';
  end if;

  select * into v_profile from public.profiles where lower(email) = v_email limit 1;

  if found then
    if v_profile.id = auth.uid() and not public.is_super_admin() then
      raise exception 'Users cannot modify their own roles.';
    end if;

    if public.is_super_admin(v_profile.id) and not public.is_super_admin() then
      raise exception 'Only Super Admin can modify a Super Admin account.';
    end if;

    delete from public.user_roles where user_id = v_profile.id;
    insert into public.user_roles (user_id, role_id, assigned_by)
    values (v_profile.id, v_role.id, auth.uid());

    update public.profiles set status = 'active' where id = v_profile.id and status = 'pending';

    insert into public.notifications (user_id, title, body, category)
    values (
      v_profile.id,
      'Role Updated',
      format('Your HB+ Pulse role has been set to %s.', v_role.name),
      'account'
    );

    insert into public.audit_logs (actor_id, action, target_table, target_id, outcome, metadata)
    values (
      auth.uid(),
      'user.role_assigned_by_email',
      'user_roles',
      v_profile.id::text,
      'success',
      jsonb_build_object('email', v_email, 'role_slug', v_role.slug)
    );

    return jsonb_build_object('mode', 'assigned_existing', 'email', v_email, 'role', v_role.name);
  else
    insert into public.access_invitations (email, full_name, role_id, status, invited_by)
    values (
      v_email,
      initcap(replace(split_part(v_email, '@', 1), '.', ' ')),
      v_role.id,
      'pending',
      auth.uid()
    )
    on conflict (email) do update
      set role_id = excluded.role_id,
          status = 'pending',
          invited_by = auth.uid();

    insert into public.audit_logs (actor_id, action, target_table, target_id, outcome, metadata)
    values (
      auth.uid(),
      'user.role_preassigned_invitation',
      'access_invitations',
      v_email,
      'success',
      jsonb_build_object('email', v_email, 'role_slug', v_role.slug)
    );

    return jsonb_build_object('mode', 'invited_pending_login', 'email', v_email, 'role', v_role.name);
  end if;
end;
$$;
-- HB+ Pulse: Migration 005 - Sign Up, Role Selection, Read-Only Pending Mode,
-- Super Admin Approval, Mandatory 100% Profile Completion & Activation State Machine

-- 1. Migrate existing status constraint to 7-state lifecycle
alter table public.profiles drop constraint if exists profiles_status_check;

update public.profiles
set status = 'pending_approval'
where status = 'pending';

alter table public.profiles
  add constraint profiles_status_check
  check (
    status in (
      'pending_email_verification',
      'pending_approval',
      'approved_profile_incomplete',
      'active',
      'rejected',
      'suspended',
      'deactivated'
    )
  );

-- 2. Extend profiles with onboarding, approval & mandatory role-specific profile fields
alter table public.profiles
  add column if not exists requested_role_slug text,
  add column if not exists approved_by uuid references public.profiles(id) on delete set null,
  add column if not exists approved_at timestamptz,
  add column if not exists email_verified boolean not null default false,
  add column if not exists phone text,
  add column if not exists date_of_birth text,
  add column if not exists gender text,
  add column if not exists address text,
  add column if not exists city text,
  add column if not exists state text,
  add column if not exists country text,
  add column if not exists emergency_contact_name text,
  add column if not exists emergency_contact_phone text,
  add column if not exists professional_title text,
  add column if not exists qualifications text,
  add column if not exists certifications text,
  add column if not exists years_experience integer,
  add column if not exists specializations text,
  add column if not exists professional_bio text,
  add column if not exists availability text,
  add column if not exists working_hours text,
  add column if not exists profile_completion_pct integer not null default 0,
  add column if not exists is_profile_complete boolean not null default false;

-- Sync email_verified from auth.users for all existing profiles
update public.profiles p
set email_verified = (u.email_confirmed_at is not null)
from auth.users u
where u.id = p.id;

-- Mark pre-existing active accounts (like bootstrapped Super Admin / seeded staff) as email_verified & complete
update public.profiles
set email_verified = true,
    profile_completion_pct = 100,
    is_profile_complete = true,
    approved_at = coalesce(approved_at, created_at)
where status = 'active';

-- 3. New RBAC & Onboarding Tables: user_permissions, access_requests, profile_completion
create table if not exists public.user_permissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  granted boolean not null default true,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, permission_id)
);

create index if not exists idx_user_permissions_user on public.user_permissions(user_id);

drop trigger if exists trg_user_permissions_updated_at on public.user_permissions;
create trigger trg_user_permissions_updated_at
  before update on public.user_permissions
  for each row execute function public.set_updated_at();

create table if not exists public.access_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  email text not null,
  full_name text not null,
  requested_role_slug text check (requested_role_slug in ('coach', 'nutritionist', 'staff')),
  status text not null default 'pending_approval' check (
    status in ('pending_email_verification', 'pending_approval', 'approved', 'rejected')
  ),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_access_requests_official_email check (public.is_allowed_hb_email(email))
);

drop trigger if exists trg_access_requests_updated_at on public.access_requests;
create trigger trg_access_requests_updated_at
  before update on public.access_requests
  for each row execute function public.set_updated_at();

create table if not exists public.profile_completion (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  completion_pct integer not null default 0 check (completion_pct between 0 and 100),
  missing_fields jsonb not null default '[]'::jsonb,
  completed_sections jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profile_completion_updated_at on public.profile_completion;
create trigger trg_profile_completion_updated_at
  before update on public.profile_completion
  for each row execute function public.set_updated_at();

-- Add profile.read & profile.update permissions and grant them to all 5 system roles
insert into public.permissions (key, module, label, description) values
  ('profile.read', 'profile', 'View Own Profile', 'View personal profile and onboarding completion status'),
  ('profile.update', 'profile', 'Update Own Profile', 'Update personal and professional profile fields')
on conflict (key) do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.key in ('profile.read', 'profile.update')
where r.slug in ('super_admin', 'admin', 'coach', 'nutritionist', 'staff')
on conflict do nothing;

-- 4. Update RBAC Security Definer Helpers (Read-Only Pending vs Fully Active Write Gate)
create or replace function public.can_read_workspace(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = uid
      and p.status in ('pending_approval', 'approved_profile_incomplete', 'active')
      and p.email_verified = true
      and public.is_allowed_hb_email(p.email)
  );
$$;

create or replace function public.is_active_user(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = uid
      and p.status = 'active'
      and p.is_profile_complete = true
      and p.email_verified = true
      and public.is_allowed_hb_email(p.email)
  );
$$;

-- Effective permission keys (role_permissions + user_permissions overrides)
create or replace function public.get_effective_permission_keys(uid uuid default auth.uid())
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  with role_perms as (
    select perm.id, perm.key
    from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    join public.permissions perm on perm.id = rp.permission_id
    where ur.user_id = uid
  ),
  user_overrides as (
    select perm.id, perm.key, up.granted
    from public.user_permissions up
    join public.permissions perm on perm.id = up.permission_id
    where up.user_id = uid
  ),
  combined as (
    select rp.key
    from role_perms rp
    left join user_overrides uo on uo.id = rp.id
    where coalesce(uo.granted, true) = true
    union
    select uo.key
    from user_overrides uo
    where uo.granted = true
  )
  select coalesce(array_agg(distinct key order by key), array[]::text[])
  from combined;
$$;

-- Read-level permission check (allows pending_approval & approved_profile_incomplete to view permitted UI)
create or replace function public.has_read_permission(perm_key text, uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.can_read_workspace(uid)
     and perm_key = any(public.get_effective_permission_keys(uid));
$$;

-- Action/Write permission check (strictly requires ACTIVE + 100% profile + approved + permission)
create or replace function public.has_permission(perm_key text, uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_active_user(uid)
     and perm_key = any(public.get_effective_permission_keys(uid));
$$;

-- 5. Trusted Server-Side Profile Completion Calculator
create or replace function public.recompute_profile_completion(p_uid uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_p record;
  v_role_slug text;
  v_needs_specialist boolean;
  v_missing text[] := array[]::text[];
  v_sections text[] := array[]::text[];
  v_total integer := 10;
  v_done integer := 0;
  v_pct integer := 0;
  v_is_complete boolean := false;
  v_new_status text;
begin
  select * into v_p from public.profiles where id = p_uid;
  if not found then
    return null;
  end if;

  select coalesce(
    v_p.requested_role_slug,
    (select r.slug from public.user_roles ur join public.roles r on r.id = ur.role_id where ur.user_id = p_uid limit 1),
    'staff'
  ) into v_role_slug;

  v_needs_specialist := v_role_slug in ('coach', 'nutritionist');
  if v_needs_specialist then
    v_total := 18;
  end if;

  -- Shared mandatory fields (10)
  if nullif(trim(coalesce(v_p.full_name, '')), '') is null then v_missing := array_append(v_missing, 'full_name'); else v_done := v_done + 1; end if;
  if nullif(trim(coalesce(v_p.avatar_url, '')), '') is null then v_missing := array_append(v_missing, 'avatar_url'); else v_done := v_done + 1; end if;
  if nullif(trim(coalesce(v_p.email, '')), '') is null then v_missing := array_append(v_missing, 'email'); else v_done := v_done + 1; end if;
  if nullif(trim(coalesce(v_p.phone, '')), '') is null then v_missing := array_append(v_missing, 'phone'); else v_done := v_done + 1; end if;
  if nullif(trim(coalesce(v_p.address, '')), '') is null then v_missing := array_append(v_missing, 'address'); else v_done := v_done + 1; end if;
  if nullif(trim(coalesce(v_p.city, '')), '') is null then v_missing := array_append(v_missing, 'city'); else v_done := v_done + 1; end if;
  if nullif(trim(coalesce(v_p.state, '')), '') is null then v_missing := array_append(v_missing, 'state'); else v_done := v_done + 1; end if;
  if nullif(trim(coalesce(v_p.country, '')), '') is null then v_missing := array_append(v_missing, 'country'); else v_done := v_done + 1; end if;
  if nullif(trim(coalesce(v_p.emergency_contact_name, '')), '') is null then v_missing := array_append(v_missing, 'emergency_contact_name'); else v_done := v_done + 1; end if;
  if nullif(trim(coalesce(v_p.emergency_contact_phone, '')), '') is null then v_missing := array_append(v_missing, 'emergency_contact_phone'); else v_done := v_done + 1; end if;

  if not ('full_name' = any(v_missing) or 'avatar_url' = any(v_missing) or 'phone' = any(v_missing)) then
    v_sections := array_append(v_sections, 'Identity & Contact');
  end if;
  if not ('address' = any(v_missing) or 'city' = any(v_missing) or 'state' = any(v_missing) or 'country' = any(v_missing)) then
    v_sections := array_append(v_sections, 'Location');
  end if;
  if not ('emergency_contact_name' = any(v_missing) or 'emergency_contact_phone' = any(v_missing)) then
    v_sections := array_append(v_sections, 'Emergency Contact');
  end if;

  if v_needs_specialist then
    if nullif(trim(coalesce(v_p.professional_title, '')), '') is null then v_missing := array_append(v_missing, 'professional_title'); else v_done := v_done + 1; end if;
    if nullif(trim(coalesce(v_p.qualifications, '')), '') is null then v_missing := array_append(v_missing, 'qualifications'); else v_done := v_done + 1; end if;
    if nullif(trim(coalesce(v_p.certifications, '')), '') is null then v_missing := array_append(v_missing, 'certifications'); else v_done := v_done + 1; end if;
    if v_p.years_experience is null or v_p.years_experience < 0 then v_missing := array_append(v_missing, 'years_experience'); else v_done := v_done + 1; end if;
    if nullif(trim(coalesce(v_p.specializations, '')), '') is null then v_missing := array_append(v_missing, 'specializations'); else v_done := v_done + 1; end if;
    if nullif(trim(coalesce(v_p.professional_bio, '')), '') is null then v_missing := array_append(v_missing, 'professional_bio'); else v_done := v_done + 1; end if;
    if nullif(trim(coalesce(v_p.availability, '')), '') is null then v_missing := array_append(v_missing, 'availability'); else v_done := v_done + 1; end if;
    if nullif(trim(coalesce(v_p.working_hours, '')), '') is null then v_missing := array_append(v_missing, 'working_hours'); else v_done := v_done + 1; end if;

    if not ('professional_title' = any(v_missing) or 'qualifications' = any(v_missing) or 'certifications' = any(v_missing) or 'years_experience' = any(v_missing) or 'specializations' = any(v_missing) or 'professional_bio' = any(v_missing)) then
      v_sections := array_append(v_sections, 'Professional Credentials');
    end if;
    if not ('availability' = any(v_missing) or 'working_hours' = any(v_missing)) then
      v_sections := array_append(v_sections, 'Schedule & Availability');
    end if;
  end if;

  v_pct := least(100, round((v_done::numeric / greatest(v_total, 1)::numeric) * 100)::integer);
  v_is_complete := (v_pct = 100 and array_length(v_missing, 1) is null);

  insert into public.profile_completion (user_id, completion_pct, missing_fields, completed_sections)
  values (p_uid, v_pct, to_jsonb(v_missing), to_jsonb(v_sections))
  on conflict (user_id) do update
    set completion_pct = excluded.completion_pct,
        missing_fields = excluded.missing_fields,
        completed_sections = excluded.completed_sections;

  v_new_status := v_p.status;

  -- Final Activation State Machine: active ONLY if email_verified + admin_approved + 100% profile + not suspended
  if v_p.status = 'approved_profile_incomplete'
     and v_p.email_verified = true
     and v_p.approved_at is not null
     and v_is_complete = true then
    v_new_status := 'active';

    -- Register specialist directory row upon full activation
    if v_role_slug = 'coach' then
      insert into public.coaches (profile_id, specialist_code, specialization, availability, status)
      values (
        p_uid,
        'CH-' || upper(substr(p_uid::text, 1, 5)),
        coalesce(v_p.specializations, 'Fitness Coaching'),
        coalesce(v_p.availability, 'Flexible'),
        'active'
      )
      on conflict (profile_id) do update
        set specialization = excluded.specialization,
            availability = excluded.availability,
            status = 'active';
    elsif v_role_slug = 'nutritionist' then
      insert into public.nutritionists (profile_id, specialist_code, specialization, availability, status)
      values (
        p_uid,
        'NT-' || upper(substr(p_uid::text, 1, 5)),
        coalesce(v_p.specializations, 'Clinical Nutrition'),
        coalesce(v_p.availability, 'Flexible'),
        'active'
      )
      on conflict (profile_id) do update
        set specialization = excluded.specialization,
            availability = excluded.availability,
            status = 'active';
    end if;

    insert into public.notifications (user_id, title, body, category)
    values (
      p_uid,
      'Workspace Fully Activated',
      'Your HB+ Pulse profile reached 100% completion. All granted workspace actions are now unlocked.',
      'account'
    );

    insert into public.audit_logs (actor_id, action, target_table, target_id, outcome, metadata)
    values (
      p_uid,
      'account.activated',
      'profiles',
      p_uid::text,
      'success',
      jsonb_build_object('role_slug', v_role_slug, 'completion_pct', v_pct)
    );
  end if;

  update public.profiles
  set profile_completion_pct = v_pct,
      is_profile_complete = v_is_complete,
      status = v_new_status
  where id = p_uid;

  return jsonb_build_object(
    'completion_pct', v_pct,
    'is_profile_complete', v_is_complete,
    'missing_fields', to_jsonb(v_missing),
    'completed_sections', to_jsonb(v_sections),
    'status', v_new_status
  );
end;
$$;

-- 6. Update Auth User Creation & Email Confirmation Triggers
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_name text;
  v_avatar text;
  v_requested_role text;
  v_invite record;
  v_role_id uuid;
  v_initial_status text;
  v_verified boolean;
begin
  v_email := lower(trim(coalesce(new.email, '')));

  if not public.is_allowed_hb_email(v_email) then
    return new;
  end if;

  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(v_email, '@', 1)
  );
  v_avatar := new.raw_user_meta_data ->> 'avatar_url';
  v_requested_role := lower(trim(coalesce(new.raw_user_meta_data ->> 'requested_role', '')));
  if v_requested_role not in ('coach', 'nutritionist') then
    v_requested_role := null;
  end if;

  v_verified := (new.email_confirmed_at is not null);

  select * into v_invite
  from public.access_invitations
  where lower(email) = v_email
    and status = 'pending'
  limit 1;

  if found then
    v_initial_status := case when v_verified then 'approved_profile_incomplete' else 'pending_email_verification' end;
  elsif v_verified then
    v_initial_status := 'pending_approval';
  else
    v_initial_status := 'pending_email_verification';
  end if;

  insert into public.profiles (
    id, email, full_name, avatar_url, department_id, status,
    requested_role_slug, email_verified, approved_by, approved_at
  )
  values (
    new.id,
    v_email,
    coalesce(v_invite.full_name, v_name),
    v_avatar,
    v_invite.department_id,
    v_initial_status,
    v_requested_role,
    v_verified,
    case when found then v_invite.invited_by else null end,
    case when found then now() else null end
  )
  on conflict (id) do nothing;

  if found and v_invite.role_id is not null then
    insert into public.user_roles (user_id, role_id, assigned_by)
    values (new.id, v_invite.role_id, v_invite.invited_by)
    on conflict (user_id, role_id) do nothing;

    update public.access_invitations set status = 'accepted' where id = v_invite.id;
  elsif v_requested_role is not null then
    select id into v_role_id from public.roles where slug = v_requested_role limit 1;
    if v_role_id is not null then
      insert into public.user_roles (user_id, role_id)
      values (new.id, v_role_id)
      on conflict (user_id, role_id) do nothing;
    end if;

    insert into public.access_requests (user_id, email, full_name, requested_role_slug, status)
    values (new.id, v_email, v_name, v_requested_role, v_initial_status)
    on conflict (user_id) do nothing;
  end if;

  perform public.recompute_profile_completion(new.id);

  insert into public.audit_logs (actor_id, action, target_table, target_id, outcome, metadata)
  values (
    new.id,
    'user.registered',
    'profiles',
    new.id::text,
    'success',
    jsonb_build_object('email', v_email, 'requested_role', v_requested_role, 'initial_status', v_initial_status)
  );

  return new;
end;
$$;

-- Advance email verification automatically when email_confirmed_at is set on auth.users
create or replace function public.handle_auth_email_verified()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then
    update public.profiles
    set email_verified = true,
        status = case
          when status = 'pending_email_verification' and approved_at is not null then 'approved_profile_incomplete'
          when status = 'pending_email_verification' then 'pending_approval'
          else status
        end
    where id = new.id;

    update public.access_requests
    set status = 'pending_approval'
    where user_id = new.id and status = 'pending_email_verification';
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_verified on auth.users;
create trigger on_auth_user_verified
  after update of email_confirmed_at on auth.users
  for each row execute function public.handle_auth_email_verified();

-- 7. Onboarding & Activation RPCs
create or replace function public.select_requested_role(role_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean text := lower(trim(coalesce(role_slug, '')));
  v_profile record;
  v_role record;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  if v_clean not in ('coach', 'nutritionist') then
    raise exception 'Only Coach or Nutritionist roles can be selected during registration.';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found or not public.is_allowed_hb_email(v_profile.email) then
    raise exception 'Access restricted. Official @hbplus.fit account required.';
  end if;

  if v_profile.requested_role_slug is not null or v_profile.status in ('active', 'approved_profile_incomplete') then
    raise exception 'Role selection has already been finalized for this account.';
  end if;

  select * into v_role from public.roles where slug = v_clean limit 1;
  if not found then
    raise exception 'Role % not found.', v_clean;
  end if;

  update public.profiles
  set requested_role_slug = v_clean,
      status = case when v_profile.email_verified then 'pending_approval' else 'pending_email_verification' end
  where id = v_uid;

  delete from public.user_roles where user_id = v_uid;
  insert into public.user_roles (user_id, role_id)
  values (v_uid, v_role.id)
  on conflict (user_id, role_id) do nothing;

  insert into public.access_requests (user_id, email, full_name, requested_role_slug, status)
  values (
    v_uid,
    v_profile.email,
    v_profile.full_name,
    v_clean,
    case when v_profile.email_verified then 'pending_approval' else 'pending_email_verification' end
  )
  on conflict (user_id) do update
    set requested_role_slug = excluded.requested_role_slug,
        status = excluded.status;

  perform public.recompute_profile_completion(v_uid);

  insert into public.audit_logs (actor_id, action, target_table, target_id, outcome, metadata)
  values (
    v_uid,
    'user.role_requested',
    'access_requests',
    v_uid::text,
    'success',
    jsonb_build_object('requested_role', v_clean)
  );

  return jsonb_build_object('ok', true, 'requested_role_slug', v_clean);
end;
$$;

create or replace function public.save_my_profile(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_p record;
  v_years integer;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_p from public.profiles where id = v_uid;
  if not found or not public.is_allowed_hb_email(v_p.email) then
    raise exception 'Access restricted.';
  end if;

  if v_p.status in ('rejected', 'suspended', 'deactivated') then
    raise exception 'Account is % and cannot edit profile.', v_p.status;
  end if;

  v_years := null;
  if nullif(trim(coalesce(payload ->> 'years_experience', '')), '') is not null then
    v_years := (payload ->> 'years_experience')::integer;
  end if;

  update public.profiles
  set full_name = coalesce(nullif(trim(payload ->> 'full_name'), ''), full_name),
      avatar_url = coalesce(nullif(trim(payload ->> 'avatar_url'), ''), avatar_url),
      phone = nullif(trim(coalesce(payload ->> 'phone', phone)), ''),
      date_of_birth = nullif(trim(coalesce(payload ->> 'date_of_birth', date_of_birth)), ''),
      gender = nullif(trim(coalesce(payload ->> 'gender', gender)), ''),
      address = nullif(trim(coalesce(payload ->> 'address', address)), ''),
      city = nullif(trim(coalesce(payload ->> 'city', city)), ''),
      state = nullif(trim(coalesce(payload ->> 'state', state)), ''),
      country = nullif(trim(coalesce(payload ->> 'country', country)), ''),
      emergency_contact_name = nullif(trim(coalesce(payload ->> 'emergency_contact_name', emergency_contact_name)), ''),
      emergency_contact_phone = nullif(trim(coalesce(payload ->> 'emergency_contact_phone', emergency_contact_phone)), ''),
      professional_title = nullif(trim(coalesce(payload ->> 'professional_title', professional_title)), ''),
      qualifications = nullif(trim(coalesce(payload ->> 'qualifications', qualifications)), ''),
      certifications = nullif(trim(coalesce(payload ->> 'certifications', certifications)), ''),
      years_experience = coalesce(v_years, years_experience),
      specializations = nullif(trim(coalesce(payload ->> 'specializations', specializations)), ''),
      professional_bio = nullif(trim(coalesce(payload ->> 'professional_bio', professional_bio)), ''),
      availability = nullif(trim(coalesce(payload ->> 'availability', availability)), ''),
      working_hours = nullif(trim(coalesce(payload ->> 'working_hours', working_hours)), '')
  where id = v_uid;

  return public.recompute_profile_completion(v_uid);
end;
$$;

-- Update get_my_auth_context to return effective permissions, read-only vs active status, and profile completion
create or replace function public.get_my_auth_context()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile jsonb;
  v_roles jsonb;
  v_permissions text[];
  v_completion jsonb;
begin
  if v_uid is null then
    return null;
  end if;

  update public.profiles
  set last_login_at = now()
  where id = v_uid
    and status in ('pending_approval', 'approved_profile_incomplete', 'active');

  select to_jsonb(p.*) || jsonb_build_object('department_name', d.name)
  into v_profile
  from public.profiles p
  left join public.departments d on d.id = p.department_id
  where p.id = v_uid;

  select coalesce(jsonb_agg(distinct to_jsonb(r.*)), '[]'::jsonb)
  into v_roles
  from public.user_roles ur
  join public.roles r on r.id = ur.role_id
  where ur.user_id = v_uid;

  v_permissions := public.get_effective_permission_keys(v_uid);

  select to_jsonb(pc.*) into v_completion
  from public.profile_completion pc
  where pc.user_id = v_uid;

  return jsonb_build_object(
    'profile', v_profile,
    'roles', v_roles,
    'permissions', to_jsonb(v_permissions),
    'profile_completion', v_completion
  );
end;
$$;

-- 8. Super Admin Approval, Rejection & Per-User Permission Overrides
create or replace function public.admin_approve_user(
  target_user_id uuid,
  new_role_id uuid,
  dept_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role record;
  v_target record;
  v_comp jsonb;
  v_next_status text;
begin
  if not public.has_permission('users.approve') then
    raise exception 'Permission denied: users.approve required';
  end if;

  select * into v_role from public.roles where id = new_role_id;
  if not found then
    raise exception 'Role not found';
  end if;

  if v_role.is_protected and not public.is_super_admin() then
    raise exception 'Only Super Admin can assign protected administrative roles';
  end if;

  select * into v_target from public.profiles where id = target_user_id;
  if not found then
    raise exception 'Target user profile not found';
  end if;

  if not public.is_allowed_hb_email(v_target.email) then
    raise exception 'Cannot approve non-@hbplus.fit email address';
  end if;

  delete from public.user_roles where user_id = target_user_id;
  insert into public.user_roles (user_id, role_id, assigned_by)
  values (target_user_id, new_role_id, auth.uid());

  update public.profiles
  set approved_by = auth.uid(),
      approved_at = now(),
      department_id = coalesce(dept_id, department_id),
      requested_role_slug = coalesce(requested_role_slug, v_role.slug),
      status = 'approved_profile_incomplete'
  where id = target_user_id;

  v_comp := public.recompute_profile_completion(target_user_id);
  v_next_status := coalesce(v_comp ->> 'status', 'approved_profile_incomplete');

  update public.access_requests
  set status = 'approved',
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where user_id = target_user_id;

  insert into public.notifications (user_id, title, body, category)
  values (
    target_user_id,
    'HB+ Pulse Access Approved',
    case
      when v_next_status = 'active' then format('Your account is approved with role %s and is fully active.', v_role.name)
      else format('Your account is approved with role %s! Complete your profile to 100%% to unlock workspace actions.', v_role.name)
    end,
    'account'
  );

  insert into public.audit_logs (actor_id, action, target_table, target_id, outcome, metadata)
  values (
    auth.uid(),
    'user.approved',
    'profiles',
    target_user_id::text,
    'success',
    jsonb_build_object('role_slug', v_role.slug, 'email', v_target.email, 'resulting_status', v_next_status)
  );
end;
$$;

create or replace function public.admin_reject_user(
  target_user_id uuid,
  reason text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target record;
begin
  if not public.has_permission('users.approve') then
    raise exception 'Permission denied: users.approve required';
  end if;

  if target_user_id = auth.uid() then
    raise exception 'You cannot reject your own account.';
  end if;

  if public.is_super_admin(target_user_id) and not public.is_super_admin() then
    raise exception 'Only Super Admin can modify a Super Admin account.';
  end if;

  select * into v_target from public.profiles where id = target_user_id;
  if not found then
    raise exception 'User not found';
  end if;

  update public.profiles
  set status = 'rejected'
  where id = target_user_id;

  update public.access_requests
  set status = 'rejected',
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      notes = reason
  where user_id = target_user_id;

  insert into public.audit_logs (actor_id, action, target_table, target_id, outcome, metadata)
  values (
    auth.uid(),
    'user.rejected',
    'profiles',
    target_user_id::text,
    'success',
    jsonb_build_object('email', v_target.email, 'reason', reason)
  );
end;
$$;

create or replace function public.admin_update_user_status(
  target_user_id uuid,
  new_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target record;
begin
  if new_status not in (
    'pending_email_verification',
    'pending_approval',
    'approved_profile_incomplete',
    'active',
    'rejected',
    'suspended',
    'deactivated'
  ) then
    raise exception 'Invalid account status';
  end if;

  if new_status in ('suspended', 'deactivated', 'rejected') and not public.has_permission('users.suspend') then
    raise exception 'Permission denied: users.suspend required';
  end if;

  if new_status in ('active', 'approved_profile_incomplete', 'pending_approval') and not public.has_permission('users.update') then
    raise exception 'Permission denied: users.update required';
  end if;

  if target_user_id = auth.uid() then
    raise exception 'You cannot change your own account status';
  end if;

  if public.is_super_admin(target_user_id) and not public.is_super_admin() then
    raise exception 'Only Super Admin can modify a Super Admin account';
  end if;

  select * into v_target from public.profiles where id = target_user_id;
  if not found then
    raise exception 'Profile not found';
  end if;

  -- Reactivating an account still enforces 100% profile completion before becoming fully active
  if new_status = 'active' and not v_target.is_profile_complete then
    new_status := 'approved_profile_incomplete';
  end if;

  update public.profiles
  set status = new_status
  where id = target_user_id;

  insert into public.audit_logs (actor_id, action, target_table, target_id, outcome, metadata)
  values (
    auth.uid(),
    'user.status_changed',
    'profiles',
    target_user_id::text,
    'success',
    jsonb_build_object('new_status', new_status)
  );
end;
$$;

create or replace function public.admin_toggle_user_permission(
  target_user_id uuid,
  target_permission_id uuid,
  grant_flag boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_perm record;
begin
  if not public.has_permission('permissions.manage') then
    raise exception 'Permission denied: permissions.manage required';
  end if;

  if target_user_id = auth.uid() and not public.is_super_admin() then
    raise exception 'Users cannot modify their own permissions.';
  end if;

  if public.is_super_admin(target_user_id) and not public.is_super_admin() then
    raise exception 'Only Super Admin can modify a Super Admin account.';
  end if;

  select * into v_perm from public.permissions where id = target_permission_id;
  if not found then
    raise exception 'Permission not found';
  end if;

  insert into public.user_permissions (user_id, permission_id, granted, assigned_by)
  values (target_user_id, target_permission_id, grant_flag, auth.uid())
  on conflict (user_id, permission_id) do update
    set granted = excluded.granted,
        assigned_by = auth.uid();

  insert into public.audit_logs (actor_id, action, target_table, target_id, outcome, metadata)
  values (
    auth.uid(),
    'user.permission_overridden',
    'user_permissions',
    target_user_id::text,
    'success',
    jsonb_build_object('permission_key', v_perm.key, 'granted', grant_flag)
  );
end;
$$;

-- 9. RLS Policies for New Tables & Read-Only Pending Access
alter table public.user_permissions enable row level security;
alter table public.access_requests enable row level security;
alter table public.profile_completion enable row level security;

drop policy if exists "Users view own overrides or admins view all" on public.user_permissions;
create policy "Users view own overrides or admins view all"
  on public.user_permissions for select
  using (user_id = auth.uid() or public.has_permission('users.read'));

drop policy if exists "Super admins manage user permission overrides" on public.user_permissions;
create policy "Super admins manage user permission overrides"
  on public.user_permissions for all
  using (public.has_permission('permissions.manage'))
  with check (public.has_permission('permissions.manage'));

drop policy if exists "Users view own access request or admins view all" on public.access_requests;
create policy "Users view own access request or admins view all"
  on public.access_requests for select
  using (user_id = auth.uid() or public.has_permission('users.read'));

drop policy if exists "Users view own profile completion or admins view all" on public.profile_completion;
create policy "Users view own profile completion or admins view all"
  on public.profile_completion for select
  using (user_id = auth.uid() or public.has_permission('users.read'));

-- Update SELECT policies so pending_approval & approved_profile_incomplete users can explore read-only workspace
drop policy if exists "Active users can view organization settings" on public.organization_settings;
drop policy if exists "Workspace readers view organization settings" on public.organization_settings;
create policy "Workspace readers view organization settings"
  on public.organization_settings for select
  using (public.can_read_workspace());

drop policy if exists "Active users can view departments" on public.departments;
drop policy if exists "Workspace readers view departments" on public.departments;
create policy "Workspace readers view departments"
  on public.departments for select
  using (public.can_read_workspace());

drop policy if exists "Active users can read roles" on public.roles;
drop policy if exists "Workspace readers read roles" on public.roles;
create policy "Workspace readers read roles"
  on public.roles for select
  using (public.can_read_workspace());

drop policy if exists "Active users can read permissions" on public.permissions;
drop policy if exists "Workspace readers read permissions" on public.permissions;
create policy "Workspace readers read permissions"
  on public.permissions for select
  using (public.can_read_workspace());

drop policy if exists "Active users can read role permissions" on public.role_permissions;
drop policy if exists "Workspace readers read role permissions" on public.role_permissions;
create policy "Workspace readers read role permissions"
  on public.role_permissions for select
  using (public.can_read_workspace());

drop policy if exists "Authorized users read coaches" on public.coaches;
drop policy if exists "Permitted workspace users read coaches" on public.coaches;
create policy "Permitted workspace users read coaches"
  on public.coaches for select
  using (public.has_read_permission('coaches.read') or profile_id = auth.uid());

drop policy if exists "Authorized users read nutritionists" on public.nutritionists;
drop policy if exists "Permitted workspace users read nutritionists" on public.nutritionists;
create policy "Permitted workspace users read nutritionists"
  on public.nutritionists for select
  using (public.has_read_permission('nutritionists.read') or profile_id = auth.uid());

drop policy if exists "Authorized users read permitted sessions" on public.sessions;
drop policy if exists "Permitted workspace users read sessions" on public.sessions;
create policy "Permitted workspace users read sessions"
  on public.sessions for select
  using (
    public.has_read_permission('sessions.read')
    and (
      public.has_permission('clients.create')
      or specialist_profile_id = auth.uid()
      or public.is_assigned_to_client(client_id)
    )
  );

drop policy if exists "Authorized users read permitted tasks" on public.tasks;
drop policy if exists "Permitted workspace users read tasks" on public.tasks;
create policy "Permitted workspace users read tasks"
  on public.tasks for select
  using (
    public.has_read_permission('tasks.read')
    and (
      public.has_permission('tasks.assign')
      or assigned_to = auth.uid()
      or created_by = auth.uid()
    )
  );

drop policy if exists "Authorized users read permitted follow-ups" on public.follow_ups;
drop policy if exists "Permitted workspace users read follow-ups" on public.follow_ups;
create policy "Permitted workspace users read follow-ups"
  on public.follow_ups for select
  using (
    public.has_read_permission('follow_ups.read')
    and (
      public.has_permission('clients.create')
      or assigned_to = auth.uid()
      or public.is_assigned_to_client(client_id)
    )
  );

drop policy if exists "Users view own notifications" on public.notifications;
drop policy if exists "Workspace users view own notifications" on public.notifications;
create policy "Workspace users view own notifications"
  on public.notifications for select
  using (user_id = auth.uid() and public.can_read_workspace());

drop policy if exists "Users mark own notifications read" on public.notifications;
drop policy if exists "Workspace users mark own notifications read" on public.notifications;
create policy "Workspace users mark own notifications read"
  on public.notifications for update
  using (user_id = auth.uid() and public.can_read_workspace())
  with check (user_id = auth.uid());

-- Restrict direct client profile update so users MUST go through save_my_profile() RPC
drop policy if exists "Users can update own safe profile fields" on public.profiles;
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

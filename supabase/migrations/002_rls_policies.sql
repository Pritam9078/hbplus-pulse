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

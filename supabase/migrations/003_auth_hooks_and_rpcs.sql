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

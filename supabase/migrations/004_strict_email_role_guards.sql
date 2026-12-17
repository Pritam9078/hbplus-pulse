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

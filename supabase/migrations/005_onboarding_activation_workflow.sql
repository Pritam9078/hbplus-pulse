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

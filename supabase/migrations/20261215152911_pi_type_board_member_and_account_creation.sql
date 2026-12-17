alter table public.users
  add column pi_type text check (pi_type in ('internal', 'external')),
  add column created_via text not null default 'sign_up' check (created_via in ('sign_up', 'secretariat', 'system_admin')),
  add column must_change_password boolean not null default false,
  add column privacy_consented_at timestamptz;

grant select (pi_type, created_via, must_change_password, privacy_consented_at) on public.users to authenticated;

update public.users
set created_via = 'system_admin'
from auth.users accounts
where accounts.id = users.id
  and accounts.raw_app_meta_data ->> 'hau_irb_created_by' = 'system-admin'
  and not exists (select 1 from public.external_applications where account_user_id = users.id);

update public.users
set pi_type = case
  when exists (select 1 from public.user_roles where user_id = users.id and role_key = 'external') then 'external'
  else 'internal'
end
where exists (select 1 from public.user_roles where user_id = users.id and role_key in ('external', 'principal-investigator'));

update public.users
set privacy_consented_at = applications.privacy_consented_at
from public.external_applications applications
where applications.account_user_id = users.id;

drop trigger clear_external_department on public.user_roles;
drop function public.clear_external_department();

insert into public.user_roles (user_id, role_key, assigned_by)
select user_id, 'principal-investigator', assigned_by
from public.user_roles
where role_key = 'external'
on conflict (user_id, role_key) do nothing;

delete from public.user_roles where role_key = 'external';

drop policy "PIs can create their own draft protocols" on public.protocols;
create policy "PIs can create their own draft protocols"
on public.protocols
for insert
to authenticated
with check (
  pi_user_id = (select auth.uid())
  and status = 'draft'::public.protocol_status
  and public.has_role((select auth.uid()), 'principal-investigator')
);

delete from public.roles where role_key = 'external';

update public.roles set role_name = 'IRB Board Member' where role_key = 'irb-reviewer';

create or replace function public.has_role(_user_id uuid, _role_key text)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select exists (
    select 1
    from public.user_roles roles
    join public.users users on users.id = roles.user_id
    where roles.user_id = _user_id
      and _user_id = auth.uid()
      and roles.role_key = _role_key
      and users.account_status = 'active'
      and not users.must_change_password
  );
$$;

create or replace function private.is_active()
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (
    select 1 from public.users
    where id = (select auth.uid()) and account_status = 'active' and not must_change_password
  );
$$;

create or replace function private.owner_acting_role(_user_id uuid)
returns text
language sql
immutable
security definer
set search_path to ''
as $$
  select 'principal-investigator'::text;
$$;

create or replace function public.enforce_user_account_rules()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if new.public_account_id is distinct from old.public_account_id then
    raise exception 'The Public Account ID cannot be changed.';
  end if;

  if new.institutional_affiliation is not null and (new.pi_type = 'external' or new.external_institution is not null) then
    if new.institutional_affiliation is distinct from old.institutional_affiliation then
      raise exception 'An account from outside HAU does not have a department.';
    end if;
    new.institutional_affiliation := null;
  end if;

  return new;
end;
$$;

create or replace function private.set_default_pi_type()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  update public.users
  set pi_type = case when external_institution is null then 'internal' else 'external' end
  where id = new.user_id and pi_type is null;
  return null;
end;
$$;

create trigger set_default_pi_type
after insert on public.user_roles
for each row
when (new.role_key = 'principal-investigator')
execute function private.set_default_pi_type();

create or replace function private.clear_password_change_flag()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  update public.users set must_change_password = false where id = new.id and must_change_password;
  return null;
end;
$$;

create trigger on_auth_user_password_changed
after update of encrypted_password on auth.users
for each row
when (old.encrypted_password is distinct from new.encrypted_password)
execute function private.clear_password_change_flag();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  hau_email boolean := split_part(lower(new.email), '@', 2) in ('hau.edu.ph', 'student.hau.edu.ph');
begin
  insert into public.users (
    id,
    email,
    full_name,
    institutional_affiliation,
    contact_number,
    account_status,
    privacy_consented_at
  )
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'institutional_affiliation', '')::public.department,
    nullif(new.raw_user_meta_data ->> 'contact_number', ''),
    case when hau_email then 'active' else 'pending' end,
    case when new.raw_user_meta_data ->> 'privacy_consent' = 'true' then now() end
  );

  if hau_email then
    insert into public.user_roles (user_id, role_key)
    values (new.id, 'principal-investigator');
  end if;

  return new;
end;
$$;

create or replace function public.find_account_for_group(p_identifier text)
returns table(user_id uuid, full_name text, public_account_id text, affiliation text, is_external boolean)
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  identifier text := lower(btrim(coalesce(p_identifier, '')));
begin
  if not public.has_role((select auth.uid()), 'principal-investigator') then
    raise exception 'Only a Principal Investigator can add Co-Investigators.';
  end if;

  if identifier = '' then
    raise exception 'Enter a registered email or Public Account ID.';
  end if;

  return query
  select
    users.id,
    users.full_name,
    users.public_account_id,
    coalesce(users.external_institution, users.institutional_affiliation::text),
    coalesce(users.pi_type = 'external', false)
  from public.users users
  where users.account_status = 'active'
    and (lower(users.email) = identifier or lower(users.public_account_id) = identifier)
  limit 1;
end;
$$;

create or replace function public.search_accounts_for_group(p_query text)
returns table(user_id uuid, full_name text, email text, public_account_id text, affiliation text, is_external boolean, is_irb_member boolean)
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  pattern text := '%' || replace(replace(replace(lower(btrim(coalesce(p_query, ''))), '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  if not public.has_role((select auth.uid()), 'principal-investigator') then
    raise exception 'Only a Principal Investigator can add Co-Investigators.';
  end if;

  if char_length(btrim(coalesce(p_query, ''))) < 2 then
    return;
  end if;

  return query
  select
    users.id,
    users.full_name,
    users.email,
    users.public_account_id,
    coalesce(users.external_institution, users.institutional_affiliation::text),
    coalesce(users.pi_type = 'external', false),
    exists (
      select 1 from public.user_roles roles
      where roles.user_id = users.id
        and roles.role_key in ('irb-reviewer', 'irb-secretariat', 'irb-chairperson')
    )
  from public.users users
  where users.account_status = 'active'
    and users.id <> (select auth.uid())
    and exists (
      select 1 from public.user_roles roles
      where roles.user_id = users.id and roles.role_key = 'principal-investigator'
    )
    and (
      lower(users.full_name) like pattern
      or lower(users.email) like pattern
      or lower(users.public_account_id) like pattern
    )
  order by users.full_name
  limit 8;
end;
$$;

create or replace function public.check_new_account(
  p_acting_role text,
  p_roles text[],
  p_member_types public.member_type[],
  p_department public.department,
  p_institution text,
  p_control_number text
)
returns void
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  wanted text[] := array(select distinct unnest(coalesce(p_roles, '{}')));
  wanted_key text;
  institution text := nullif(btrim(coalesce(p_institution, '')), '');
begin
  if p_acting_role is null or p_acting_role not in ('system-admin', 'irb-secretariat')
    or not public.has_role((select auth.uid()), p_acting_role) then
    raise exception 'Only an active System Administrator or Secretariat may create accounts.';
  end if;

  if cardinality(wanted) = 0 then
    raise exception 'Each account must have at least one dashboard role.';
  end if;

  foreach wanted_key in array wanted loop
    if not exists (select 1 from public.roles where roles.role_key = wanted_key) then
      raise exception 'Unknown role: %.', wanted_key;
    end if;
  end loop;

  if p_acting_role = 'irb-secretariat' and wanted && array['system-admin', 'irb-chairperson'] then
    raise exception 'The Secretariat cannot create a System Administrator or a Chairperson.';
  end if;

  if cardinality(coalesce(p_member_types, '{}')) > 0 and not wanted && array['irb-reviewer', 'irb-chairperson'] then
    raise exception 'Member types are only for IRB Board Members and the Chairperson.';
  end if;

  if p_acting_role = 'irb-secretariat' and 'irb-reviewer' = any(wanted)
    and not coalesce(p_member_types, '{}') && array['scientist', 'non_scientist']::public.member_type[] then
    raise exception 'Choose Scientist or Non-scientist for the board member.';
  end if;

  if coalesce(p_member_types, '{}') @> array['scientist', 'non_scientist']::public.member_type[] then
    raise exception 'Choose Scientist or Non-scientist, not both.';
  end if;

  if institution is null and p_department is null then
    raise exception 'Choose a department, or enter the institution of a person from outside HAU.';
  end if;

  if institution is not null and p_department is not null then
    raise exception 'An account from outside HAU does not have a department.';
  end if;

  if institution is null and 'non_affiliated' = any(coalesce(p_member_types, '{}')) then
    raise exception 'A non-affiliated member comes from outside HAU. Enter the institution.';
  end if;

  if char_length(institution) > 150 then
    raise exception 'The institution can have at most 150 characters.';
  end if;

  if institution is not null and 'irb-reviewer' = any(wanted) and not 'non_affiliated' = any(coalesce(p_member_types, '{}')) then
    raise exception 'A board member from outside HAU is a non-affiliated member.';
  end if;

  if institution is not null and 'principal-investigator' = any(wanted) then
    if nullif(btrim(coalesce(p_control_number, '')), '') is null then
      raise exception 'An external researcher needs the Control Number of the MOA.';
    end if;
    if exists (select 1 from public.users where control_number = btrim(p_control_number)) then
      raise exception 'This Control Number is already used by another account.';
    end if;
  end if;
end;
$$;

create or replace function public.complete_new_account(
  p_user_id uuid,
  p_acting_role text,
  p_roles text[],
  p_member_types public.member_type[],
  p_department public.department,
  p_institution text,
  p_control_number text
)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  wanted text[] := array(select distinct unnest(coalesce(p_roles, '{}')));
  institution text := nullif(btrim(coalesce(p_institution, '')), '');
begin
  perform 1 from auth.users
  where id = p_user_id
    and raw_app_meta_data ->> 'hau_irb_pending_by' = (select auth.uid())::text
  for update;
  if not found then
    raise exception 'This account was not just created by you.';
  end if;

  perform public.check_new_account(p_acting_role, p_roles, p_member_types, p_department, p_institution, p_control_number);

  update public.users
  set institutional_affiliation = p_department,
      external_institution = institution,
      control_number = case when institution is not null and 'principal-investigator' = any(wanted) then btrim(p_control_number) end,
      pi_type = case when 'principal-investigator' = any(wanted) then case when institution is null then 'internal' else 'external' end end,
      member_types = coalesce((select array_agg(distinct value order by value) from unnest(p_member_types) as value), '{}'),
      created_via = case when p_acting_role = 'system-admin' then 'system_admin' else 'secretariat' end,
      must_change_password = true,
      account_status = 'active'
  where id = p_user_id;

  delete from public.user_roles
  where user_id = p_user_id and not (role_key = any(wanted));

  insert into public.user_roles (user_id, role_key, assigned_by)
  select p_user_id, wanted_role, (select auth.uid())
  from unnest(wanted) wanted_role
  on conflict (user_id, role_key) do nothing;

  update auth.users
  set raw_app_meta_data = raw_app_meta_data - 'hau_irb_pending_by'
  where id = p_user_id;

  perform private.write_audit('Created account', null, p_acting_role, jsonb_build_object(
    'target_user_id', p_user_id,
    'roles', wanted,
    'member_types', p_member_types,
    'from_outside_hau', institution is not null
  ));
end;
$$;

create or replace function public.update_account_details(
  p_user_id uuid,
  p_full_name text,
  p_contact_number text,
  p_institution text
)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  account record;
  institution text := nullif(btrim(coalesce(p_institution, '')), '');
begin
  if not public.has_role((select auth.uid()), 'system-admin') then
    raise exception 'Only a System Administrator may change account details.';
  end if;

  select * into account from public.users where id = p_user_id for update;
  if not found then
    raise exception 'Account not found.';
  end if;

  if nullif(btrim(coalesce(p_full_name, '')), '') is null then
    raise exception 'Full name is required.';
  end if;

  if char_length(institution) > 150 then
    raise exception 'The institution can have at most 150 characters.';
  end if;

  if institution is null and 'non_affiliated' = any(account.member_types) then
    raise exception 'A non-affiliated member comes from outside HAU. Enter the institution.';
  end if;

  update public.users
  set full_name = btrim(p_full_name),
      contact_number = nullif(btrim(coalesce(p_contact_number, '')), ''),
      external_institution = institution,
      pi_type = case when account.pi_type is null then null when institution is null then 'internal' else 'external' end
  where id = p_user_id;

  if account.external_institution is distinct from institution then
    perform private.write_audit('Changed institution', null, 'system-admin', jsonb_build_object(
      'target_user_id', p_user_id, 'from', account.external_institution, 'to', institution
    ));
  end if;
end;
$$;

create or replace function private.notify_external_signup()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  perform private.notify_role('system-admin', null, 'External Sign-up', format('%s sent an external researcher sign-up for review.', new.full_name));
  return null;
end;
$$;

create trigger notify_external_signup
after insert on public.external_applications
for each row
execute function private.notify_external_signup();

create trigger notify_external_signup_resent
after update of status on public.external_applications
for each row
when (old.status = 'rejected' and new.status = 'submitted')
execute function private.notify_external_signup();

revoke execute on function private.set_default_pi_type(), private.clear_password_change_flag(), private.notify_external_signup() from public, anon, authenticated;
revoke execute on function public.check_new_account(text, text[], public.member_type[], public.department, text, text) from public, anon;
revoke execute on function public.complete_new_account(uuid, text, text[], public.member_type[], public.department, text, text) from public, anon;
revoke execute on function public.update_account_details(uuid, text, text, text) from public, anon;
grant execute on function public.check_new_account(text, text[], public.member_type[], public.department, text, text) to authenticated;
grant execute on function public.complete_new_account(uuid, text, text[], public.member_type[], public.department, text, text) to authenticated;
grant execute on function public.update_account_details(uuid, text, text, text) to authenticated;

do $$
declare
  definition text;
begin
  foreach definition in array array[
    pg_get_functiondef('public.assign_reviewers(uuid, uuid[], date, uuid, text)'::regprocedure),
    pg_get_functiondef('public.refer_exemption_assessment(uuid, uuid)'::regprocedure)
  ] loop
    execute replace(definition, 'IRB Reviewer', 'IRB Board Member');
  end loop;
end;
$$;

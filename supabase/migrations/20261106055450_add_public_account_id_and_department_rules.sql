create type public.department as enum (
  'School of Business and Accountancy',
  'School of Engineering and Architecture',
  'School of Arts and Sciences',
  'School of Education',
  'School of Hospitality and Tourism Management',
  'School of Nursing and Allied Medical Sciences',
  'School of Computing',
  'College of Criminal Justice Education and Forensics',
  'HAU Aviation Institute',
  'Graduate School',
  'Other'
);

alter table public.users
  alter column institutional_affiliation type public.department
  using institutional_affiliation::public.department;

create sequence public.public_account_number_seq;
revoke all on sequence public.public_account_number_seq from public, anon, authenticated;

create or replace function public.next_public_account_id(_created_at timestamptz)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  account_number text := nextval('public.public_account_number_seq')::text;
begin
  return 'HAU-'
    || extract(year from _created_at at time zone 'Asia/Manila')::int
    || '-'
    || lpad(account_number, greatest(6, length(account_number)), '0');
end;
$$;

revoke execute on function public.next_public_account_id(timestamptz) from public, anon, authenticated;

alter table public.users add column public_account_id text;

do $$
declare
  account record;
begin
  for account in select id, created_at from public.users order by created_at, id loop
    update public.users
    set public_account_id = public.next_public_account_id(account.created_at)
    where id = account.id;
  end loop;
end;
$$;

alter table public.users alter column public_account_id set not null;
alter table public.users add constraint users_public_account_id_key unique (public_account_id);

create or replace function public.assign_public_account_id()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  new.public_account_id := public.next_public_account_id(coalesce(new.created_at, now()));
  return new;
end;
$$;

create trigger assign_public_account_id
before insert on public.users
for each row execute function public.assign_public_account_id();

create or replace function public.enforce_user_account_rules()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.public_account_id is distinct from old.public_account_id then
    raise exception 'The Public Account ID cannot be changed.';
  end if;

  if new.institutional_affiliation is not null
    and new.institutional_affiliation is distinct from old.institutional_affiliation
    and exists (select 1 from public.user_roles where user_id = new.id and role_key = 'external') then
    raise exception 'External accounts do not have a department.';
  end if;

  return new;
end;
$$;

create trigger enforce_user_account_rules
before update on public.users
for each row execute function public.enforce_user_account_rules();

create or replace function public.clear_external_department()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.users
  set institutional_affiliation = null
  where id = new.user_id
    and institutional_affiliation is not null;
  return new;
end;
$$;

create trigger clear_external_department
after insert on public.user_roles
for each row
when (new.role_key = 'external')
execute function public.clear_external_department();

revoke execute on function public.assign_public_account_id(), public.enforce_user_account_rules(), public.clear_external_department() from public, anon, authenticated;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.users (
    id,
    email,
    full_name,
    institutional_affiliation,
    contact_number,
    account_status
  )
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'institutional_affiliation', '')::public.department,
    nullif(new.raw_user_meta_data ->> 'contact_number', ''),
    'active'
  );

  insert into public.user_roles (user_id, role_key)
  values (new.id, 'principal-investigator');

  return new;
end;
$$;

create or replace function public.set_user_role(
  target_user_id uuid,
  target_role_key text,
  enabled boolean
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'system-admin') then
    raise exception 'Only a System Administrator may change user roles.';
  end if;

  if not exists (select 1 from public.roles where role_key = target_role_key) then
    raise exception 'Unknown role key.';
  end if;

  perform 1 from public.users where id = target_user_id for update;
  if not found then
    raise exception 'Account not found.';
  end if;

  if enabled then
    insert into public.user_roles (user_id, role_key, assigned_by)
    values (target_user_id, target_role_key, auth.uid())
    on conflict (user_id, role_key) do nothing;
  else
    if not exists (select 1 from public.user_roles where user_id = target_user_id and role_key = target_role_key) then
      return;
    end if;

    if (select count(*) from public.user_roles where user_id = target_user_id) <= 1 then
      raise exception 'Each account must have at least one dashboard role.';
    end if;

    if target_role_key = 'system-admin'
      and (select count(*) from public.user_roles where role_key = 'system-admin') <= 1 then
      raise exception 'The last System Administrator role cannot be removed.';
    end if;

    delete from public.user_roles
    where user_id = target_user_id
      and role_key = target_role_key;
  end if;
end;
$$;

create or replace function public.set_user_department(
  target_user_id uuid,
  target_department public.department
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'system-admin') then
    raise exception 'Only a System Administrator may change departments.';
  end if;

  update public.users
  set institutional_affiliation = target_department
  where id = target_user_id;

  if not found then
    raise exception 'Account not found.';
  end if;
end;
$$;

revoke all on function public.set_user_department(uuid, public.department) from public, anon;
grant execute on function public.set_user_department(uuid, public.department) to authenticated;

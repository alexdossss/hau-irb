create table if not exists public.roles (
  role_key text primary key,
  role_name text not null unique
);

insert into public.roles (role_key, role_name)
values
  ('principal-investigator', 'Principal Investigator'),
  ('co-investigator', 'Co-Investigator'),
  ('external', 'External'),
  ('irb-secretariat', 'IRB Secretariat'),
  ('irb-reviewer', 'IRB Reviewer'),
  ('independent-consultant', 'Independent Consultant'),
  ('irb-chairperson', 'IRB Chairperson'),
  ('full-board-member', 'Full Board Member'),
  ('system-admin', 'System Administrator')
on conflict (role_key) do update
set role_name = excluded.role_name;

create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null,
  institutional_affiliation text,
  contact_number text,
  account_status text not null default 'active'
    check (account_status in ('active', 'inactive', 'pending', 'deactivated')),
  control_number text unique,
  moa_file_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid not null references public.users (id) on delete cascade,
  role_key text not null references public.roles (role_key) on delete restrict,
  assigned_by uuid references public.users (id) on delete set null,
  assigned_at timestamptz not null default now(),
  primary key (user_id, role_key)
);

create or replace function public.has_role(_user_id uuid, _role_key text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = _user_id
      and _user_id = auth.uid()
      and role_key = _role_key
  );
$$;

revoke all on function public.has_role(uuid, text) from public;
grant execute on function public.has_role(uuid, text) to authenticated;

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
    nullif(new.raw_user_meta_data ->> 'institutional_affiliation', ''),
    nullif(new.raw_user_meta_data ->> 'contact_number', ''),
    'active'
  );

  insert into public.user_roles (user_id, role_key)
  values (new.id, 'principal-investigator');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_auth_user();

create or replace function public.sync_auth_user_email()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.email is distinct from old.email then
    update public.users
    set email = lower(new.email)
    where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
after update of email on auth.users
for each row execute procedure public.sync_auth_user_email();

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

  if enabled then
    insert into public.user_roles (user_id, role_key, assigned_by)
    values (target_user_id, target_role_key, auth.uid())
    on conflict (user_id, role_key) do nothing;
  else
    if target_role_key = 'system-admin'
      and exists (select 1 from public.user_roles where user_id = target_user_id and role_key = 'system-admin')
      and (select count(*) from public.user_roles where role_key = 'system-admin') <= 1 then
      raise exception 'The last System Administrator role cannot be removed.';
    end if;

    delete from public.user_roles
    where user_id = target_user_id
      and role_key = target_role_key;
  end if;
end;
$$;

revoke all on function public.set_user_role(uuid, text, boolean) from public;
grant execute on function public.set_user_role(uuid, text, boolean) to authenticated;

alter table public.roles enable row level security;
alter table public.users enable row level security;
alter table public.user_roles enable row level security;

drop policy if exists "Authenticated users can read role catalog" on public.roles;
create policy "Authenticated users can read role catalog"
on public.roles for select to authenticated
using (true);

drop policy if exists "Users can read own profile or admins can read all" on public.users;
create policy "Users can read own profile or admins can read all"
on public.users for select to authenticated
using (id = auth.uid() or public.has_role(auth.uid(), 'system-admin'));

drop policy if exists "Users can update own profile" on public.users;
create policy "Users can update own profile"
on public.users for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "Users can read own roles or admins can read all" on public.user_roles;
create policy "Users can read own roles or admins can read all"
on public.user_roles for select to authenticated
using (user_id = auth.uid() or public.has_role(auth.uid(), 'system-admin'));

revoke all on public.roles, public.users, public.user_roles from anon, authenticated;
grant select on public.roles to authenticated;
grant select on public.users to authenticated;
grant update (full_name, institutional_affiliation, contact_number) on public.users to authenticated;
grant select on public.user_roles to authenticated;

grant usage on schema public to authenticated;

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
on conflict (role_key) do nothing;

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

create index if not exists user_roles_role_key_idx on public.user_roles (role_key);
create index if not exists user_roles_assigned_by_idx on public.user_roles (assigned_by);

alter table public.roles enable row level security;
alter table public.users enable row level security;
alter table public.user_roles enable row level security;

create policy "Authenticated users can read role catalog"
on public.roles for select to authenticated
using (true);

create policy "Users can read own profile or admins can read all"
on public.users for select to authenticated
using (id = (select auth.uid()) or public.has_role((select auth.uid()), 'system-admin'));

create policy "Users can update own profile"
on public.users for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy "Users can read own roles or admins can read all"
on public.user_roles for select to authenticated
using (user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'system-admin'));

revoke all on public.roles, public.users, public.user_roles from anon, authenticated;
grant select on public.roles to authenticated;
grant select on public.users to authenticated;
grant update (full_name, institutional_affiliation, contact_number) on public.users to authenticated;
grant select on public.user_roles to authenticated;

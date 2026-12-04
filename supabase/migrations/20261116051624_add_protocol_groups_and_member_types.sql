create type public.member_type as enum ('scientist', 'non_scientist', 'non_affiliated', 'alternate', 'member_secretary');

alter table public.users
  add column member_types public.member_type[] not null default '{}',
  add constraint users_member_types_scientist_check
    check (not (member_types @> array['scientist', 'non_scientist']::public.member_type[]));

alter table public.protocol_co_investigators
  add column removed_at timestamptz,
  add column removed_by uuid references public.users (id) on delete set null;

create index protocol_co_investigators_removed_by_idx on public.protocol_co_investigators (removed_by);

create or replace function private.is_protocol_member(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.protocols
    where id = _protocol_id and pi_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.protocol_co_investigators
    where protocol_id = _protocol_id
      and user_id = (select auth.uid())
      and removed_at is null
  );
$$;

create or replace function private.shares_protocol_with(_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.protocols protocols
    left join public.protocol_co_investigators mine
      on mine.protocol_id = protocols.id and mine.user_id = (select auth.uid()) and mine.removed_at is null
    left join public.protocol_co_investigators theirs
      on theirs.protocol_id = protocols.id and theirs.user_id = _user_id and theirs.removed_at is null
    where (protocols.pi_user_id = (select auth.uid()) or mine.user_id is not null)
      and (protocols.pi_user_id = _user_id or theirs.user_id is not null)
  );
$$;

revoke all on function private.shares_protocol_with(uuid) from public, anon;
grant execute on function private.shares_protocol_with(uuid) to authenticated;

create policy "Group members can read each other's accounts"
on public.users for select to authenticated
using (private.shares_protocol_with(id));

create or replace function public.find_account_for_group(p_identifier text)
returns table (user_id uuid, full_name text, public_account_id text, affiliation text, is_external boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  identifier text := lower(btrim(coalesce(p_identifier, '')));
begin
  if not (public.has_role((select auth.uid()), 'principal-investigator') or public.has_role((select auth.uid()), 'external')) then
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
    exists (select 1 from public.user_roles where user_roles.user_id = users.id and role_key = 'external')
  from public.users users
  where users.account_status = 'active'
    and (lower(users.email) = identifier or lower(users.public_account_id) = identifier)
  limit 1;
end;
$$;

create or replace function public.add_co_investigator(p_protocol_id uuid, p_identifier text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  member record;
  owner_role text;
begin
  select * into protocol from public.protocols where id = p_protocol_id for update;
  if not found or protocol.pi_user_id is distinct from (select auth.uid()) then
    raise exception 'Only the Principal Investigator can change this protocol''s group.';
  end if;
  if protocol.status in ('closed', 'archived') then
    raise exception 'This protocol is closed.';
  end if;

  select * into member from public.find_account_for_group(p_identifier);
  if member.user_id is null then
    raise exception 'No active HAU-IRB account uses that email or Public Account ID. The person must already have an account.';
  end if;
  if member.user_id = protocol.pi_user_id then
    raise exception 'You are already the Principal Investigator of this protocol.';
  end if;
  if exists (
    select 1 from public.protocol_co_investigators
    where protocol_id = p_protocol_id and user_id = member.user_id and removed_at is null
  ) then
    raise exception '% is already in this group.', member.full_name;
  end if;

  insert into public.protocol_co_investigators (protocol_id, user_id, added_by, added_at, removed_at, removed_by)
  values (p_protocol_id, member.user_id, (select auth.uid()), now(), null, null)
  on conflict (protocol_id, user_id)
  do update set added_by = excluded.added_by, added_at = excluded.added_at, removed_at = null, removed_by = null;

  insert into public.user_roles (user_id, role_key, assigned_by)
  values (member.user_id, 'co-investigator', (select auth.uid()))
  on conflict (user_id, role_key) do nothing;

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (
    member.user_id,
    p_protocol_id,
    'Group Update',
    'You were added as a Co-Investigator to "' || coalesce(nullif(protocol.study_title, ''), 'a protocol') || '".'
  );

  owner_role := private.owner_acting_role((select auth.uid()));
  perform private.write_audit('Added Co-Investigator', p_protocol_id, owner_role, jsonb_build_object('co_investigator_id', member.user_id));

  return member.user_id;
end;
$$;

create or replace function public.remove_co_investigator(p_protocol_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
begin
  select * into protocol from public.protocols where id = p_protocol_id for update;
  if not found or protocol.pi_user_id is distinct from (select auth.uid()) then
    raise exception 'Only the Principal Investigator can change this protocol''s group.';
  end if;

  update public.protocol_co_investigators
  set removed_at = now(), removed_by = (select auth.uid())
  where protocol_id = p_protocol_id and user_id = p_user_id and removed_at is null;

  if not found then
    raise exception 'That person is not in this group.';
  end if;

  if not exists (
    select 1 from public.protocol_co_investigators
    where user_id = p_user_id and removed_at is null
  ) then
    delete from public.user_roles where user_id = p_user_id and role_key = 'co-investigator';
  end if;

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (
    p_user_id,
    p_protocol_id,
    'Group Update',
    'You were removed as a Co-Investigator from "' || coalesce(nullif(protocol.study_title, ''), 'a protocol') || '".'
  );

  perform private.write_audit('Removed Co-Investigator', p_protocol_id, private.owner_acting_role((select auth.uid())), jsonb_build_object('co_investigator_id', p_user_id));
end;
$$;

create or replace function public.set_member_types(p_user_id uuid, p_member_types public.member_type[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  previous public.member_type[];
begin
  if not public.has_role((select auth.uid()), 'system-admin') then
    raise exception 'Only a System Administrator can change member types.';
  end if;

  select member_types into previous from public.users where id = p_user_id for update;
  if not found then
    raise exception 'Account not found.';
  end if;

  update public.users
  set member_types = coalesce((select array_agg(distinct value order by value) from unnest(p_member_types) as value), '{}')
  where id = p_user_id;

  perform private.write_audit('Changed member types', null, 'system-admin', jsonb_build_object('target_user_id', p_user_id, 'from', previous, 'to', p_member_types));
end;
$$;

revoke all on function
  public.find_account_for_group(text),
  public.add_co_investigator(uuid, text),
  public.remove_co_investigator(uuid, uuid),
  public.set_member_types(uuid, public.member_type[])
from public, anon;

grant execute on function
  public.find_account_for_group(text),
  public.add_co_investigator(uuid, text),
  public.remove_co_investigator(uuid, uuid),
  public.set_member_types(uuid, public.member_type[])
to authenticated;

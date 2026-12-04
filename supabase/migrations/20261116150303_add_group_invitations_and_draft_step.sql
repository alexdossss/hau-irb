create type public.group_invite_status as enum ('pending', 'accepted', 'declined');

alter table public.protocol_co_investigators
  add column invite_status public.group_invite_status not null default 'pending',
  add column responded_at timestamptz;

update public.protocol_co_investigators
set invite_status = 'accepted', responded_at = added_at
where removed_at is null;

alter table public.protocols
  add column draft_step smallint not null default 1 check (draft_step in (1, 2));

grant update (draft_step) on public.protocols to authenticated;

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
      and invite_status = 'accepted'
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
      on mine.protocol_id = protocols.id
      and mine.user_id = (select auth.uid())
      and mine.removed_at is null
      and mine.invite_status = 'accepted'
    left join public.protocol_co_investigators theirs
      on theirs.protocol_id = protocols.id
      and theirs.user_id = _user_id
      and theirs.removed_at is null
    where (protocols.pi_user_id = (select auth.uid()) or mine.user_id is not null)
      and (protocols.pi_user_id = _user_id or theirs.user_id is not null)
  );
$$;

create or replace function private.sync_co_investigator_role(_user_id uuid, _assigned_by uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.protocol_co_investigators
    where user_id = _user_id
      and removed_at is null
      and invite_status in ('pending', 'accepted')
  ) then
    insert into public.user_roles (user_id, role_key, assigned_by)
    values (_user_id, 'co-investigator', _assigned_by)
    on conflict (user_id, role_key) do nothing;
  else
    delete from public.user_roles where user_id = _user_id and role_key = 'co-investigator';
  end if;
end;
$$;

revoke all on function private.sync_co_investigator_role(uuid, uuid) from public, anon, authenticated;

create or replace function public.search_accounts_for_group(p_query text)
returns table (user_id uuid, full_name text, email text, public_account_id text, affiliation text, is_external boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  pattern text := '%' || replace(replace(replace(lower(btrim(coalesce(p_query, ''))), '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  if not (public.has_role((select auth.uid()), 'principal-investigator') or public.has_role((select auth.uid()), 'external')) then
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
    exists (select 1 from public.user_roles roles where roles.user_id = users.id and roles.role_key = 'external')
  from public.users users
  where users.account_status = 'active'
    and users.id <> (select auth.uid())
    and exists (
      select 1 from public.user_roles roles
      where roles.user_id = users.id and roles.role_key in ('principal-investigator', 'external')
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

create or replace function public.add_co_investigator(p_protocol_id uuid, p_identifier text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  member record;
  inviter text;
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
    where protocol_id = p_protocol_id and user_id = member.user_id and removed_at is null and invite_status = 'accepted'
  ) then
    raise exception '% is already in this group.', member.full_name;
  end if;
  if exists (
    select 1 from public.protocol_co_investigators
    where protocol_id = p_protocol_id and user_id = member.user_id and removed_at is null and invite_status = 'pending'
  ) then
    raise exception '% already has a pending invitation to this group.', member.full_name;
  end if;

  insert into public.protocol_co_investigators (protocol_id, user_id, added_by, added_at, removed_at, removed_by, invite_status, responded_at)
  values (p_protocol_id, member.user_id, (select auth.uid()), now(), null, null, 'pending', null)
  on conflict (protocol_id, user_id)
  do update set added_by = excluded.added_by, added_at = excluded.added_at, removed_at = null, removed_by = null, invite_status = 'pending', responded_at = null;

  perform private.sync_co_investigator_role(member.user_id, (select auth.uid()));

  select full_name into inviter from public.users where id = (select auth.uid());

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (
    member.user_id,
    p_protocol_id,
    'Group Invitation',
    coalesce(inviter, 'A Principal Investigator') || ' invited you to join "' || coalesce(nullif(protocol.study_title, ''), 'a protocol')
      || '" as a Co-Investigator. Accept or decline it in your Co-Investigator dashboard.'
  );

  perform private.write_audit('Invited Co-Investigator', p_protocol_id, private.owner_acting_role((select auth.uid())), jsonb_build_object('co_investigator_id', member.user_id));

  return member.user_id;
end;
$$;

create or replace function public.respond_to_group_invitation(p_protocol_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  member_name text;
begin
  select * into protocol from public.protocols where id = p_protocol_id;

  update public.protocol_co_investigators
  set invite_status = case when p_accept then 'accepted' else 'declined' end::public.group_invite_status,
      responded_at = now()
  where protocol_id = p_protocol_id
    and user_id = (select auth.uid())
    and removed_at is null
    and invite_status = 'pending';

  if not found then
    raise exception 'This invitation is no longer open.';
  end if;

  perform private.sync_co_investigator_role((select auth.uid()), protocol.pi_user_id);

  select full_name into member_name from public.users where id = (select auth.uid());

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (
    protocol.pi_user_id,
    p_protocol_id,
    'Group Update',
    coalesce(member_name, 'A Co-Investigator') || case when p_accept then ' accepted' else ' declined' end
      || ' your invitation to join "' || coalesce(nullif(protocol.study_title, ''), 'your protocol') || '" as a Co-Investigator.'
  );

  perform private.write_audit(
    case when p_accept then 'Accepted group invitation' else 'Declined group invitation' end,
    p_protocol_id,
    'co-investigator',
    '{}'
  );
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
  previous public.group_invite_status;
  owner_name text;
begin
  select * into protocol from public.protocols where id = p_protocol_id for update;
  if not found or protocol.pi_user_id is distinct from (select auth.uid()) then
    raise exception 'Only the Principal Investigator can change this protocol''s group.';
  end if;

  select invite_status into previous
  from public.protocol_co_investigators
  where protocol_id = p_protocol_id and user_id = p_user_id and removed_at is null;

  if previous is null then
    raise exception 'That person is not in this group.';
  end if;

  update public.protocol_co_investigators
  set removed_at = now(), removed_by = (select auth.uid())
  where protocol_id = p_protocol_id and user_id = p_user_id and removed_at is null;

  perform private.sync_co_investigator_role(p_user_id, (select auth.uid()));

  if previous <> 'declined' then
    select full_name into owner_name from public.users where id = (select auth.uid());
    insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
    values (
      p_user_id,
      p_protocol_id,
      'Group Update',
      case
        when previous = 'pending' then coalesce(owner_name, 'The Principal Investigator') || ' cancelled your invitation to join "'
        else coalesce(owner_name, 'The Principal Investigator') || ' removed you as a Co-Investigator from "'
      end || coalesce(nullif(protocol.study_title, ''), 'a protocol') || '".'
    );
  end if;

  perform private.write_audit(
    case when previous = 'pending' then 'Cancelled group invitation' else 'Removed Co-Investigator' end,
    p_protocol_id,
    private.owner_acting_role((select auth.uid())),
    jsonb_build_object('co_investigator_id', p_user_id)
  );
end;
$$;

create or replace function public.leave_protocol_group(p_protocol_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  member_name text;
begin
  select * into protocol from public.protocols where id = p_protocol_id;

  update public.protocol_co_investigators
  set removed_at = now(), removed_by = (select auth.uid())
  where protocol_id = p_protocol_id
    and user_id = (select auth.uid())
    and removed_at is null
    and invite_status = 'accepted';

  if not found then
    raise exception 'You are not in this group.';
  end if;

  perform private.sync_co_investigator_role((select auth.uid()), protocol.pi_user_id);

  select full_name into member_name from public.users where id = (select auth.uid());

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (
    protocol.pi_user_id,
    p_protocol_id,
    'Group Update',
    coalesce(member_name, 'A Co-Investigator') || ' left the group for "' || coalesce(nullif(protocol.study_title, ''), 'your protocol') || '".'
  );

  perform private.write_audit('Left protocol group', p_protocol_id, 'co-investigator', '{}');
end;
$$;

create or replace function public.get_my_group_invitations()
returns table (protocol_id uuid, study_title text, protocol_code text, pi_name text, pi_email text, invited_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select protocols.id, protocols.study_title, protocols.protocol_code, owners.full_name, owners.email, members.added_at
  from public.protocol_co_investigators members
  join public.protocols protocols on protocols.id = members.protocol_id
  join public.users owners on owners.id = protocols.pi_user_id
  where members.user_id = (select auth.uid())
    and members.removed_at is null
    and members.invite_status = 'pending'
  order by members.added_at desc;
$$;

create or replace function public.submit_protocol(p_protocol_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  missing public.document_type[];
  owner_role text;
  waiting text;
begin
  select *
  into protocol
  from public.protocols
  where id = p_protocol_id
  for update;

  if not found or protocol.pi_user_id is distinct from (select auth.uid()) then
    raise exception 'Only the Principal Investigator can submit this protocol.';
  end if;

  if protocol.status not in ('draft', 'returned_incomplete') then
    raise exception 'This protocol has already been submitted.';
  end if;

  if nullif(btrim(protocol.study_title), '') is null then
    raise exception 'Enter the study title.';
  end if;

  if (select count(*) from public.protocol_screening_answers where protocol_id = p_protocol_id) < 5 then
    raise exception 'Answer all five screening questions.';
  end if;

  select string_agg(users.full_name, ', ')
  into waiting
  from public.protocol_co_investigators members
  join public.users users on users.id = members.user_id
  where members.protocol_id = p_protocol_id
    and members.removed_at is null
    and members.invite_status = 'pending';

  if waiting is not null then
    raise exception 'Waiting for % to accept the group invitation. Cancel the invitation in Research team to submit without them.', waiting;
  end if;

  select coalesce(array_agg(required_type), '{}')
  into missing
  from unnest(private.required_document_types(p_protocol_id)) as required_type
  where required_type <> all (private.present_document_types(p_protocol_id));

  if cardinality(missing) > 0 then
    raise exception 'Missing required documents: %', array_to_string(missing, ', ');
  end if;

  owner_role := private.owner_acting_role((select auth.uid()));

  insert into public.completeness_checks (protocol_id, automated_result, missing_document_types)
  values (p_protocol_id, 'complete', '{}');

  update public.protocols
  set submitted_at = coalesce(submitted_at, now())
  where id = p_protocol_id;

  perform private.set_protocol_status(p_protocol_id, 'submitted', owner_role);
  perform private.write_audit('Submitted protocol', p_protocol_id, owner_role, jsonb_build_object('previous_status', protocol.status));
end;
$$;

revoke all on function
  public.search_accounts_for_group(text),
  public.respond_to_group_invitation(uuid, boolean),
  public.leave_protocol_group(uuid),
  public.get_my_group_invitations()
from public, anon;

grant execute on function
  public.search_accounts_for_group(text),
  public.respond_to_group_invitation(uuid, boolean),
  public.leave_protocol_group(uuid),
  public.get_my_group_invitations()
to authenticated;

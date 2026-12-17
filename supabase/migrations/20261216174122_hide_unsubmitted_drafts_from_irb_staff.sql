create or replace function private.can_staff_view_protocol(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select private.is_protocol_staff()
    and exists (
      select 1
      from public.protocols protocols
      where protocols.id = _protocol_id
        and protocols.submitted_at is not null
    );
$function$;

revoke all on function private.can_staff_view_protocol(uuid) from public, anon;
grant execute on function private.can_staff_view_protocol(uuid) to authenticated;

create or replace function private.can_view_protocol(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select private.is_protocol_member(_protocol_id)
    or private.can_staff_view_protocol(_protocol_id)
    or private.is_assigned_to_protocol(_protocol_id)
    or private.is_board_member_for_protocol(_protocol_id)
    or private.is_exempt_designee(_protocol_id);
$function$;

create or replace function private.can_view_protocol_files(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select private.is_protocol_member(_protocol_id)
    or private.can_staff_view_protocol(_protocol_id)
    or private.is_board_member_for_protocol(_protocol_id)
    or private.is_exempt_designee(_protocol_id)
    or exists (
      select 1
      from public.reviewer_assignments assignment
      join public.coi_declarations declaration on declaration.assignment_id = assignment.id
      where assignment.protocol_id = _protocol_id
        and assignment.assignee_user_id = (select auth.uid())
        and assignment.accepted
        and not declaration.has_conflict
        and (
          (assignment.assignment_role = 'primary_reviewer' and public.has_role((select auth.uid()), 'irb-reviewer'))
          or (assignment.assignment_role = 'independent_consultant' and public.has_role((select auth.uid()), 'independent-consultant'))
        )
    );
$function$;

create or replace function public.get_group_members(p_protocol_id uuid)
returns table(user_id uuid, full_name text, email text, public_account_id text, added_at timestamp with time zone, invite_status group_invite_status, responded_at timestamp with time zone)
language plpgsql
stable
security definer
set search_path to ''
as $function$
begin
  if not (private.is_protocol_member(p_protocol_id) or private.can_staff_view_protocol(p_protocol_id)) then
    raise exception 'This protocol was not found.';
  end if;

  return query
  select members.user_id, users.full_name, users.email, users.public_account_id,
    members.added_at, members.invite_status, members.responded_at
  from public.protocol_co_investigators members
  join public.users users on users.id = members.user_id
  where members.protocol_id = p_protocol_id
    and members.removed_at is null
  order by members.added_at;
end;
$function$;

alter policy "Members and staff can read Co-Investigators" on public.protocol_co_investigators
using (
  (private.is_active() and user_id = (select auth.uid()))
  or private.is_protocol_member(protocol_id)
  or private.can_staff_view_protocol(protocol_id)
);

insert into public.user_roles (user_id, role_key, assigned_by)
select user_id, 'irb-reviewer', assigned_by
from public.user_roles
where role_key = 'full-board-member'
on conflict (user_id, role_key) do nothing;

delete from public.user_roles where role_key = 'full-board-member';
delete from public.roles where role_key = 'full-board-member';

create or replace function private.is_meeting_member(_meeting_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role((select auth.uid()), 'irb-reviewer')
    and exists (
      select 1 from public.meeting_members
      where meeting_id = _meeting_id and user_id = (select auth.uid())
    );
$$;

create or replace function private.is_board_member_for_protocol(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role((select auth.uid()), 'irb-reviewer')
    and exists (
      select 1
      from public.meeting_agenda_items items
      join public.meeting_members members on members.meeting_id = items.meeting_id
      join public.protocols protocols on protocols.id = items.protocol_id
      where items.protocol_id = _protocol_id
        and members.user_id = (select auth.uid())
        and protocols.review_type = 'full_board'
    );
$$;

alter policy "Members read their own deliberations and staff read all" on public.board_deliberations
  using (
    (member_user_id = (select auth.uid()) and public.has_role((select auth.uid()), 'irb-reviewer'))
    or private.is_protocol_staff()
  );

create or replace function public.search_accounts_for_group(p_query text)
returns table (
  user_id uuid,
  full_name text,
  email text,
  public_account_id text,
  affiliation text,
  is_external boolean,
  is_irb_member boolean
)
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
    exists (select 1 from public.user_roles roles where roles.user_id = users.id and roles.role_key = 'external'),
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

create or replace function private.required_document_types(_protocol_id uuid)
returns public.document_type[]
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  required public.document_type[] := array[
    'application_form',
    'protocol_assessment_pi',
    'icf_assessment_pi',
    'study_protocol',
    'research_instruments',
    'workflow_diagram',
    'team_cvs',
    'proof_of_payment'
  ]::public.document_type[];
begin
  if exists (select 1 from public.protocol_screening_answers where protocol_id = _protocol_id and condition = 'human_participants' and answer) then
    required := required || array['informed_consent_english', 'informed_consent_local']::public.document_type[];
  end if;

  if exists (select 1 from public.protocol_screening_answers where protocol_id = _protocol_id and condition = 'minors' and answer) then
    required := required || array['assent_form', 'parental_consent']::public.document_type[];
  end if;

  if exists (select 1 from public.protocol_screening_answers where protocol_id = _protocol_id and condition = 'personal_data' and answer) then
    required := required || 'privacy_documentation'::public.document_type;
  end if;

  if exists (select 1 from public.protocol_screening_answers where protocol_id = _protocol_id and condition = 'incentives' and answer) then
    required := required || 'incentive_documentation'::public.document_type;
  end if;

  return required;
end;
$$;

alter table public.reviewer_assignments
  add column withdrawn_at timestamptz,
  add column withdrawn_by uuid references public.users (id) on delete set null,
  add constraint reviewer_assignments_withdrawn_not_active check (withdrawn_at is null or accepted is false);

create index reviewer_assignments_withdrawn_by_idx on public.reviewer_assignments (withdrawn_by);

create or replace function public.withdraw_assignment(p_assignment_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  assignment record;
  protocol record;
  v_reason text := nullif(btrim(p_reason), '');
  assignee_name text;
  role_label text;
begin
  if not public.has_role((select auth.uid()), 'irb-chairperson') then
    raise exception 'Only the IRB Chairperson can withdraw an assignment.';
  end if;

  select * into assignment from public.reviewer_assignments where id = p_assignment_id for update;
  if not found then
    raise exception 'This assignment was not found.';
  end if;

  select * into protocol from public.protocols where id = assignment.protocol_id for update;

  if private.is_protocol_group_member(protocol.id, (select auth.uid())) then
    raise exception 'You are part of this protocol''s research team and cannot act on its review.';
  end if;

  if protocol.status <> 'under_review' or assignment.review_round <> private.current_review_round(protocol.id) then
    raise exception 'This protocol is no longer under review.';
  end if;

  if assignment.accepted is false then
    raise exception 'This assignment is no longer active.';
  end if;

  if exists (select 1 from public.reviews where assignment_id = p_assignment_id and submitted_at is not null) then
    raise exception 'A submitted review cannot be withdrawn.';
  end if;

  if v_reason is null then
    raise exception 'Enter the reason for withdrawing this assignment.';
  end if;

  update public.reviewer_assignments
  set accepted = false,
      decline_reason = v_reason,
      withdrawn_at = now(),
      withdrawn_by = (select auth.uid())
  where id = p_assignment_id;

  select full_name into assignee_name from public.users where id = assignment.assignee_user_id;
  role_label := case when assignment.assignment_role = 'independent_consultant' then 'Independent Consultant' else 'primary reviewer' end;

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (
    assignment.assignee_user_id,
    protocol.id,
    'Reviewer Assignment',
    'The Chairperson withdrew your assignment as ' || role_label || ' of protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '": ' || v_reason
  );

  perform private.notify_role('irb-secretariat', protocol.id, 'Reviewer Assignment',
    'The Chairperson withdrew ' || assignee_name || ' as ' || role_label || ' of protocol ' || coalesce(protocol.protocol_code, '') || ': ' || v_reason);

  perform private.write_audit('Withdrew review assignment', protocol.id, 'irb-chairperson',
    jsonb_build_object('assignment_id', p_assignment_id, 'assignee_user_id', assignment.assignee_user_id, 'reason', v_reason));
end;
$$;

revoke all on function public.withdraw_assignment(uuid, text) from public, anon;
grant execute on function public.withdraw_assignment(uuid, text) to authenticated;

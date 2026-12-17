create or replace function private.is_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.users
    where id = (select auth.uid()) and account_status = 'active'
  );
$$;

revoke all on function private.is_active() from public, anon;
grant execute on function private.is_active() to authenticated;

create or replace function private.write_audit(
  _action text,
  _protocol_id uuid,
  _acting_role text,
  _details jsonb default '{}'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not private.is_active() then
    raise exception 'This account is not active.';
  end if;

  insert into public.audit_logs (user_id, acting_role, protocol_id, action, details)
  values ((select auth.uid()), _acting_role, _protocol_id, _action, coalesce(_details, '{}'));
end;
$$;

create or replace function private.review_type_label(_type public.review_type)
returns text
language sql
immutable
set search_path = ''
as $$
  select case _type
    when 'exempt' then 'Exempt from Review'
    when 'expedited' then 'Expedited Review'
    when 'full_board' then 'Full Review'
  end;
$$;

create or replace function private.is_protocol_member(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_active() and (exists (
    select 1 from public.protocols
    where id = _protocol_id and pi_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.protocol_co_investigators
    where protocol_id = _protocol_id
      and user_id = (select auth.uid())
      and removed_at is null
      and invite_status = 'accepted'
  ));
$$;

create or replace function private.is_assignee(_assignment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_active() and exists (
    select 1 from public.reviewer_assignments
    where id = _assignment_id and assignee_user_id = (select auth.uid())
  );
$$;

create or replace function private.is_exempt_designee(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_active() and exists (
    select 1 from public.protocols
    where id = _protocol_id
      and exempt_designee_id = (select auth.uid())
      and status = 'for_classification'
  );
$$;

create or replace function private.shares_protocol_with(_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_active() and exists (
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
      and theirs.invite_status = 'accepted'
    where (protocols.pi_user_id = (select auth.uid()) or mine.user_id is not null)
      and (protocols.pi_user_id = _user_id or theirs.user_id is not null)
  );
$$;

create or replace function private.chain_audit_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  last_hash text;
begin
  perform pg_advisory_xact_lock(hashtext('public.audit_logs'));
  new.id := nextval(pg_get_serial_sequence('public.audit_logs', 'id'));
  select entry_hash into last_hash from public.audit_logs order by id desc limit 1;
  new.previous_hash := coalesce(last_hash, '');
  new.entry_hash := encode(extensions.digest(
    new.previous_hash || '|' || new.id::text || '|' || coalesce(new.user_id::text, '') || '|' || coalesce(new.acting_role, '') || '|'
      || coalesce(new.protocol_id::text, '') || '|' || new.action || '|' || coalesce(new.details::text, '') || '|' || new.created_at::text,
    'sha256'), 'hex');
  return new;
end;
$$;

create or replace function private.reviewer_ready_assignment(_assignment_id uuid, _role text)
returns public.reviewer_assignments
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  assignment public.reviewer_assignments;
begin
  select * into assignment from public.reviewer_assignments where id = _assignment_id;
  if not found
    or assignment.assignee_user_id is distinct from (select auth.uid())
    or not public.has_role((select auth.uid()), _role)
    or assignment.assignment_role <> (case when _role = 'independent-consultant' then 'independent_consultant' else 'primary_reviewer' end)::public.assignment_role then
    raise exception 'This assignment was not found.';
  end if;

  if assignment.accepted is distinct from true then
    raise exception 'This assignment is not active.';
  end if;

  if not exists (select 1 from public.coi_declarations where assignment_id = _assignment_id and not has_conflict) then
    raise exception 'Declare your conflict of interest first.';
  end if;

  if private.is_protocol_group_member(assignment.protocol_id, (select auth.uid())) then
    raise exception 'You are part of this protocol''s research team and cannot review it.';
  end if;

  if not exists (select 1 from public.protocols where id = assignment.protocol_id and status = 'under_review') then
    raise exception 'This protocol is no longer under review.';
  end if;

  return assignment;
end;
$$;

create or replace function private.has_review_pair(_protocol_id uuid, _submitted_only boolean)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(bool_or('scientist' = any(users.member_types)), false)
    and coalesce(bool_or('non_scientist' = any(users.member_types) and not 'scientist' = any(users.member_types)), false)
  from public.reviewer_assignments assignment
  join public.users users on users.id = assignment.assignee_user_id
  where assignment.protocol_id = _protocol_id
    and assignment.assignment_role = 'primary_reviewer'
    and (
      (not _submitted_only and assignment.accepted is distinct from false)
      or exists (select 1 from public.reviews done where done.assignment_id = assignment.id and done.submitted_at is not null)
    );
$$;

revoke all on function private.has_review_pair(uuid, boolean) from public, anon, authenticated;

create or replace function public.assign_reviewers(
  p_protocol_id uuid,
  p_reviewer_ids uuid[],
  p_due_date date default null,
  p_consultant_id uuid default null,
  p_consultant_question text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  v_round smallint;
  due date := coalesce(p_due_date, (now() at time zone 'Asia/Manila')::date + 14);
  reviewer uuid;
  reviewer_name text;
  label text;
  response_days int;
  added int := 0;
  scientists int;
  non_scientists int;
  total int;
  question text := nullif(btrim(p_consultant_question), '');
begin
  if not public.has_role((select auth.uid()), 'irb-chairperson') then
    raise exception 'Only the IRB Chairperson can assign reviewers.';
  end if;

  select * into protocol from public.protocols where id = p_protocol_id for update;
  if not found
    or protocol.review_type is null
    or protocol.review_type not in ('expedited', 'full_board')
    or protocol.status not in ('for_classification', 'under_review') then
    raise exception 'Only protocols classified for Expedited or Full review can be assigned.';
  end if;

  if private.is_protocol_group_member(p_protocol_id, (select auth.uid())) then
    raise exception 'You are part of this protocol''s research team and cannot act on its review.';
  end if;

  if due <= (now() at time zone 'Asia/Manila')::date then
    raise exception 'The review deadline must be after today.';
  end if;

  if p_consultant_id is not null and question is null then
    raise exception 'Enter the question for the Independent Consultant.';
  end if;

  label := private.review_type_label(protocol.review_type);
  response_days := case when protocol.review_type = 'expedited' then 2 else 3 end;
  v_round := private.current_review_round(p_protocol_id);

  foreach reviewer in array coalesce(p_reviewer_ids, '{}') loop
    select users.full_name into reviewer_name
    from public.users users
    where users.id = reviewer and users.account_status = 'active' and private.user_has_role(users.id, 'irb-reviewer');

    if reviewer_name is null then
      raise exception 'Every primary reviewer must be an active IRB Reviewer.';
    end if;

    if private.is_protocol_group_member(p_protocol_id, reviewer) then
      raise exception '% is part of this protocol''s research team and cannot review it.', reviewer_name;
    end if;

    if exists (select 1 from public.reviewer_assignments where protocol_id = p_protocol_id and assignee_user_id = reviewer and review_round = v_round) then
      raise exception '% was already assigned to this protocol.', reviewer_name;
    end if;

    insert into public.reviewer_assignments (protocol_id, assignee_user_id, assigned_by, assignment_role, review_round, due_date)
    values (p_protocol_id, reviewer, (select auth.uid()), 'primary_reviewer', v_round, due);

    insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
    values (
      reviewer,
      p_protocol_id,
      'Reviewer Assignment',
      'You were assigned as a primary reviewer for protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title
        || '" (' || label || '). Accept or decline within ' || response_days || ' days. The review is due ' || to_char(due, 'FMMonth FMDD, YYYY') || '.'
    );

    added := added + 1;
  end loop;

  if p_consultant_id is not null then
    select users.full_name into reviewer_name
    from public.users users
    where users.id = p_consultant_id and users.account_status = 'active' and private.user_has_role(users.id, 'independent-consultant');

    if reviewer_name is null then
      raise exception 'The Independent Consultant must be an active account with that role.';
    end if;

    if private.is_protocol_group_member(p_protocol_id, p_consultant_id) then
      raise exception '% is part of this protocol''s research team and cannot be its consultant.', reviewer_name;
    end if;

    if exists (select 1 from public.reviewer_assignments where protocol_id = p_protocol_id and assignee_user_id = p_consultant_id and review_round = v_round) then
      raise exception '% was already assigned to this protocol.', reviewer_name;
    end if;

    insert into public.reviewer_assignments (protocol_id, assignee_user_id, assigned_by, assignment_role, review_round, due_date, consultant_question)
    values (p_protocol_id, p_consultant_id, (select auth.uid()), 'independent_consultant', v_round, due, question);

    insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
    values (
      p_consultant_id,
      p_protocol_id,
      'Reviewer Assignment',
      'You were invited as an Independent Consultant for protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title
        || '". Accept or decline within ' || response_days || ' days. Your opinion is due ' || to_char(due, 'FMMonth FMDD, YYYY') || '.'
    );

    added := added + 1;
  end if;

  if added = 0 then
    raise exception 'Choose at least one reviewer.';
  end if;

  select
    count(*),
    count(*) filter (where 'scientist' = any(users.member_types)),
    count(*) filter (where 'non_scientist' = any(users.member_types))
  into total, scientists, non_scientists
  from public.reviewer_assignments assignment
  join public.users users on users.id = assignment.assignee_user_id
  where assignment.protocol_id = p_protocol_id
    and assignment.review_round = v_round
    and assignment.assignment_role = 'primary_reviewer'
    and assignment.accepted is distinct from false;

  if total < 2 or scientists < 1 or non_scientists < 1 then
    raise exception '% needs at least two primary reviewers: a scientist and a non-scientist (SOP 4.1 and 4.2).', label;
  end if;

  if protocol.status = 'for_classification' then
    perform private.set_protocol_status(p_protocol_id, 'under_review', 'irb-chairperson', label);

    insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
    values (
      protocol.pi_user_id,
      p_protocol_id,
      'Status Update',
      'Protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" is now under ' || label || '.'
    );
  end if;

  if coalesce(array_length(p_reviewer_ids, 1), 0) > 0 then
    perform private.notify_role('irb-secretariat', p_protocol_id, 'Reviewer Assignment',
      'Reviewers were assigned to protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title
        || '". Send them the Primary Reviewer Appointment and the protocol documents.');
  else
    perform private.notify_role('irb-secretariat', p_protocol_id, 'Reviewer Assignment',
      'An Independent Consultant was invited for protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '".');
  end if;

  perform private.write_audit(
    'Assigned reviewers',
    p_protocol_id,
    'irb-chairperson',
    jsonb_build_object('reviewer_ids', to_jsonb(p_reviewer_ids), 'consultant_id', p_consultant_id, 'due_date', due, 'review_round', v_round)
  );
end;
$$;

create or replace function public.issue_decision(
  p_protocol_id uuid,
  p_decision public.review_recommendation,
  p_summary text,
  p_items jsonb default '[]'::jsonb,
  p_approval_start date default null,
  p_approval_end date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  v_round smallint;
  v_summary text := nullif(btrim(p_summary), '');
  waiting text;
  v_decision_id uuid;
  item jsonb;
  item_index int := 0;
  next_status public.protocol_status;
  letter text;
  label text;
  message text;
begin
  if not public.has_role((select auth.uid()), 'irb-chairperson') then
    raise exception 'Only the IRB Chairperson can issue a decision.';
  end if;

  select * into protocol from public.protocols where id = p_protocol_id for update;
  if not found then
    raise exception 'This protocol was not found.';
  end if;

  if private.is_protocol_group_member(p_protocol_id, (select auth.uid())) then
    raise exception 'You are part of this protocol''s research team and cannot act on its review.';
  end if;

  if protocol.review_type = 'full_board' then
    raise exception 'Full review decisions are recorded after the full-board meeting.';
  end if;

  if protocol.review_type is distinct from 'expedited'
    or not (protocol.status = 'under_review' or (protocol.status = 'resubmitted' and protocol.resubmission_logged_at is not null)) then
    raise exception 'This protocol is not waiting for a decision.';
  end if;

  v_round := private.current_review_round(p_protocol_id);

  if protocol.status = 'under_review' then
    select string_agg(users.full_name, ', ')
    into waiting
    from public.reviewer_assignments assignment
    join public.users users on users.id = assignment.assignee_user_id
    where assignment.protocol_id = p_protocol_id
      and assignment.review_round = v_round
      and assignment.assignment_role = 'primary_reviewer'
      and assignment.accepted is distinct from false
      and not exists (select 1 from public.reviews done where done.assignment_id = assignment.id and done.submitted_at is not null);

    if waiting is not null then
      raise exception 'Waiting for the reviews of %.', waiting;
    end if;

    if not exists (
      select 1 from public.reviewer_assignments assignment
      join public.reviews done on done.assignment_id = assignment.id and done.submitted_at is not null
      where assignment.protocol_id = p_protocol_id and assignment.review_round = v_round and assignment.assignment_role = 'primary_reviewer'
    ) then
      raise exception 'No primary review has been submitted yet.';
    end if;
  end if;

  if not private.has_review_pair(p_protocol_id, true) then
    raise exception 'A scientist and a non-scientist review are both needed before the decision (SOP 4.1). Assign a replacement reviewer first.';
  end if;

  if v_summary is null then
    raise exception 'Write the consolidated summary.';
  end if;

  if p_decision = 'approval' then
    if p_approval_start is null or p_approval_end is null then
      raise exception 'Enter the approved period.';
    end if;
    if p_approval_end <= p_approval_start then
      raise exception 'The approved period must end after it starts.';
    end if;
    if p_approval_end <= (now() at time zone 'Asia/Manila')::date then
      raise exception 'The approved period must end after today.';
    end if;
  end if;

  if p_decision in ('minor_modification', 'major_modification') then
    if jsonb_typeof(coalesce(p_items, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_items, '[]'::jsonb)) = 0 then
      raise exception 'Add at least one required modification.';
    end if;
    for item in select * from jsonb_array_elements(p_items) loop
      if nullif(btrim(coalesce(item ->> 'details', '')), '') is null then
        raise exception 'Describe every required modification.';
      end if;
    end loop;
  end if;

  next_status := case p_decision
    when 'approval' then 'approved'
    when 'disapproval' then 'disapproved'
    else 'for_modification'
  end::public.protocol_status;

  letter := case p_decision
    when 'approval' then 'FM-AAC-IRB-2036'
    when 'disapproval' then 'FM-AAC-IRB-2038'
    else 'FM-AAC-IRB-2037'
  end;

  label := case p_decision
    when 'approval' then 'Approval'
    when 'minor_modification' then 'Minor Modification'
    when 'major_modification' then 'Major Modification'
    else 'Disapproval'
  end;

  insert into public.decisions (protocol_id, issued_by, consolidated_recommendation, final_decision, letter_form_code, approval_start_date, approval_expiry_date, review_round)
  values (
    p_protocol_id,
    (select auth.uid()),
    v_summary,
    p_decision,
    letter,
    case when p_decision = 'approval' then p_approval_start end,
    case when p_decision = 'approval' then p_approval_end end,
    v_round
  )
  returning id into v_decision_id;

  if p_decision in ('minor_modification', 'major_modification') then
    for item in select * from jsonb_array_elements(p_items) loop
      item_index := item_index + 1;
      insert into public.modification_requests (protocol_id, decision_id, requested_by, request_details, item_number, document_section)
      values (p_protocol_id, v_decision_id, (select auth.uid()), btrim(item ->> 'details'), item_index, nullif(btrim(coalesce(item ->> 'section', '')), ''));
    end loop;
  end if;

  update public.protocols
  set resubmitted_at = case when next_status = 'for_modification' then null else resubmitted_at end,
      resubmission_logged_at = case when next_status = 'for_modification' then null else resubmission_logged_at end
  where id = p_protocol_id;

  perform private.set_protocol_status(p_protocol_id, next_status, 'irb-chairperson', label);

  message := 'The IRB decision on protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" is ' || label
    || case p_decision
      when 'approval' then '. Approved from ' || to_char(p_approval_start, 'FMMonth FMDD, YYYY') || ' to ' || to_char(p_approval_end, 'FMMonth FMDD, YYYY') || '.'
      when 'disapproval' then '. You may appeal the decision.'
      else '. Answer each required modification and upload the revised files.'
    end;

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (protocol.pi_user_id, p_protocol_id, 'IRB Decision', message);

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  select members.user_id, p_protocol_id, 'IRB Decision', message
  from public.protocol_co_investigators members
  where members.protocol_id = p_protocol_id and members.removed_at is null and members.invite_status = 'accepted';

  perform private.notify_role('irb-secretariat', p_protocol_id, 'IRB Decision',
    'The Chairperson issued ' || label || ' on protocol ' || coalesce(protocol.protocol_code, '') || '. Prepare and send the decision letter (' || letter || ').');

  perform private.write_audit('Issued decision', p_protocol_id, 'irb-chairperson',
    jsonb_build_object('decision', p_decision, 'decision_id', v_decision_id, 'review_round', v_round));

  return v_decision_id;
end;
$$;

create or replace function public.send_to_original_reviewers(p_protocol_id uuid, p_due_date date default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  previous_round smallint;
  due date := coalesce(p_due_date, (now() at time zone 'Asia/Manila')::date + 14);
  added int;
begin
  if not public.has_role((select auth.uid()), 'irb-chairperson') then
    raise exception 'Only the IRB Chairperson can send a resubmission to the reviewers.';
  end if;

  select * into protocol from public.protocols where id = p_protocol_id for update;
  if not found or protocol.status <> 'resubmitted' or protocol.resubmission_logged_at is null then
    raise exception 'This resubmission is not ready for the compliance review.';
  end if;

  if private.is_protocol_group_member(p_protocol_id, (select auth.uid())) then
    raise exception 'You are part of this protocol''s research team and cannot act on its review.';
  end if;

  if protocol.review_type = 'full_board' then
    raise exception 'Full review resubmissions with major modifications go back to the full-board meeting.';
  end if;

  if due <= (now() at time zone 'Asia/Manila')::date then
    raise exception 'The review deadline must be after today.';
  end if;

  previous_round := private.current_review_round(p_protocol_id);

  insert into public.reviewer_assignments (protocol_id, assignee_user_id, assigned_by, assignment_role, review_round, due_date)
  select assignment.protocol_id, assignment.assignee_user_id, (select auth.uid()), 'primary_reviewer', previous_round + 1, due
  from public.reviewer_assignments assignment
  join public.users users on users.id = assignment.assignee_user_id
  where assignment.protocol_id = p_protocol_id
    and assignment.review_round = previous_round
    and assignment.assignment_role = 'primary_reviewer'
    and assignment.accepted
    and users.account_status = 'active'
    and private.user_has_role(users.id, 'irb-reviewer');

  get diagnostics added = row_count;
  if added = 0 then
    raise exception 'None of the original reviewers is available. Decide the compliance review yourself.';
  end if;

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  select assignment.assignee_user_id, p_protocol_id, 'Reviewer Assignment',
    'Protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title
      || '" was resubmitted. Please do the compliance review as an original reviewer. Accept or decline within 2 days. The review is due '
      || to_char(due, 'FMMonth FMDD, YYYY') || '.'
  from public.reviewer_assignments assignment
  where assignment.protocol_id = p_protocol_id and assignment.review_round = previous_round + 1;

  perform private.set_protocol_status(p_protocol_id, 'under_review', 'irb-chairperson', 'Compliance review by the original reviewers');

  perform private.write_audit('Sent resubmission to original reviewers', p_protocol_id, 'irb-chairperson',
    jsonb_build_object('review_round', previous_round + 1, 'due_date', due));
end;
$$;

create or replace function public.reopen_classification(p_protocol_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  v_reason text := nullif(btrim(p_reason), '');
  label text;
begin
  if not public.has_role((select auth.uid()), 'irb-chairperson') then
    raise exception 'Only the IRB Chairperson can reopen a classification.';
  end if;

  select * into protocol from public.protocols where id = p_protocol_id for update;
  if not found or protocol.status <> 'for_classification' or protocol.review_type is null or protocol.review_type not in ('expedited', 'full_board') then
    raise exception 'Only a protocol classified for Expedited or Full review, before reviewers are assigned, can be reopened.';
  end if;

  if private.is_protocol_group_member(p_protocol_id, (select auth.uid())) then
    raise exception 'You are part of this protocol''s research team and cannot act on its review.';
  end if;

  if exists (select 1 from public.reviewer_assignments where protocol_id = p_protocol_id and accepted is distinct from false) then
    raise exception 'Reviewers are already assigned to this protocol, so the classification cannot be reopened.';
  end if;

  if v_reason is null then
    raise exception 'Enter the reason for reopening the classification.';
  end if;

  label := private.review_type_label(protocol.review_type);

  update public.protocol_classifications
  set reopened_at = now(),
      reopened_by = (select auth.uid()),
      reopen_reason = v_reason
  where id = (
    select id from public.protocol_classifications
    where protocol_id = p_protocol_id and not is_draft and reopened_at is null
    order by classified_at desc
    limit 1
  );

  update public.protocols set review_type = null where id = p_protocol_id;

  perform private.set_protocol_status(p_protocol_id, 'for_classification', 'irb-chairperson', 'Classification reopened: ' || v_reason);

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (
    protocol.pi_user_id,
    p_protocol_id,
    'Status Update',
    'The classification of protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" (' || label || ') was reopened and the protocol is being classified again.'
  );

  perform private.notify_role('irb-secretariat', p_protocol_id, 'Status Update',
    'The Chairperson reopened the classification of protocol ' || coalesce(protocol.protocol_code, '') || ' (' || label || '): ' || v_reason);

  perform private.write_audit('Reopened classification', p_protocol_id, 'irb-chairperson',
    jsonb_build_object('previous_review_type', protocol.review_type, 'reason', v_reason));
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
    select 1 from public.reviewer_assignments
    where protocol_id = p_protocol_id and assignee_user_id = member.user_id and accepted is distinct from false
  ) then
    raise exception 'This person cannot be added to this group.';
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

create or replace function public.get_invitation_preview(p_protocol_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  membership record;
  result jsonb;
begin
  if not private.is_active() then
    raise exception 'This account is not active.';
  end if;

  select invite_status, added_at
  into membership
  from public.protocol_co_investigators
  where protocol_id = p_protocol_id
    and user_id = (select auth.uid())
    and removed_at is null
    and invite_status in ('pending', 'accepted');

  if not found then
    raise exception 'This invitation is no longer open.';
  end if;

  select jsonb_build_object(
    'invite_status', membership.invite_status,
    'invited_at', membership.added_at,
    'protocol', jsonb_build_object(
      'id', protocols.id,
      'study_title', protocols.study_title,
      'protocol_code', protocols.protocol_code,
      'status', protocols.status,
      'draft_step', protocols.draft_step,
      'research_objectives', protocols.research_objectives,
      'methodology_summary', protocols.methodology_summary,
      'target_participants', protocols.target_participants,
      'sampling_method', protocols.sampling_method,
      'sample_size', protocols.sample_size,
      'funding_source', protocols.funding_source,
      'updated_at', protocols.updated_at
    ),
    'pi', jsonb_build_object(
      'full_name', owners.full_name,
      'email', owners.email,
      'affiliation', coalesce(owners.external_institution, owners.institutional_affiliation::text)
    ),
    'screening', coalesce((
      select jsonb_agg(jsonb_build_object('condition', answers.condition, 'answer', answers.answer))
      from public.protocol_screening_answers answers
      where answers.protocol_id = protocols.id
    ), '[]'::jsonb),
    'documents', coalesce((
      select jsonb_agg(jsonb_build_object(
        'document_type', documents.document_type,
        'title', documents.title,
        'version_number', latest.version_number,
        'file_name', latest.file_name,
        'footer_version', latest.footer_version,
        'footer_date', latest.footer_date,
        'uploaded_at', latest.uploaded_at
      ) order by documents.created_at)
      from public.documents documents
      join lateral (
        select versions.*
        from public.document_versions versions
        where versions.document_id = documents.id
        order by versions.version_number desc
        limit 1
      ) latest on true
      where documents.protocol_id = protocols.id
    ), '[]'::jsonb)
  )
  into result
  from public.protocols protocols
  join public.users owners on owners.id = protocols.pi_user_id
  where protocols.id = p_protocol_id;

  return result;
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
  where private.is_active()
    and members.user_id = (select auth.uid())
    and members.removed_at is null
    and members.invite_status = 'pending'
  order by members.added_at desc;
$$;

create or replace function public.review_resubmission(p_protocol_id uuid, p_complete boolean, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  v_note text := nullif(btrim(p_note), '');
begin
  if not public.has_role((select auth.uid()), 'irb-secretariat') then
    raise exception 'Only the IRB Secretariat can check a resubmission.';
  end if;

  select * into protocol from public.protocols where id = p_protocol_id for update;
  if not found or protocol.status <> 'resubmitted' or protocol.resubmission_logged_at is not null then
    raise exception 'This protocol is not waiting for a resubmission check.';
  end if;

  if p_complete is null then
    raise exception 'Choose the result of the resubmission check.';
  end if;

  if not p_complete then
    if v_note is null then
      raise exception 'Enter what the Principal Investigator needs to fix.';
    end if;

    update public.protocols set resubmitted_at = null where id = p_protocol_id;
    update public.modification_requests
    set responded_at = null
    where decision_id = (select id from public.decisions where protocol_id = p_protocol_id order by decided_at desc limit 1);
    perform private.set_protocol_status(p_protocol_id, 'for_modification', 'irb-secretariat', v_note);

    insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
    values (protocol.pi_user_id, p_protocol_id, 'Status Update',
      'Your resubmission of protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" was returned: ' || v_note);

    perform private.write_audit('Returned resubmission', p_protocol_id, 'irb-secretariat', jsonb_build_object('reason', v_note));
    return;
  end if;

  insert into public.logbook_entries (protocol_id, entry_type, received_at, received_by)
  values (p_protocol_id, 'resubmission', protocol.resubmitted_at, (select auth.uid()));

  update public.protocols
  set resubmission_logged_at = now(),
      handled_by = (select auth.uid())
  where id = p_protocol_id;

  perform private.set_protocol_status(p_protocol_id, 'resubmitted', 'irb-secretariat', coalesce(v_note, 'Resubmission verified and logged'));

  perform private.notify_role('irb-chairperson', p_protocol_id, 'Resubmission',
    'The resubmission of protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title
      || '" was verified and logged. It is ready for the compliance review.');

  perform private.write_audit('Logged resubmission', p_protocol_id, 'irb-secretariat', '{}'::jsonb);
end;
$$;

create or replace function private.on_user_role_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.write_audit(
    case when tg_op = 'INSERT' then 'Assigned role' else 'Removed role' end,
    null,
    case when public.has_role((select auth.uid()), 'system-admin') then 'system-admin' end,
    jsonb_build_object(
      'target_user_id', coalesce(new.user_id, old.user_id),
      'role_key', coalesce(new.role_key, old.role_key)
    )
  );
  return null;
end;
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

  if protocol.status not in ('draft', 'returned_incomplete', 'returned_for_clarification') then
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

  if protocol.status = 'returned_for_clarification' then
    perform private.set_protocol_status(p_protocol_id, 'for_classification', owner_role, 'Clarification sent');

    perform private.notify_role('irb-chairperson', p_protocol_id, 'Status Update',
      'Protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" was sent back with the requested clarification and is ready for classification.');
    perform private.notify_role('irb-secretariat', p_protocol_id, 'Status Update',
      'Protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" was sent back with the requested clarification.');

    perform private.write_audit('Sent clarification', p_protocol_id, owner_role, jsonb_build_object('previous_status', protocol.status));
    return;
  end if;

  insert into public.completeness_checks (protocol_id, automated_result, missing_document_types)
  values (p_protocol_id, 'complete', '{}');

  update public.protocols
  set submitted_at = coalesce(submitted_at, now())
  where id = p_protocol_id;

  perform private.set_protocol_status(p_protocol_id, 'submitted', owner_role);
  perform private.notify_role('irb-secretariat', p_protocol_id, 'Status Update',
    '"' || protocol.study_title || '" was submitted and is waiting for the completeness check.');

  perform private.write_audit('Submitted protocol', p_protocol_id, owner_role, jsonb_build_object('previous_status', protocol.status));
end;
$$;

create or replace function public.submit_review(p_assignment_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  assignment public.reviewer_assignments;
  protocol record;
  protocol_form record;
  consent_form record;
  needs_consent boolean;
  problem text;
  reviewer_name text;
  remaining int;
begin
  assignment := private.reviewer_ready_assignment(p_assignment_id, 'irb-reviewer');

  select * into protocol_form from public.reviews where assignment_id = p_assignment_id and form_code = 'FM-AAC-IRB-2028';
  if not found then
    raise exception 'Fill in the Protocol Assessment Form (FM-AAC-IRB-2028).';
  end if;
  if protocol_form.submitted_at is not null then
    raise exception 'Your review was already submitted.';
  end if;

  problem := private.check_review_form(protocol_form.answers, 'FM-AAC-IRB-2028');
  if problem is not null then
    raise exception '%', problem;
  end if;

  if protocol_form.reviewer_classification is null then
    raise exception 'Choose whether you are reviewing as a scientist or a non-scientist.';
  end if;

  if exists (
    select 1 from public.users
    where id = (select auth.uid())
      and member_types && array['scientist', 'non_scientist']::public.member_type[]
      and not protocol_form.reviewer_classification::text = any(member_types::text[])
  ) then
    raise exception 'Choose the member type recorded for your account (scientist or non-scientist).';
  end if;

  if protocol_form.comments is null then
    raise exception 'Enter your overall comments.';
  end if;

  if protocol_form.recommended_action is null then
    raise exception 'Choose the recommended action.';
  end if;

  select coalesce(bool_or(answer), false) into needs_consent
  from public.protocol_screening_answers
  where protocol_id = assignment.protocol_id and condition = 'human_participants';

  select * into consent_form from public.reviews where assignment_id = p_assignment_id and form_code = 'FM-AAC-IRB-2029';
  if needs_consent then
    if not found then
      raise exception 'Fill in the Informed Consent Assessment Form (FM-AAC-IRB-2029).';
    end if;
    problem := private.check_review_form(consent_form.answers, 'FM-AAC-IRB-2029');
    if problem is not null then
      raise exception '%', problem;
    end if;
  end if;

  update public.reviews
  set submitted_at = now(),
      reviewer_classification = protocol_form.reviewer_classification,
      recommended_action = coalesce(recommended_action, protocol_form.recommended_action),
      updated_at = now()
  where assignment_id = p_assignment_id;

  select * into protocol from public.protocols where id = assignment.protocol_id;
  select full_name into reviewer_name from public.users where id = (select auth.uid());

  perform private.notify_role('irb-chairperson', protocol.id, 'Review Submitted',
    reviewer_name || ' submitted the review of protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '".');

  select count(*) into remaining
  from public.reviewer_assignments other
  where other.protocol_id = assignment.protocol_id
    and other.review_round = assignment.review_round
    and other.assignment_role = 'primary_reviewer'
    and other.accepted is distinct from false
    and not exists (select 1 from public.reviews done where done.assignment_id = other.id and done.submitted_at is not null);

  if remaining = 0 then
    perform private.notify_role('irb-chairperson', protocol.id, 'Review Submitted',
      case
        when private.has_review_pair(protocol.id, true) then
          'All primary reviewers submitted their reviews of protocol ' || coalesce(protocol.protocol_code, '')
            || case when protocol.review_type = 'full_board' then '. It is ready for the full-board meeting.' else '. It is ready for your decision.' end
        else
          'Protocol ' || coalesce(protocol.protocol_code, '') || ' still needs a scientist and a non-scientist review. Assign a replacement reviewer.'
      end);
  end if;

  perform private.write_audit('Submitted review', protocol.id, 'irb-reviewer', jsonb_build_object('assignment_id', p_assignment_id, 'recommended_action', protocol_form.recommended_action));
end;
$$;

create or replace function public.remind_next_party(p_protocol_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  step text;
  notice_type text := 'Status Update';
  pending integer;
begin
  if not public.has_role((select auth.uid()), 'irb-secretariat') then
    raise exception 'Only the IRB Secretariat can route protocols.';
  end if;

  select * into protocol from public.protocols where id = p_protocol_id;
  if not found then
    raise exception 'This protocol was not found.';
  end if;

  if protocol.status = 'for_classification' and protocol.review_type is null then
    step := 'classify the review type';
  elsif protocol.status = 'for_classification' then
    step := 'assign the primary reviewers';
    notice_type := 'Reviewer Assignment';
  elsif protocol.status = 'resubmitted' and protocol.resubmission_logged_at is not null then
    step := 'do the compliance review of the resubmission';
    notice_type := 'Resubmission';
  elsif protocol.status = 'under_review' and not private.has_review_pair(p_protocol_id, false) then
    step := 'assign a replacement reviewer';
    notice_type := 'Reviewer Assignment';
  elsif protocol.status = 'under_review' and protocol.review_type = 'expedited' then
    select count(*) into pending
    from public.reviewer_assignments assignment
    where assignment.protocol_id = p_protocol_id
      and assignment.review_round = private.current_review_round(p_protocol_id)
      and assignment.assignment_role = 'primary_reviewer'
      and assignment.accepted is distinct from false
      and not exists (select 1 from public.reviews done where done.assignment_id = assignment.id and done.submitted_at is not null);
    if pending > 0 then
      raise exception 'The reviews are not all in yet; the reviewers get deadline reminders automatically.';
    end if;
    step := 'consolidate the reviews and issue the decision';
    notice_type := 'Review Submitted';
  else
    raise exception 'The next step of this protocol is not the Chairperson''s.';
  end if;

  perform private.notify_role('irb-chairperson', p_protocol_id, notice_type,
    'The Secretariat routed protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" to you: please ' || step || '.');

  perform private.write_audit('Routed protocol to the Chairperson', p_protocol_id, 'irb-secretariat', jsonb_build_object('step', step));

  return step;
end;
$$;

drop function public.record_classification(uuid, public.classification_outcome, text, text, uuid);

create or replace function public.record_classification(
  p_protocol_id uuid,
  p_outcome public.classification_outcome,
  p_basis text,
  p_clarification_note text default null,
  p_assessor_id uuid default null,
  p_acting_role text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  acting text;
  assessor uuid;
  v_note text := nullif(btrim(p_clarification_note), '');
  v_basis text := nullif(btrim(p_basis), '');
  label text;
  chair_count int;
begin
  select * into protocol from public.protocols where id = p_protocol_id for update;
  if not found or protocol.status <> 'for_classification' or protocol.review_type is not null then
    raise exception 'This protocol is not waiting for classification.';
  end if;

  if public.has_role((select auth.uid()), 'irb-chairperson')
    and not (coalesce(p_acting_role, '') = 'irb-secretariat' and public.has_role((select auth.uid()), 'irb-secretariat')) then
    acting := 'irb-chairperson';
    assessor := (select auth.uid());
  elsif public.has_role((select auth.uid()), 'irb-secretariat') then
    acting := 'irb-secretariat';
    assessor := coalesce(protocol.exempt_designee_id, p_assessor_id);
    if assessor is null then
      select count(*), min(roles.user_id::text)::uuid into chair_count, assessor
      from public.user_roles roles
      join public.users users on users.id = roles.user_id
      where roles.role_key = 'irb-chairperson' and users.account_status = 'active';
      if chair_count <> 1 then
        raise exception 'Choose the IRB Chairperson this classification is recorded for.';
      end if;
    elsif protocol.exempt_designee_id is null and not private.user_has_role(assessor, 'irb-chairperson') then
      raise exception 'The Secretariat records classifications for the IRB Chairperson or the referred assessor only.';
    end if;
  elsif protocol.exempt_designee_id = (select auth.uid()) and public.has_role((select auth.uid()), 'irb-reviewer') then
    acting := 'irb-reviewer';
    assessor := (select auth.uid());
  else
    raise exception 'Only the IRB Chairperson, the Secretariat or the assigned assessor can classify this protocol.';
  end if;

  if v_basis is null then
    raise exception 'Enter the basis for the classification.';
  end if;

  if p_outcome = 'return_for_clarification' and v_note is null then
    raise exception 'Enter what the Principal Investigator needs to clarify.';
  end if;

  if private.is_protocol_group_member(p_protocol_id, assessor) then
    raise exception 'The assessor is part of this protocol''s research team and cannot classify it.';
  end if;

  update public.protocol_classifications
  set outcome = p_outcome,
      basis = v_basis,
      clarification_note = case when p_outcome = 'return_for_clarification' then v_note end,
      classified_by = (select auth.uid()),
      assessed_by = assessor,
      acting_role = acting,
      is_draft = false,
      classified_at = now(),
      updated_at = now()
  where protocol_id = p_protocol_id and is_draft;

  if not found then
    insert into public.protocol_classifications (protocol_id, outcome, form_code, basis, clarification_note, classified_by, assessed_by, acting_role, is_draft)
    values (p_protocol_id, p_outcome, 'FM-AAC-IRB-2048', v_basis, case when p_outcome = 'return_for_clarification' then v_note end, (select auth.uid()), assessor, acting, false);
  end if;

  update public.protocols set exempt_designee_id = null where id = p_protocol_id;

  if p_outcome = 'return_for_clarification' then
    perform private.set_protocol_status(p_protocol_id, 'returned_for_clarification', acting, v_note);

    insert into public.protocol_messages (protocol_id, sender_user_id, sender_role, body)
    values (p_protocol_id, (select auth.uid()), acting, v_note);

    insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
    values (
      protocol.pi_user_id,
      p_protocol_id,
      'Status Update',
      'Protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" was returned for clarification: ' || v_note
    );
  elsif p_outcome = 'exempt' then
    update public.protocols set review_type = 'exempt' where id = p_protocol_id;
    perform private.set_protocol_status(p_protocol_id, 'exempt', acting, 'Exempt from Review');

    insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
    values (
      protocol.pi_user_id,
      p_protocol_id,
      'Status Update',
      'Protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title
        || '" was determined Exempt from Review. The exemption takes effect when the signed Exempt from Review Letter is issued.'
    );

    perform private.notify_role('irb-secretariat', p_protocol_id, 'Status Update',
      'Protocol ' || coalesce(protocol.protocol_code, '') || ' was determined Exempt from Review. Prepare the Exempt from Review Letter (FM-AAC-IRB-2039) and add it to the next Exemption Report.');
  else
    label := private.review_type_label(p_outcome::text::public.review_type);
    update public.protocols set review_type = p_outcome::text::public.review_type where id = p_protocol_id;
    perform private.set_protocol_status(p_protocol_id, 'for_classification', acting, 'Classified for ' || label);

    insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
    values (
      protocol.pi_user_id,
      p_protocol_id,
      'Status Update',
      'Protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" was classified for ' || label || '.'
    );

    perform private.notify_role('irb-chairperson', p_protocol_id, 'Reviewer Assignment',
      'Protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" was classified for ' || label || ' and needs primary reviewers.',
      (select auth.uid()));
  end if;

  perform private.write_audit(
    'Recorded classification',
    p_protocol_id,
    acting,
    jsonb_build_object('outcome', p_outcome, 'assessed_by', assessor, 'basis', v_basis)
  );
end;
$$;

revoke all on function public.record_classification(uuid, public.classification_outcome, text, text, uuid, text) from public, anon;
grant execute on function public.record_classification(uuid, public.classification_outcome, text, text, uuid, text) to authenticated;

create or replace function public.get_group_members(p_protocol_id uuid)
returns table (
  user_id uuid,
  full_name text,
  email text,
  public_account_id text,
  added_at timestamptz,
  invite_status public.group_invite_status,
  responded_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (private.is_protocol_member(p_protocol_id) or private.is_protocol_staff()) then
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
$$;

revoke all on function public.get_group_members(uuid) from public, anon;
grant execute on function public.get_group_members(uuid) to authenticated;

alter policy "Protocol viewers can read protocols" on public.protocols
  using ((private.is_active() and pi_user_id = (select auth.uid())) or private.can_view_protocol(id));

alter policy "Staff and designees can read classifications" on public.protocol_classifications
  using (
    private.is_protocol_staff()
    or private.is_exempt_designee(protocol_id)
    or (private.is_active() and assessed_by = (select auth.uid()))
  );

alter policy "Members and staff can read Co-Investigators" on public.protocol_co_investigators
  using (
    (private.is_active() and user_id = (select auth.uid()))
    or private.is_protocol_member(protocol_id)
    or private.is_protocol_staff()
  );

alter policy "Assignees and staff can read assignments" on public.reviewer_assignments
  using (
    (private.is_active() and assignee_user_id = (select auth.uid()))
    or private.is_protocol_staff()
  );

alter policy "Users can update own profile" on public.users
  using (private.is_active() and id = (select auth.uid()))
  with check (private.is_active() and id = (select auth.uid()));

revoke all on public.reminder_log, public.review_clock_extensions from anon, authenticated;
grant select on public.review_clock_extensions to authenticated;
revoke execute on function private.can_view_protocol_files(uuid) from public;
grant execute on function private.can_view_protocol_files(uuid) to authenticated;

alter table public.completeness_checks
  add constraint completeness_checks_result_when_checked check (checked_at is null or secretariat_result is not null);

drop index if exists public.decisions_protocol_id_idx;
drop index if exists public.protocol_classifications_protocol_id_idx;

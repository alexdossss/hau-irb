alter table public.protocol_classifications
  add column basis text,
  add column is_draft boolean not null default false,
  add column assessed_by uuid references public.users(id) on delete set null,
  add column acting_role text references public.roles(role_key) on delete restrict,
  add column updated_at timestamptz not null default now();

alter table public.protocol_classifications
  add constraint protocol_classifications_basis_required
  check (is_draft or nullif(btrim(basis), '') is not null);

create unique index protocol_classifications_one_draft_idx
  on public.protocol_classifications (protocol_id)
  where is_draft;

create index protocol_classifications_protocol_idx
  on public.protocol_classifications (protocol_id, classified_at desc);

alter table public.reviewer_assignments
  add column decline_reason text;

alter table public.reviewer_assignments
  add constraint reviewer_assignments_decline_reason_required
  check (accepted is distinct from false or nullif(btrim(decline_reason), '') is not null);

create index reviewer_assignments_assignee_idx
  on public.reviewer_assignments (assignee_user_id, assigned_at desc);

create or replace function private.is_assigned_to_protocol(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.reviewer_assignments
    where protocol_id = _protocol_id
      and assignee_user_id = (select auth.uid())
      and accepted is distinct from false
      and (
        (assignment_role = 'primary_reviewer' and public.has_role((select auth.uid()), 'irb-reviewer'))
        or (assignment_role = 'independent_consultant' and public.has_role((select auth.uid()), 'independent-consultant'))
      )
  );
$$;

create or replace function private.is_exempt_designee(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.protocols
    where id = _protocol_id
      and exempt_designee_id = (select auth.uid())
      and status = 'for_classification'
  );
$$;

create or replace function private.notify_role(_role_key text, _protocol_id uuid, _type text, _message text, _skip_user uuid default null)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  select distinct roles.user_id, _protocol_id, _type, _message
  from public.user_roles roles
  join public.users users on users.id = roles.user_id
  where roles.role_key = _role_key
    and users.account_status = 'active'
    and roles.user_id is distinct from _skip_user;
$$;

create or replace function private.is_protocol_group_member(_protocol_id uuid, _user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.protocols where id = _protocol_id and pi_user_id = _user_id)
    or exists (
      select 1 from public.protocol_co_investigators
      where protocol_id = _protocol_id
        and user_id = _user_id
        and removed_at is null
        and invite_status <> 'declined'
    );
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
    when 'full_board' then 'Full Board Review'
  end;
$$;

revoke all on function private.notify_role(text, uuid, text, text, uuid) from public, anon, authenticated;
revoke all on function private.is_protocol_group_member(uuid, uuid) from public, anon, authenticated;
revoke all on function private.review_type_label(public.review_type) from public, anon, authenticated;

create or replace function public.get_classification_assessors(p_protocol_id uuid)
returns table(user_id uuid, full_name text, email text, member_types public.member_type[], is_chairperson boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (private.is_protocol_staff() or private.is_exempt_designee(p_protocol_id)) then
    raise exception 'Only the IRB Chairperson or Secretariat can see the assessors.';
  end if;

  return query
  select users.id, users.full_name, users.email, users.member_types,
    exists (select 1 from public.user_roles roles where roles.user_id = users.id and roles.role_key = 'irb-chairperson')
  from public.users users
  where users.account_status = 'active'
    and exists (
      select 1 from public.user_roles roles
      where roles.user_id = users.id and roles.role_key in ('irb-chairperson', 'irb-reviewer')
    )
    and not private.is_protocol_group_member(p_protocol_id, users.id)
  order by 5 desc, users.full_name;
end;
$$;

create or replace function public.save_classification_draft(
  p_protocol_id uuid,
  p_outcome public.classification_outcome,
  p_basis text default null,
  p_clarification_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  acting text;
begin
  if public.has_role((select auth.uid()), 'irb-chairperson') then
    acting := 'irb-chairperson';
  elsif public.has_role((select auth.uid()), 'irb-secretariat') then
    acting := 'irb-secretariat';
  elsif private.is_exempt_designee(p_protocol_id) then
    acting := 'irb-reviewer';
  else
    raise exception 'Only the IRB Chairperson, the Secretariat or the assigned assessor can classify this protocol.';
  end if;

  select * into protocol from public.protocols where id = p_protocol_id for update;
  if not found or protocol.status <> 'for_classification' or protocol.review_type is not null then
    raise exception 'This protocol is not waiting for classification.';
  end if;

  update public.protocol_classifications
  set outcome = p_outcome,
      basis = nullif(btrim(p_basis), ''),
      clarification_note = nullif(btrim(p_clarification_note), ''),
      classified_by = (select auth.uid()),
      acting_role = acting,
      updated_at = now()
  where protocol_id = p_protocol_id and is_draft;

  if not found then
    insert into public.protocol_classifications (protocol_id, outcome, form_code, basis, clarification_note, classified_by, acting_role, is_draft)
    values (p_protocol_id, p_outcome, 'FM-AAC-IRB-2048', nullif(btrim(p_basis), ''), nullif(btrim(p_clarification_note), ''), (select auth.uid()), acting, true);
  end if;
end;
$$;

create or replace function public.refer_exemption_assessment(p_protocol_id uuid, p_designee_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  acting text;
  designee_name text;
begin
  if public.has_role((select auth.uid()), 'irb-chairperson') then
    acting := 'irb-chairperson';
  elsif public.has_role((select auth.uid()), 'irb-secretariat') then
    acting := 'irb-secretariat';
  else
    raise exception 'Only the IRB Chairperson or Secretariat can refer an exemption assessment.';
  end if;

  select * into protocol from public.protocols where id = p_protocol_id for update;
  if not found or protocol.status <> 'for_classification' or protocol.review_type is not null then
    raise exception 'This protocol is not waiting for classification.';
  end if;

  select users.full_name into designee_name
  from public.users users
  where users.id = p_designee_id
    and users.account_status = 'active'
    and exists (
      select 1 from public.user_roles roles
      where roles.user_id = users.id and roles.role_key in ('irb-chairperson', 'irb-reviewer')
    );

  if designee_name is null then
    raise exception 'Choose an active IRB Chairperson or IRB Reviewer as the assessor.';
  end if;

  if private.is_protocol_group_member(p_protocol_id, p_designee_id) then
    raise exception '% is part of this protocol''s research team and cannot assess it.', designee_name;
  end if;

  update public.protocols set exempt_designee_id = p_designee_id where id = p_protocol_id;

  if p_designee_id is distinct from (select auth.uid()) then
    insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
    values (
      p_designee_id,
      p_protocol_id,
      'Exemption Assessment',
      'You were asked to complete the Preliminary Assessment for Exemption from Review (FM-AAC-IRB-2048) for protocol '
        || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '".'
    );
  end if;

  perform private.write_audit('Referred exemption assessment', p_protocol_id, acting, jsonb_build_object('designee_id', p_designee_id));
end;
$$;

create or replace function public.record_classification(
  p_protocol_id uuid,
  p_outcome public.classification_outcome,
  p_basis text,
  p_clarification_note text default null,
  p_assessor_id uuid default null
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

  if public.has_role((select auth.uid()), 'irb-chairperson') then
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
    elsif protocol.exempt_designee_id is null and not public.has_role(assessor, 'irb-chairperson') then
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

create or replace function public.get_reviewer_pool(p_protocol_id uuid)
returns table(
  user_id uuid,
  full_name text,
  email text,
  role_keys text[],
  member_types public.member_type[],
  active_reviews integer,
  last_assigned_at timestamptz,
  assignment_id uuid,
  assignment_status text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_protocol_staff() then
    raise exception 'Only the IRB Chairperson or Secretariat can see the reviewer list.';
  end if;

  return query
  select
    users.id,
    users.full_name,
    users.email,
    array(select roles.role_key from public.user_roles roles where roles.user_id = users.id order by roles.role_key),
    users.member_types,
    (
      select count(*)::integer
      from public.reviewer_assignments active
      join public.protocols reviewed on reviewed.id = active.protocol_id
      where active.assignee_user_id = users.id
        and active.accepted is distinct from false
        and reviewed.status = 'under_review'
        and not exists (select 1 from public.reviews done where done.assignment_id = active.id and done.submitted_at is not null)
    ),
    (select max(previous.assigned_at) from public.reviewer_assignments previous where previous.assignee_user_id = users.id),
    current_assignment.id,
    case
      when current_assignment.id is null then null
      when current_assignment.accepted is null then 'pending'
      when current_assignment.accepted then 'accepted'
      else 'declined'
    end
  from public.users users
  left join lateral (
    select assignment.id, assignment.accepted
    from public.reviewer_assignments assignment
    where assignment.protocol_id = p_protocol_id
      and assignment.assignee_user_id = users.id
    order by assignment.review_round desc, assignment.assigned_at desc
    limit 1
  ) current_assignment on true
  where users.account_status = 'active'
    and exists (
      select 1 from public.user_roles roles
      where roles.user_id = users.id and roles.role_key in ('irb-reviewer', 'independent-consultant')
    )
    and not private.is_protocol_group_member(p_protocol_id, users.id)
  order by users.full_name;
end;
$$;

create or replace function public.assign_reviewers(
  p_protocol_id uuid,
  p_reviewer_ids uuid[],
  p_due_date date default null,
  p_consultant_id uuid default null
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
begin
  if not public.has_role((select auth.uid()), 'irb-chairperson') then
    raise exception 'Only the IRB Chairperson can assign reviewers.';
  end if;

  select * into protocol from public.protocols where id = p_protocol_id for update;
  if not found
    or protocol.review_type not in ('expedited', 'full_board')
    or protocol.status not in ('for_classification', 'under_review') then
    raise exception 'Only protocols classified for Expedited or Full Board review can be assigned.';
  end if;

  if due <= (now() at time zone 'Asia/Manila')::date then
    raise exception 'The review deadline must be after today.';
  end if;

  label := private.review_type_label(protocol.review_type);
  response_days := case when protocol.review_type = 'expedited' then 2 else 3 end;

  select coalesce(max(review_round), 1) into v_round
  from public.reviewer_assignments where protocol_id = p_protocol_id;

  foreach reviewer in array coalesce(p_reviewer_ids, '{}') loop
    select users.full_name into reviewer_name
    from public.users users
    where users.id = reviewer and users.account_status = 'active' and public.has_role(users.id, 'irb-reviewer');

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
    where users.id = p_consultant_id and users.account_status = 'active' and public.has_role(users.id, 'independent-consultant');

    if reviewer_name is null then
      raise exception 'The Independent Consultant must be an active account with that role.';
    end if;

    if private.is_protocol_group_member(p_protocol_id, p_consultant_id) then
      raise exception '% is part of this protocol''s research team and cannot be its consultant.', reviewer_name;
    end if;

    if exists (select 1 from public.reviewer_assignments where protocol_id = p_protocol_id and assignee_user_id = p_consultant_id and review_round = v_round) then
      raise exception '% was already assigned to this protocol.', reviewer_name;
    end if;

    insert into public.reviewer_assignments (protocol_id, assignee_user_id, assigned_by, assignment_role, review_round, due_date)
    values (p_protocol_id, p_consultant_id, (select auth.uid()), 'independent_consultant', v_round, due);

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

  perform private.notify_role('irb-secretariat', p_protocol_id, 'Reviewer Assignment',
    'Reviewers were assigned to protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title
      || '". Send them the Primary Reviewer Appointment and the protocol documents.');

  perform private.write_audit(
    'Assigned reviewers',
    p_protocol_id,
    'irb-chairperson',
    jsonb_build_object('reviewer_ids', to_jsonb(p_reviewer_ids), 'consultant_id', p_consultant_id, 'due_date', due, 'review_round', v_round)
  );
end;
$$;

create or replace function public.respond_to_assignment(p_assignment_id uuid, p_accept boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  assignment record;
  protocol record;
  responder text;
  acting text;
  reason text := nullif(btrim(p_reason), '');
  message text;
begin
  select * into assignment from public.reviewer_assignments where id = p_assignment_id for update;
  if not found or assignment.assignee_user_id is distinct from (select auth.uid()) then
    raise exception 'This assignment was not found.';
  end if;

  acting := case when assignment.assignment_role = 'independent_consultant' then 'independent-consultant' else 'irb-reviewer' end;
  if not public.has_role((select auth.uid()), acting) then
    raise exception 'This assignment was not found.';
  end if;

  if assignment.accepted is not null then
    raise exception 'You already answered this assignment.';
  end if;

  if not p_accept and reason is null then
    raise exception 'Give the reason for declining.';
  end if;

  select * into protocol from public.protocols where id = assignment.protocol_id;
  if protocol.status <> 'under_review' then
    raise exception 'This protocol is no longer waiting for reviewers.';
  end if;

  update public.reviewer_assignments
  set accepted = p_accept,
      responded_at = now(),
      decline_reason = case when p_accept then null else reason end
  where id = p_assignment_id;

  select full_name into responder from public.users where id = (select auth.uid());

  message := responder || case when p_accept then ' accepted' else ' declined' end
    || case when assignment.assignment_role = 'independent_consultant' then ' the Independent Consultant invitation' else ' the primary reviewer assignment' end
    || ' for protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '"'
    || case when p_accept then '.' else ': ' || reason || '. Assign a replacement.' end;

  perform private.notify_role('irb-chairperson', protocol.id, 'Assignment Response', message);
  perform private.notify_role('irb-secretariat', protocol.id, 'Assignment Response', message);

  perform private.write_audit(
    case when p_accept then 'Accepted review assignment' else 'Declined review assignment' end,
    protocol.id,
    acting,
    jsonb_build_object('assignment_id', p_assignment_id, 'reason', reason)
  );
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
  perform private.write_audit('Submitted protocol', p_protocol_id, owner_role, jsonb_build_object('previous_status', protocol.status));
end;
$$;

drop policy "Staff and designees can read classifications" on public.protocol_classifications;
create policy "Staff and designees can read classifications"
  on public.protocol_classifications for select to authenticated
  using (private.is_protocol_staff() or private.is_exempt_designee(protocol_id) or assessed_by = (select auth.uid()));

revoke all on function public.get_classification_assessors(uuid) from public, anon;
revoke all on function public.save_classification_draft(uuid, public.classification_outcome, text, text) from public, anon;
revoke all on function public.refer_exemption_assessment(uuid, uuid) from public, anon;
revoke all on function public.record_classification(uuid, public.classification_outcome, text, text, uuid) from public, anon;
revoke all on function public.get_reviewer_pool(uuid) from public, anon;
revoke all on function public.assign_reviewers(uuid, uuid[], date, uuid) from public, anon;
revoke all on function public.respond_to_assignment(uuid, boolean, text) from public, anon;
grant execute on function public.get_classification_assessors(uuid) to authenticated;
grant execute on function public.save_classification_draft(uuid, public.classification_outcome, text, text) to authenticated;
grant execute on function public.refer_exemption_assessment(uuid, uuid) to authenticated;
grant execute on function public.record_classification(uuid, public.classification_outcome, text, text, uuid) to authenticated;
grant execute on function public.get_reviewer_pool(uuid) to authenticated;
grant execute on function public.assign_reviewers(uuid, uuid[], date, uuid) to authenticated;
grant execute on function public.respond_to_assignment(uuid, boolean, text) to authenticated;

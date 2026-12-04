create or replace function private.user_has_role(_user_id uuid, _role_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role_key = _role_key
  );
$$;

revoke all on function private.user_has_role(uuid, text) from public, anon, authenticated;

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

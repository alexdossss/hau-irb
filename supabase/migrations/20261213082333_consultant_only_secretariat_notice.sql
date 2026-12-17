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
    or protocol.review_type not in ('expedited', 'full_board')
    or protocol.status not in ('for_classification', 'under_review') then
    raise exception 'Only protocols classified for Expedited or Full Board review can be assigned.';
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

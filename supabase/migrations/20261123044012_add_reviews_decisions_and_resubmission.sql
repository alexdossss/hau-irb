alter table public.reviewer_assignments
  add column consultant_question text;

alter table public.coi_declarations
  add constraint coi_declarations_assignment_unique unique (assignment_id),
  add constraint coi_declarations_details_required check (not has_conflict or nullif(btrim(details), '') is not null);

alter table public.reviews
  add constraint reviews_assignment_form_unique unique (assignment_id, form_code);

alter table public.decisions
  add column review_round smallint not null default 1;

alter table public.modification_requests
  add column item_number smallint,
  add column document_section text;

create index modification_requests_decision_idx on public.modification_requests (decision_id, item_number);
create index decisions_protocol_idx on public.decisions (protocol_id, decided_at desc);

alter table public.protocols
  add column resubmitted_at timestamptz,
  add column resubmission_logged_at timestamptz;

create or replace function private.review_form_items(_form_code text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case _form_code
    when 'FM-AAC-IRB-2028' then array[
      'title', 'investigators', 'significance', 'literature_review', 'objectives', 'methodology',
      'study_population', 'inclusion_exclusion', 'data_analysis',
      'risks', 'confidentiality', 'vulnerability', 'adverse_events', 'informed_consent',
      'conflicts_of_interest', 'withdrawal', 'compensation', 'safety'
    ]
    when 'FM-AAC-IRB-2029' then array[
      'investigators', 'title', 'involves_research', 'scope', 'participant_count', 'purpose',
      'eligibility', 'procedures', 'duration', 'risks', 'compensation', 'community_benefits',
      'confidentiality', 'data_handling', 'future_use', 'right_to_refuse', 'commercial_products',
      'feedback', 'contact_person', 'irb_contact', 'language_versions', 'certificate_consent', 'certificate_assent'
    ]
    else array[]::text[]
  end;
$$;

create or replace function private.review_form_version(_form_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case _form_code
    when 'FM-AAC-IRB-2028' then 'Rev 0, effective November 15, 2025'
    when 'FM-AAC-IRB-2029' then 'Rev 0, effective November 27, 2025'
    else 'Rev 0'
  end;
$$;

create or replace function private.current_review_round(_protocol_id uuid)
returns smallint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(max(review_round), 1)::smallint from public.reviewer_assignments where protocol_id = _protocol_id;
$$;

create or replace function private.can_view_protocol_files(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_protocol_member(_protocol_id)
    or private.is_protocol_staff()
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
$$;

revoke all on function private.review_form_items(text) from public, anon, authenticated;
revoke all on function private.review_form_version(text) from public, anon, authenticated;
revoke all on function private.current_review_round(uuid) from public, anon, authenticated;
grant execute on function private.can_view_protocol_files(uuid) to authenticated;

drop policy "Protocol viewers can read documents" on public.documents;
create policy "Protocol viewers can read documents"
  on public.documents for select to authenticated
  using (private.can_view_protocol_files(protocol_id));

drop policy "Protocol viewers can read document versions" on public.document_versions;
create policy "Protocol viewers can read document versions"
  on public.document_versions for select to authenticated
  using (private.can_view_protocol_files(private.document_protocol_id(document_id)));

drop policy "Protocol viewers can read protocol files" on storage.objects;
create policy "Protocol viewers can read protocol files"
  on storage.objects for select to authenticated
  using (bucket_id = 'protocol-files' and private.can_view_protocol_files(private.try_uuid((storage.foldername(name))[1])));

drop function public.assign_reviewers(uuid, uuid[], date, uuid);

create function public.assign_reviewers(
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

create or replace function public.declare_conflict_of_interest(p_assignment_id uuid, p_has_conflict boolean, p_details text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  assignment record;
  protocol record;
  acting text;
  v_details text := nullif(btrim(p_details), '');
  responder text;
begin
  select * into assignment from public.reviewer_assignments where id = p_assignment_id for update;
  if not found or assignment.assignee_user_id is distinct from (select auth.uid()) then
    raise exception 'This assignment was not found.';
  end if;

  acting := case when assignment.assignment_role = 'independent_consultant' then 'independent-consultant' else 'irb-reviewer' end;
  if not public.has_role((select auth.uid()), acting) then
    raise exception 'This assignment was not found.';
  end if;

  if assignment.accepted is distinct from true then
    raise exception 'Accept the assignment before declaring a conflict of interest.';
  end if;

  if exists (select 1 from public.coi_declarations where assignment_id = p_assignment_id) then
    raise exception 'You already declared for this assignment.';
  end if;

  if p_has_conflict and v_details is null then
    raise exception 'Describe the conflict of interest.';
  end if;

  select * into protocol from public.protocols where id = assignment.protocol_id;
  if protocol.status <> 'under_review' then
    raise exception 'This protocol is no longer under review.';
  end if;

  insert into public.coi_declarations (assignment_id, has_conflict, details)
  values (p_assignment_id, p_has_conflict, case when p_has_conflict then v_details end);

  if p_has_conflict then
    update public.reviewer_assignments
    set accepted = false,
        decline_reason = 'Conflict of interest: ' || v_details
    where id = p_assignment_id;

    select full_name into responder from public.users where id = (select auth.uid());

    perform private.notify_role('irb-chairperson', protocol.id, 'Assignment Response',
      responder || ' declared a conflict of interest on protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title
        || '" and was recused: ' || v_details || '. Assign a replacement.');
    perform private.notify_role('irb-secretariat', protocol.id, 'Assignment Response',
      responder || ' declared a conflict of interest on protocol ' || coalesce(protocol.protocol_code, '') || ' and was recused.');
  end if;

  perform private.write_audit(
    case when p_has_conflict then 'Declared conflict of interest' else 'Declared no conflict of interest' end,
    protocol.id,
    acting,
    jsonb_build_object('assignment_id', p_assignment_id)
  );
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

  if not exists (select 1 from public.protocols where id = assignment.protocol_id and status = 'under_review') then
    raise exception 'This protocol is no longer under review.';
  end if;

  return assignment;
end;
$$;

revoke all on function private.reviewer_ready_assignment(uuid, text) from public, anon, authenticated;

create or replace function public.save_review_draft(
  p_assignment_id uuid,
  p_form_code text,
  p_answers jsonb,
  p_reviewer_classification public.reviewer_classification default null,
  p_comments text default null,
  p_recommended_action public.review_recommendation default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  assignment public.reviewer_assignments;
begin
  assignment := private.reviewer_ready_assignment(p_assignment_id, 'irb-reviewer');

  if p_form_code not in ('FM-AAC-IRB-2028', 'FM-AAC-IRB-2029') then
    raise exception 'Unknown review form.';
  end if;

  if jsonb_typeof(coalesce(p_answers, '{}'::jsonb)) <> 'object' then
    raise exception 'The form answers are not valid.';
  end if;

  if exists (select 1 from public.reviews where assignment_id = p_assignment_id and submitted_at is not null) then
    raise exception 'Your review was already submitted.';
  end if;

  insert into public.reviews (assignment_id, form_code, form_version, answers, reviewer_classification, comments, recommended_action)
  values (
    p_assignment_id,
    p_form_code,
    private.review_form_version(p_form_code),
    coalesce(p_answers, '{}'::jsonb),
    p_reviewer_classification,
    nullif(btrim(p_comments), ''),
    p_recommended_action
  )
  on conflict on constraint reviews_assignment_form_unique do update
  set answers = excluded.answers,
      reviewer_classification = excluded.reviewer_classification,
      comments = excluded.comments,
      recommended_action = excluded.recommended_action,
      updated_at = now();
end;
$$;

create or replace function private.check_review_form(_answers jsonb, _form_code text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  item text;
  entry jsonb;
  value text;
  allowed text[] := case when _form_code = 'FM-AAC-IRB-2028' then array['adequate', 'revise', 'na'] else array['yes', 'no', 'na'] end;
  needs_comment text := case when _form_code = 'FM-AAC-IRB-2028' then 'revise' else 'no' end;
begin
  foreach item in array private.review_form_items(_form_code) loop
    entry := _answers -> item;
    value := entry ->> case when _form_code = 'FM-AAC-IRB-2028' then 'rating' else 'answer' end;
    if value is null or not (value = any(allowed)) then
      return 'Answer every item of ' || _form_code || '.';
    end if;
    if value = needs_comment and nullif(btrim(coalesce(entry ->> 'comment', '')), '') is null then
      return 'Add a comment to every item marked "' || case when needs_comment = 'revise' then 'Revise' else 'No' end || '" in ' || _form_code || '.';
    end if;
  end loop;
  return null;
end;
$$;

revoke all on function private.check_review_form(jsonb, text) from public, anon, authenticated;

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
      'All primary reviewers submitted their reviews of protocol ' || coalesce(protocol.protocol_code, '') || '. It is ready for your decision.');
  end if;

  perform private.write_audit('Submitted review', protocol.id, 'irb-reviewer', jsonb_build_object('assignment_id', p_assignment_id, 'recommended_action', protocol_form.recommended_action));
end;
$$;

create or replace function public.save_consultant_opinion(p_assignment_id uuid, p_opinion text, p_submit boolean default false)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  assignment public.reviewer_assignments;
  protocol record;
  consultant_name text;
  opinion text := nullif(btrim(p_opinion), '');
begin
  assignment := private.reviewer_ready_assignment(p_assignment_id, 'independent-consultant');

  if exists (select 1 from public.reviews where assignment_id = p_assignment_id and submitted_at is not null) then
    raise exception 'Your opinion was already submitted.';
  end if;

  if p_submit and opinion is null then
    raise exception 'Write your expert opinion.';
  end if;

  insert into public.reviews (assignment_id, form_code, form_version, comments, submitted_at)
  values (p_assignment_id, 'CONSULTANT-OPINION', 'Rev 0', opinion, case when p_submit then now() end)
  on conflict on constraint reviews_assignment_form_unique do update
  set comments = excluded.comments,
      submitted_at = excluded.submitted_at,
      updated_at = now();

  if p_submit then
    select * into protocol from public.protocols where id = assignment.protocol_id;
    select full_name into consultant_name from public.users where id = (select auth.uid());
    perform private.notify_role('irb-chairperson', protocol.id, 'Review Submitted',
      consultant_name || ' submitted the Independent Consultant opinion on protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '".');
    perform private.write_audit('Submitted consultant opinion', protocol.id, 'independent-consultant', jsonb_build_object('assignment_id', p_assignment_id));
  end if;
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

  if protocol.review_type = 'full_board' then
    raise exception 'Full Board decisions are recorded after the Board meeting.';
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

create or replace function public.save_modification_responses(p_protocol_id uuid, p_responses jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  latest uuid;
  entry jsonb;
begin
  if not private.is_protocol_member(p_protocol_id) then
    raise exception 'Only the research team can answer the modification request.';
  end if;

  select * into protocol from public.protocols where id = p_protocol_id;
  if protocol.status <> 'for_modification' then
    raise exception 'This protocol is not waiting for modifications.';
  end if;

  select id into latest from public.decisions where protocol_id = p_protocol_id order by decided_at desc limit 1;

  if jsonb_typeof(coalesce(p_responses, '[]'::jsonb)) <> 'array' then
    raise exception 'The responses are not valid.';
  end if;

  for entry in select * from jsonb_array_elements(p_responses) loop
    update public.modification_requests
    set pi_response = nullif(btrim(coalesce(entry ->> 'response', '')), '')
    where id = private.try_uuid(entry ->> 'id')
      and protocol_id = p_protocol_id
      and decision_id = latest;
  end loop;
end;
$$;

create or replace function public.resubmit_protocol(p_protocol_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  latest record;
  unanswered text;
  owner_role text;
begin
  select * into protocol from public.protocols where id = p_protocol_id for update;
  if not found or protocol.pi_user_id is distinct from (select auth.uid()) then
    raise exception 'Only the Principal Investigator can resubmit this protocol.';
  end if;

  if protocol.status <> 'for_modification' then
    raise exception 'This protocol is not waiting for modifications.';
  end if;

  select * into latest from public.decisions where protocol_id = p_protocol_id order by decided_at desc limit 1;

  select string_agg(item_number::text, ', ' order by item_number)
  into unanswered
  from public.modification_requests
  where decision_id = latest.id and pi_response is null;

  if unanswered is not null then
    raise exception 'Answer every required modification first (item %).', unanswered;
  end if;

  if not exists (
    select 1 from public.document_versions versions
    join public.documents documents on documents.id = versions.document_id
    where documents.protocol_id = p_protocol_id and versions.uploaded_at > latest.decided_at
  ) then
    raise exception 'Upload at least one revised file with the new version number and date.';
  end if;

  update public.modification_requests set responded_at = now() where decision_id = latest.id;

  update public.protocols
  set resubmitted_at = now(),
      resubmission_logged_at = null
  where id = p_protocol_id;

  owner_role := private.owner_acting_role((select auth.uid()));
  perform private.set_protocol_status(p_protocol_id, 'resubmitted', owner_role, 'Point-by-point response sent');

  perform private.notify_role('irb-secretariat', p_protocol_id, 'Resubmission',
    'Protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title
      || '" was resubmitted. Check the version numbers and dates and the point-by-point response.');

  perform private.write_audit('Resubmitted protocol', p_protocol_id, owner_role, jsonb_build_object('decision_id', latest.id));
end;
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

  if not p_complete then
    if v_note is null then
      raise exception 'Enter what the Principal Investigator needs to fix.';
    end if;

    update public.protocols set resubmitted_at = null where id = p_protocol_id;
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

  if protocol.review_type = 'full_board' then
    raise exception 'Full Board resubmissions with major modifications go back to the Board meeting.';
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

revoke all on function public.assign_reviewers(uuid, uuid[], date, uuid, text) from public, anon;
revoke all on function public.declare_conflict_of_interest(uuid, boolean, text) from public, anon;
revoke all on function public.save_review_draft(uuid, text, jsonb, public.reviewer_classification, text, public.review_recommendation) from public, anon;
revoke all on function public.submit_review(uuid) from public, anon;
revoke all on function public.save_consultant_opinion(uuid, text, boolean) from public, anon;
revoke all on function public.issue_decision(uuid, public.review_recommendation, text, jsonb, date, date) from public, anon;
revoke all on function public.save_modification_responses(uuid, jsonb) from public, anon;
revoke all on function public.resubmit_protocol(uuid) from public, anon;
revoke all on function public.review_resubmission(uuid, boolean, text) from public, anon;
revoke all on function public.send_to_original_reviewers(uuid, date) from public, anon;
grant execute on function public.assign_reviewers(uuid, uuid[], date, uuid, text) to authenticated;
grant execute on function public.declare_conflict_of_interest(uuid, boolean, text) to authenticated;
grant execute on function public.save_review_draft(uuid, text, jsonb, public.reviewer_classification, text, public.review_recommendation) to authenticated;
grant execute on function public.submit_review(uuid) to authenticated;
grant execute on function public.save_consultant_opinion(uuid, text, boolean) to authenticated;
grant execute on function public.issue_decision(uuid, public.review_recommendation, text, jsonb, date, date) to authenticated;
grant execute on function public.save_modification_responses(uuid, jsonb) to authenticated;
grant execute on function public.resubmit_protocol(uuid) to authenticated;
grant execute on function public.review_resubmission(uuid, boolean, text) to authenticated;
grant execute on function public.send_to_original_reviewers(uuid, date) to authenticated;

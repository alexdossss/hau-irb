create table public.review_returns (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.reviewer_assignments(id) on delete restrict,
  return_number smallint not null,
  reason text not null check (btrim(reason) <> ''),
  returned_by uuid references public.users(id) on delete set null,
  returned_at timestamptz not null default now(),
  forms jsonb not null,
  outcome text check (outcome in ('revised', 'kept', 'referred')),
  explanation text,
  answered_at timestamptz,
  constraint review_returns_number_unique unique (assignment_id, return_number),
  constraint review_returns_kept_needs_explanation check (outcome is distinct from 'kept' or nullif(btrim(explanation), '') is not null)
);

create table public.review_referrals (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.protocols(id) on delete restrict,
  source text not null check (source in ('expedited_review', 'compliance_review')),
  from_review_type public.review_type not null,
  to_review_type public.review_type not null,
  starts_round smallint,
  reason text not null check (btrim(reason) <> ''),
  referred_by uuid references public.users(id) on delete set null,
  referred_at timestamptz not null default now()
);

create index review_returns_returned_by_idx on public.review_returns (returned_by);
create index review_referrals_protocol_id_idx on public.review_referrals (protocol_id);
create index review_referrals_referred_by_idx on public.review_referrals (referred_by);

alter table public.review_returns enable row level security;
alter table public.review_referrals enable row level security;
revoke all on public.review_returns, public.review_referrals from anon, authenticated;
grant select on public.review_returns, public.review_referrals to authenticated;

create policy "Assignees and staff can read returned reviews" on public.review_returns
for select to authenticated
using (private.is_assignee(assignment_id) or private.is_protocol_staff());

create policy "Staff can read review referrals" on public.review_referrals
for select to authenticated
using (private.is_protocol_staff());

alter table public.reviewer_assignments
  add column review_accepted_at timestamptz,
  add column review_accepted_by uuid references public.users(id) on delete set null;

create index reviewer_assignments_review_accepted_by_idx on public.reviewer_assignments (review_accepted_by);

create function private.patch_function(_function regprocedure, _old text, _new text)
returns void
language plpgsql
set search_path to ''
as $function$
declare
  definition text := pg_get_functiondef(_function);
begin
  if position(_old in definition) = 0 then
    raise exception 'The text to change was not found in %.', _function;
  end if;
  execute replace(definition, _old, _new);
end;
$function$;

revoke all on function private.patch_function(regprocedure, text, text) from public, anon, authenticated;

create function private.review_deadline(_due date default null)
returns date
language plpgsql
stable
set search_path to ''
as $function$
declare
  today date := (now() at time zone 'Asia/Manila')::date;
  latest date;
begin
  select day::date into latest
  from generate_series(today + 1, today + 20, interval '1 day') day
  where extract(isodow from day) < 6
  order by day
  offset 9
  limit 1;

  if _due is null then
    return latest;
  end if;
  if _due <= today then
    raise exception 'The review deadline must be after today.';
  end if;
  if extract(isodow from _due) > 5 then
    raise exception 'The review deadline must be a working day, Monday to Friday.';
  end if;
  if _due > latest then
    raise exception 'The review deadline can be at most 10 working days from today (%).', to_char(latest, 'FMMonth FMDD, YYYY');
  end if;
  return _due;
end;
$function$;

revoke all on function private.review_deadline(date) from public, anon, authenticated;

create function private.restore_returned_review(_return_id uuid, _outcome text, _explanation text default null)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  returned public.review_returns;
begin
  select * into returned from public.review_returns where id = _return_id for update;

  update public.reviews
  set answers = form -> 'answers',
      reviewer_classification = (form ->> 'reviewer_classification')::public.reviewer_classification,
      comments = form ->> 'comments',
      recommended_action = (form ->> 'recommended_action')::public.review_recommendation,
      submitted_at = (form ->> 'submitted_at')::timestamptz
  from jsonb_array_elements(returned.forms) form
  where reviews.id = (form ->> 'id')::uuid;

  update public.review_returns
  set outcome = _outcome,
      explanation = _explanation,
      answered_at = now()
  where id = _return_id;
end;
$function$;

revoke all on function private.restore_returned_review(uuid, text, text) from public, anon, authenticated;

create function private.chair_submitted_review(_assignment_id uuid)
returns public.reviewer_assignments
language plpgsql
security definer
set search_path to ''
as $function$
declare
  assignment public.reviewer_assignments;
begin
  if not public.has_role((select auth.uid()), 'irb-chairperson') then
    raise exception 'Only the IRB Chairperson can accept or return a review.';
  end if;

  select * into assignment from public.reviewer_assignments where id = _assignment_id for update;
  if not found or assignment.assignment_role <> 'primary_reviewer' then
    raise exception 'This review was not found.';
  end if;

  if private.is_protocol_group_member(assignment.protocol_id, (select auth.uid())) then
    raise exception 'You are part of this protocol''s research team and cannot act on its review.';
  end if;

  if assignment.review_round <> private.current_review_round(assignment.protocol_id)
    or not exists (select 1 from public.protocols where id = assignment.protocol_id and status = 'under_review') then
    raise exception 'This protocol is no longer under review.';
  end if;

  if assignment.accepted is distinct from true
    or not exists (select 1 from public.reviews where assignment_id = _assignment_id and submitted_at is not null) then
    raise exception 'This review has not been submitted yet.';
  end if;

  if assignment.review_accepted_at is not null then
    raise exception 'You already accepted this review.';
  end if;

  return assignment;
end;
$function$;

revoke all on function private.chair_submitted_review(uuid) from public, anon, authenticated;

create function public.accept_review(p_assignment_id uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  assignment public.reviewer_assignments;
  protocol record;
begin
  assignment := private.chair_submitted_review(p_assignment_id);
  select * into protocol from public.protocols where id = assignment.protocol_id;

  update public.reviewer_assignments
  set review_accepted_at = now(),
      review_accepted_by = (select auth.uid())
  where id = p_assignment_id;

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (assignment.assignee_user_id, protocol.id, 'Reviewer Assignment',
    'The Chairperson accepted your review of protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '".');

  perform private.write_audit('Accepted review', protocol.id, 'irb-chairperson', jsonb_build_object('assignment_id', p_assignment_id));
end;
$function$;

create function public.return_review(p_assignment_id uuid, p_reason text, p_due_date date default null)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  assignment public.reviewer_assignments;
  protocol record;
  v_reason text := nullif(btrim(p_reason), '');
  due date := private.review_deadline(p_due_date);
begin
  assignment := private.chair_submitted_review(p_assignment_id);
  if v_reason is null then
    raise exception 'Enter the reason for returning this review.';
  end if;
  select * into protocol from public.protocols where id = assignment.protocol_id;

  insert into public.review_returns (assignment_id, return_number, reason, returned_by, forms)
  select p_assignment_id,
    (select count(*) + 1 from public.review_returns where assignment_id = p_assignment_id),
    v_reason,
    (select auth.uid()),
    (select jsonb_agg(to_jsonb(forms) order by forms.form_code) from public.reviews forms where forms.assignment_id = p_assignment_id);

  update public.reviews set submitted_at = null where assignment_id = p_assignment_id;
  update public.reviewer_assignments set due_date = due where id = p_assignment_id;

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (assignment.assignee_user_id, protocol.id, 'Reviewer Assignment',
    'The Chairperson returned your review of protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title
      || '": ' || v_reason || ' Revise it, or keep it with an explanation, by ' || to_char(due, 'FMMonth FMDD, YYYY') || '.');

  perform private.write_audit('Returned review', protocol.id, 'irb-chairperson',
    jsonb_build_object('assignment_id', p_assignment_id, 'reason', v_reason, 'due_date', due));
end;
$function$;

create function public.keep_review(p_assignment_id uuid, p_explanation text)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  assignment public.reviewer_assignments;
  protocol record;
  v_return_id uuid;
  v_explanation text := nullif(btrim(p_explanation), '');
  reviewer_name text;
begin
  assignment := private.reviewer_ready_assignment(p_assignment_id, 'irb-reviewer');

  select id into v_return_id from public.review_returns where assignment_id = p_assignment_id and outcome is null for update;
  if not found then
    raise exception 'This review was not returned to you.';
  end if;
  if v_explanation is null then
    raise exception 'Explain why you are keeping your review.';
  end if;

  perform private.restore_returned_review(v_return_id, 'kept', v_explanation);

  select * into protocol from public.protocols where id = assignment.protocol_id;
  select full_name into reviewer_name from public.users where id = (select auth.uid());
  perform private.notify_role('irb-chairperson', protocol.id, 'Review Submitted',
    reviewer_name || ' kept the review of protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" and explained why.');
  perform private.write_audit('Kept returned review', protocol.id, 'irb-reviewer',
    jsonb_build_object('assignment_id', p_assignment_id, 'explanation', v_explanation));
end;
$function$;

create function private.has_renewed_review(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select exists (
    select 1
    from public.review_referrals referral
    join public.protocols protocols on protocols.id = referral.protocol_id
    where referral.protocol_id = _protocol_id
      and referral.source = 'compliance_review'
      and referral.referred_at >= protocols.resubmission_logged_at
  );
$function$;

revoke all on function private.has_renewed_review(uuid) from public, anon, authenticated;

create function public.refer_protocol(p_protocol_id uuid, p_review_type public.review_type, p_reason text)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  protocol record;
  v_reason text := nullif(btrim(p_reason), '');
  v_round smallint;
  renewed boolean;
  waiting text;
  returned record;
  label text;
  message text;
begin
  if not public.has_role((select auth.uid()), 'irb-chairperson') then
    raise exception 'Only the IRB Chairperson can refer a protocol.';
  end if;

  select * into protocol from public.protocols where id = p_protocol_id for update;
  if not found then
    raise exception 'This protocol was not found.';
  end if;

  if private.is_protocol_group_member(p_protocol_id, (select auth.uid())) then
    raise exception 'You are part of this protocol''s research team and cannot act on its review.';
  end if;

  renewed := protocol.status = 'resubmitted' and protocol.resubmission_logged_at is not null and not private.has_renewed_review(p_protocol_id);

  if not (protocol.status = 'under_review' or renewed) then
    raise exception 'This protocol is not waiting for a result.';
  end if;

  if p_review_type is null or p_review_type not in ('expedited', 'full_board') then
    raise exception 'Choose Expedited or Full Review.';
  end if;

  if not renewed and (protocol.review_type is distinct from 'expedited' or p_review_type <> 'full_board') then
    raise exception 'Only a protocol under Expedited Review can be referred, and only to Full Review.';
  end if;

  if v_reason is null then
    raise exception 'Enter the reason for the referral.';
  end if;

  v_round := private.current_review_round(p_protocol_id);

  if protocol.status = 'under_review' then
    select string_agg(users.full_name, ', ') into waiting
    from public.reviewer_assignments assignment
    join public.users users on users.id = assignment.assignee_user_id
    where assignment.protocol_id = p_protocol_id
      and assignment.review_round = v_round
      and assignment.assignment_role = 'primary_reviewer'
      and assignment.accepted is distinct from false
      and not exists (select 1 from public.reviews done where done.assignment_id = assignment.id and done.submitted_at is not null)
      and not exists (select 1 from public.review_returns where assignment_id = assignment.id);

    if waiting is not null then
      raise exception 'Waiting for the reviews of %.', waiting;
    end if;

    for returned in
      select open_return.id
      from public.review_returns open_return
      join public.reviewer_assignments assignment on assignment.id = open_return.assignment_id
      where assignment.protocol_id = p_protocol_id and open_return.outcome is null
    loop
      perform private.restore_returned_review(returned.id, 'referred');
    end loop;
  end if;

  label := private.review_type_label(p_review_type);

  insert into public.review_referrals (protocol_id, source, from_review_type, to_review_type, starts_round, reason, referred_by)
  values (
    p_protocol_id,
    case when renewed then 'compliance_review' else 'expedited_review' end,
    protocol.review_type,
    p_review_type,
    case when renewed then v_round + 1 end,
    v_reason,
    (select auth.uid())
  );

  update public.protocols set review_type = p_review_type where id = p_protocol_id;

  if renewed then
    perform private.set_protocol_status(p_protocol_id, 'for_classification', 'irb-chairperson', 'Referred for renewed review: ' || label);
    message := 'The resubmission of protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" will go through ' || label || '.';
  else
    perform private.set_protocol_status(p_protocol_id, 'under_review', 'irb-chairperson', 'Referred to ' || label);
    message := 'Protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" was referred to ' || label || '.';
  end if;

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (protocol.pi_user_id, p_protocol_id, 'Status Update', message);

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  select members.user_id, p_protocol_id, 'Status Update', message
  from public.protocol_co_investigators members
  where members.protocol_id = p_protocol_id and members.removed_at is null and members.invite_status = 'accepted';

  perform private.notify_role('irb-secretariat', p_protocol_id, 'Status Update', message || ' Reason: ' || v_reason);

  perform private.write_audit('Referred protocol', p_protocol_id, 'irb-chairperson',
    jsonb_build_object('from', protocol.review_type, 'to', p_review_type, 'renewed_review', renewed, 'reason', v_reason));
end;
$function$;

create function public.send_delay_notice(p_protocol_id uuid, p_new_due_date date default null, p_reason text default null)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  protocol record;
  clock record;
  acting text;
  v_reason text := nullif(btrim(p_reason), '');
begin
  acting := case
    when public.has_role((select auth.uid()), 'irb-chairperson') then 'irb-chairperson'
    when public.has_role((select auth.uid()), 'irb-secretariat') then 'irb-secretariat'
  end;
  if acting is null then
    raise exception 'Only the IRB Chairperson or Secretariat can send a delay notice.';
  end if;

  select * into protocol from public.protocols where id = p_protocol_id for update;
  if private.is_protocol_group_member(p_protocol_id, (select auth.uid())) then
    raise exception 'You are part of this protocol''s research team and cannot act on its review.';
  end if;

  select * into clock from private.review_clock(p_protocol_id);
  if not found or clock.period_start is null or clock.paused then
    raise exception 'This protocol has no running review timeline.';
  end if;

  if p_new_due_date is not null then
    if p_new_due_date <= clock.due_date then
      raise exception 'The new target date must be after the current target (%).', to_char(clock.due_date, 'FMMonth FMDD, YYYY');
    end if;
    if v_reason is null then
      raise exception 'Enter the reason for the new target date. Only IRB staff see it.';
    end if;
    insert into public.review_clock_extensions (protocol_id, period_start, new_due_date, reason, extended_by)
    values (p_protocol_id, clock.period_start, p_new_due_date, v_reason, (select auth.uid()));
  end if;

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (protocol.pi_user_id, p_protocol_id, 'Status Update',
    'Your protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" is still under review and may take longer than expected.'
      || case when p_new_due_date is null then '' else ' The new target date is ' || to_char(p_new_due_date, 'FMMonth FMDD, YYYY') || '.' end);

  perform private.write_audit('Sent delay notice', p_protocol_id, acting,
    jsonb_build_object('previous_due', clock.due_date, 'new_due', p_new_due_date, 'reason', v_reason));
end;
$function$;

revoke all on function public.accept_review(uuid), public.return_review(uuid, text, date), public.keep_review(uuid, text),
  public.refer_protocol(uuid, public.review_type, text), public.send_delay_notice(uuid, date, text) from public, anon;
grant execute on function public.accept_review(uuid), public.return_review(uuid, text, date), public.keep_review(uuid, text),
  public.refer_protocol(uuid, public.review_type, text), public.send_delay_notice(uuid, date, text) to authenticated;

create function private.can_view_payment(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select private.is_protocol_member(_protocol_id) or private.can_staff_view_protocol(_protocol_id);
$function$;

create function private.can_view_document(_document_id uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select exists (
    select 1
    from public.documents documents
    where documents.id = _document_id
      and private.can_view_protocol_files(documents.protocol_id)
      and (documents.document_type <> 'proof_of_payment' or private.can_view_payment(documents.protocol_id))
  );
$function$;

create function private.is_review_file(_file_path text)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select exists (
    select 1
    from public.document_versions versions
    join public.documents documents on documents.id = versions.document_id
    where versions.file_path = _file_path
      and documents.document_type <> 'proof_of_payment'
  );
$function$;

revoke all on function private.can_view_payment(uuid), private.can_view_document(uuid), private.is_review_file(text) from public, anon;
grant execute on function private.can_view_payment(uuid), private.can_view_document(uuid), private.is_review_file(text) to authenticated;

alter policy "Protocol viewers can read documents" on public.documents
using (
  private.can_view_protocol_files(protocol_id)
  and (document_type <> 'proof_of_payment' or private.can_view_payment(protocol_id))
);

alter policy "Protocol viewers can read document versions" on public.document_versions
using (private.can_view_document(document_id));

alter policy "Protocol viewers can read protocol files" on storage.objects
using (
  bucket_id = 'protocol-files'
  and private.can_view_protocol_files(private.try_uuid((storage.foldername(name))[1]))
  and (private.can_view_payment(private.try_uuid((storage.foldername(name))[1])) or private.is_review_file(name))
);

alter policy "Members and staff can read review clock extensions" on public.review_clock_extensions
using (private.is_protocol_staff());

alter policy "Members and staff can read review clock extensions" on public.review_clock_extensions
rename to "Staff can read review clock extensions";

select private.patch_function('private.audit_review_draft()',
  'if new.submitted_at is null then',
  'if new.submitted_at is null and (tg_op = ''INSERT'' or old.submitted_at is null) then');

select private.patch_function('private.has_review_pair(uuid, boolean)',
  'and assignment.assignment_role = ''primary_reviewer''',
  'and assignment.assignment_role = ''primary_reviewer''
    and assignment.review_round >= coalesce((select max(referral.starts_round) from public.review_referrals referral where referral.protocol_id = _protocol_id), 1)');

select private.patch_function('private.has_review_pair(uuid, boolean)',
  '(not _submitted_only and assignment.accepted is distinct from false)',
  '(not _submitted_only and assignment.accepted is distinct from false and users.account_status = ''active'')');

select private.patch_function('public.assign_reviewers(uuid, uuid[], date, uuid, text)',
  'coalesce(p_due_date, (now() at time zone ''Asia/Manila'')::date + 14)',
  'private.review_deadline(p_due_date)');

select private.patch_function('public.assign_reviewers(uuid, uuid[], date, uuid, text)',
  'v_round := private.current_review_round(p_protocol_id);',
  'v_round := private.current_review_round(p_protocol_id);
  if protocol.status = ''for_classification'' and exists (select 1 from public.reviewer_assignments where protocol_id = p_protocol_id) then
    v_round := v_round + 1;
  end if;');

select private.patch_function('public.send_to_original_reviewers(uuid, date)',
  'coalesce(p_due_date, (now() at time zone ''Asia/Manila'')::date + 14)',
  'private.review_deadline(p_due_date)');

select private.patch_function('public.submit_review(uuid)',
  '  select * into protocol from public.protocols where id = assignment.protocol_id;',
  '  update public.review_returns
  set outcome = ''revised'',
      answered_at = now()
  where assignment_id = p_assignment_id and outcome is null;

  select * into protocol from public.protocols where id = assignment.protocol_id;');

select private.patch_function('public.submit_review(uuid)',
  '. It is ready for your decision.',
  '. Accept or return each review to open the decision.');

select private.patch_function('public.issue_decision(uuid, public.review_recommendation, text, jsonb, date, date)',
  '  v_round := private.current_review_round(p_protocol_id);',
  '  if p_decision = ''major_modification'' then
    raise exception ''Expedited Review has no Major Modifications result. Refer the protocol to Full Review instead.'';
  end if;

  v_round := private.current_review_round(p_protocol_id);');

select private.patch_function('public.issue_decision(uuid, public.review_recommendation, text, jsonb, date, date)',
  '      raise exception ''No primary review has been submitted yet.'';
    end if;',
  '      raise exception ''No primary review has been submitted yet.'';
    end if;

    if exists (
      select 1 from public.reviewer_assignments assignment
      where assignment.protocol_id = p_protocol_id
        and assignment.review_round = v_round
        and assignment.assignment_role = ''primary_reviewer''
        and assignment.accepted
        and assignment.review_accepted_at is null
    ) then
      raise exception ''Accept or return each submitted review before issuing the decision.'';
    end if;');

select private.patch_function('private.review_clock(uuid)',
  'if protocol.resubmission_logged_at is not null and protocol.status in (''resubmitted'', ''under_review'') then',
  'if protocol.resubmission_logged_at is not null and protocol.status in (''resubmitted'', ''under_review'') and not private.has_renewed_review(_protocol_id) then');

select private.patch_function('private.review_clock(uuid)',
  'start_at := protocol.completeness_confirmed_at;',
  'start_at := case when private.has_renewed_review(_protocol_id) then protocol.resubmission_logged_at else protocol.completeness_confirmed_at end;');

select private.patch_function('public.extend_review_target(uuid, date, text)',
  '''The review of protocol '' || coalesce(protocol.protocol_code, '''') || '' "'' || protocol.study_title || ''" was extended to ''
      || to_char(p_new_due_date, ''FMMonth FMDD, YYYY'') || ''. Reason: '' || v_reason',
  '''Your protocol '' || coalesce(protocol.protocol_code, '''') || '' "'' || protocol.study_title || ''" is still under review and may take longer than expected. The new target date is ''
      || to_char(p_new_due_date, ''FMMonth FMDD, YYYY'') || ''.''');

select private.patch_function('public.review_completeness(uuid, public.completeness_result, text)',
  '  perform private.write_audit(
    ''Confirmed completeness and logged protocol'',',
  '  perform private.notify_role(''irb-chairperson'', p_protocol_id, ''Status Update'',
    ''Protocol '' || new_protocol_code || '' "'' || protocol.study_title || ''" is complete and ready to classify.'');

  perform private.write_audit(
    ''Confirmed completeness and logged protocol'',');

select private.patch_function('private.send_deadline_reminders()',
  'private.remind_once(''review_due_soon'', item.id::text)',
  'private.remind_once(''review_due_soon'', item.id::text || case when exists (select 1 from public.review_returns where assignment_id = item.id) then '':'' || item.due_date::text else '''' end)');

select private.patch_function('private.send_deadline_reminders()',
  'private.remind_once(''review_overdue'', item.id::text)',
  'private.remind_once(''review_overdue'', item.id::text || case when exists (select 1 from public.review_returns where assignment_id = item.id) then '':'' || item.due_date::text else '''' end)');

select private.patch_function('private.send_deadline_reminders()',
  '  end loop;
end;',
  '  end loop;

  for item in
    select protocols.id protocol_id, protocols.protocol_code, protocols.study_title, history.id history_id
    from public.protocols protocols
    join public.protocol_status_history history on history.protocol_id = protocols.id and history.exited_at is null
    where protocols.status = ''for_classification''
      and protocols.review_type = ''full_board''
      and history.entered_at < now() - interval ''2 days''
  loop
    if private.remind_once(''full_review_unassigned'', item.history_id::text) then
      perform private.notify_role(''irb-chairperson'', item.protocol_id, ''Deadline Reminder'',
        ''Protocol '' || coalesce(item.protocol_code, '''') || '' "'' || item.study_title || ''" is for Full Review and has had no reviewers for 2 days. Assign them now.'');
    end if;
  end loop;
end;');

drop function private.patch_function(regprocedure, text, text);
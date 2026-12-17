update auth.users
set raw_user_meta_data = raw_user_meta_data - 'contact_number'
where coalesce(raw_user_meta_data ->> 'contact_number', '') <> ''
  and raw_user_meta_data ->> 'contact_number' !~ '^[0-9+() -]{7,20}$';

alter table public.users
  add constraint users_contact_number_format check (contact_number is null or contact_number ~ '^[0-9+() -]{7,20}$');

alter table public.reviewer_assignments
  add column chair_role_recorded_at timestamptz,
  add column chair_role_recorded_by uuid references public.users(id) on delete set null;

create index reviewer_assignments_chair_role_recorded_by_idx on public.reviewer_assignments (chair_role_recorded_by);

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

select private.patch_function('public.save_review_draft(uuid, text, jsonb, public.reviewer_classification, text, public.review_recommendation)',
  'assignment := private.reviewer_ready_assignment(p_assignment_id, ''irb-reviewer'');',
  'assignment := private.reviewer_ready_assignment(p_assignment_id,
    case when exists (select 1 from public.reviewer_assignments where id = p_assignment_id and assignment_role = ''independent_consultant'')
      then ''independent-consultant'' else ''irb-reviewer'' end);');

create or replace function public.save_consultant_opinion(p_assignment_id uuid, p_opinion text, p_submit boolean default false)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  assignment public.reviewer_assignments;
  protocol record;
  consultant_name text;
  opinion text := nullif(btrim(p_opinion), '');
  protocol_form record;
  consent_form record;
  needs_consent boolean;
  problem text;
begin
  assignment := private.reviewer_ready_assignment(p_assignment_id, 'independent-consultant');

  if exists (select 1 from public.reviews where assignment_id = p_assignment_id and submitted_at is not null) then
    raise exception 'Your opinion was already submitted.';
  end if;

  if p_submit then
    select * into protocol_form from public.reviews where assignment_id = p_assignment_id and form_code = 'FM-AAC-IRB-2028';
    if not found then
      raise exception 'Fill in the Protocol Assessment Form (FM-AAC-IRB-2028).';
    end if;
    problem := private.check_review_form(protocol_form.answers, 'FM-AAC-IRB-2028');
    if problem is not null then
      raise exception '%', problem;
    end if;

    select coalesce(bool_or(answer), false) into needs_consent
    from public.protocol_screening_answers
    where protocol_id = assignment.protocol_id and condition = 'human_participants';

    if needs_consent then
      select * into consent_form from public.reviews where assignment_id = p_assignment_id and form_code = 'FM-AAC-IRB-2029';
      if not found then
        raise exception 'Fill in the Informed Consent Assessment Form (FM-AAC-IRB-2029).';
      end if;
      problem := private.check_review_form(consent_form.answers, 'FM-AAC-IRB-2029');
      if problem is not null then
        raise exception '%', problem;
      end if;
    end if;

    if opinion is null then
      raise exception 'Write your expert opinion.';
    end if;
  end if;

  insert into public.reviews (assignment_id, form_code, form_version, comments)
  values (p_assignment_id, 'CONSULTANT-OPINION', 'Rev 0', opinion)
  on conflict on constraint reviews_assignment_form_unique do update
  set comments = excluded.comments,
      updated_at = now();

  if p_submit then
    update public.reviews
    set submitted_at = now(),
        updated_at = now()
    where assignment_id = p_assignment_id;

    select * into protocol from public.protocols where id = assignment.protocol_id;
    select full_name into consultant_name from public.users where id = (select auth.uid());
    perform private.notify_role('irb-chairperson', protocol.id, 'Review Submitted',
      consultant_name || ' submitted the Independent Consultant assessment and opinion on protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '".');
    perform private.write_audit('Submitted consultant opinion', protocol.id, 'independent-consultant', jsonb_build_object('assignment_id', p_assignment_id));
  end if;
end;
$function$;

create function public.record_chair_reviewer(p_assignment_id uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  assignment public.reviewer_assignments;
  protocol record;
  chair_name text;
begin
  if not public.has_role((select auth.uid()), 'irb-secretariat') then
    raise exception 'Only the IRB Secretariat can record this assignment.';
  end if;

  select * into assignment from public.reviewer_assignments where id = p_assignment_id for update;
  if not found or assignment.assignment_role <> 'primary_reviewer' or not private.user_has_role(assignment.assignee_user_id, 'irb-chairperson') then
    raise exception 'This is not a Chairperson''s primary reviewer assignment.';
  end if;

  if assignment.assignee_user_id = (select auth.uid()) then
    raise exception 'The Chairperson''s own assignment must be recorded by someone else (SOP 4.1).';
  end if;

  if assignment.withdrawn_at is not null or assignment.accepted is false then
    raise exception 'This assignment is no longer active.';
  end if;

  if assignment.chair_role_recorded_at is not null then
    raise exception 'This assignment was already recorded.';
  end if;

  if private.is_protocol_group_member(assignment.protocol_id, (select auth.uid())) then
    raise exception 'You are part of this protocol''s research team and cannot act on its review.';
  end if;

  update public.reviewer_assignments
  set chair_role_recorded_at = now(),
      chair_role_recorded_by = (select auth.uid())
  where id = p_assignment_id;

  select * into protocol from public.protocols where id = assignment.protocol_id;
  select full_name into chair_name from public.users where id = assignment.assignee_user_id;

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (assignment.assignee_user_id, protocol.id, 'Reviewer Assignment',
    'The Secretariat recorded your assignment as primary reviewer of protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '".');

  perform private.write_audit('Recorded Chairperson as primary reviewer', protocol.id, 'irb-secretariat',
    jsonb_build_object('assignment_id', p_assignment_id, 'chairperson_id', assignment.assignee_user_id));
end;
$function$;

revoke all on function public.record_chair_reviewer(uuid) from public, anon;
grant execute on function public.record_chair_reviewer(uuid) to authenticated;

select private.patch_function('public.assign_reviewers(uuid, uuid[], date, uuid, text)',
  '    added := added + 1;
  end loop;',
  '    if private.user_has_role(reviewer, ''irb-chairperson'') then
      perform private.notify_role(''irb-secretariat'', p_protocol_id, ''Reviewer Assignment'',
        ''The Chairperson '' || reviewer_name || '' was assigned as a primary reviewer of protocol '' || coalesce(protocol.protocol_code, '''')
          || ''. Record the assignment (SOP 4.1).'');
    end if;

    added := added + 1;
  end loop;');

select private.patch_function('private.chair_submitted_review(uuid)',
  '  if assignment.review_accepted_at is not null then',
  '  if private.user_has_role(assignment.assignee_user_id, ''irb-chairperson'') and assignment.chair_role_recorded_at is null then
    raise exception ''The Secretariat must first record the Chairperson''''s assignment as primary reviewer (SOP 4.1).'';
  end if;

  if assignment.review_accepted_at is not null then');

select private.patch_function('public.set_account_access(uuid, text[], text)',
  '  end if;
end;
$function$',
  '  end if;

  if p_status = ''deactivated'' and account.account_status is distinct from ''deactivated'' then
    perform private.notify_role(''irb-chairperson'', protocols.id, ''Reviewer Assignment'',
      account.full_name || '' was deactivated and has an unfinished '' || case when assignment.assignment_role = ''independent_consultant'' then ''consultation'' else ''review'' end
        || '' of protocol '' || coalesce(protocols.protocol_code, '''') || ''. Withdraw it and assign a replacement.'')
    from public.reviewer_assignments assignment
    join public.protocols protocols on protocols.id = assignment.protocol_id
    where assignment.assignee_user_id = p_user_id
      and assignment.accepted is distinct from false
      and protocols.status = ''under_review''
      and not exists (select 1 from public.reviews done where done.assignment_id = assignment.id and done.submitted_at is not null);
  end if;
end;
$function$');

drop function private.patch_function(regprocedure, text, text);

drop function public.get_reviewer_workload();

create function public.get_reviewer_workload()
returns table (
  user_id uuid,
  full_name text,
  member_types public.member_type[],
  active_reviews integer,
  overdue_reviews integer,
  assigned_this_month integer,
  completed_this_month integer,
  last_assigned_at timestamptz
)
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  today date := (now() at time zone 'Asia/Manila')::date;
  month_start date := date_trunc('month', (now() at time zone 'Asia/Manila'))::date;
begin
  if not private.is_protocol_staff() then
    raise exception 'Only the IRB Secretariat or Chairperson can see reviewer workload.';
  end if;

  return query
  with open_work as (
    select active.assignee_user_id, active.due_date
    from public.reviewer_assignments active
    join public.protocols reviewed on reviewed.id = active.protocol_id
    where active.accepted is distinct from false
      and active.assignment_role = 'primary_reviewer'
      and reviewed.status = 'under_review'
      and not exists (select 1 from public.reviews done where done.assignment_id = active.id and done.submitted_at is not null)
  )
  select
    users.id,
    users.full_name,
    users.member_types,
    (select count(*)::integer from open_work where open_work.assignee_user_id = users.id),
    (select count(*)::integer from open_work where open_work.assignee_user_id = users.id and open_work.due_date < today),
    (
      select count(*)::integer from public.reviewer_assignments assigned
      where assigned.assignee_user_id = users.id
        and assigned.assignment_role = 'primary_reviewer'
        and (assigned.assigned_at at time zone 'Asia/Manila')::date >= month_start
    ),
    (
      select count(distinct done.assignment_id)::integer
      from public.reviews done
      join public.reviewer_assignments finished on finished.id = done.assignment_id
      where finished.assignee_user_id = users.id
        and finished.assignment_role = 'primary_reviewer'
        and (done.submitted_at at time zone 'Asia/Manila')::date >= month_start
    ),
    (select max(previous.assigned_at) from public.reviewer_assignments previous where previous.assignee_user_id = users.id)
  from public.users users
  where users.account_status = 'active'
    and exists (select 1 from public.user_roles roles where roles.user_id = users.id and roles.role_key = 'irb-reviewer')
  order by 4 desc, users.full_name;
end;
$function$;

revoke all on function public.get_reviewer_workload() from public, anon;
grant execute on function public.get_reviewer_workload() to authenticated;

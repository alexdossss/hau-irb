create or replace function public.get_recent_secretariat_actions(p_limit integer default 8)
returns table(created_at timestamptz, action text, actor_name text, protocol_id uuid, protocol_code text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_protocol_staff() then
    raise exception 'Only the IRB Secretariat or Chairperson can see recent actions.';
  end if;

  return query
  select logs.created_at, logs.action, users.full_name, logs.protocol_id, protocols.protocol_code
  from public.audit_logs logs
  left join public.users users on users.id = logs.user_id
  left join public.protocols protocols on protocols.id = logs.protocol_id
  where logs.acting_role = 'irb-secretariat'
    and logs.protocol_id is not null
  order by logs.id desc
  limit least(greatest(coalesce(p_limit, 8), 1), 50);
end;
$$;

create or replace function public.get_reviewer_workload()
returns table(user_id uuid, full_name text, member_types public.member_type[], active_reviews integer, last_assigned_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_protocol_staff() then
    raise exception 'Only the IRB Secretariat or Chairperson can see reviewer workload.';
  end if;

  return query
  select
    users.id,
    users.full_name,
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
    (select max(previous.assigned_at) from public.reviewer_assignments previous where previous.assignee_user_id = users.id)
  from public.users users
  where users.account_status = 'active'
    and exists (select 1 from public.user_roles roles where roles.user_id = users.id and roles.role_key = 'irb-reviewer')
  order by 4 desc, users.full_name;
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
  elsif protocol.status = 'resubmitted' and protocol.resubmission_logged_at is not null then
    step := 'do the compliance review of the resubmission';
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
  else
    raise exception 'The next step of this protocol is not the Chairperson''s.';
  end if;

  perform private.notify_role('irb-chairperson', p_protocol_id, 'Status Update',
    'The Secretariat routed protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" to you: please ' || step || '.');

  perform private.write_audit('Routed protocol to the Chairperson', p_protocol_id, 'irb-secretariat', jsonb_build_object('step', step));

  return step;
end;
$$;

revoke all on function public.get_recent_secretariat_actions(integer) from public, anon;
revoke all on function public.get_reviewer_workload() from public, anon;
revoke all on function public.remind_next_party(uuid) from public, anon;
grant execute on function public.get_recent_secretariat_actions(integer) to authenticated;
grant execute on function public.get_reviewer_workload() to authenticated;
grant execute on function public.remind_next_party(uuid) to authenticated;

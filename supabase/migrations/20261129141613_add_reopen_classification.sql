alter table public.protocol_classifications
  add column reopened_at timestamptz,
  add column reopened_by uuid references public.users(id) on delete set null,
  add column reopen_reason text;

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
  if not found or protocol.status <> 'for_classification' or protocol.review_type not in ('expedited', 'full_board') then
    raise exception 'Only a protocol classified for Expedited or Full Board review, before reviewers are assigned, can be reopened.';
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

revoke all on function public.reopen_classification(uuid, text) from public, anon;
grant execute on function public.reopen_classification(uuid, text) to authenticated;

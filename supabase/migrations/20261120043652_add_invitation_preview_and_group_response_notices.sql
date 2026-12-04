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

revoke all on function public.get_invitation_preview(uuid) from public, anon;
grant execute on function public.get_invitation_preview(uuid) to authenticated;

create or replace function public.respond_to_group_invitation(p_protocol_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  member_name text;
begin
  select * into protocol from public.protocols where id = p_protocol_id;

  update public.protocol_co_investigators
  set invite_status = case when p_accept then 'accepted' else 'declined' end::public.group_invite_status,
      responded_at = now()
  where protocol_id = p_protocol_id
    and user_id = (select auth.uid())
    and removed_at is null
    and invite_status = 'pending';

  if not found then
    raise exception 'This invitation is no longer open.';
  end if;

  perform private.sync_co_investigator_role((select auth.uid()), protocol.pi_user_id);

  select full_name into member_name from public.users where id = (select auth.uid());

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (
    protocol.pi_user_id,
    p_protocol_id,
    'Group Response',
    coalesce(member_name, 'A Co-Investigator') || case when p_accept then ' accepted' else ' declined' end
      || ' your invitation to join "' || coalesce(nullif(protocol.study_title, ''), 'your protocol') || '" as a Co-Investigator.'
  );

  perform private.write_audit(
    case when p_accept then 'Accepted group invitation' else 'Declined group invitation' end,
    p_protocol_id,
    'co-investigator',
    '{}'
  );
end;
$$;

create or replace function public.leave_protocol_group(p_protocol_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  member_name text;
begin
  select * into protocol from public.protocols where id = p_protocol_id;

  update public.protocol_co_investigators
  set removed_at = now(), removed_by = (select auth.uid())
  where protocol_id = p_protocol_id
    and user_id = (select auth.uid())
    and removed_at is null
    and invite_status = 'accepted';

  if not found then
    raise exception 'You are not in this group.';
  end if;

  perform private.sync_co_investigator_role((select auth.uid()), protocol.pi_user_id);

  select full_name into member_name from public.users where id = (select auth.uid());

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (
    protocol.pi_user_id,
    p_protocol_id,
    'Group Response',
    coalesce(member_name, 'A Co-Investigator') || ' left the group for "' || coalesce(nullif(protocol.study_title, ''), 'your protocol') || '".'
  );

  perform private.write_audit('Left protocol group', p_protocol_id, 'co-investigator', '{}');
end;
$$;

update public.notifications
set notification_type = 'Group Response'
where notification_type = 'Group Update'
  and (message like '% accepted your invitation %' or message like '% declined your invitation %' or message like '% left the group for %');

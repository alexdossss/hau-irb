create unique index document_versions_file_path_key on public.document_versions (file_path);

create or replace function private.owner_acting_role(_user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (select 1 from public.user_roles where user_id = _user_id and role_key = 'external') then 'external'
    else 'principal-investigator'
  end;
$$;

create or replace function private.write_audit(
  _action text,
  _protocol_id uuid,
  _acting_role text,
  _details jsonb default '{}'
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.audit_logs (user_id, acting_role, protocol_id, action, details)
  values ((select auth.uid()), _acting_role, _protocol_id, _action, coalesce(_details, '{}'));
$$;

create or replace function private.set_protocol_status(
  _protocol_id uuid,
  _status public.protocol_status,
  _acting_role text,
  _note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.protocol_status_history
  set exited_at = now()
  where protocol_id = _protocol_id
    and exited_at is null;

  insert into public.protocol_status_history (protocol_id, status, changed_by, acting_role, note)
  values (_protocol_id, _status, (select auth.uid()), _acting_role, _note);

  update public.protocols
  set status = _status
  where id = _protocol_id;
end;
$$;

create or replace function private.required_document_types(_protocol_id uuid)
returns public.document_type[]
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  required public.document_type[] := array[
    'application_form',
    'protocol_assessment_pi',
    'icf_assessment_pi',
    'study_protocol',
    'research_instruments',
    'workflow_diagram',
    'team_cvs'
  ]::public.document_type[];
begin
  if exists (
    select 1
    from public.protocols protocols
    join public.user_roles roles on roles.user_id = protocols.pi_user_id
    where protocols.id = _protocol_id
      and roles.role_key = 'external'
  ) then
    required := required || 'proof_of_payment'::public.document_type;
  end if;

  if exists (select 1 from public.protocol_screening_answers where protocol_id = _protocol_id and condition = 'human_participants' and answer) then
    required := required || array['informed_consent_english', 'informed_consent_local']::public.document_type[];
  end if;

  if exists (select 1 from public.protocol_screening_answers where protocol_id = _protocol_id and condition = 'minors' and answer) then
    required := required || array['assent_form', 'parental_consent']::public.document_type[];
  end if;

  if exists (select 1 from public.protocol_screening_answers where protocol_id = _protocol_id and condition = 'personal_data' and answer) then
    required := required || 'privacy_documentation'::public.document_type;
  end if;

  if exists (select 1 from public.protocol_screening_answers where protocol_id = _protocol_id and condition = 'incentives' and answer) then
    required := required || 'incentive_documentation'::public.document_type;
  end if;

  return required;
end;
$$;

create or replace function private.present_document_types(_protocol_id uuid)
returns public.document_type[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(distinct documents.document_type), '{}')
  from public.documents documents
  where documents.protocol_id = _protocol_id
    and exists (select 1 from public.document_versions versions where versions.document_id = documents.id);
$$;

create or replace function public.get_protocol_requirements(p_protocol_id uuid)
returns table (document_type public.document_type, is_required boolean, is_present boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.can_view_protocol(p_protocol_id) then
    raise exception 'Protocol not found.';
  end if;

  return query
  with required as (
    select unnest(private.required_document_types(p_protocol_id)) as type
  ),
  present as (
    select unnest(private.present_document_types(p_protocol_id)) as type
  )
  select coalesce(required.type, present.type), required.type is not null, present.type is not null
  from required
  full join present on present.type = required.type
  order by 1;
end;
$$;

create or replace function public.add_document_version(
  p_protocol_id uuid,
  p_document_type public.document_type,
  p_file_path text,
  p_file_name text,
  p_footer_version text default null,
  p_footer_date date default null,
  p_version_source public.version_source default null,
  p_title text default null,
  p_document_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  file_object record;
  file_mime text;
  target_document_id uuid := p_document_id;
  next_version integer;
  version_id uuid;
begin
  if not private.can_edit_protocol(p_protocol_id) then
    raise exception 'This protocol can''t be changed now.';
  end if;

  if split_part(p_file_path, '/', 1) <> p_protocol_id::text then
    raise exception 'The file is not in this protocol''s folder.';
  end if;

  select objects.metadata, objects.owner_id
  into file_object
  from storage.objects objects
  where objects.bucket_id = 'protocol-files'
    and objects.name = p_file_path;

  if not found then
    raise exception 'Upload the file before saving it.';
  end if;

  if file_object.owner_id is distinct from (select auth.uid())::text then
    raise exception 'You can only save files you uploaded.';
  end if;

  file_mime := file_object.metadata ->> 'mimetype';

  if p_document_type = 'proof_of_payment' then
    if file_mime not in ('application/pdf', 'image/jpeg', 'image/png') then
      raise exception 'Proof of payment must be a PDF, JPG or PNG file.';
    end if;
  elsif file_mime not in ('application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') then
    raise exception 'Protocol documents must be PDF or DOCX files.';
  end if;

  if p_version_source is not null and (nullif(btrim(p_footer_version), '') is null or p_footer_date is null) then
    raise exception 'Enter both the version number and the version date.';
  end if;

  if p_version_source is null and (p_footer_version is not null or p_footer_date is not null) then
    raise exception 'Say whether the version was read from the file or typed.';
  end if;

  if target_document_id is not null then
    perform 1
    from public.documents
    where id = target_document_id
      and protocol_id = p_protocol_id
      and document_type = p_document_type
    for update;

    if not found then
      raise exception 'Document not found in this protocol.';
    end if;
  elsif p_document_type not in ('research_instruments', 'team_cvs', 'other') then
    select id
    into target_document_id
    from public.documents
    where protocol_id = p_protocol_id
      and document_type = p_document_type
    order by created_at
    limit 1
    for update;
  end if;

  if target_document_id is null then
    insert into public.documents (protocol_id, document_type, title, created_by)
    values (
      p_protocol_id,
      p_document_type,
      left(coalesce(nullif(btrim(p_title), ''), p_file_name), 200),
      (select auth.uid())
    )
    returning id into target_document_id;
  end if;

  select coalesce(max(version_number), 0) + 1
  into next_version
  from public.document_versions
  where document_id = target_document_id;

  insert into public.document_versions (
    document_id, version_number, file_path, file_name, mime_type, size_bytes,
    footer_version, footer_date, version_source, uploaded_by
  )
  values (
    target_document_id, next_version, p_file_path, p_file_name, file_mime,
    (file_object.metadata ->> 'size')::bigint,
    nullif(btrim(p_footer_version), ''), p_footer_date, p_version_source, (select auth.uid())
  )
  returning id into version_id;

  perform private.write_audit(
    'Uploaded document',
    p_protocol_id,
    case
      when exists (select 1 from public.protocols where id = p_protocol_id and pi_user_id = (select auth.uid()))
        then private.owner_acting_role((select auth.uid()))
      else 'co-investigator'
    end,
    jsonb_build_object('document_type', p_document_type, 'version_number', next_version, 'file_name', p_file_name, 'version_source', p_version_source)
  );

  return version_id;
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
begin
  select *
  into protocol
  from public.protocols
  where id = p_protocol_id
  for update;

  if not found or protocol.pi_user_id is distinct from (select auth.uid()) then
    raise exception 'Only the Principal Investigator can submit this protocol.';
  end if;

  if protocol.status not in ('draft', 'returned_incomplete') then
    raise exception 'This protocol has already been submitted.';
  end if;

  if nullif(btrim(protocol.study_title), '') is null then
    raise exception 'Enter the study title.';
  end if;

  if (select count(*) from public.protocol_screening_answers where protocol_id = p_protocol_id) < 5 then
    raise exception 'Answer all five screening questions.';
  end if;

  select coalesce(array_agg(required_type), '{}')
  into missing
  from unnest(private.required_document_types(p_protocol_id)) as required_type
  where required_type <> all (private.present_document_types(p_protocol_id));

  if cardinality(missing) > 0 then
    raise exception 'Missing required documents: %', array_to_string(missing, ', ');
  end if;

  owner_role := private.owner_acting_role((select auth.uid()));

  insert into public.completeness_checks (protocol_id, automated_result, missing_document_types)
  values (p_protocol_id, 'complete', '{}');

  update public.protocols
  set submitted_at = coalesce(submitted_at, now())
  where id = p_protocol_id;

  perform private.set_protocol_status(p_protocol_id, 'submitted', owner_role);
  perform private.write_audit('Submitted protocol', p_protocol_id, owner_role, jsonb_build_object('previous_status', protocol.status));
end;
$$;

create or replace function public.review_completeness(
  p_protocol_id uuid,
  p_result public.completeness_result,
  p_justification text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  check_record record;
  new_code_year smallint;
  new_code_number smallint;
  new_protocol_code text;
begin
  if not public.has_role((select auth.uid()), 'irb-secretariat') then
    raise exception 'Only the IRB Secretariat can check completeness.';
  end if;

  select *
  into protocol
  from public.protocols
  where id = p_protocol_id
  for update;

  if not found or protocol.status <> 'submitted' then
    raise exception 'This protocol is not waiting for a completeness check.';
  end if;

  select *
  into check_record
  from public.completeness_checks
  where protocol_id = p_protocol_id
    and secretariat_result is null
  order by created_at desc
  limit 1
  for update;

  if not found then
    raise exception 'No completeness check is waiting for this protocol.';
  end if;

  if p_result <> check_record.automated_result and nullif(btrim(p_justification), '') is null then
    raise exception 'Give the reason for changing the automated result.';
  end if;

  update public.completeness_checks
  set secretariat_result = p_result,
      override_justification = case when p_result <> automated_result then btrim(p_justification) end,
      checked_by = (select auth.uid()),
      checked_at = now()
  where id = check_record.id;

  update public.protocols
  set handled_by = (select auth.uid())
  where id = p_protocol_id;

  if p_result = 'incomplete' then
    perform private.set_protocol_status(p_protocol_id, 'returned_incomplete', 'irb-secretariat', btrim(p_justification));

    insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
    values (
      protocol.pi_user_id,
      p_protocol_id,
      'Status Update',
      'Your submission "' || protocol.study_title || '" was returned as incomplete: ' || btrim(p_justification)
    );

    perform private.write_audit('Returned protocol as incomplete', p_protocol_id, 'irb-secretariat', jsonb_build_object('reason', btrim(p_justification)));
    return null;
  end if;

  new_code_year := extract(year from protocol.submitted_at at time zone 'Asia/Manila')::smallint;

  insert into public.protocol_code_counters (code_year, last_number)
  values (new_code_year, 1)
  on conflict on constraint protocol_code_counters_pkey
  do update set last_number = public.protocol_code_counters.last_number + 1
  returning last_number into new_code_number;

  new_protocol_code := new_code_year::text || '-' || lpad(new_code_number::text, 3, '0');

  update public.protocols
  set protocol_code = new_protocol_code,
      code_year = new_code_year,
      code_number = new_code_number,
      completeness_confirmed_at = now()
  where id = p_protocol_id;

  insert into public.logbook_entries (protocol_id, entry_type, received_at, received_by)
  values (p_protocol_id, 'initial', protocol.submitted_at, (select auth.uid()));

  perform private.set_protocol_status(p_protocol_id, 'for_classification', 'irb-secretariat');

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (
    protocol.pi_user_id,
    p_protocol_id,
    'Submission Acknowledgement',
    'Your submission "' || protocol.study_title || '" is complete and has been logged as protocol ' || new_protocol_code || '.'
  );

  perform private.write_audit(
    'Confirmed completeness and logged protocol',
    p_protocol_id,
    'irb-secretariat',
    jsonb_build_object('protocol_code', new_protocol_code, 'overridden', p_result <> check_record.automated_result)
  );

  return new_protocol_code;
end;
$$;

create or replace function private.on_protocol_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_role text := private.owner_acting_role(new.pi_user_id);
begin
  insert into public.protocol_status_history (protocol_id, status, changed_by, acting_role)
  values (new.id, new.status, (select auth.uid()), owner_role);

  perform private.write_audit('Created protocol', new.id, owner_role, '{}');
  return new;
end;
$$;

create trigger on_protocol_created
after insert on public.protocols
for each row execute function private.on_protocol_created();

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
    case when (select auth.uid()) is null then null else 'system-admin' end,
    jsonb_build_object(
      'target_user_id', coalesce(new.user_id, old.user_id),
      'role_key', coalesce(new.role_key, old.role_key)
    )
  );
  return null;
end;
$$;

create trigger on_user_role_changed
after insert or delete on public.user_roles
for each row execute function private.on_user_role_changed();

create or replace function private.on_user_department_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.write_audit(
    'Changed department',
    null,
    'system-admin',
    jsonb_build_object('target_user_id', new.id, 'from', old.institutional_affiliation, 'to', new.institutional_affiliation)
  );
  return null;
end;
$$;

create trigger on_user_department_changed
after update of institutional_affiliation on public.users
for each row
when (old.institutional_affiliation is distinct from new.institutional_affiliation)
execute function private.on_user_department_changed();

revoke all on function
  private.owner_acting_role(uuid),
  private.write_audit(text, uuid, text, jsonb),
  private.set_protocol_status(uuid, public.protocol_status, text, text),
  private.required_document_types(uuid),
  private.present_document_types(uuid),
  private.on_protocol_created(),
  private.on_user_role_changed(),
  private.on_user_department_changed()
from public, anon, authenticated;

revoke all on function
  public.get_protocol_requirements(uuid),
  public.add_document_version(uuid, public.document_type, text, text, text, date, public.version_source, text, uuid),
  public.submit_protocol(uuid),
  public.review_completeness(uuid, public.completeness_result, text)
from public, anon;

grant execute on function
  public.get_protocol_requirements(uuid),
  public.add_document_version(uuid, public.document_type, text, text, text, date, public.version_source, text, uuid),
  public.submit_protocol(uuid),
  public.review_completeness(uuid, public.completeness_result, text)
to authenticated;

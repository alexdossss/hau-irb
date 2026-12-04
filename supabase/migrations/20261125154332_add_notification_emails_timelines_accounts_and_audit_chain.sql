create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

insert into public.system_settings (setting_key, setting_value)
values ('notification_emails', 'off')
on conflict (setting_key) do nothing;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'email_dispatch_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'email_dispatch_secret', 'Shared secret between the notification email cron job and its Edge Function');
  end if;
end $$;

create or replace function public.has_role(_user_id uuid, _role_key text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles roles
    join public.users users on users.id = roles.user_id
    where roles.user_id = _user_id
      and _user_id = auth.uid()
      and roles.role_key = _role_key
      and users.account_status = 'active'
  );
$$;

create or replace function public.verify_email_dispatch_secret(p_secret text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'email_dispatch_secret' and decrypted_secret = p_secret
  );
$$;

revoke all on function public.verify_email_dispatch_secret(text) from public, anon, authenticated;
grant execute on function public.verify_email_dispatch_secret(text) to service_role;

create or replace function private.dispatch_notification_emails()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  secret text;
begin
  if coalesce((select setting_value from public.system_settings where setting_key = 'notification_emails'), 'off') <> 'on' then
    return;
  end if;

  if not exists (select 1 from public.notifications where emailed_at is null and created_at > now() - interval '1 day') then
    return;
  end if;

  select decrypted_secret into secret from vault.decrypted_secrets where name = 'email_dispatch_secret';

  perform net.http_post(
    url := 'https://niefbafylzgxpuyuroah.supabase.co/functions/v1/send-notification-emails',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-dispatch-secret', secret),
    body := '{}'::jsonb
  );
end;
$$;

revoke all on function private.dispatch_notification_emails() from public, anon, authenticated;

create table public.reminder_log (
  id uuid primary key default gen_random_uuid(),
  reminder_kind text not null,
  reference_key text not null,
  sent_at timestamptz not null default now(),
  constraint reminder_log_unique unique (reminder_kind, reference_key)
);

alter table public.reminder_log enable row level security;

create table public.review_clock_extensions (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.protocols(id) on delete restrict,
  period_start timestamptz not null,
  new_due_date date not null,
  reason text not null check (nullif(btrim(reason), '') is not null),
  extended_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index review_clock_extensions_protocol_idx on public.review_clock_extensions (protocol_id, created_at desc);

alter table public.review_clock_extensions enable row level security;

create policy "Members and staff can read review clock extensions"
  on public.review_clock_extensions for select to authenticated
  using (private.is_protocol_member(protocol_id) or private.is_protocol_staff());

grant select on public.review_clock_extensions to authenticated;

create or replace function private.review_clock(_protocol_id uuid)
returns table(
  track text,
  period_start timestamptz,
  paused_days integer,
  target_weeks integer,
  outer_weeks integer,
  due_date date,
  outer_date date,
  extended boolean,
  extension_reason text,
  paused boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  protocol record;
  start_at timestamptz;
  pause_seconds numeric := 0;
  weeks integer;
  outer_limit integer;
  base_due date;
  latest_extension record;
begin
  select * into protocol from public.protocols where id = _protocol_id;
  if not found or protocol.status not in ('for_classification', 'returned_for_clarification', 'under_review', 'resubmitted') then
    return;
  end if;

  if protocol.resubmission_logged_at is not null and protocol.status in ('resubmitted', 'under_review') then
    track := 'compliance';
    start_at := protocol.resubmission_logged_at;
    weeks := 2;
    outer_limit := 2;
  elsif protocol.status = 'resubmitted' then
    return;
  else
    start_at := protocol.completeness_confirmed_at;
    if start_at is null then
      return;
    end if;
    track := case protocol.review_type when 'full_board' then 'full_board' when 'expedited' then 'expedited' when 'exempt' then 'exempt' else 'unclassified' end;
    weeks := case when protocol.review_type = 'full_board' then 6 else 4 end;
    outer_limit := 6;
    select coalesce(sum(extract(epoch from coalesce(history.exited_at, now()) - greatest(history.entered_at, start_at))), 0)
    into pause_seconds
    from public.protocol_status_history history
    where history.protocol_id = _protocol_id
      and history.status = 'returned_for_clarification'
      and coalesce(history.exited_at, now()) > start_at;
  end if;

  period_start := start_at;
  paused_days := floor(pause_seconds / 86400)::integer;
  target_weeks := weeks;
  outer_weeks := outer_limit;
  base_due := (start_at at time zone 'Asia/Manila')::date + weeks * 7 + paused_days;
  outer_date := (start_at at time zone 'Asia/Manila')::date + outer_limit * 7 + paused_days;
  paused := protocol.status = 'returned_for_clarification';

  select * into latest_extension
  from public.review_clock_extensions ext
  where ext.protocol_id = _protocol_id and ext.period_start = start_at
  order by ext.created_at desc
  limit 1;

  if found then
    due_date := latest_extension.new_due_date;
    extended := true;
    extension_reason := latest_extension.reason;
  else
    due_date := base_due;
    extended := false;
    extension_reason := null;
  end if;

  return next;
end;
$$;

revoke all on function private.review_clock(uuid) from public, anon, authenticated;

create or replace function public.get_review_timelines()
returns table(
  protocol_id uuid,
  protocol_code text,
  study_title text,
  status public.protocol_status,
  review_type public.review_type,
  track text,
  period_start timestamptz,
  paused_days integer,
  target_weeks integer,
  outer_weeks integer,
  due_date date,
  outer_date date,
  days_left integer,
  timeline_status text,
  extended boolean,
  extension_reason text,
  handled_by_name text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Manila')::date;
begin
  if not private.is_protocol_staff() then
    raise exception 'Only the IRB Secretariat or Chairperson can see review timelines.';
  end if;

  return query
  select
    protocols.id,
    protocols.protocol_code,
    protocols.study_title,
    protocols.status,
    protocols.review_type,
    clock.track,
    clock.period_start,
    clock.paused_days,
    clock.target_weeks,
    clock.outer_weeks,
    clock.due_date,
    clock.outer_date,
    (clock.due_date - today)::integer,
    case
      when clock.paused then 'paused'
      when clock.due_date < today then 'overdue'
      when clock.due_date - today <= 7 then 'due_soon'
      else 'on_track'
    end,
    clock.extended,
    clock.extension_reason,
    handler.full_name
  from public.protocols protocols
  cross join lateral private.review_clock(protocols.id) clock
  left join public.users handler on handler.id = protocols.handled_by
  order by clock.due_date;
end;
$$;

revoke all on function public.get_review_timelines() from public, anon;
grant execute on function public.get_review_timelines() to authenticated;

create or replace function public.extend_review_target(p_protocol_id uuid, p_new_due_date date, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  protocol record;
  clock record;
  v_reason text := nullif(btrim(p_reason), '');
begin
  if not public.has_role((select auth.uid()), 'irb-secretariat') then
    raise exception 'Only the IRB Secretariat can extend a review timeline.';
  end if;

  select * into protocol from public.protocols where id = p_protocol_id for update;
  select * into clock from private.review_clock(p_protocol_id);
  if not found or clock.period_start is null then
    raise exception 'This protocol has no running review timeline.';
  end if;

  if v_reason is null then
    raise exception 'Enter the reason for the extension.';
  end if;

  if p_new_due_date is null or p_new_due_date <= clock.due_date then
    raise exception 'The revised target date must be after the current target (%).', to_char(clock.due_date, 'FMMonth FMDD, YYYY');
  end if;

  insert into public.review_clock_extensions (protocol_id, period_start, new_due_date, reason, extended_by)
  values (p_protocol_id, clock.period_start, p_new_due_date, v_reason, (select auth.uid()));

  insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
  values (
    protocol.pi_user_id,
    p_protocol_id,
    'Status Update',
    'The review of protocol ' || coalesce(protocol.protocol_code, '') || ' "' || protocol.study_title || '" was extended to '
      || to_char(p_new_due_date, 'FMMonth FMDD, YYYY') || '. Reason: ' || v_reason
  );

  perform private.write_audit('Extended review timeline', p_protocol_id, 'irb-secretariat',
    jsonb_build_object('previous_due', clock.due_date, 'new_due', p_new_due_date, 'reason', v_reason));
end;
$$;

revoke all on function public.extend_review_target(uuid, date, text) from public, anon;
grant execute on function public.extend_review_target(uuid, date, text) to authenticated;

create or replace function private.remind_once(_kind text, _key text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.reminder_log (reminder_kind, reference_key) values (_kind, _key);
  return true;
exception when unique_violation then
  return false;
end;
$$;

revoke all on function private.remind_once(text, text) from public, anon, authenticated;

create or replace function private.send_deadline_reminders()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Manila')::date;
  item record;
begin
  for item in
    select assignment.id, assignment.assignee_user_id, assignment.due_date, assignment.assignment_role, protocols.id protocol_id, protocols.protocol_code, protocols.study_title
    from public.reviewer_assignments assignment
    join public.protocols protocols on protocols.id = assignment.protocol_id
    where protocols.status = 'under_review'
      and assignment.accepted
      and assignment.due_date is not null
      and assignment.due_date - today between 0 and 3
      and not exists (select 1 from public.reviews done where done.assignment_id = assignment.id and done.submitted_at is not null)
  loop
    if private.remind_once('review_due_soon', item.id::text) then
      insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
      values (item.assignee_user_id, item.protocol_id, 'Deadline Reminder',
        'Reminder: your ' || case when item.assignment_role = 'independent_consultant' then 'opinion' else 'review' end
          || ' of protocol ' || coalesce(item.protocol_code, '') || ' "' || item.study_title || '" is due ' || to_char(item.due_date, 'FMMonth FMDD, YYYY') || '.');
    end if;
  end loop;

  for item in
    select assignment.id, assignment.assignee_user_id, assignment.due_date, protocols.id protocol_id, protocols.protocol_code, protocols.study_title, users.full_name
    from public.reviewer_assignments assignment
    join public.protocols protocols on protocols.id = assignment.protocol_id
    join public.users users on users.id = assignment.assignee_user_id
    where protocols.status = 'under_review'
      and assignment.accepted is distinct from false
      and assignment.due_date is not null
      and assignment.due_date < today
      and not exists (select 1 from public.reviews done where done.assignment_id = assignment.id and done.submitted_at is not null)
  loop
    if private.remind_once('review_overdue', item.id::text) then
      insert into public.notifications (recipient_user_id, protocol_id, notification_type, message)
      values (item.assignee_user_id, item.protocol_id, 'Deadline Reminder',
        'Overdue: the review of protocol ' || coalesce(item.protocol_code, '') || ' "' || item.study_title || '" was due ' || to_char(item.due_date, 'FMMonth FMDD, YYYY') || '.');
      perform private.notify_role('irb-chairperson', item.protocol_id, 'Deadline Reminder',
        item.full_name || '''s review of protocol ' || coalesce(item.protocol_code, '') || ' is overdue (due ' || to_char(item.due_date, 'FMMonth FMDD, YYYY') || ').');
    end if;
  end loop;

  for item in
    select assignment.id, protocols.id protocol_id, protocols.protocol_code, users.full_name, protocols.review_type
    from public.reviewer_assignments assignment
    join public.protocols protocols on protocols.id = assignment.protocol_id
    join public.users users on users.id = assignment.assignee_user_id
    where protocols.status = 'under_review'
      and assignment.accepted is null
      and assignment.assigned_at < now() - case when protocols.review_type = 'full_board' then interval '3 days' else interval '2 days' end
  loop
    if private.remind_once('assignment_unanswered', item.id::text) then
      perform private.notify_role('irb-chairperson', item.protocol_id, 'Deadline Reminder',
        item.full_name || ' has not answered the assignment to protocol ' || coalesce(item.protocol_code, '') || ' within '
          || case when item.review_type = 'full_board' then '3' else '2' end || ' days.');
    end if;
  end loop;

  for item in
    select protocols.id protocol_id, protocols.protocol_code, protocols.study_title, clock.period_start, clock.due_date
    from public.protocols protocols
    cross join lateral private.review_clock(protocols.id) clock
    where not clock.paused and clock.due_date < today
  loop
    if private.remind_once('clock_overdue', item.protocol_id::text || ':' || item.period_start::text || ':' || item.due_date::text) then
      perform private.notify_role('irb-secretariat', item.protocol_id, 'Deadline Reminder',
        'The review timeline of protocol ' || coalesce(item.protocol_code, '') || ' "' || item.study_title || '" is overdue (target ' || to_char(item.due_date, 'FMMonth FMDD, YYYY') || ').');
    end if;
  end loop;
end;
$$;

revoke all on function private.send_deadline_reminders() from public, anon, authenticated;

select cron.schedule('notification-emails', '* * * * *', 'select private.dispatch_notification_emails()');
select cron.schedule('deadline-reminders', '0 0 * * *', 'select private.send_deadline_reminders()');

create or replace function public.set_account_access(p_user_id uuid, p_roles text[], p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  account record;
  wanted text[] := array(select distinct unnest(coalesce(p_roles, '{}')));
  wanted_key text;
begin
  if not public.has_role((select auth.uid()), 'system-admin') then
    raise exception 'Only a System Administrator may change accounts.';
  end if;

  select * into account from public.users where id = p_user_id for update;
  if not found then
    raise exception 'Account not found.';
  end if;

  if p_status not in ('active', 'deactivated') then
    raise exception 'The account status must be Active or Deactivated.';
  end if;

  if cardinality(wanted) = 0 then
    raise exception 'Each account must have at least one dashboard role.';
  end if;

  foreach wanted_key in array wanted loop
    if not exists (select 1 from public.roles where roles.role_key = wanted_key) then
      raise exception 'Unknown role: %.', wanted_key;
    end if;
  end loop;

  if p_user_id = (select auth.uid()) then
    if not ('system-admin' = any(wanted)) then
      raise exception 'You cannot remove your own System Administrator role.';
    end if;
    if p_status <> 'active' then
      raise exception 'You cannot deactivate your own account.';
    end if;
  end if;

  if not ('system-admin' = any(wanted) and p_status = 'active')
    and exists (select 1 from public.user_roles where user_id = p_user_id and user_roles.role_key = 'system-admin')
    and (
      select count(*) from public.user_roles admins
      join public.users admin_users on admin_users.id = admins.user_id
      where admins.role_key = 'system-admin' and admin_users.account_status = 'active' and admins.user_id <> p_user_id
    ) = 0 then
    raise exception 'The last active System Administrator cannot be removed or deactivated.';
  end if;

  delete from public.user_roles
  where user_id = p_user_id and not (user_roles.role_key = any(wanted));

  insert into public.user_roles (user_id, role_key, assigned_by)
  select p_user_id, wanted_role, (select auth.uid())
  from unnest(wanted) wanted_role
  on conflict (user_id, role_key) do nothing;

  if account.account_status is distinct from p_status then
    update public.users set account_status = p_status where id = p_user_id;
    perform private.write_audit(
      case when p_status = 'active' then 'Activated account' else 'Deactivated account' end,
      null,
      'system-admin',
      jsonb_build_object('target_user_id', p_user_id, 'from', account.account_status, 'to', p_status)
    );
  end if;
end;
$$;

revoke all on function public.set_account_access(uuid, text[], text) from public, anon;
grant execute on function public.set_account_access(uuid, text[], text) to authenticated;

create or replace function public.set_system_setting(p_key text, p_value text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  previous text;
begin
  if not public.has_role((select auth.uid()), 'system-admin') then
    raise exception 'Only a System Administrator may change system settings.';
  end if;

  if p_key not in ('notification_emails', 'external_email_code') or p_value not in ('on', 'off') then
    raise exception 'Unknown setting or value.';
  end if;

  select setting_value into previous from public.system_settings where setting_key = p_key for update;

  update public.system_settings
  set setting_value = p_value, updated_by = (select auth.uid()), updated_at = now()
  where setting_key = p_key;

  perform private.write_audit('Changed system setting', null, 'system-admin',
    jsonb_build_object('setting', p_key, 'from', previous, 'to', p_value));
end;
$$;

revoke all on function public.set_system_setting(text, text) from public, anon;
grant execute on function public.set_system_setting(text, text) to authenticated;

alter table public.audit_logs
  add column previous_hash text,
  add column entry_hash text;

do $$
declare
  entry record;
  last_hash text := '';
begin
  for entry in select * from public.audit_logs order by id loop
    update public.audit_logs
    set previous_hash = last_hash,
        entry_hash = encode(extensions.digest(
          last_hash || '|' || entry.id::text || '|' || coalesce(entry.user_id::text, '') || '|' || coalesce(entry.acting_role, '') || '|'
            || coalesce(entry.protocol_id::text, '') || '|' || entry.action || '|' || coalesce(entry.details::text, '') || '|' || entry.created_at::text,
          'sha256'), 'hex')
    where id = entry.id
    returning entry_hash into last_hash;
  end loop;
end $$;

create or replace function private.chain_audit_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  last_hash text;
begin
  perform pg_advisory_xact_lock(hashtext('public.audit_logs'));
  select entry_hash into last_hash from public.audit_logs order by id desc limit 1;
  new.previous_hash := coalesce(last_hash, '');
  new.entry_hash := encode(extensions.digest(
    new.previous_hash || '|' || new.id::text || '|' || coalesce(new.user_id::text, '') || '|' || coalesce(new.acting_role, '') || '|'
      || coalesce(new.protocol_id::text, '') || '|' || new.action || '|' || coalesce(new.details::text, '') || '|' || new.created_at::text,
    'sha256'), 'hex');
  return new;
end;
$$;

create or replace function private.block_audit_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Audit log entries cannot be changed or deleted.';
end;
$$;

revoke all on function private.chain_audit_entry() from public, anon, authenticated;
revoke all on function private.block_audit_changes() from public, anon, authenticated;

create trigger chain_audit_entry
  before insert on public.audit_logs
  for each row execute function private.chain_audit_entry();

create trigger block_audit_changes
  before update or delete on public.audit_logs
  for each row execute function private.block_audit_changes();

create or replace function public.verify_audit_chain()
returns table(entries_checked bigint, first_broken_id bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  entry record;
  last_hash text := '';
  expected text;
  checked bigint := 0;
begin
  if not public.has_role((select auth.uid()), 'system-admin') then
    raise exception 'Only a System Administrator can verify the audit log.';
  end if;

  for entry in select * from public.audit_logs order by id loop
    expected := encode(extensions.digest(
      last_hash || '|' || entry.id::text || '|' || coalesce(entry.user_id::text, '') || '|' || coalesce(entry.acting_role, '') || '|'
        || coalesce(entry.protocol_id::text, '') || '|' || entry.action || '|' || coalesce(entry.details::text, '') || '|' || entry.created_at::text,
      'sha256'), 'hex');
    if entry.previous_hash is distinct from last_hash or entry.entry_hash is distinct from expected then
      entries_checked := checked;
      first_broken_id := entry.id;
      return next;
      return;
    end if;
    last_hash := entry.entry_hash;
    checked := checked + 1;
  end loop;

  entries_checked := checked;
  first_broken_id := null;
  return next;
end;
$$;

revoke all on function public.verify_audit_chain() from public, anon;
grant execute on function public.verify_audit_chain() to authenticated;

create or replace function private.audit_classification_draft()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_draft then
    perform private.write_audit('Saved classification draft', new.protocol_id, new.acting_role, jsonb_build_object('outcome', new.outcome));
  end if;
  return null;
end;
$$;

create or replace function private.audit_review_draft()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assignment record;
begin
  if new.submitted_at is null then
    select * into assignment from public.reviewer_assignments where id = new.assignment_id;
    perform private.write_audit(
      case when new.form_code = 'CONSULTANT-OPINION' then 'Saved consultant opinion draft' else 'Saved review draft' end,
      assignment.protocol_id,
      case when assignment.assignment_role = 'independent_consultant' then 'independent-consultant' else 'irb-reviewer' end,
      jsonb_build_object('assignment_id', new.assignment_id, 'form_code', new.form_code)
    );
  end if;
  return null;
end;
$$;

create or replace function private.audit_modification_response()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.responded_at is null and new.pi_response is distinct from old.pi_response then
    perform private.write_audit(
      'Saved modification response',
      new.protocol_id,
      case
        when exists (select 1 from public.protocols where id = new.protocol_id and pi_user_id = (select auth.uid())) then private.owner_acting_role((select auth.uid()))
        else 'co-investigator'
      end,
      jsonb_build_object('item_number', new.item_number)
    );
  end if;
  return null;
end;
$$;

create or replace function private.audit_profile_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.full_name is distinct from old.full_name or new.contact_number is distinct from old.contact_number then
    perform private.write_audit(
      'Updated account profile',
      null,
      null,
      jsonb_build_object('target_user_id', new.id, 'full_name_changed', new.full_name is distinct from old.full_name, 'contact_changed', new.contact_number is distinct from old.contact_number)
    );
  end if;
  return null;
end;
$$;

revoke all on function private.audit_classification_draft() from public, anon, authenticated;
revoke all on function private.audit_review_draft() from public, anon, authenticated;
revoke all on function private.audit_modification_response() from public, anon, authenticated;
revoke all on function private.audit_profile_change() from public, anon, authenticated;

create trigger audit_classification_draft
  after insert or update on public.protocol_classifications
  for each row execute function private.audit_classification_draft();

create trigger audit_review_draft
  after insert or update on public.reviews
  for each row execute function private.audit_review_draft();

create trigger audit_modification_response
  after update of pi_response on public.modification_requests
  for each row execute function private.audit_modification_response();

create trigger audit_profile_change
  after update of full_name, contact_number on public.users
  for each row execute function private.audit_profile_change();

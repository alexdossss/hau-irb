alter table public.notifications
  add column pinned_at timestamptz,
  add column hidden_at timestamptz;

create index notifications_recipient_visible_idx
  on public.notifications (recipient_user_id, pinned_at desc nulls last, created_at desc)
  where hidden_at is null;

drop policy "Recipients can read their notifications" on public.notifications;
create policy "Recipients can read their notifications"
  on public.notifications for select to authenticated
  using (recipient_user_id = (select auth.uid()) and hidden_at is null);

drop policy "Recipients can mark their notifications read" on public.notifications;
create policy "Recipients can mark their notifications read"
  on public.notifications for update to authenticated
  using (recipient_user_id = (select auth.uid()) and hidden_at is null)
  with check (recipient_user_id = (select auth.uid()) and hidden_at is null);

create or replace function public.set_notification_read(p_notification_id uuid, p_read boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.notifications
  set read_at = case when p_read then coalesce(read_at, now()) else null end
  where id = p_notification_id
    and recipient_user_id = (select auth.uid())
    and hidden_at is null;
  if not found then
    raise exception 'This notification was not found.';
  end if;
end;
$$;

create or replace function public.set_notification_pinned(p_notification_id uuid, p_pinned boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.notifications
  set pinned_at = case when p_pinned then coalesce(pinned_at, now()) else null end
  where id = p_notification_id
    and recipient_user_id = (select auth.uid())
    and hidden_at is null;
  if not found then
    raise exception 'This notification was not found.';
  end if;
end;
$$;

create or replace function public.hide_notification(p_notification_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.notifications
  set hidden_at = now(),
      pinned_at = null,
      read_at = coalesce(read_at, now())
  where id = p_notification_id
    and recipient_user_id = (select auth.uid())
    and hidden_at is null;
  if not found then
    raise exception 'This notification was not found.';
  end if;
end;
$$;

revoke all on function public.set_notification_read(uuid, boolean) from public, anon;
revoke all on function public.set_notification_pinned(uuid, boolean) from public, anon;
revoke all on function public.hide_notification(uuid) from public, anon;
grant execute on function public.set_notification_read(uuid, boolean) to authenticated;
grant execute on function public.set_notification_pinned(uuid, boolean) to authenticated;
grant execute on function public.hide_notification(uuid) to authenticated;

drop function public.search_accounts_for_group(text);

create function public.search_accounts_for_group(p_query text)
returns table(user_id uuid, full_name text, email text, public_account_id text, affiliation text, is_external boolean, is_irb_member boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  pattern text := '%' || replace(replace(replace(lower(btrim(coalesce(p_query, ''))), '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  if not (public.has_role((select auth.uid()), 'principal-investigator') or public.has_role((select auth.uid()), 'external')) then
    raise exception 'Only a Principal Investigator can add Co-Investigators.';
  end if;

  if char_length(btrim(coalesce(p_query, ''))) < 2 then
    return;
  end if;

  return query
  select
    users.id,
    users.full_name,
    users.email,
    users.public_account_id,
    coalesce(users.external_institution, users.institutional_affiliation::text),
    exists (select 1 from public.user_roles roles where roles.user_id = users.id and roles.role_key = 'external'),
    exists (
      select 1 from public.user_roles roles
      where roles.user_id = users.id
        and roles.role_key in ('irb-reviewer', 'irb-secretariat', 'irb-chairperson', 'full-board-member')
    )
  from public.users users
  where users.account_status = 'active'
    and users.id <> (select auth.uid())
    and exists (
      select 1 from public.user_roles roles
      where roles.user_id = users.id and roles.role_key in ('principal-investigator', 'external')
    )
    and (
      lower(users.full_name) like pattern
      or lower(users.email) like pattern
      or lower(users.public_account_id) like pattern
    )
  order by users.full_name
  limit 8;
end;
$$;

revoke all on function public.search_accounts_for_group(text) from public, anon;
grant execute on function public.search_accounts_for_group(text) to authenticated;
set check_function_bodies = off;

create or replace function public.has_role(_user_id uuid, _role_key text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = _user_id
      and _user_id = auth.uid()
      and role_key = _role_key
  );
$$;

revoke all on function public.has_role(uuid, text) from public;
grant execute on function public.has_role(uuid, text) to authenticated;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.users (
    id,
    email,
    full_name,
    institutional_affiliation,
    contact_number,
    account_status
  )
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'institutional_affiliation', ''),
    nullif(new.raw_user_meta_data ->> 'contact_number', ''),
    'active'
  );

  insert into public.user_roles (user_id, role_key)
  values (new.id, 'principal-investigator');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_auth_user();

create or replace function public.sync_auth_user_email()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.email is distinct from old.email then
    update public.users
    set email = lower(new.email)
    where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
after update of email on auth.users
for each row execute procedure public.sync_auth_user_email();

create or replace function public.set_user_role(
  target_user_id uuid,
  target_role_key text,
  enabled boolean
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'system-admin') then
    raise exception 'Only a System Administrator may change user roles.';
  end if;

  if not exists (select 1 from public.roles where role_key = target_role_key) then
    raise exception 'Unknown role key.';
  end if;

  if enabled then
    insert into public.user_roles (user_id, role_key, assigned_by)
    values (target_user_id, target_role_key, auth.uid())
    on conflict (user_id, role_key) do nothing;
  else
    if target_role_key = 'system-admin'
      and exists (select 1 from public.user_roles where user_id = target_user_id and role_key = 'system-admin')
      and (select count(*) from public.user_roles where role_key = 'system-admin') <= 1 then
      raise exception 'The last System Administrator role cannot be removed.';
    end if;

    delete from public.user_roles
    where user_id = target_user_id
      and role_key = target_role_key;
  end if;
end;
$$;

revoke all on function public.set_user_role(uuid, text, boolean) from public;
grant execute on function public.set_user_role(uuid, text, boolean) to authenticated;

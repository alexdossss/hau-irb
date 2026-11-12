create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if split_part(lower(new.email), '@', 2) not in ('hau.edu.ph', 'student.hau.edu.ph')
    and coalesce(new.raw_app_meta_data ->> 'hau_irb_created_by', '') = '' then
    raise exception 'Create account accepts only @hau.edu.ph and @student.hau.edu.ph email addresses. Use External sign-up instead.';
  end if;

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
    nullif(new.raw_user_meta_data ->> 'institutional_affiliation', '')::public.department,
    nullif(new.raw_user_meta_data ->> 'contact_number', ''),
    'active'
  );

  insert into public.user_roles (user_id, role_key)
  values (new.id, 'principal-investigator');

  return new;
end;
$$;

revoke execute on function public.handle_new_auth_user() from public, anon, authenticated;

create table public.external_email_verifications (
  email text primary key check (email = lower(btrim(email))),
  code_hash text not null,
  expires_at timestamptz not null,
  failed_attempts integer not null default 0 check (failed_attempts >= 0),
  last_sent_at timestamptz not null default now(),
  verified_at timestamptz
);

alter table public.external_email_verifications enable row level security;
revoke all on public.external_email_verifications from anon, authenticated;

insert into public.system_settings (setting_key, setting_value)
values ('external_email_code', 'off')
on conflict (setting_key) do nothing;

create or replace function public.hash_external_password(p_password text)
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  select extensions.crypt(p_password, extensions.gen_salt('bf', 10));
$$;

create or replace function public.set_external_account_password_hash(p_user_id uuid, p_password_hash text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_password_hash !~ '^\$2[aby]\$' then
    raise exception 'The password hash is not valid.';
  end if;

  update auth.users
  set encrypted_password = p_password_hash
  where id = p_user_id;
end;
$$;

revoke all on function public.hash_external_password(text) from public, anon, authenticated;
revoke all on function public.set_external_account_password_hash(uuid, text) from public, anon, authenticated;
grant execute on function public.hash_external_password(text) to service_role;
grant execute on function public.set_external_account_password_hash(uuid, text) to service_role;

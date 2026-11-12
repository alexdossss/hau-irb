create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  hau_email boolean := split_part(lower(new.email), '@', 2) in ('hau.edu.ph', 'student.hau.edu.ph');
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
    nullif(new.raw_user_meta_data ->> 'institutional_affiliation', '')::public.department,
    nullif(new.raw_user_meta_data ->> 'contact_number', ''),
    case when hau_email then 'active' else 'pending' end
  );

  if hau_email then
    insert into public.user_roles (user_id, role_key)
    values (new.id, 'principal-investigator');
  end if;

  return new;
end;
$$;

revoke execute on function public.handle_new_auth_user() from public, anon, authenticated;

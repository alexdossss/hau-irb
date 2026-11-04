revoke execute on function public.handle_new_auth_user(), public.sync_auth_user_email(), public.rls_auto_enable() from public, anon, authenticated;
revoke execute on function public.has_role(uuid, text), public.set_user_role(uuid, text, boolean) from public, anon;

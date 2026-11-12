create policy "IRB staff can read accounts"
on public.users for select to authenticated
using (private.is_protocol_staff());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('protocol-files', 'protocol-files', false, 10485760, array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png'
  ]),
  ('moa-scans', 'moa-scans', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png']),
  ('board-documents', 'board-documents', false, 10485760, array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]),
  ('decision-letters', 'decision-letters', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;

create or replace function private.try_uuid(_value text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return _value::uuid;
exception
  when others then
    return null;
end;
$$;

revoke all on function private.try_uuid(text) from public, anon;
grant execute on function private.try_uuid(text) to authenticated;

create policy "Protocol viewers can read protocol files"
on storage.objects for select to authenticated
using (
  bucket_id = 'protocol-files'
  and private.can_view_protocol(private.try_uuid((storage.foldername(name))[1]))
);

create policy "PI and Co-Investigators can upload files to editable protocols"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'protocol-files'
  and private.can_edit_protocol(private.try_uuid((storage.foldername(name))[1]))
);

create policy "System Administrators can read MOA scans"
on storage.objects for select to authenticated
using (
  bucket_id = 'moa-scans'
  and public.has_role((select auth.uid()), 'system-admin')
);

create policy "Anyone can read current official documents"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'board-documents'
  and exists (
    select 1 from public.board_documents documents
    where documents.file_path = storage.objects.name
      and documents.is_current
  )
);

create policy "Administrators and Secretariat can read all official document files"
on storage.objects for select to authenticated
using (
  bucket_id = 'board-documents'
  and (
    public.has_role((select auth.uid()), 'system-admin')
    or public.has_role((select auth.uid()), 'irb-secretariat')
  )
);

create policy "Members and staff can read decision letters"
on storage.objects for select to authenticated
using (
  bucket_id = 'decision-letters'
  and (
    private.is_protocol_member(private.try_uuid((storage.foldername(name))[1]))
    or private.is_protocol_staff()
  )
);

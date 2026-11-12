drop policy "Anyone can read current official documents" on public.board_documents;

create policy "Anyone can read current official documents"
on public.board_documents for select to anon, authenticated
using (is_current);

create policy "Administrators and Secretariat can read all official document versions"
on public.board_documents for select to authenticated
using (public.has_role((select auth.uid()), 'system-admin') or public.has_role((select auth.uid()), 'irb-secretariat'));

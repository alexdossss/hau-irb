create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_protocol_member(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.protocols
    where id = _protocol_id and pi_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.protocol_co_investigators
    where protocol_id = _protocol_id and user_id = (select auth.uid())
  );
$$;

create or replace function private.is_protocol_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role((select auth.uid()), 'irb-secretariat')
    or public.has_role((select auth.uid()), 'irb-chairperson');
$$;

create or replace function private.is_assigned_to_protocol(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.reviewer_assignments
    where protocol_id = _protocol_id
      and assignee_user_id = (select auth.uid())
      and (
        (assignment_role = 'primary_reviewer' and public.has_role((select auth.uid()), 'irb-reviewer'))
        or (assignment_role = 'independent_consultant' and public.has_role((select auth.uid()), 'independent-consultant'))
      )
  );
$$;

create or replace function private.is_meeting_member(_meeting_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role((select auth.uid()), 'full-board-member')
    and exists (
      select 1 from public.meeting_members
      where meeting_id = _meeting_id and user_id = (select auth.uid())
    );
$$;

create or replace function private.is_board_member_for_protocol(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role((select auth.uid()), 'full-board-member')
    and exists (
      select 1
      from public.meeting_agenda_items items
      join public.meeting_members members on members.meeting_id = items.meeting_id
      join public.protocols protocols on protocols.id = items.protocol_id
      where items.protocol_id = _protocol_id
        and members.user_id = (select auth.uid())
        and protocols.review_type = 'full_board'
    );
$$;

create or replace function private.is_exempt_designee(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.protocols
    where id = _protocol_id and exempt_designee_id = (select auth.uid())
  );
$$;

create or replace function private.can_view_protocol(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_protocol_member(_protocol_id)
    or private.is_protocol_staff()
    or private.is_assigned_to_protocol(_protocol_id)
    or private.is_board_member_for_protocol(_protocol_id)
    or private.is_exempt_designee(_protocol_id);
$$;

create or replace function private.can_edit_protocol(_protocol_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_protocol_member(_protocol_id)
    and exists (
      select 1 from public.protocols
      where id = _protocol_id
        and status in ('draft', 'returned_incomplete', 'returned_for_clarification', 'for_modification')
    );
$$;

create or replace function private.is_assignee(_assignment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.reviewer_assignments
    where id = _assignment_id and assignee_user_id = (select auth.uid())
  );
$$;

create or replace function private.document_protocol_id(_document_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select protocol_id from public.documents where id = _document_id;
$$;

revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

create policy "Protocol viewers can read protocols"
on public.protocols for select to authenticated
using (pi_user_id = (select auth.uid()) or private.can_view_protocol(id));

create policy "PIs can create their own draft protocols"
on public.protocols for insert to authenticated
with check (
  pi_user_id = (select auth.uid())
  and status = 'draft'
  and (public.has_role((select auth.uid()), 'principal-investigator') or public.has_role((select auth.uid()), 'external'))
);

create policy "PI and Co-Investigators can edit editable protocols"
on public.protocols for update to authenticated
using (private.can_edit_protocol(id))
with check (private.can_edit_protocol(id));

create policy "Protocol viewers can read screening answers"
on public.protocol_screening_answers for select to authenticated
using (private.can_view_protocol(protocol_id));

create policy "PI and Co-Investigators can add screening answers"
on public.protocol_screening_answers for insert to authenticated
with check (private.can_edit_protocol(protocol_id));

create policy "PI and Co-Investigators can change screening answers"
on public.protocol_screening_answers for update to authenticated
using (private.can_edit_protocol(protocol_id))
with check (private.can_edit_protocol(protocol_id));

create policy "Members and staff can read Co-Investigators"
on public.protocol_co_investigators for select to authenticated
using (user_id = (select auth.uid()) or private.is_protocol_member(protocol_id) or private.is_protocol_staff());

create policy "Protocol viewers can read documents"
on public.documents for select to authenticated
using (private.can_view_protocol(protocol_id));

create policy "Protocol viewers can read document versions"
on public.document_versions for select to authenticated
using (private.can_view_protocol(private.document_protocol_id(document_id)));

create policy "Members and staff can read completeness checks"
on public.completeness_checks for select to authenticated
using (private.is_protocol_member(protocol_id) or private.is_protocol_staff());

create policy "Staff can read the logbook"
on public.logbook_entries for select to authenticated
using (private.is_protocol_staff());

create policy "Protocol viewers can read status history"
on public.protocol_status_history for select to authenticated
using (private.can_view_protocol(protocol_id));

create policy "Staff and designees can read classifications"
on public.protocol_classifications for select to authenticated
using (private.is_protocol_staff() or private.is_exempt_designee(protocol_id));

create policy "Assignees and staff can read assignments"
on public.reviewer_assignments for select to authenticated
using (assignee_user_id = (select auth.uid()) or private.is_protocol_staff());

create policy "Assignees and staff can read conflict declarations"
on public.coi_declarations for select to authenticated
using (private.is_assignee(assignment_id) or private.is_protocol_staff());

create policy "Reviewers read their own reviews and staff read all"
on public.reviews for select to authenticated
using (private.is_assignee(assignment_id) or private.is_protocol_staff());

create policy "Staff and meeting members can read meetings"
on public.meetings for select to authenticated
using (private.is_protocol_staff() or private.is_meeting_member(id));

create policy "Staff and members can read meeting members"
on public.meeting_members for select to authenticated
using (private.is_protocol_staff() or private.is_meeting_member(meeting_id));

create policy "Staff and meeting members can read agenda items"
on public.meeting_agenda_items for select to authenticated
using (private.is_protocol_staff() or private.is_meeting_member(meeting_id));

create policy "Members read their own deliberations and staff read all"
on public.board_deliberations for select to authenticated
using (
  (member_user_id = (select auth.uid()) and public.has_role((select auth.uid()), 'full-board-member'))
  or private.is_protocol_staff()
);

create policy "Members and staff can read decisions"
on public.decisions for select to authenticated
using (private.is_protocol_member(protocol_id) or private.is_protocol_staff());

create policy "Members, staff and assignees can read modification requests"
on public.modification_requests for select to authenticated
using (
  private.is_protocol_member(protocol_id)
  or private.is_protocol_staff()
  or private.is_assigned_to_protocol(protocol_id)
);

create policy "Members and staff can read appeals"
on public.appeals for select to authenticated
using (private.is_protocol_member(protocol_id) or private.is_protocol_staff());

create policy "Members, staff and assignees can read post-approval submissions"
on public.post_approval_submissions for select to authenticated
using (
  private.is_protocol_member(protocol_id)
  or private.is_protocol_staff()
  or private.is_assigned_to_protocol(protocol_id)
);

create policy "System Administrators can read External applications"
on public.external_applications for select to authenticated
using (public.has_role((select auth.uid()), 'system-admin'));

create policy "System Administrators can read External application attempts"
on public.external_application_attempts for select to authenticated
using (public.has_role((select auth.uid()), 'system-admin'));

create policy "System Administrators can read the audit log"
on public.audit_logs for select to authenticated
using (public.has_role((select auth.uid()), 'system-admin'));

create policy "Recipients can read their notifications"
on public.notifications for select to authenticated
using (recipient_user_id = (select auth.uid()));

create policy "Recipients can mark their notifications read"
on public.notifications for update to authenticated
using (recipient_user_id = (select auth.uid()))
with check (recipient_user_id = (select auth.uid()));

create policy "Members and staff can read protocol messages"
on public.protocol_messages for select to authenticated
using (private.is_protocol_member(protocol_id) or private.is_protocol_staff());

create policy "System Administrators can read settings"
on public.system_settings for select to authenticated
using (public.has_role((select auth.uid()), 'system-admin'));

create policy "Anyone can read current official documents"
on public.board_documents for select to anon, authenticated
using (is_current or public.has_role((select auth.uid()), 'system-admin') or public.has_role((select auth.uid()), 'irb-secretariat'));

grant select on
  public.protocols,
  public.protocol_screening_answers,
  public.protocol_co_investigators,
  public.documents,
  public.document_versions,
  public.completeness_checks,
  public.logbook_entries,
  public.protocol_status_history,
  public.protocol_classifications,
  public.reviewer_assignments,
  public.coi_declarations,
  public.reviews,
  public.meetings,
  public.meeting_members,
  public.meeting_agenda_items,
  public.board_deliberations,
  public.decisions,
  public.modification_requests,
  public.appeals,
  public.post_approval_submissions,
  public.external_application_attempts,
  public.audit_logs,
  public.notifications,
  public.protocol_messages,
  public.system_settings,
  public.board_documents
to authenticated;

grant select on public.board_documents to anon;

grant select (
  id, email, full_name, institution, contact_number, control_number, moa_file_path,
  privacy_consented_at, status, attempt_number, rejection_message, in_review_at, in_review_by,
  decided_at, decided_by, account_user_id, created_at, updated_at
) on public.external_applications to authenticated;

grant insert (
  pi_user_id, study_title, research_objectives, methodology_summary, target_participants,
  sampling_method, sample_size, funding_source
) on public.protocols to authenticated;

grant update (
  study_title, research_objectives, methodology_summary, target_participants,
  sampling_method, sample_size, funding_source
) on public.protocols to authenticated;

grant insert (protocol_id, condition, answer) on public.protocol_screening_answers to authenticated;
grant update (answer) on public.protocol_screening_answers to authenticated;

grant update (read_at) on public.notifications to authenticated;

revoke update (institutional_affiliation) on public.users from authenticated;

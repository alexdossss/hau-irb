create type public.protocol_status as enum (
  'draft',
  'submitted',
  'returned_incomplete',
  'for_classification',
  'returned_for_clarification',
  'under_review',
  'exempt',
  'for_modification',
  'resubmitted',
  'approved',
  'disapproved',
  'under_appeal',
  'closed',
  'archived'
);

create type public.review_type as enum ('exempt', 'expedited', 'full_board');

create type public.screening_condition as enum (
  'human_participants',
  'minors',
  'personal_data',
  'incentives',
  'vulnerable_population'
);

create type public.document_type as enum (
  'application_form',
  'protocol_assessment_pi',
  'icf_assessment_pi',
  'study_protocol',
  'research_instruments',
  'workflow_diagram',
  'team_cvs',
  'proof_of_payment',
  'informed_consent',
  'assent_parental_consent',
  'privacy_documentation',
  'incentive_documentation',
  'modification_response',
  'other'
);

create type public.version_source as enum ('parsed', 'typed');

create type public.completeness_result as enum ('complete', 'incomplete');

create type public.logbook_entry_type as enum ('initial', 'resubmission');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public, anon, authenticated;

create table public.protocols (
  id uuid primary key default gen_random_uuid(),
  pi_user_id uuid not null references public.users (id) on delete restrict,
  protocol_code text unique,
  code_year smallint,
  code_number smallint,
  study_title text not null default '' check (char_length(study_title) <= 255),
  research_objectives text,
  methodology_summary text,
  target_participants text,
  sampling_method text check (char_length(sampling_method) <= 100),
  sample_size integer check (sample_size >= 0),
  funding_source text check (char_length(funding_source) <= 150),
  status public.protocol_status not null default 'draft',
  review_type public.review_type,
  handled_by uuid references public.users (id) on delete set null,
  exempt_designee_id uuid references public.users (id) on delete set null,
  submitted_at timestamptz,
  completeness_confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (code_year, code_number),
  check ((protocol_code is null) = (code_year is null) and (code_year is null) = (code_number is null))
);

create index protocols_pi_user_id_idx on public.protocols (pi_user_id);
create index protocols_status_idx on public.protocols (status);
create index protocols_handled_by_idx on public.protocols (handled_by);
create index protocols_exempt_designee_id_idx on public.protocols (exempt_designee_id);

create trigger set_protocols_updated_at
before update on public.protocols
for each row execute function public.set_updated_at();

create table public.protocol_screening_answers (
  protocol_id uuid not null references public.protocols (id) on delete restrict,
  condition public.screening_condition not null,
  answer boolean not null,
  primary key (protocol_id, condition)
);

create table public.protocol_co_investigators (
  protocol_id uuid not null references public.protocols (id) on delete restrict,
  user_id uuid not null references public.users (id) on delete restrict,
  added_by uuid references public.users (id) on delete set null,
  added_at timestamptz not null default now(),
  primary key (protocol_id, user_id)
);

create index protocol_co_investigators_user_id_idx on public.protocol_co_investigators (user_id);
create index protocol_co_investigators_added_by_idx on public.protocol_co_investigators (added_by);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.protocols (id) on delete restrict,
  document_type public.document_type not null,
  title text not null check (char_length(title) <= 200),
  created_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index documents_protocol_id_idx on public.documents (protocol_id);
create index documents_created_by_idx on public.documents (created_by);

create table public.document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete restrict,
  version_number integer not null check (version_number > 0),
  file_path text not null,
  file_name text not null,
  mime_type text,
  size_bytes bigint check (size_bytes >= 0),
  footer_version text,
  footer_date date,
  version_source public.version_source,
  uploaded_by uuid references public.users (id) on delete set null,
  uploaded_at timestamptz not null default now(),
  unique (document_id, version_number)
);

create index document_versions_uploaded_by_idx on public.document_versions (uploaded_by);

create table public.completeness_checks (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.protocols (id) on delete restrict,
  automated_result public.completeness_result not null,
  missing_document_types public.document_type[] not null default '{}',
  secretariat_result public.completeness_result,
  override_justification text,
  checked_by uuid references public.users (id) on delete set null,
  checked_at timestamptz,
  created_at timestamptz not null default now(),
  check (
    secretariat_result is null
    or secretariat_result = automated_result
    or nullif(btrim(override_justification), '') is not null
  )
);

create index completeness_checks_protocol_id_idx on public.completeness_checks (protocol_id, created_at desc);
create index completeness_checks_checked_by_idx on public.completeness_checks (checked_by);

create table public.logbook_entries (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.protocols (id) on delete restrict,
  entry_type public.logbook_entry_type not null,
  received_at timestamptz not null,
  received_by uuid not null references public.users (id) on delete restrict,
  created_at timestamptz not null default now()
);

create index logbook_entries_protocol_id_idx on public.logbook_entries (protocol_id);
create index logbook_entries_received_by_idx on public.logbook_entries (received_by);

create table public.protocol_status_history (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.protocols (id) on delete restrict,
  status public.protocol_status not null,
  entered_at timestamptz not null default now(),
  exited_at timestamptz,
  changed_by uuid references public.users (id) on delete set null,
  acting_role text references public.roles (role_key) on delete restrict,
  responsible_user_id uuid references public.users (id) on delete set null,
  note text
);

create index protocol_status_history_protocol_id_idx on public.protocol_status_history (protocol_id, entered_at);
create index protocol_status_history_changed_by_idx on public.protocol_status_history (changed_by);
create index protocol_status_history_responsible_user_id_idx on public.protocol_status_history (responsible_user_id);
create index protocol_status_history_acting_role_idx on public.protocol_status_history (acting_role);

create table public.protocol_code_counters (
  code_year smallint primary key,
  last_number smallint not null default 0 check (last_number >= 0)
);

alter table public.protocols enable row level security;
alter table public.protocol_screening_answers enable row level security;
alter table public.protocol_co_investigators enable row level security;
alter table public.documents enable row level security;
alter table public.document_versions enable row level security;
alter table public.completeness_checks enable row level security;
alter table public.logbook_entries enable row level security;
alter table public.protocol_status_history enable row level security;
alter table public.protocol_code_counters enable row level security;

revoke all on
  public.protocols,
  public.protocol_screening_answers,
  public.protocol_co_investigators,
  public.documents,
  public.document_versions,
  public.completeness_checks,
  public.logbook_entries,
  public.protocol_status_history,
  public.protocol_code_counters
from anon, authenticated;

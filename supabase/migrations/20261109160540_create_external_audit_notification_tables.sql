create type public.external_application_status as enum ('submitted', 'in_review', 'accepted', 'rejected');

create type public.board_document_type as enum ('form', 'guideline', 'template', 'sop_reference', 'standard');

alter table public.users
  add column external_institution text check (char_length(external_institution) <= 150);

create table public.external_applications (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(btrim(email))),
  full_name text not null check (char_length(full_name) <= 150),
  institution text not null check (char_length(institution) <= 150),
  contact_number text check (char_length(contact_number) <= 20),
  control_number text not null check (char_length(control_number) <= 30),
  moa_file_path text not null,
  password_hash text not null,
  privacy_consented_at timestamptz not null,
  status public.external_application_status not null default 'submitted',
  status_code text not null unique,
  attempt_number integer not null default 1 check (attempt_number > 0),
  rejection_message text,
  in_review_at timestamptz,
  in_review_by uuid references public.users (id) on delete set null,
  decided_at timestamptz,
  decided_by uuid references public.users (id) on delete set null,
  account_user_id uuid unique references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'rejected' or nullif(btrim(rejection_message), '') is not null)
);

create index external_applications_status_idx on public.external_applications (status);
create index external_applications_in_review_by_idx on public.external_applications (in_review_by);
create index external_applications_decided_by_idx on public.external_applications (decided_by);

create trigger set_external_applications_updated_at
before update on public.external_applications
for each row execute function public.set_updated_at();

create table public.external_application_attempts (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.external_applications (id) on delete restrict,
  attempt_number integer not null check (attempt_number > 0),
  full_name text not null,
  institution text not null,
  contact_number text,
  control_number text not null,
  moa_file_path text not null,
  submitted_at timestamptz not null,
  final_status public.external_application_status,
  rejection_message text,
  decided_at timestamptz,
  decided_by uuid references public.users (id) on delete set null,
  unique (application_id, attempt_number)
);

create index external_application_attempts_decided_by_idx on public.external_application_attempts (decided_by);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  user_id uuid references public.users (id) on delete set null,
  acting_role text references public.roles (role_key) on delete restrict,
  protocol_id uuid references public.protocols (id) on delete restrict,
  action text not null check (char_length(action) <= 100),
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index audit_logs_acting_role_idx on public.audit_logs (acting_role, created_at desc);
create index audit_logs_user_id_idx on public.audit_logs (user_id);
create index audit_logs_protocol_id_idx on public.audit_logs (protocol_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references public.users (id) on delete restrict,
  protocol_id uuid references public.protocols (id) on delete restrict,
  notification_type text not null check (char_length(notification_type) <= 50),
  message text not null,
  created_at timestamptz not null default now(),
  emailed_at timestamptz,
  read_at timestamptz
);

create index notifications_recipient_user_id_idx on public.notifications (recipient_user_id, created_at desc);
create index notifications_protocol_id_idx on public.notifications (protocol_id);

create table public.protocol_messages (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.protocols (id) on delete restrict,
  sender_user_id uuid references public.users (id) on delete set null,
  sender_role text references public.roles (role_key) on delete restrict,
  body text not null,
  created_at timestamptz not null default now()
);

create index protocol_messages_protocol_id_idx on public.protocol_messages (protocol_id, created_at);
create index protocol_messages_sender_user_id_idx on public.protocol_messages (sender_user_id);

create table public.system_settings (
  setting_key text primary key check (char_length(setting_key) <= 100),
  setting_value text check (char_length(setting_value) <= 255),
  updated_by uuid references public.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

create index system_settings_updated_by_idx on public.system_settings (updated_by);

create table public.board_documents (
  id uuid primary key default gen_random_uuid(),
  document_code text check (char_length(document_code) <= 50),
  title text not null check (char_length(title) <= 200),
  document_type public.board_document_type not null,
  version_label text check (char_length(version_label) <= 20),
  effective_date date,
  file_path text not null,
  is_current boolean not null default true,
  updated_by uuid references public.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

create index board_documents_current_idx on public.board_documents (is_current, document_code);
create index board_documents_updated_by_idx on public.board_documents (updated_by);

alter table public.external_applications enable row level security;
alter table public.external_application_attempts enable row level security;
alter table public.audit_logs enable row level security;
alter table public.notifications enable row level security;
alter table public.protocol_messages enable row level security;
alter table public.system_settings enable row level security;
alter table public.board_documents enable row level security;

revoke all on
  public.external_applications,
  public.external_application_attempts,
  public.audit_logs,
  public.notifications,
  public.protocol_messages,
  public.system_settings,
  public.board_documents
from anon, authenticated;

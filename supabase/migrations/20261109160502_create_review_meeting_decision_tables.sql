create type public.classification_outcome as enum ('exempt', 'expedited', 'full_board', 'return_for_clarification');

create type public.assignment_role as enum ('primary_reviewer', 'independent_consultant');

create type public.reviewer_classification as enum ('scientist', 'non_scientist');

create type public.review_recommendation as enum ('approval', 'minor_modification', 'major_modification', 'disapproval');

create type public.board_vote as enum ('approval', 'minor_modification', 'major_modification', 'disapproval', 'abstain');

create type public.agenda_item_type as enum ('full_board_review', 'exemption_report', 'expedited_report', 'appeal', 'post_approval');

create type public.exemption_report_outcome as enum ('confirmed', 'referred');

create type public.post_approval_type as enum (
  'progress_report',
  'amendment',
  'deviation_violation',
  'sae_rne',
  'continuing_review',
  'final_report',
  'early_termination'
);

create type public.post_approval_status as enum ('pending', 'reviewed', 'acknowledged');

create table public.protocol_classifications (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.protocols (id) on delete restrict,
  outcome public.classification_outcome not null,
  form_code text,
  form_version text,
  answers jsonb not null default '{}',
  clarification_note text,
  classified_by uuid references public.users (id) on delete set null,
  classified_at timestamptz not null default now(),
  check (outcome <> 'return_for_clarification' or nullif(btrim(clarification_note), '') is not null)
);

create index protocol_classifications_protocol_id_idx on public.protocol_classifications (protocol_id, classified_at desc);
create index protocol_classifications_classified_by_idx on public.protocol_classifications (classified_by);

create table public.reviewer_assignments (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.protocols (id) on delete restrict,
  assignee_user_id uuid not null references public.users (id) on delete restrict,
  assigned_by uuid references public.users (id) on delete set null,
  assignment_role public.assignment_role not null,
  review_round smallint not null default 1 check (review_round > 0),
  assigned_at timestamptz not null default now(),
  due_date date,
  responded_at timestamptz,
  accepted boolean,
  unique (protocol_id, assignee_user_id, review_round)
);

create index reviewer_assignments_assignee_user_id_idx on public.reviewer_assignments (assignee_user_id);
create index reviewer_assignments_assigned_by_idx on public.reviewer_assignments (assigned_by);

create table public.coi_declarations (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null unique references public.reviewer_assignments (id) on delete restrict,
  has_conflict boolean not null,
  details text,
  declared_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.reviewer_assignments (id) on delete restrict,
  form_code text not null,
  form_version text not null,
  answers jsonb not null default '{}',
  reviewer_classification public.reviewer_classification,
  comments text,
  recommended_action public.review_recommendation,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assignment_id, form_code)
);

create trigger set_reviews_updated_at
before update on public.reviews
for each row execute function public.set_updated_at();

create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  meeting_date date not null,
  title text not null check (char_length(title) <= 200),
  notice_sent_at timestamptz,
  quorum_met boolean,
  minutes_file_path text,
  created_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index meetings_meeting_date_idx on public.meetings (meeting_date);
create index meetings_created_by_idx on public.meetings (created_by);

create table public.meeting_members (
  meeting_id uuid not null references public.meetings (id) on delete restrict,
  user_id uuid not null references public.users (id) on delete restrict,
  attended boolean,
  primary key (meeting_id, user_id)
);

create index meeting_members_user_id_idx on public.meeting_members (user_id);

create table public.meeting_agenda_items (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id) on delete restrict,
  protocol_id uuid not null references public.protocols (id) on delete restrict,
  item_type public.agenda_item_type not null,
  exemption_outcome public.exemption_report_outcome,
  created_at timestamptz not null default now(),
  unique (meeting_id, protocol_id, item_type),
  check (exemption_outcome is null or item_type = 'exemption_report')
);

create index meeting_agenda_items_protocol_id_idx on public.meeting_agenda_items (protocol_id);

create table public.board_deliberations (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id) on delete restrict,
  protocol_id uuid not null references public.protocols (id) on delete restrict,
  member_user_id uuid not null references public.users (id) on delete restrict,
  notes text,
  vote public.board_vote,
  recused boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (meeting_id, protocol_id, member_user_id),
  check (not recused or vote is null)
);

create index board_deliberations_protocol_id_idx on public.board_deliberations (protocol_id);
create index board_deliberations_member_user_id_idx on public.board_deliberations (member_user_id);

create trigger set_board_deliberations_updated_at
before update on public.board_deliberations
for each row execute function public.set_updated_at();

create table public.decisions (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.protocols (id) on delete restrict,
  issued_by uuid references public.users (id) on delete set null,
  consolidated_recommendation text,
  final_decision public.review_recommendation not null,
  letter_form_code text,
  letter_file_path text,
  decided_at timestamptz not null default now(),
  sent_at timestamptz,
  acknowledged_at timestamptz,
  approval_start_date date,
  approval_expiry_date date,
  check (final_decision = 'approval' or (approval_start_date is null and approval_expiry_date is null)),
  check (approval_expiry_date is null or approval_start_date is null or approval_expiry_date >= approval_start_date)
);

create index decisions_protocol_id_idx on public.decisions (protocol_id, decided_at desc);
create index decisions_issued_by_idx on public.decisions (issued_by);

create table public.modification_requests (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.protocols (id) on delete restrict,
  decision_id uuid references public.decisions (id) on delete restrict,
  requested_by uuid references public.users (id) on delete set null,
  request_details text not null,
  requested_at timestamptz not null default now(),
  pi_response text,
  responded_at timestamptz
);

create index modification_requests_protocol_id_idx on public.modification_requests (protocol_id);
create index modification_requests_decision_id_idx on public.modification_requests (decision_id);
create index modification_requests_requested_by_idx on public.modification_requests (requested_by);

create table public.appeals (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.protocols (id) on delete restrict,
  appealed_decision_id uuid not null references public.decisions (id) on delete restrict,
  filed_by uuid references public.users (id) on delete set null,
  grounds text not null,
  filed_at timestamptz not null default now(),
  meeting_id uuid references public.meetings (id) on delete restrict,
  resolution_decision_id uuid references public.decisions (id) on delete restrict,
  resolved_at timestamptz
);

create index appeals_protocol_id_idx on public.appeals (protocol_id);
create index appeals_appealed_decision_id_idx on public.appeals (appealed_decision_id);
create index appeals_filed_by_idx on public.appeals (filed_by);
create index appeals_meeting_id_idx on public.appeals (meeting_id);
create index appeals_resolution_decision_id_idx on public.appeals (resolution_decision_id);

create table public.post_approval_submissions (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.protocols (id) on delete restrict,
  submission_type public.post_approval_type not null,
  report_code text,
  details text,
  file_path text,
  submitted_by uuid references public.users (id) on delete set null,
  submitted_at timestamptz not null default now(),
  status public.post_approval_status not null default 'pending',
  unique (protocol_id, report_code)
);

create index post_approval_submissions_protocol_id_idx on public.post_approval_submissions (protocol_id);
create index post_approval_submissions_submitted_by_idx on public.post_approval_submissions (submitted_by);

alter table public.protocol_classifications enable row level security;
alter table public.reviewer_assignments enable row level security;
alter table public.coi_declarations enable row level security;
alter table public.reviews enable row level security;
alter table public.meetings enable row level security;
alter table public.meeting_members enable row level security;
alter table public.meeting_agenda_items enable row level security;
alter table public.board_deliberations enable row level security;
alter table public.decisions enable row level security;
alter table public.modification_requests enable row level security;
alter table public.appeals enable row level security;
alter table public.post_approval_submissions enable row level security;

revoke all on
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
  public.post_approval_submissions
from anon, authenticated;

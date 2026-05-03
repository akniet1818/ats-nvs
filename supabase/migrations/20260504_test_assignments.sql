create table if not exists test_assignments (
  id               uuid        primary key default gen_random_uuid(),
  candidate_id     uuid        not null references candidates(id) on delete cascade,
  job_id           uuid        not null references jobs(id) on delete cascade,
  title            text        not null,
  description      text        not null,
  deadline         date        not null,
  sent_via         text        not null check (sent_via in ('telegram', 'email', 'both')),
  status           text        not null default 'sent'
                               check (status in ('sent', 'submitted', 'evaluated', 'expired')),
  submitted_at     timestamptz,
  submission_url   text,
  evaluator_notes  text,
  created_at       timestamptz not null default now()
);

create index if not exists test_assignments_candidate_id_idx on test_assignments (candidate_id);
create index if not exists test_assignments_job_id_idx      on test_assignments (job_id);

alter table test_assignments enable row level security;

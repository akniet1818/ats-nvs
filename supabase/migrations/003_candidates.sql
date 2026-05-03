oucreate table if not exists candidates (
  id               uuid        primary key default gen_random_uuid(),
  job_id           uuid        not null references jobs(id) on delete cascade,
  full_name        text        not null,
  email            text        not null,
  telegram         text,
  linkedin_url     text,
  cv_url           text,
  cv_text          text,
  match_score      int         check (match_score >= 0 and match_score <= 100),
  match_summary    jsonb,
  status           text        not null default 'new'
                               check (status in ('new','screening','interview','test','offer','hired','rejected')),
  rejection_reason text,
  applied_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- reuse update_updated_at() already created in 001_jobs.sql
create trigger candidates_updated_at
  before update on candidates
  for each row execute function update_updated_at();

create index if not exists candidates_job_id_idx    on candidates (job_id);
create index if not exists candidates_status_idx    on candidates (status);
create index if not exists candidates_email_job_idx on candidates (email, job_id);

alter table candidates enable row level security;

-- Service role bypasses RLS automatically — no public policies needed

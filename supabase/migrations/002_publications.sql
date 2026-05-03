alter table jobs
  add column if not exists is_published boolean not null default false;

create table if not exists job_publications (
  id             uuid        primary key default gen_random_uuid(),
  job_id         uuid        not null references jobs(id) on delete cascade,
  platform       text        not null check (platform in ('nvs', 'linkedin', 'telegram', 'slack')),
  status         text        not null default 'idle' check (status in ('idle', 'pending', 'success', 'error')),
  adapted_text   text,
  post_url       text,
  error_message  text,
  published_at   timestamptz,
  created_at     timestamptz not null default now(),
  constraint job_publications_job_platform_key unique (job_id, platform)
);

create index if not exists job_publications_job_id_idx
  on job_publications (job_id);

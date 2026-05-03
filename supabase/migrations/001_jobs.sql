create table if not exists job_templates (
  id          uuid        primary key default gen_random_uuid(),
  title       text        not null,
  content     text        not null,
  stack       text[]      default '{}',
  grade       text,
  department  text,
  created_at  timestamptz default now()
);

create table if not exists jobs (
  id                uuid        primary key default gen_random_uuid(),
  title             text        not null,
  grade             text        not null,
  stack             text[]      default '{}',
  experience_years  int,
  department        text,
  employment_type   text        not null,
  status            text        default 'draft',
  generated_content jsonb,
  raw_prompt_used   text,
  created_at        timestamptz default now(),
  updated_at        timestamptz default now()
);

-- Auto-update updated_at on jobs
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger jobs_updated_at
  before update on jobs
  for each row execute function update_updated_at();

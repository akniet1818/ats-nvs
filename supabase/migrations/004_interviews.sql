-- Create interviews table if it doesn't exist (safe to run multiple times)
create table if not exists interviews (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid references candidates(id) on delete cascade,
  job_id uuid references jobs(id) on delete cascade,
  type text default 'welcome_call',
  status text default 'scheduled',
  scheduled_at timestamptz,
  calendly_event_uri text unique,
  meeting_url text,
  interviewer text,
  transcript text,
  summary jsonb,
  created_at timestamptz default now()
);

-- New columns for welcome call system (safe even if table already exists)
alter table interviews add column if not exists interviewer_role text;
alter table interviews add column if not exists interviewer_photo_url text;
alter table interviews add column if not exists interviewer_slack_id text;
alter table interviews add column if not exists duration_minutes int default 20;
alter table interviews add column if not exists daily_room_url text;
alter table interviews add column if not exists daily_room_name text;
alter table interviews add column if not exists join_token_candidate text unique default gen_random_uuid()::text;
alter table interviews add column if not exists join_token_interviewer text unique default gen_random_uuid()::text;

-- Backfill tokens for any existing rows that don't have them
update interviews
set
  join_token_candidate = gen_random_uuid()::text,
  join_token_interviewer = gen_random_uuid()::text
where join_token_candidate is null or join_token_interviewer is null;

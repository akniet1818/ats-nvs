-- Add talent_pool status and related columns to candidates table

-- Update check constraint to include all valid statuses (including reserve + invited already in use)
alter table candidates
  drop constraint if exists candidates_status_check;

alter table candidates
  add constraint candidates_status_check
    check (status in ('new','screening','invited','interview','test','offer','hired','rejected','reserve','talent_pool'));

-- Talent pool metadata
alter table candidates
  add column if not exists added_to_pool_at timestamptz,
  add column if not exists talent_pool_note  text;

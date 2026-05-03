-- Add closed_at and deleted_at to jobs
ALTER TABLE jobs
  ADD COLUMN IF NOT EXISTS closed_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

-- Add platform_post_id and closed_at to job_publications
ALTER TABLE job_publications
  ADD COLUMN IF NOT EXISTS platform_post_id text,
  ADD COLUMN IF NOT EXISTS closed_at timestamptz;

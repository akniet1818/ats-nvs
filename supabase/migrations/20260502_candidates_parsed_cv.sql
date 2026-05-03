alter table candidates
add column if not exists parsed_cv jsonb;

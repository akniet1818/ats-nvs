create table if not exists offers (
  id              uuid primary key default gen_random_uuid(),
  candidate_id    uuid not null references candidates(id) on delete cascade,
  job_id          uuid not null references jobs(id),
  start_date      date not null,
  ip_required     boolean not null default false,
  token           text not null unique default encode(gen_random_bytes(32), 'hex'),
  status          text not null default 'sent'
                  check (status in ('sent', 'accepted', 'rejected')),
  sent_at         timestamptz default now(),
  responded_at    timestamptz,
  created_at      timestamptz not null default now()
);

create index if not exists offers_candidate_id_idx on offers(candidate_id);
create index if not exists offers_token_idx on offers(token);

alter table offers enable row level security;
create policy "Service role full access" on offers
  using (true) with check (true);

alter table jobs add column if not exists employment_type text not null default 'Full-time';

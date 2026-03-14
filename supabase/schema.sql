-- ============================================================
-- FRACTA INTELLIGENCE PLATFORM — Supabase Schema
-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================

-- ── EXTENSIONS ──────────────────────────────────────────────
create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm"; -- for fast text search

-- ── SIGNALS ─────────────────────────────────────────────────
create table if not exists public.signals (
  id           uuid default gen_random_uuid() primary key,
  title        text not null,
  source       text,
  category     text check (category in (
    'Disinformation','Propaganda','Deepfake','Bot Network',
    'Influence Op','Astroturfing','Misinformation','Other'
  )),
  severity     text check (severity in ('Low','Medium','High','Critical')) default 'Medium',
  status       text check (status in (
    'Active','Reviewing','Escalated','Resolved','Archived'
  )) default 'Active',
  platform     text,
  reach        bigint default 0,
  engagement   bigint default 0,
  metadata     jsonb default '{}',
  created_at   timestamptz default now(),
  updated_at   timestamptz default now()
);

-- Auto-update updated_at
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger signals_updated_at
  before update on public.signals
  for each row execute procedure public.handle_updated_at();

-- Indexes for common queries
create index if not exists signals_severity_idx on public.signals(severity);
create index if not exists signals_status_idx on public.signals(status);
create index if not exists signals_created_at_idx on public.signals(created_at desc);
create index if not exists signals_source_idx on public.signals(source);
create index if not exists signals_title_search_idx on public.signals using gin(title gin_trgm_ops);

-- ── AGENTS ──────────────────────────────────────────────────
create table if not exists public.agents (
  id                uuid default gen_random_uuid() primary key,
  name              text not null,
  type              text check (type in (
    'Monitor','Analyzer','Detector','Responder','Investigator'
  )) default 'Monitor',
  status            text check (status in ('active','paused','inactive')) default 'inactive',
  priority          text check (priority in ('Low','Medium','High','Critical')) default 'Medium',
  description       text,
  platform_targets  text[] default '{}',
  workflow          jsonb default '{}',
  config            jsonb default '{}',
  total_signals     integer default 0,
  threats_detected  integer default 0,
  actions_taken     integer default 0,
  accuracy          numeric(5,2) default 0,
  last_run_at       timestamptz,
  created_by        uuid references auth.users(id) on delete set null,
  created_at        timestamptz default now(),
  updated_at        timestamptz default now()
);

create trigger agents_updated_at
  before update on public.agents
  for each row execute procedure public.handle_updated_at();

create index if not exists agents_status_idx on public.agents(status);
create index if not exists agents_type_idx on public.agents(type);
create index if not exists agents_created_by_idx on public.agents(created_by);

-- ── AGENT EXECUTIONS (history log) ──────────────────────────
create table if not exists public.agent_executions (
  id                 uuid default gen_random_uuid() primary key,
  agent_id           uuid references public.agents(id) on delete cascade,
  status             text check (status in ('running','completed','failed','cancelled')) default 'running',
  triggered_by       text default 'scheduler',
  signals_processed  integer default 0,
  threats_found      integer default 0,
  duration_ms        integer,
  error_message      text,
  metadata           jsonb default '{}',
  created_at         timestamptz default now(),
  completed_at       timestamptz
);

create index if not exists executions_agent_id_idx on public.agent_executions(agent_id);
create index if not exists executions_created_at_idx on public.agent_executions(created_at desc);

-- ── ROW-LEVEL SECURITY ───────────────────────────────────────
alter table public.signals enable row level security;
alter table public.agents enable row level security;
alter table public.agent_executions enable row level security;

-- Signals: all authenticated users can read; write requires auth
create policy "signals_select_auth" on public.signals
  for select to authenticated using (true);

create policy "signals_insert_auth" on public.signals
  for insert to authenticated with check (true);

create policy "signals_update_auth" on public.signals
  for update to authenticated using (true);

create policy "signals_delete_auth" on public.signals
  for delete to authenticated using (true);

-- Agents: all authenticated users can read; only creator can write
create policy "agents_select_auth" on public.agents
  for select to authenticated using (true);

create policy "agents_insert_auth" on public.agents
  for insert to authenticated with check (auth.uid() = created_by OR created_by is null);

create policy "agents_update_auth" on public.agents
  for update to authenticated using (auth.uid() = created_by OR created_by is null);

create policy "agents_delete_auth" on public.agents
  for delete to authenticated using (auth.uid() = created_by OR created_by is null);

-- Executions: all authenticated users can read
create policy "executions_select_auth" on public.agent_executions
  for select to authenticated using (true);

create policy "executions_insert_auth" on public.agent_executions
  for insert to authenticated with check (true);

-- ── REALTIME ─────────────────────────────────────────────────
-- Enable realtime publication for live signal updates
alter publication supabase_realtime add table public.signals;
alter publication supabase_realtime add table public.agents;
alter publication supabase_realtime add table public.agent_executions;

-- ── SEED DATA (optional demo signals) ────────────────────────
insert into public.signals (title, source, category, severity, status, platform, reach, engagement) values
  ('Coordinated inauthentic behavior detected on X', 'Twitter/X', 'Disinformation', 'Critical', 'Active', 'twitter', 284000, 15420),
  ('State-sponsored narrative amplification via Telegram', 'Telegram', 'Propaganda', 'High', 'Reviewing', 'telegram', 125000, 8930),
  ('AI-generated video campaign identified on Facebook', 'Facebook', 'Deepfake', 'High', 'Active', 'facebook', 456000, 22140),
  ('Automated upvote manipulation on Reddit', 'Reddit', 'Astroturfing', 'Medium', 'Resolved', 'reddit', 48000, 3200),
  ('Misleading health content cluster on YouTube', 'YouTube', 'Disinformation', 'Medium', 'Active', 'youtube', 320000, 18750),
  ('Cross-platform coordinated influence operation', 'TikTok', 'Influence Op', 'Critical', 'Escalated', 'tiktok', 890000, 45600),
  ('Election date confusion narrative via WhatsApp', 'WhatsApp', 'Misinformation', 'Low', 'Archived', 'whatsapp', 18000, 1200),
  ('Automated retweet storm detected on X', 'Twitter/X', 'Bot Network', 'High', 'Active', 'twitter', 205000, 9870)
on conflict do nothing;

-- ── USEFUL VIEWS ─────────────────────────────────────────────
create or replace view public.signal_stats as
select
  count(*) as total,
  count(*) filter (where status in ('Active','Escalated')) as active_threats,
  count(*) filter (where severity = 'Critical') as critical_count,
  count(*) filter (where severity = 'High') as high_count,
  count(*) filter (where status = 'Resolved') as resolved_today,
  sum(reach) as total_reach,
  date_trunc('day', now()) as as_of
from public.signals
where created_at >= now() - interval '30 days';

-- Grant access to view
grant select on public.signal_stats to authenticated;

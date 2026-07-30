-- MasterChef Fantasy — schema
-- Run this once in your Supabase project's SQL Editor (Dashboard → SQL Editor → New query).
-- Safe to re-run: uses IF NOT EXISTS / CREATE OR REPLACE throughout.

create extension if not exists "pgcrypto";

-- ── seasons ──────────────────────────────────────────────────────────────
-- Each row is one full fantasy season: its own contestants, draft, episodes,
-- team names, point rules and finale bonuses. Exactly one row should have
-- is_active = true at a time — that's the season the app shows by default.
create table if not exists seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null,                 -- e.g. "Season 16"
  subtitle text not null default '',  -- e.g. "Global Gauntlet"
  badge text not null default '',     -- e.g. "S16 • 2026"
  is_active boolean not null default false,
  team_red_name text not null default 'Red Team',
  team_blue_name text not null default 'Blue Team',
  points jsonb not null default '{
    "wonChallenge": 10, "top3": 5, "bottom3": -3, "eliminated": -5,
    "teamWonMember": 6, "teamWonCaptainBonus": 4,
    "teamLost": -2, "teamLostCaptainPenalty": -3
  }'::jsonb,
  finalist_bonuses jsonb not null default '{"1": 25, "2": 15, "3": 10}'::jsonb,
  finalists jsonb not null default '{"1": null, "2": null, "3": null}'::jsonb,
  draft_complete boolean not null default false,
  created_at timestamptz not null default now()
);

-- ── contestants ──────────────────────────────────────────────────────────
-- The cast for one specific season. Each season has its own roster.
create table if not exists contestants (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references seasons(id) on delete cascade,
  name text not null,
  region text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists contestants_season_idx on contestants(season_id);

-- ── draft_picks ──────────────────────────────────────────────────────────
-- One row per drafted contestant. pick_order is the overall 1..N draft slot.
create table if not exists draft_picks (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references seasons(id) on delete cascade,
  contestant_id uuid not null references contestants(id) on delete cascade,
  team text not null check (team in ('red', 'blue')),
  pick_order int not null,
  created_at timestamptz not null default now(),
  unique (season_id, contestant_id)
);
create index if not exists draft_picks_season_idx on draft_picks(season_id);

-- ── episodes ─────────────────────────────────────────────────────────────
-- challenges is a JSON array: [{ type: "individual"|"team", results: [
--   { contestantId, indivEvent?, teamEvent? }
-- ]}] — mirrors the shape the original single-file app used, just keyed by
-- contestant_id instead of name so renames don't break history.
create table if not exists episodes (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references seasons(id) on delete cascade,
  ep_number int not null,
  title text not null default '',
  ep_date date not null default current_date,
  challenges jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists episodes_season_idx on episodes(season_id);

-- ── RLS ──────────────────────────────────────────────────────────────────
-- No login for this app (shared-link access model) — anyone with the anon
-- key can read/write. That matches how the old localStorage version worked
-- (anyone with the file could edit it); RLS is enabled with a fully-open
-- policy so it's explicit rather than accidentally wide open.
alter table seasons enable row level security;
alter table contestants enable row level security;
alter table draft_picks enable row level security;
alter table episodes enable row level security;

drop policy if exists "public full access" on seasons;
create policy "public full access" on seasons for all using (true) with check (true);

drop policy if exists "public full access" on contestants;
create policy "public full access" on contestants for all using (true) with check (true);

drop policy if exists "public full access" on draft_picks;
create policy "public full access" on draft_picks for all using (true) with check (true);

drop policy if exists "public full access" on episodes;
create policy "public full access" on episodes for all using (true) with check (true);

-- Only one active season at a time.
create unique index if not exists one_active_season
  on seasons ((is_active))
  where is_active;

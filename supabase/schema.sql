-- RescueLens: optional persistence for the historical demo incident.
-- Run this in Supabase SQL Editor after creating your project.
-- This demo deliberately has public read/insert access only for its own fixed demo incident;
-- do not store real personal data here without authentication and tighter RLS.

create table if not exists public.incidents (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) <= 160),
  incident_date date not null,
  region text not null check (char_length(region) <= 240),
  source_kind text not null check (source_kind in ('public-report-demo', 'gemini-image-analysis', 'human-entered')),
  scene_summary text not null default '' check (char_length(scene_summary) <= 600),
  observations jsonb not null default '[]'::jsonb check (jsonb_typeof(observations) = 'array'),
  limitations jsonb not null default '[]'::jsonb check (jsonb_typeof(limitations) = 'array'),
  created_at timestamptz not null default now()
);

alter table public.incidents enable row level security;
revoke all on table public.incidents from anon, authenticated;
grant select, insert on table public.incidents to anon, authenticated;
grant usage, select on sequence public.incidents_id_seq to anon, authenticated;

drop policy if exists "RescueLens demo incidents are readable" on public.incidents;
create policy "RescueLens demo incidents are readable"
on public.incidents for select to anon, authenticated
using (title = 'Budhi Gandaki flash flood');

drop policy if exists "RescueLens demo incident insert only" on public.incidents;
create policy "RescueLens demo incident insert only"
on public.incidents for insert to anon, authenticated
with check (
  title = 'Budhi Gandaki flash flood'
  and incident_date = date '2026-10-11'
  and source_kind in ('public-report-demo', 'gemini-image-analysis', 'human-entered')
);

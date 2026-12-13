-- VibeArcade.gg Supabase Schema
-- Paste into your Supabase SQL Editor to enable live community upvotes,
-- outbound click analytics (for sponsors & featured launches), and newsletter signups.

-- 1. Community Game Upvotes
create table if not exists public.game_votes (
  game_id text primary key,
  votes integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.game_votes enable row level security;

create policy "Anyone can read game vote counts"
  on public.game_votes for select
  using (true);

create or replace function public.increment_game_vote(p_game_id text)
returns integer
language plpgsql
security definer
as $$
declare
  new_votes integer;
begin
  insert into public.game_votes (game_id, votes, updated_at)
  values (p_game_id, 1, now())
  on conflict (game_id)
  do update set
    votes = public.game_votes.votes + 1,
    updated_at = now()
  returning votes into new_votes;

  return new_votes;
end;
$$;

grant execute on function public.increment_game_vote(text) to anon, authenticated;

-- 2. Outbound Play & Sponsor Click Tracking
create table if not exists public.outbound_clicks (
  id bigint generated always as identity primary key,
  game_id text not null,
  target_url text not null,
  source text not null default 'game_page',
  clicked_at timestamptz not null default now()
);

create index if not exists idx_outbound_clicks_game_id on public.outbound_clicks (game_id);
create index if not exists idx_outbound_clicks_clicked_at on public.outbound_clicks (clicked_at desc);

alter table public.outbound_clicks enable row level security;

create or replace function public.track_outbound_click(
  p_game_id text,
  p_target_url text,
  p_source text default 'game_page'
)
returns void
language plpgsql
security definer
as $$
begin
  insert into public.outbound_clicks (game_id, target_url, source)
  values (p_game_id, p_target_url, coalesce(p_source, 'game_page'));
end;
$$;

grant execute on function public.track_outbound_click(text, text, text) to anon, authenticated;

-- 3. Weekly Newsletter Subscribers
create table if not exists public.newsletter_subscribers (
  id bigint generated always as identity primary key,
  email text not null unique,
  source text not null default 'site',
  created_at timestamptz not null default now()
);

alter table public.newsletter_subscribers enable row level security;

create policy "Anyone can subscribe to newsletter"
  on public.newsletter_subscribers for insert
  with check (true);

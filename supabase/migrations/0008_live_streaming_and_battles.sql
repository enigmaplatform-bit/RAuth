-- ============================================================================
-- Migration 0008: Live Streaming (GetStream), Moderation & Authoritative Battles
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extend Broadcasts for GetStream Call Metadata & Chat Moderation Settings
-- ----------------------------------------------------------------------------
alter table public.broadcasts add column if not exists stream_call_type text not null default 'livestream';
alter table public.broadcasts add column if not exists stream_chat_cid text;
alter table public.broadcasts add column if not exists video_url text;
alter table public.broadcasts add column if not exists tags text[] not null default '{}';
alter table public.broadcasts add column if not exists slow_mode_seconds integer not null default 0;
alter table public.broadcasts add column if not exists banned_words text[] not null default '{}';
alter table public.broadcasts add column if not exists started_at timestamptz;
alter table public.broadcasts add column if not exists ended_at timestamptz;
alter table public.broadcasts add column if not exists updated_at timestamptz not null default now();

alter table public.broadcasts
  drop constraint if exists broadcasts_slow_mode_seconds_check;
alter table public.broadcasts
  add constraint broadcasts_slow_mode_seconds_check
  check (slow_mode_seconds >= 0 and slow_mode_seconds <= 300);

drop trigger if exists trg_broadcasts_updated_at on public.broadcasts;
create trigger trg_broadcasts_updated_at
  before update on public.broadcasts
  for each row execute function public.set_updated_at();

create index if not exists idx_broadcasts_stream_call_id on public.broadcasts (stream_call_id);

-- ----------------------------------------------------------------------------
-- 2. Stream Moderators & Bans
-- ----------------------------------------------------------------------------
create table if not exists public.broadcast_moderators (
  broadcast_id uuid references public.broadcasts(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (broadcast_id, user_id)
);

create index if not exists idx_broadcast_mods_user on public.broadcast_moderators (user_id);

create table if not exists public.broadcast_bans (
  broadcast_id uuid references public.broadcasts(id) on delete cascade not null,
  banned_user_id uuid references public.profiles(id) on delete cascade not null,
  banned_by uuid references public.profiles(id) on delete set null,
  reason text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (broadcast_id, banned_user_id)
);

create index if not exists idx_broadcast_bans_user on public.broadcast_bans (banned_user_id);
create index if not exists idx_broadcast_bans_expires on public.broadcast_bans (expires_at);

alter table public.broadcast_moderators enable row level security;
alter table public.broadcast_bans enable row level security;

drop policy if exists "Public read broadcast moderators" on public.broadcast_moderators;
create policy "Public read broadcast moderators"
  on public.broadcast_moderators for select
  using (true);

drop policy if exists "Host manages broadcast moderators" on public.broadcast_moderators;
create policy "Host manages broadcast moderators"
  on public.broadcast_moderators for all
  using (
    auth.role() = 'service_role'
    or exists (
      select 1 from public.broadcasts b
      where b.id = broadcast_id and b.host_id = auth.uid()
    )
  )
  with check (
    auth.role() = 'service_role'
    or exists (
      select 1 from public.broadcasts b
      where b.id = broadcast_id and b.host_id = auth.uid()
    )
  );

drop policy if exists "Broadcast host and banned user read bans" on public.broadcast_bans;
create policy "Broadcast host and banned user read bans"
  on public.broadcast_bans for select
  using (
    auth.role() = 'service_role'
    or auth.uid() = banned_user_id
    or exists (
      select 1 from public.broadcasts b
      where b.id = broadcast_id and b.host_id = auth.uid()
    )
    or exists (
      select 1 from public.broadcast_moderators m
      where m.broadcast_id = broadcast_bans.broadcast_id and m.user_id = auth.uid()
    )
  );

drop policy if exists "Service role manages broadcast bans" on public.broadcast_bans;
create policy "Service role manages broadcast bans"
  on public.broadcast_bans for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- ----------------------------------------------------------------------------
-- 3. Extend Battles for Server-Authoritative Rounds, Timers & GetStream Call
-- ----------------------------------------------------------------------------
alter table public.battles add column if not exists score_left integer not null default 0;
alter table public.battles add column if not exists score_right integer not null default 0;
alter table public.battles add column if not exists stream_call_id text;
alter table public.battles add column if not exists stream_call_type text not null default 'livestream';
alter table public.battles add column if not exists round_duration_seconds integer not null default 180;
alter table public.battles add column if not exists round_started_at timestamptz default now();
alter table public.battles add column if not exists round_ends_at timestamptz default (now() + interval '180 seconds');
alter table public.battles add column if not exists winner_side text check (winner_side in ('left', 'right', 'draw'));
alter table public.battles add column if not exists viewer_count integer not null default 0;
alter table public.battles add column if not exists updated_at timestamptz not null default now();

drop trigger if exists trg_battles_updated_at on public.battles;
create trigger trg_battles_updated_at
  before update on public.battles
  for each row execute function public.set_updated_at();

-- Prevent any client browser from mutating battle scores, round timers, or outcomes
revoke update (score_left, score_right, round, round_started_at, round_ends_at, winner_side, status, viewer_count)
  on public.battles from anon, authenticated;

create or replace function public.protect_battle_authoritative_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  req_role text := coalesce(auth.role(), '');
begin
  if req_role = 'service_role' or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if coalesce(new.score_left, 0) <> 0
       or coalesce(new.score_right, 0) <> 0
       or new.winner_side is not null then
      raise exception 'Battle scores and winners are strictly server-authoritative';
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.score_left is distinct from old.score_left
       or new.score_right is distinct from old.score_right
       or new.round is distinct from old.round
       or new.round_started_at is distinct from old.round_started_at
       or new.round_ends_at is distinct from old.round_ends_at
       or new.winner_side is distinct from old.winner_side
       or new.status is distinct from old.status then
      raise exception 'Battle scores, rounds, and timers cannot be modified from client requests';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_battle_authoritative_columns on public.battles;
create trigger trg_protect_battle_authoritative_columns
  before insert or update on public.battles
  for each row execute function public.protect_battle_authoritative_columns();

-- ----------------------------------------------------------------------------
-- 4. Enable Supabase Realtime for Live Broadcasts & Live Battles
-- ----------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.broadcasts;
exception
  when duplicate_object then null;
  when undefined_object then null;
end
$$;

do $$
begin
  alter publication supabase_realtime add table public.battles;
exception
  when duplicate_object then null;
  when undefined_object then null;
end
$$;

-- ============================================================================
-- Migration 0001: Core Profiles, Auth Signup Trigger, Follows & Content Tables
-- ============================================================================
-- Safe to run on an existing project or a fresh Supabase database.

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Profiles Table
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  handle text unique not null,
  display_name text not null,
  avatar_url text,
  banner_url text,
  bio text,
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Handle format invariant (3-20 lowercase alphanumeric + underscore)
alter table public.profiles
  drop constraint if exists profiles_handle_format_check;
alter table public.profiles
  add constraint profiles_handle_format_check
  check (handle ~ '^[a-z0-9_]{3,20}$');

create index if not exists idx_profiles_handle_lower on public.profiles (lower(handle));
create index if not exists idx_profiles_created_at on public.profiles (created_at desc);

-- Keep updated_at current automatically
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Auto-Provision Profiles Row When auth.users Row Is Created
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_handle text;
  final_handle text;
  final_display_name text;
  final_avatar_url text;
begin
  raw_handle := coalesce(
    nullif(regexp_replace(lower(coalesce(new.raw_user_meta_data->>'handle', '')), '[^a-z0-9_]', '', 'g'), ''),
    nullif(regexp_replace(lower(split_part(coalesce(new.email, ''), '@', 1)), '[^a-z0-9_]', '_', 'g'), ''),
    'user_' || substr(replace(new.id::text, '-', ''), 1, 6)
  );

  final_handle := left(raw_handle, 20);
  if char_length(final_handle) < 3 then
    final_handle := 'u_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;

  if exists (select 1 from public.profiles where handle = final_handle) then
    final_handle := left(final_handle, 14) || '_' || substr(replace(new.id::text, '-', ''), 1, 5);
  end if;

  final_display_name := coalesce(
    nullif(trim(coalesce(new.raw_user_meta_data->>'display_name', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data->>'full_name', '')), ''),
    final_handle
  );

  final_avatar_url := coalesce(
    nullif(trim(coalesce(new.raw_user_meta_data->>'avatar_url', '')), ''),
    'https://api.dicebear.com/7.x/bottts/svg?seed=' || final_handle
  );

  insert into public.profiles (id, handle, display_name, avatar_url, verified)
  values (
    new.id,
    final_handle,
    final_display_name,
    final_avatar_url,
    false
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. Follows Table
-- ----------------------------------------------------------------------------
create table if not exists public.follows (
  follower_id uuid references public.profiles(id) on delete cascade not null,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz not null default now(),
  primary key (follower_id, creator_id),
  constraint follows_no_self_follow check (follower_id <> creator_id)
);

create index if not exists idx_follows_creator_id on public.follows (creator_id);
create index if not exists idx_follows_created_at on public.follows (created_at desc);

-- ----------------------------------------------------------------------------
-- 4. Videos Table (Long-form & Klips/Shorts)
-- ----------------------------------------------------------------------------
create table if not exists public.videos (
  id uuid default gen_random_uuid() primary key,
  author_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  description text not null default '',
  category text not null default 'General',
  thumbnail_url text,
  video_url text,
  duration text not null default '0:00',
  views bigint not null default 0,
  likes bigint not null default 0,
  is_short boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.videos add column if not exists description text not null default '';
alter table public.videos add column if not exists category text not null default 'General';

do $$
begin
  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'videos'
      and column_name = 'search_vector'
  ) then
    alter table public.videos
      add column search_vector tsvector generated always as (
        to_tsvector(
          'english',
          coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(category, '')
        )
      ) stored;
  end if;
end
$$;

create index if not exists idx_videos_author_id on public.videos (author_id);
create index if not exists idx_videos_created_at on public.videos (created_at desc);
create index if not exists idx_videos_short_created on public.videos (is_short, created_at desc);
create index if not exists idx_videos_category_created on public.videos (category, created_at desc);
create index if not exists idx_videos_search on public.videos using gin (search_vector);

-- ----------------------------------------------------------------------------
-- 5. Broadcasts Table (Live Streams)
-- ----------------------------------------------------------------------------
create table if not exists public.broadcasts (
  id uuid default gen_random_uuid() primary key,
  host_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  category text not null default 'Just Chatting',
  preview_image text,
  viewer_count integer not null default 0,
  is_live boolean not null default false,
  stream_call_id text,
  created_at timestamptz not null default now()
);

alter table public.broadcasts add column if not exists stream_call_id text;

create index if not exists idx_broadcasts_host_id on public.broadcasts (host_id);
create index if not exists idx_broadcasts_created_at on public.broadcasts (created_at desc);
create index if not exists idx_broadcasts_is_live_created on public.broadcasts (is_live, created_at desc);

-- ----------------------------------------------------------------------------
-- 6. Posts Table (Community Photo Posts)
-- ----------------------------------------------------------------------------
create table if not exists public.posts (
  id uuid default gen_random_uuid() primary key,
  author_id uuid references public.profiles(id) on delete cascade not null,
  caption text,
  image_url text not null,
  likes integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_posts_author_id on public.posts (author_id);
create index if not exists idx_posts_created_at on public.posts (created_at desc);

-- ----------------------------------------------------------------------------
-- 7. Battles Table (Live Arena Matches)
-- ----------------------------------------------------------------------------
create table if not exists public.battles (
  id uuid default gen_random_uuid() primary key,
  creator_left_id uuid references public.profiles(id) on delete cascade not null,
  creator_right_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  category text not null default 'Rap & Beatbox Clash',
  round integer not null default 1,
  max_rounds integer not null default 3,
  status text not null default 'live' check (status in ('live', 'active', 'upcoming', 'completed')),
  created_at timestamptz not null default now(),
  constraint battles_distinct_competitors check (creator_left_id <> creator_right_id)
);

create index if not exists idx_battles_creator_left_id on public.battles (creator_left_id);
create index if not exists idx_battles_creator_right_id on public.battles (creator_right_id);
create index if not exists idx_battles_created_at on public.battles (created_at desc);
create index if not exists idx_battles_status_created on public.battles (status, created_at desc);

-- ----------------------------------------------------------------------------
-- 8. Hashtags & Video Hashtags
-- ----------------------------------------------------------------------------
create table if not exists public.hashtags (
  id uuid default gen_random_uuid() primary key,
  tag text unique not null,
  usage_count integer not null default 1,
  created_at timestamptz not null default now()
);

create index if not exists idx_hashtags_usage_count on public.hashtags (usage_count desc);
create index if not exists idx_hashtags_created_at on public.hashtags (created_at desc);

create table if not exists public.video_hashtags (
  video_id uuid references public.videos(id) on delete cascade not null,
  hashtag_id uuid references public.hashtags(id) on delete cascade not null,
  primary key (video_id, hashtag_id)
);

create index if not exists idx_video_hashtags_hashtag_id on public.video_hashtags (hashtag_id);

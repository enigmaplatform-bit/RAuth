-- ============================================================================
-- Migration 0006: Atomic Like/View Counters, Articles, Full-Text Search & Realtime
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extend Existing Content Tables With Optional Metadata Columns
-- ----------------------------------------------------------------------------
alter table public.posts add column if not exists category text not null default 'Daily Life';
alter table public.posts add column if not exists video_url text;
alter table public.posts add column if not exists post_type text not null default 'photo';

alter table public.broadcasts add column if not exists video_url text;
alter table public.broadcasts add column if not exists tags text[] not null default '{}';

create index if not exists idx_posts_category_created on public.posts (category, created_at desc);

-- ----------------------------------------------------------------------------
-- 2. Join Tables for Idempotent Likes (Videos, Posts, Comments)
-- ----------------------------------------------------------------------------
create table if not exists public.video_likes (
  user_id uuid references public.profiles(id) on delete cascade not null,
  video_id uuid references public.videos(id) on delete cascade not null,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);

create index if not exists idx_video_likes_video_id on public.video_likes (video_id);

create table if not exists public.post_likes (
  user_id uuid references public.profiles(id) on delete cascade not null,
  post_id uuid references public.posts(id) on delete cascade not null,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create index if not exists idx_post_likes_post_id on public.post_likes (post_id);

create table if not exists public.comment_likes (
  user_id uuid references public.profiles(id) on delete cascade not null,
  comment_id uuid references public.comments(id) on delete cascade not null,
  created_at timestamptz not null default now(),
  primary key (user_id, comment_id)
);

create index if not exists idx_comment_likes_comment_id on public.comment_likes (comment_id);

alter table public.video_likes enable row level security;
alter table public.post_likes enable row level security;
alter table public.comment_likes enable row level security;

drop policy if exists "video_likes_select_public" on public.video_likes;
create policy "video_likes_select_public"
  on public.video_likes for select
  using (true);

drop policy if exists "video_likes_insert_own" on public.video_likes;
create policy "video_likes_insert_own"
  on public.video_likes for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "video_likes_delete_own" on public.video_likes;
create policy "video_likes_delete_own"
  on public.video_likes for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "post_likes_select_public" on public.post_likes;
create policy "post_likes_select_public"
  on public.post_likes for select
  using (true);

drop policy if exists "post_likes_insert_own" on public.post_likes;
create policy "post_likes_insert_own"
  on public.post_likes for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "post_likes_delete_own" on public.post_likes;
create policy "post_likes_delete_own"
  on public.post_likes for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "comment_likes_select_public" on public.comment_likes;
create policy "comment_likes_select_public"
  on public.comment_likes for select
  using (true);

drop policy if exists "comment_likes_insert_own" on public.comment_likes;
create policy "comment_likes_insert_own"
  on public.comment_likes for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "comment_likes_delete_own" on public.comment_likes;
create policy "comment_likes_delete_own"
  on public.comment_likes for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 3. Articles Table (Editorial & Investigative Reporting)
-- ----------------------------------------------------------------------------
create table if not exists public.articles (
  id uuid default gen_random_uuid() primary key,
  author_id uuid references public.profiles(id) on delete set null,
  slug text unique not null,
  title text not null,
  deck text not null default '',
  category text not null default 'Independent Media',
  source_type text not null default 'Independent Media',
  publication text not null default 'Rauth Dispatch',
  author_name text not null default 'Editorial Desk',
  author_role text not null default 'Correspondent',
  published_date text not null default to_char(now(), 'Mon DD, YYYY'),
  read_time text not null default '5 min read',
  cover_image text,
  figure_caption text,
  pull_quote text not null default '',
  key_takeaways text[] not null default '{}',
  paragraphs text[] not null default '{}',
  footnotes text[] not null default '{}',
  featured_tier text not null default 'archive' check (featured_tier in ('lead', 'secondary', 'archive')),
  created_at timestamptz not null default now()
);

create index if not exists idx_articles_created_at on public.articles (created_at desc);
create index if not exists idx_articles_category_created on public.articles (category, created_at desc);

alter table public.articles enable row level security;

drop policy if exists "articles_select_public" on public.articles;
create policy "articles_select_public"
  on public.articles for select
  using (true);

drop policy if exists "articles_insert_own" on public.articles;
create policy "articles_insert_own"
  on public.articles for insert
  to authenticated
  with check (auth.uid() = author_id);

drop policy if exists "articles_update_own" on public.articles;
create policy "articles_update_own"
  on public.articles for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "articles_delete_own" on public.articles;
create policy "articles_delete_own"
  on public.articles for delete
  to authenticated
  using (auth.uid() = author_id);

-- ----------------------------------------------------------------------------
-- 4. Full-Text Search Indexes for Profiles & Hashtags
-- ----------------------------------------------------------------------------
create index if not exists idx_profiles_fts
  on public.profiles
  using gin (to_tsvector('english', coalesce(handle, '') || ' ' || coalesce(display_name, '') || ' ' || coalesce(bio, '')));

create index if not exists idx_hashtags_fts
  on public.hashtags
  using gin (to_tsvector('english', coalesce(tag, '')));

-- ----------------------------------------------------------------------------
-- 5. Atomic Counter & Engagement RPC Functions (SECURITY DEFINER)
-- ----------------------------------------------------------------------------

-- 5a. Increment Video Views Atomically (Public/Guest or Authenticated)
create or replace function public.increment_video_views(p_video_id uuid)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_new_views bigint;
begin
  update public.videos
  set views = views + 1
  where id = p_video_id
  returning views into v_new_views;

  return coalesce(v_new_views, 0);
end;
$$;

-- 5b. Toggle Video Like Atomically (Authenticated User)
create or replace function public.toggle_video_like(p_video_id uuid)
returns table(liked boolean, likes bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_exists boolean;
  v_likes bigint;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select exists (
    select 1 from public.video_likes
    where user_id = v_user_id and video_id = p_video_id
  ) into v_exists;

  if v_exists then
    delete from public.video_likes
    where user_id = v_user_id and video_id = p_video_id;

    update public.videos
    set likes = greatest(0, public.videos.likes - 1)
    where id = p_video_id
    returning public.videos.likes into v_likes;

    return query select false, coalesce(v_likes, 0::bigint);
  else
    insert into public.video_likes (user_id, video_id)
    values (v_user_id, p_video_id)
    on conflict (user_id, video_id) do nothing;

    update public.videos
    set likes = public.videos.likes + 1
    where id = p_video_id
    returning public.videos.likes into v_likes;

    return query select true, coalesce(v_likes, 0::bigint);
  end if;
end;
$$;

-- 5c. Toggle Community Post Like Atomically
create or replace function public.toggle_post_like(p_post_id uuid)
returns table(liked boolean, likes integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_exists boolean;
  v_likes integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select exists (
    select 1 from public.post_likes
    where user_id = v_user_id and post_id = p_post_id
  ) into v_exists;

  if v_exists then
    delete from public.post_likes
    where user_id = v_user_id and post_id = p_post_id;

    update public.posts
    set likes = greatest(0, public.posts.likes - 1)
    where id = p_post_id
    returning public.posts.likes into v_likes;

    return query select false, coalesce(v_likes, 0);
  else
    insert into public.post_likes (user_id, post_id)
    values (v_user_id, p_post_id)
    on conflict (user_id, post_id) do nothing;

    update public.posts
    set likes = public.posts.likes + 1
    where id = p_post_id
    returning public.posts.likes into v_likes;

    return query select true, coalesce(v_likes, 0);
  end if;
end;
$$;

-- 5d. Toggle Comment Like Atomically
create or replace function public.toggle_comment_like(p_comment_id uuid)
returns table(liked boolean, likes integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_exists boolean;
  v_likes integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select exists (
    select 1 from public.comment_likes
    where user_id = v_user_id and comment_id = p_comment_id
  ) into v_exists;

  if v_exists then
    delete from public.comment_likes
    where user_id = v_user_id and comment_id = p_comment_id;

    update public.comments
    set likes = greatest(0, public.comments.likes - 1)
    where id = p_comment_id
    returning public.comments.likes into v_likes;

    return query select false, coalesce(v_likes, 0);
  else
    insert into public.comment_likes (user_id, comment_id)
    values (v_user_id, p_comment_id)
    on conflict (user_id, comment_id) do nothing;

    update public.comments
    set likes = public.comments.likes + 1
    where id = p_comment_id
    returning public.comments.likes into v_likes;

    return query select true, coalesce(v_likes, 0);
  end if;
end;
$$;

-- 5e. Upsert Hashtag & Increment Usage Count Atomically
create or replace function public.increment_hashtag_usage(p_tag text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean_tag text;
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  v_clean_tag := lower(regexp_replace(trim(coalesce(p_tag, '')), '^#+', ''));
  if v_clean_tag = '' then
    return null;
  end if;

  insert into public.hashtags (tag, usage_count)
  values (v_clean_tag, 1)
  on conflict (tag) do update
    set usage_count = public.hashtags.usage_count + 1
  returning id into v_id;

  return v_id;
end;
$$;

-- 5f. Create or Retrieve Existing 1:1 DM Conversation Atomically
create or replace function public.create_or_get_dm_conversation(p_other_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_conv_id uuid;
begin
  if v_me is null then
    raise exception 'Authentication required';
  end if;

  if p_other_user_id is null or p_other_user_id = v_me then
    raise exception 'Valid recipient user id required';
  end if;

  select cp1.conversation_id
  into v_conv_id
  from public.conversation_participants cp1
  join public.conversation_participants cp2
    on cp1.conversation_id = cp2.conversation_id
  where cp1.user_id = v_me
    and cp2.user_id = p_other_user_id
  limit 1;

  if v_conv_id is not null then
    return v_conv_id;
  end if;

  insert into public.conversations default values
  returning id into v_conv_id;

  insert into public.conversation_participants (conversation_id, user_id, unread_count)
  values
    (v_conv_id, v_me, 0),
    (v_conv_id, p_other_user_id, 0)
  on conflict (conversation_id, user_id) do nothing;

  return v_conv_id;
end;
$$;

-- 5g. Bump unread count for other conversation participants on new DM
create or replace function public.bump_participant_unread_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversation_participants
  set unread_count = unread_count + 1
  where conversation_id = new.conversation_id
    and user_id <> new.sender_id;

  update public.conversation_participants
  set unread_count = 0,
      last_seen_at = now()
  where conversation_id = new.conversation_id
    and user_id = new.sender_id;

  return new;
end;
$$;

drop trigger if exists trg_bump_participant_unread on public.messages;
create trigger trg_bump_participant_unread
  after insert on public.messages
  for each row execute function public.bump_participant_unread_on_message();

-- ----------------------------------------------------------------------------
-- 6. Postgres Full-Text Search RPCs (Videos, Profiles, Hashtags)
-- ----------------------------------------------------------------------------
create or replace function public.search_videos_fts(
  p_query text,
  p_limit integer default 20,
  p_offset integer default 0
)
returns table(
  id uuid,
  author_id uuid,
  title text,
  description text,
  category text,
  thumbnail_url text,
  video_url text,
  duration text,
  views bigint,
  likes bigint,
  is_short boolean,
  created_at timestamptz,
  author_handle text,
  author_display_name text,
  author_avatar_url text,
  author_verified boolean
)
language sql
stable
security definer
set search_path = public
as $$
  with q as (
    select
      trim(coalesce(p_query, '')) as raw_q,
      nullif(websearch_to_tsquery('english', trim(coalesce(p_query, '')))::text, '') as ts_str
  )
  select
    v.id,
    v.author_id,
    v.title,
    v.description,
    v.category,
    v.thumbnail_url,
    v.video_url,
    v.duration,
    v.views,
    v.likes,
    v.is_short,
    v.created_at,
    p.handle as author_handle,
    p.display_name as author_display_name,
    p.avatar_url as author_avatar_url,
    p.verified as author_verified
  from public.videos v
  join public.profiles p on p.id = v.author_id
  cross join q
  where
    q.raw_q <> ''
    and (
      (q.ts_str is not null and v.search_vector @@ websearch_to_tsquery('english', q.raw_q))
      or v.title ilike '%' || q.raw_q || '%'
      or v.category ilike '%' || q.raw_q || '%'
      or p.handle ilike '%' || replace(q.raw_q, '@', '') || '%'
      or p.display_name ilike '%' || q.raw_q || '%'
    )
  order by
    case
      when q.ts_str is not null and v.search_vector @@ websearch_to_tsquery('english', q.raw_q)
      then ts_rank_cd(v.search_vector, websearch_to_tsquery('english', q.raw_q))
      else 0
    end desc,
    v.views desc,
    v.created_at desc
  limit greatest(1, least(coalesce(p_limit, 20), 50))
  offset greatest(0, coalesce(p_offset, 0));
$$;

create or replace function public.search_profiles_fts(
  p_query text,
  p_limit integer default 20,
  p_offset integer default 0
)
returns table(
  id uuid,
  handle text,
  display_name text,
  avatar_url text,
  bio text,
  verified boolean,
  follower_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with q as (
    select
      trim(coalesce(p_query, '')) as raw_q,
      replace(trim(coalesce(p_query, '')), '@', '') as handle_q
  )
  select
    p.id,
    p.handle,
    p.display_name,
    p.avatar_url,
    p.bio,
    p.verified,
    coalesce(f.cnt, 0)::bigint as follower_count
  from public.profiles p
  left join (
    select creator_id, count(*)::bigint as cnt
    from public.follows
    group by creator_id
  ) f on f.creator_id = p.id
  cross join q
  where
    q.raw_q <> ''
    and (
      to_tsvector('english', coalesce(p.handle, '') || ' ' || coalesce(p.display_name, '') || ' ' || coalesce(p.bio, ''))
        @@ websearch_to_tsquery('english', q.raw_q)
      or p.handle ilike '%' || q.handle_q || '%'
      or p.display_name ilike '%' || q.raw_q || '%'
    )
  order by
    (p.handle ilike q.handle_q || '%') desc,
    coalesce(f.cnt, 0) desc,
    p.created_at desc
  limit greatest(1, least(coalesce(p_limit, 20), 50))
  offset greatest(0, coalesce(p_offset, 0));
$$;

create or replace function public.search_hashtags_fts(
  p_query text,
  p_limit integer default 20,
  p_offset integer default 0
)
returns table(
  id uuid,
  tag text,
  usage_count integer
)
language sql
stable
security definer
set search_path = public
as $$
  with q as (
    select lower(regexp_replace(trim(coalesce(p_query, '')), '^#+', '')) as clean_q
  )
  select
    h.id,
    h.tag,
    h.usage_count
  from public.hashtags h
  cross join q
  where
    q.clean_q <> ''
    and (
      to_tsvector('english', coalesce(h.tag, '')) @@ websearch_to_tsquery('english', q.clean_q)
      or h.tag ilike '%' || q.clean_q || '%'
    )
  order by
    (h.tag = q.clean_q) desc,
    h.usage_count desc
  limit greatest(1, least(coalesce(p_limit, 20), 50))
  offset greatest(0, coalesce(p_offset, 0));
$$;

grant execute on function public.increment_video_views(uuid) to anon, authenticated;
grant execute on function public.search_videos_fts(text, integer, integer) to anon, authenticated;
grant execute on function public.search_profiles_fts(text, integer, integer) to anon, authenticated;
grant execute on function public.search_hashtags_fts(text, integer, integer) to anon, authenticated;
grant execute on function public.toggle_video_like(uuid) to authenticated;
grant execute on function public.toggle_post_like(uuid) to authenticated;
grant execute on function public.toggle_comment_like(uuid) to authenticated;
grant execute on function public.increment_hashtag_usage(text) to authenticated;
grant execute on function public.create_or_get_dm_conversation(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 7. Enable Supabase Realtime Safely
-- ----------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach tbl in array array['messages', 'notifications', 'conversation_participants', 'broadcasts', 'battles']
    loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = tbl
      ) then
        execute format('alter publication supabase_realtime add table public.%I', tbl);
      end if;
    end loop;
  end if;
end
$$;

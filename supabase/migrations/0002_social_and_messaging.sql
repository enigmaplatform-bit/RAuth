-- ============================================================================
-- Migration 0002: Social Engagement, Notifications & Direct Messaging
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Bookmarks
-- ----------------------------------------------------------------------------
create table if not exists public.bookmarks (
  user_id uuid references public.profiles(id) on delete cascade not null,
  video_id uuid references public.videos(id) on delete cascade not null,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);

create index if not exists idx_bookmarks_video_id on public.bookmarks (video_id);
create index if not exists idx_bookmarks_user_created on public.bookmarks (user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 2. Reposts
-- ----------------------------------------------------------------------------
create table if not exists public.reposts (
  user_id uuid references public.profiles(id) on delete cascade not null,
  video_id uuid references public.videos(id) on delete cascade not null,
  caption text,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);

create index if not exists idx_reposts_video_id on public.reposts (video_id);
create index if not exists idx_reposts_created_at on public.reposts (created_at desc);

-- ----------------------------------------------------------------------------
-- 3. Threaded Comments
-- ----------------------------------------------------------------------------
create table if not exists public.comments (
  id uuid default gen_random_uuid() primary key,
  author_id uuid references public.profiles(id) on delete cascade not null,
  video_id uuid references public.videos(id) on delete cascade,
  post_id text,
  parent_comment_id uuid references public.comments(id) on delete cascade,
  body text not null,
  likes integer not null default 0,
  created_at timestamptz not null default now(),
  constraint comments_target_required check (video_id is not null or post_id is not null)
);

create index if not exists idx_comments_author_id on public.comments (author_id);
create index if not exists idx_comments_video_created on public.comments (video_id, created_at desc);
create index if not exists idx_comments_post_created on public.comments (post_id, created_at desc);
create index if not exists idx_comments_parent_id on public.comments (parent_comment_id);
create index if not exists idx_comments_created_at on public.comments (created_at desc);

-- ----------------------------------------------------------------------------
-- 4. Notifications
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid default gen_random_uuid() primary key,
  recipient_id uuid references public.profiles(id) on delete cascade not null,
  actor_id uuid references public.profiles(id) on delete cascade not null,
  type text not null check (
    type in ('like', 'follow', 'comment', 'reply', 'repost', 'mention', 'gift', 'tip', 'live_start')
  ),
  target_video_id uuid references public.videos(id) on delete set null,
  target_comment_id uuid references public.comments(id) on delete set null,
  message text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_recipient_created on public.notifications (recipient_id, created_at desc);
create index if not exists idx_notifications_actor_id on public.notifications (actor_id);
create index if not exists idx_notifications_target_video on public.notifications (target_video_id);
create index if not exists idx_notifications_target_comment on public.notifications (target_comment_id);

-- ----------------------------------------------------------------------------
-- 5. Direct Conversations & Messages
-- ----------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_conversations_created_at on public.conversations (created_at desc);
create index if not exists idx_conversations_updated_at on public.conversations (updated_at desc);

create table if not exists public.conversation_participants (
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  unread_count integer not null default 0,
  last_seen_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create index if not exists idx_conv_participants_user_id on public.conversation_participants (user_id);

create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_created on public.messages (conversation_id, created_at asc);
create index if not exists idx_messages_sender_id on public.messages (sender_id);
create index if not exists idx_messages_created_at on public.messages (created_at desc);

-- Non-recursive SECURITY DEFINER membership helper for RLS policies
create or replace function public.is_conversation_participant(
  conv_id uuid,
  check_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.conversation_participants cp
    where cp.conversation_id = conv_id
      and cp.user_id = check_user_id
  );
$$;

-- Bump conversation.updated_at automatically when a new message arrives
create or replace function public.touch_conversation_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
  set updated_at = now()
  where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists trg_touch_conversation_on_message on public.messages;
create trigger trg_touch_conversation_on_message
  after insert on public.messages
  for each row execute function public.touch_conversation_on_message();

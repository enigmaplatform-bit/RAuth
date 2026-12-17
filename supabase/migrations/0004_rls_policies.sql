-- ============================================================================
-- Migration 0004: Row Level Security (RLS) Policies Across All Tables
-- ============================================================================

-- Enable RLS on every public table
alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.videos enable row level security;
alter table public.broadcasts enable row level security;
alter table public.posts enable row level security;
alter table public.battles enable row level security;
alter table public.hashtags enable row level security;
alter table public.video_hashtags enable row level security;
alter table public.bookmarks enable row level security;
alter table public.reposts enable row level security;
alter table public.comments enable row level security;
alter table public.notifications enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
alter table public.hype_transactions enable row level security;
alter table public.live_gifts enable row level security;
alter table public.subscription_tiers enable row level security;
alter table public.subscriptions enable row level security;
alter table public.tips enable row level security;
alter table public.pinned_chats enable row level security;
alter table public.creator_media_kits enable row level security;
alter table public.brand_requests enable row level security;
alter table public.payouts enable row level security;

-- ----------------------------------------------------------------------------
-- 1. Profiles
-- ----------------------------------------------------------------------------
drop policy if exists "Public read profiles" on public.profiles;
create policy "Public read profiles"
  on public.profiles for select
  using (true);

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users delete own profile" on public.profiles;
create policy "Users delete own profile"
  on public.profiles for delete
  using (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- 2. Follows
-- ----------------------------------------------------------------------------
drop policy if exists "Public read follows" on public.follows;
create policy "Public read follows"
  on public.follows for select
  using (true);

drop policy if exists "Users create own follows" on public.follows;
create policy "Users create own follows"
  on public.follows for insert
  with check (auth.uid() = follower_id and follower_id <> creator_id);

drop policy if exists "Users delete own follows" on public.follows;
create policy "Users delete own follows"
  on public.follows for delete
  using (auth.uid() = follower_id);

-- ----------------------------------------------------------------------------
-- 3. Videos
-- ----------------------------------------------------------------------------
drop policy if exists "Public read videos" on public.videos;
create policy "Public read videos"
  on public.videos for select
  using (true);

drop policy if exists "Authors insert own videos" on public.videos;
create policy "Authors insert own videos"
  on public.videos for insert
  with check (auth.uid() = author_id);

drop policy if exists "Authors update own videos" on public.videos;
create policy "Authors update own videos"
  on public.videos for update
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "Authors delete own videos" on public.videos;
create policy "Authors delete own videos"
  on public.videos for delete
  using (auth.uid() = author_id);

-- ----------------------------------------------------------------------------
-- 4. Broadcasts
-- ----------------------------------------------------------------------------
drop policy if exists "Public read broadcasts" on public.broadcasts;
create policy "Public read broadcasts"
  on public.broadcasts for select
  using (true);

drop policy if exists "Hosts insert own broadcasts" on public.broadcasts;
create policy "Hosts insert own broadcasts"
  on public.broadcasts for insert
  with check (auth.uid() = host_id);

drop policy if exists "Hosts update own broadcasts" on public.broadcasts;
create policy "Hosts update own broadcasts"
  on public.broadcasts for update
  using (auth.uid() = host_id)
  with check (auth.uid() = host_id);

drop policy if exists "Hosts delete own broadcasts" on public.broadcasts;
create policy "Hosts delete own broadcasts"
  on public.broadcasts for delete
  using (auth.uid() = host_id);

-- ----------------------------------------------------------------------------
-- 5. Posts
-- ----------------------------------------------------------------------------
drop policy if exists "Public read posts" on public.posts;
create policy "Public read posts"
  on public.posts for select
  using (true);

drop policy if exists "Authors insert own posts" on public.posts;
create policy "Authors insert own posts"
  on public.posts for insert
  with check (auth.uid() = author_id);

drop policy if exists "Authors update own posts" on public.posts;
create policy "Authors update own posts"
  on public.posts for update
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "Authors delete own posts" on public.posts;
create policy "Authors delete own posts"
  on public.posts for delete
  using (auth.uid() = author_id);

-- ----------------------------------------------------------------------------
-- 6. Battles
-- ----------------------------------------------------------------------------
drop policy if exists "Public read battles" on public.battles;
create policy "Public read battles"
  on public.battles for select
  using (true);

drop policy if exists "Creators create own battles" on public.battles;
create policy "Creators create own battles"
  on public.battles for insert
  with check (auth.uid() = creator_left_id);

drop policy if exists "Battle participants update battles" on public.battles;
create policy "Battle participants update battles"
  on public.battles for update
  using (auth.uid() = creator_left_id or auth.uid() = creator_right_id)
  with check (auth.uid() = creator_left_id or auth.uid() = creator_right_id);

drop policy if exists "Battle host delete battles" on public.battles;
create policy "Battle host delete battles"
  on public.battles for delete
  using (auth.uid() = creator_left_id);

-- ----------------------------------------------------------------------------
-- 7. Hashtags & Video Hashtags
-- ----------------------------------------------------------------------------
drop policy if exists "Public read hashtags" on public.hashtags;
create policy "Public read hashtags"
  on public.hashtags for select
  using (true);

drop policy if exists "Authenticated insert hashtags" on public.hashtags;
create policy "Authenticated insert hashtags"
  on public.hashtags for insert
  with check (auth.uid() is not null);

drop policy if exists "Public read video hashtags" on public.video_hashtags;
create policy "Public read video hashtags"
  on public.video_hashtags for select
  using (true);

drop policy if exists "Video owners insert video hashtags" on public.video_hashtags;
create policy "Video owners insert video hashtags"
  on public.video_hashtags for insert
  with check (
    exists (
      select 1 from public.videos v
      where v.id = video_id and v.author_id = auth.uid()
    )
  );

drop policy if exists "Video owners delete video hashtags" on public.video_hashtags;
create policy "Video owners delete video hashtags"
  on public.video_hashtags for delete
  using (
    exists (
      select 1 from public.videos v
      where v.id = video_id and v.author_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 8. Bookmarks (Private to Owner)
-- ----------------------------------------------------------------------------
drop policy if exists "Owners read own bookmarks" on public.bookmarks;
create policy "Owners read own bookmarks"
  on public.bookmarks for select
  using (auth.uid() = user_id);

drop policy if exists "Owners insert own bookmarks" on public.bookmarks;
create policy "Owners insert own bookmarks"
  on public.bookmarks for insert
  with check (auth.uid() = user_id);

drop policy if exists "Owners delete own bookmarks" on public.bookmarks;
create policy "Owners delete own bookmarks"
  on public.bookmarks for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 9. Reposts
-- ----------------------------------------------------------------------------
drop policy if exists "Public read reposts" on public.reposts;
create policy "Public read reposts"
  on public.reposts for select
  using (true);

drop policy if exists "Owners insert own reposts" on public.reposts;
create policy "Owners insert own reposts"
  on public.reposts for insert
  with check (auth.uid() = user_id);

drop policy if exists "Owners update own reposts" on public.reposts;
create policy "Owners update own reposts"
  on public.reposts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Owners delete own reposts" on public.reposts;
create policy "Owners delete own reposts"
  on public.reposts for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 10. Comments
-- ----------------------------------------------------------------------------
drop policy if exists "Public read comments" on public.comments;
create policy "Public read comments"
  on public.comments for select
  using (true);

drop policy if exists "Authors insert own comments" on public.comments;
create policy "Authors insert own comments"
  on public.comments for insert
  with check (auth.uid() = author_id);

drop policy if exists "Authors update own comments" on public.comments;
create policy "Authors update own comments"
  on public.comments for update
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "Authors delete own comments" on public.comments;
create policy "Authors delete own comments"
  on public.comments for delete
  using (auth.uid() = author_id);

-- ----------------------------------------------------------------------------
-- 11. Notifications (Visible Only to Owner/Recipient)
-- ----------------------------------------------------------------------------
drop policy if exists "Recipients read own notifications" on public.notifications;
create policy "Recipients read own notifications"
  on public.notifications for select
  using (auth.uid() = recipient_id);

drop policy if exists "Actors create notifications" on public.notifications;
create policy "Actors create notifications"
  on public.notifications for insert
  with check (auth.uid() = actor_id);

drop policy if exists "Recipients update own notifications" on public.notifications;
create policy "Recipients update own notifications"
  on public.notifications for update
  using (auth.uid() = recipient_id)
  with check (auth.uid() = recipient_id);

drop policy if exists "Recipients delete own notifications" on public.notifications;
create policy "Recipients delete own notifications"
  on public.notifications for delete
  using (auth.uid() = recipient_id);

-- ----------------------------------------------------------------------------
-- 12. Conversations, Participants & Messages (Visible Only to Participants)
-- ----------------------------------------------------------------------------
drop policy if exists "Participants read conversations" on public.conversations;
create policy "Participants read conversations"
  on public.conversations for select
  using (public.is_conversation_participant(id));

drop policy if exists "Authenticated create conversations" on public.conversations;
create policy "Authenticated create conversations"
  on public.conversations for insert
  with check (auth.uid() is not null);

drop policy if exists "Participants update conversations" on public.conversations;
create policy "Participants update conversations"
  on public.conversations for update
  using (public.is_conversation_participant(id))
  with check (public.is_conversation_participant(id));

drop policy if exists "Participants read conversation members" on public.conversation_participants;
create policy "Participants read conversation members"
  on public.conversation_participants for select
  using (public.is_conversation_participant(conversation_id));

drop policy if exists "Participants add conversation members" on public.conversation_participants;
create policy "Participants add conversation members"
  on public.conversation_participants for insert
  with check (
    auth.uid() = user_id
    or public.is_conversation_participant(conversation_id)
  );

drop policy if exists "Participants update own member state" on public.conversation_participants;
create policy "Participants update own member state"
  on public.conversation_participants for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Participants leave conversations" on public.conversation_participants;
create policy "Participants leave conversations"
  on public.conversation_participants for delete
  using (auth.uid() = user_id);

drop policy if exists "Participants read messages" on public.messages;
create policy "Participants read messages"
  on public.messages for select
  using (public.is_conversation_participant(conversation_id));

drop policy if exists "Participants send messages" on public.messages;
create policy "Participants send messages"
  on public.messages for insert
  with check (
    auth.uid() = sender_id
    and public.is_conversation_participant(conversation_id)
  );

drop policy if exists "Senders update own messages" on public.messages;
create policy "Senders update own messages"
  on public.messages for update
  using (auth.uid() = sender_id and public.is_conversation_participant(conversation_id))
  with check (auth.uid() = sender_id and public.is_conversation_participant(conversation_id));

drop policy if exists "Senders delete own messages" on public.messages;
create policy "Senders delete own messages"
  on public.messages for delete
  using (auth.uid() = sender_id and public.is_conversation_participant(conversation_id));

-- ----------------------------------------------------------------------------
-- 13. Monetization Policies
-- ----------------------------------------------------------------------------

-- Hype Transactions: owners read own/related; writes strictly service_role only (plus immutable trigger)
drop policy if exists "Users can view own transactions" on public.hype_transactions;
create policy "Users can view own transactions"
  on public.hype_transactions for select
  using (auth.uid() = user_id or auth.uid() = related_user_id);

drop policy if exists "Service role inserts hype transactions" on public.hype_transactions;
create policy "Service role inserts hype transactions"
  on public.hype_transactions for insert
  with check (auth.role() = 'service_role');

-- Live Gifts: public stream overlay read; sender insert
drop policy if exists "Public read live gifts" on public.live_gifts;
create policy "Public read live gifts"
  on public.live_gifts for select
  using (true);

drop policy if exists "Authenticated send live gifts" on public.live_gifts;
create policy "Authenticated send live gifts"
  on public.live_gifts for insert
  with check (auth.uid() = sender_id);

-- Subscription Tiers: public read; creator manages own tiers
drop policy if exists "Public read subscription tiers" on public.subscription_tiers;
create policy "Public read subscription tiers"
  on public.subscription_tiers for select
  using (true);

drop policy if exists "Creators insert tiers" on public.subscription_tiers;
create policy "Creators insert tiers"
  on public.subscription_tiers for insert
  with check (auth.uid() = creator_id);

drop policy if exists "Creators update tiers" on public.subscription_tiers;
create policy "Creators update tiers"
  on public.subscription_tiers for update
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

drop policy if exists "Creators delete tiers" on public.subscription_tiers;
create policy "Creators delete tiers"
  on public.subscription_tiers for delete
  using (auth.uid() = creator_id);

-- Subscriptions: subscriber or creator can read; server (service_role) writes
drop policy if exists "View own subscriptions" on public.subscriptions;
create policy "View own subscriptions"
  on public.subscriptions for select
  using (auth.uid() = subscriber_id or auth.uid() = creator_id);

drop policy if exists "Service role manages subscriptions" on public.subscriptions;
create policy "Service role manages subscriptions"
  on public.subscriptions for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- Tips (Super Thanks): public read; sender inserts own tip
drop policy if exists "Public read tips" on public.tips;
create policy "Public read tips"
  on public.tips for select
  using (true);

drop policy if exists "Insert own tip" on public.tips;
create policy "Insert own tip"
  on public.tips for insert
  with check (auth.uid() = sender_id);

-- Pinned Chats (Super Chat): public read; sender inserts own pinned chat
drop policy if exists "Public read pinned chats" on public.pinned_chats;
create policy "Public read pinned chats"
  on public.pinned_chats for select
  using (true);

drop policy if exists "Insert own pinned chat" on public.pinned_chats;
create policy "Insert own pinned chat"
  on public.pinned_chats for insert
  with check (auth.uid() = sender_id);

-- Creator Media Kits: public read; creator manages own kit
drop policy if exists "Public read media kits" on public.creator_media_kits;
create policy "Public read media kits"
  on public.creator_media_kits for select
  using (true);

drop policy if exists "Creator insert media kit" on public.creator_media_kits;
create policy "Creator insert media kit"
  on public.creator_media_kits for insert
  with check (auth.uid() = creator_id);

drop policy if exists "Creator update media kit" on public.creator_media_kits;
create policy "Creator update media kit"
  on public.creator_media_kits for update
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

drop policy if exists "Creator delete media kit" on public.creator_media_kits;
create policy "Creator delete media kit"
  on public.creator_media_kits for delete
  using (auth.uid() = creator_id);

-- Brand Requests: creator views & responds; authenticated callers/server can submit requests
drop policy if exists "Creator view brand requests" on public.brand_requests;
create policy "Creator view brand requests"
  on public.brand_requests for select
  using (auth.uid() = creator_id);

drop policy if exists "Submit brand request" on public.brand_requests;
create policy "Submit brand request"
  on public.brand_requests for insert
  with check (auth.uid() is not null or auth.role() = 'service_role');

drop policy if exists "Creator update brand requests" on public.brand_requests;
create policy "Creator update brand requests"
  on public.brand_requests for update
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

-- Payouts: creator reads own payouts; writes strictly server-side (service_role)
drop policy if exists "Creator view own payouts" on public.payouts;
create policy "Creator view own payouts"
  on public.payouts for select
  using (auth.uid() = creator_id);

drop policy if exists "Service role manages payouts" on public.payouts;
create policy "Service role manages payouts"
  on public.payouts for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

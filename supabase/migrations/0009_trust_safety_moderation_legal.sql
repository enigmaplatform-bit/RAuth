-- ============================================================================
-- Migration 0009: Trust & Safety, Moderation, Blocking, Age Gate, DMCA & Legal
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Account Moderation Status & Safe Profile Protection
-- ----------------------------------------------------------------------------
alter table public.profiles
  add column if not exists account_status text not null default 'active';

alter table public.profiles
  drop constraint if exists profiles_account_status_check;
alter table public.profiles
  add constraint profiles_account_status_check
  check (account_status in ('active', 'suspended', 'banned', 'deactivated', 'deleted'));

alter table public.profiles add column if not exists suspended_until timestamptz;
alter table public.profiles add column if not exists suspension_reason text;

create index if not exists idx_profiles_account_status on public.profiles (account_status);

-- Ensure column-level grants stay locked down to safe editable profile metadata
revoke update on public.profiles from anon, authenticated;
grant update (handle, display_name, avatar_url, banner_url, bio) on public.profiles to authenticated;

-- Extend sensitive-column trigger to guard moderation fields alongside financial/verified fields
create or replace function public.protect_profile_sensitive_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  req_role text := coalesce(auth.role(), '');
begin
  if req_role = 'service_role' or current_user in ('postgres', 'supabase_admin', 'supabase_auth_admin') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if coalesce(new.verified, false) <> false
       or coalesce(new.hype_balance, 250) <> 250
       or coalesce(new.payable_balance_cents, 0) <> 0
       or coalesce(new.is_monetization_eligible, false) <> false
       or new.stripe_connect_account_id is not null
       or coalesce(new.total_hype_earned, 0) <> 0
       or coalesce(new.account_status, 'active') <> 'active'
       or new.suspended_until is not null
       or new.suspension_reason is not null then
      raise exception 'Restricted profile verification, financial, and moderation columns cannot be set by client requests';
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.verified is distinct from old.verified
       or new.hype_balance is distinct from old.hype_balance
       or new.payable_balance_cents is distinct from old.payable_balance_cents
       or new.is_monetization_eligible is distinct from old.is_monetization_eligible
       or new.stripe_connect_account_id is distinct from old.stripe_connect_account_id
       or new.total_hype_earned is distinct from old.total_hype_earned
       or new.account_status is distinct from old.account_status
       or new.suspended_until is distinct from old.suspended_until
       or new.suspension_reason is distinct from old.suspension_reason then
      raise exception 'Protected financial, verification, and moderation fields can only be modified by the server';
    end if;
  end if;

  return new;
end;
$$;

-- Helper to determine if an account can actively post/comment/message
create or replace function public.is_user_active(p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = p_user_id
      and (
        p.account_status = 'active'
        or (p.account_status = 'suspended' and p.suspended_until is not null and p.suspended_until <= now())
      )
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. Fix Foreign Keys & Immutable Ledger Anonymization for Account Deletion
-- ----------------------------------------------------------------------------
alter table public.hype_transactions alter column user_id drop not null;

alter table public.hype_transactions
  drop constraint if exists hype_transactions_user_id_fkey;
alter table public.hype_transactions
  add constraint hype_transactions_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete set null;

alter table public.subscriptions
  drop constraint if exists subscriptions_tier_id_fkey;
alter table public.subscriptions
  add constraint subscriptions_tier_id_fkey
  foreign key (tier_id) references public.subscription_tiers(id) on delete cascade;

-- Allow ON DELETE SET NULL anonymization during server/auth account deletion
-- while keeping amounts, types, and timestamps strictly immutable
create or replace function public.prevent_hype_transaction_mutation()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE'
     and (coalesce(auth.role(), '') = 'service_role' or current_user in ('postgres', 'supabase_admin', 'supabase_auth_admin'))
     and new.amount = old.amount
     and new.type = old.type
     and new.stripe_payment_id is not distinct from old.stripe_payment_id
     and new.related_content_id is not distinct from old.related_content_id
     and new.created_at = old.created_at
     and (new.user_id is null or new.related_user_id is null) then
    return new;
  end if;

  raise exception 'hype_transactions is an append-only immutable ledger; updates and deletes are forbidden';
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. Content Moderation & Mature Content Columns
-- ----------------------------------------------------------------------------
alter table public.videos add column if not exists is_mature boolean not null default false;
alter table public.videos add column if not exists is_removed boolean not null default false;
alter table public.videos add column if not exists removed_reason text;
alter table public.videos add column if not exists removed_at timestamptz;
alter table public.videos add column if not exists removed_by uuid references public.profiles(id) on delete set null;

alter table public.posts add column if not exists is_mature boolean not null default false;
alter table public.posts add column if not exists is_removed boolean not null default false;
alter table public.posts add column if not exists removed_reason text;
alter table public.posts add column if not exists removed_at timestamptz;
alter table public.posts add column if not exists removed_by uuid references public.profiles(id) on delete set null;

alter table public.broadcasts add column if not exists is_mature boolean not null default false;
alter table public.broadcasts add column if not exists is_removed boolean not null default false;
alter table public.broadcasts add column if not exists removed_reason text;
alter table public.broadcasts add column if not exists removed_at timestamptz;
alter table public.broadcasts add column if not exists removed_by uuid references public.profiles(id) on delete set null;

alter table public.comments add column if not exists is_removed boolean not null default false;
alter table public.comments add column if not exists removed_reason text;
alter table public.comments add column if not exists removed_at timestamptz;
alter table public.comments add column if not exists removed_by uuid references public.profiles(id) on delete set null;

create index if not exists idx_videos_active_mature on public.videos (is_removed, is_mature, created_at desc);
create index if not exists idx_posts_active_mature on public.posts (is_removed, is_mature, created_at desc);
create index if not exists idx_broadcasts_active_mature on public.broadcasts (is_removed, is_mature, created_at desc);
create index if not exists idx_comments_active on public.comments (is_removed, created_at desc);

-- ----------------------------------------------------------------------------
-- 4. Private Age Gate & User Preferences (Never Publicly Readable)
-- ----------------------------------------------------------------------------
create table if not exists public.user_private_details (
  user_id uuid references public.profiles(id) on delete cascade primary key,
  date_of_birth date check (
    date_of_birth is null
    or (date_of_birth <= (current_date - interval '13 years')::date and date_of_birth >= date '1900-01-01')
  ),
  hide_mature_content boolean not null default true,
  accepted_terms_at timestamptz not null default now(),
  accepted_privacy_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_private_details_updated_at on public.user_private_details;
create trigger trg_user_private_details_updated_at
  before update on public.user_private_details
  for each row execute function public.set_updated_at();

alter table public.user_private_details enable row level security;

drop policy if exists "Owners read own private details" on public.user_private_details;
create policy "Owners read own private details"
  on public.user_private_details for select
  using (auth.uid() = user_id);

drop policy if exists "Owners insert own private details" on public.user_private_details;
create policy "Owners insert own private details"
  on public.user_private_details for insert
  with check (auth.uid() = user_id);

drop policy if exists "Owners update own private details" on public.user_private_details;
create policy "Owners update own private details"
  on public.user_private_details for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Enforce that minors (<18) cannot disable hide_mature_content and DOB cannot be tampered with once set
create or replace function public.enforce_minor_safety_defaults()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  req_role text := coalesce(auth.role(), '');
begin
  if tg_op = 'UPDATE'
     and old.date_of_birth is not null
     and new.date_of_birth is distinct from old.date_of_birth
     and req_role <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'Date of birth cannot be modified once verified. Contact Support for corrections.';
  end if;

  if new.date_of_birth is not null and new.date_of_birth > (current_date - interval '13 years')::date then
    raise exception 'Minimum age requirement is 13 years old.';
  end if;

  if new.date_of_birth is null or new.date_of_birth > (current_date - interval '18 years')::date then
    new.hide_mature_content := true;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_minor_safety_defaults on public.user_private_details;
create trigger trg_enforce_minor_safety_defaults
  before insert or update on public.user_private_details
  for each row execute function public.enforce_minor_safety_defaults();

-- Update auth.users trigger to enforce 13+ DOB on signup metadata and record private details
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
  raw_dob text;
  parsed_dob date;
  is_adult boolean := false;
begin
  raw_dob := nullif(trim(coalesce(new.raw_user_meta_data->>'date_of_birth', '')), '');
  if raw_dob is not null then
    begin
      parsed_dob := raw_dob::date;
    exception when others then
      raise exception 'Invalid date of birth format';
    end;

    if parsed_dob > (current_date - interval '13 years')::date then
      raise exception 'You must be at least 13 years old to create a Rauth account';
    end if;

    if parsed_dob < date '1900-01-01' then
      raise exception 'Please enter a valid date of birth';
    end if;

    is_adult := parsed_dob <= (current_date - interval '18 years')::date;
  end if;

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

  insert into public.user_private_details (user_id, date_of_birth, hide_mature_content)
  values (
    new.id,
    parsed_dob,
    true
  )
  on conflict (user_id) do update
    set date_of_birth = coalesce(public.user_private_details.date_of_birth, excluded.date_of_birth);

  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. Server-Managed Admin Roles (Not Client-Editable)
-- ----------------------------------------------------------------------------
create table if not exists public.user_roles (
  user_id uuid references public.profiles(id) on delete cascade primary key,
  role text not null check (role in ('moderator', 'admin', 'super_admin')),
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

revoke insert, update, delete, truncate on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;

alter table public.user_roles enable row level security;

create or replace function public.is_admin(check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles r
    where r.user_id = check_user_id
      and r.role in ('moderator', 'admin', 'super_admin')
  );
$$;

drop policy if exists "Read own or admin user roles" on public.user_roles;
create policy "Read own or admin user roles"
  on public.user_roles for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 6. User Blocks & Mutes
-- ----------------------------------------------------------------------------
create table if not exists public.user_blocks (
  blocker_id uuid references public.profiles(id) on delete cascade not null,
  blocked_id uuid references public.profiles(id) on delete cascade not null,
  kind text not null default 'block' check (kind in ('block', 'mute')),
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint user_blocks_no_self check (blocker_id <> blocked_id)
);

create index if not exists idx_user_blocks_blocked_id on public.user_blocks (blocked_id, kind);
create index if not exists idx_user_blocks_blocker_kind on public.user_blocks (blocker_id, kind);

alter table public.user_blocks enable row level security;

drop policy if exists "Users read own blocks and incoming hard blocks" on public.user_blocks;
create policy "Users read own blocks and incoming hard blocks"
  on public.user_blocks for select
  using (
    auth.uid() = blocker_id
    or (auth.uid() = blocked_id and kind = 'block')
  );

drop policy if exists "Users create own blocks or mutes" on public.user_blocks;
create policy "Users create own blocks or mutes"
  on public.user_blocks for insert
  with check (auth.uid() = blocker_id and blocker_id <> blocked_id);

drop policy if exists "Users update own blocks or mutes" on public.user_blocks;
create policy "Users update own blocks or mutes"
  on public.user_blocks for update
  using (auth.uid() = blocker_id)
  with check (auth.uid() = blocker_id and blocker_id <> blocked_id);

drop policy if exists "Users remove own blocks or mutes" on public.user_blocks;
create policy "Users remove own blocks or mutes"
  on public.user_blocks for delete
  using (auth.uid() = blocker_id);

-- Security-definer block helpers
create or replace function public.has_block_between(u1 uuid, u2 uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    u1 is not null
    and u2 is not null
    and exists (
      select 1
      from public.user_blocks ub
      where ub.kind = 'block'
        and (
          (ub.blocker_id = u1 and ub.blocked_id = u2)
          or (ub.blocker_id = u2 and ub.blocked_id = u1)
        )
    );
$$;

create or replace function public.can_comment_on_target(
  p_video_id uuid,
  p_post_id text,
  p_user_id uuid default auth.uid()
)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_owner_id uuid;
begin
  if p_user_id is null then
    return false;
  end if;

  if p_video_id is not null then
    select author_id into v_owner_id from public.videos where id = p_video_id;
    if v_owner_id is not null and public.has_block_between(p_user_id, v_owner_id) then
      return false;
    end if;
  end if;

  if p_post_id is not null and p_post_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select author_id into v_owner_id from public.posts where id = p_post_id::uuid;
    if v_owner_id is not null and public.has_block_between(p_user_id, v_owner_id) then
      return false;
    end if;
  end if;

  return true;
end;
$$;

-- Clean up follows automatically when a hard block is created
create or replace function public.cleanup_follows_on_block()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.kind = 'block' then
    delete from public.follows
    where (follower_id = new.blocker_id and creator_id = new.blocked_id)
       or (follower_id = new.blocked_id and creator_id = new.blocker_id);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_cleanup_follows_on_block on public.user_blocks;
create trigger trg_cleanup_follows_on_block
  after insert or update on public.user_blocks
  for each row execute function public.cleanup_follows_on_block();

-- Enforce blocks & removed status across content, comments, follows, and DMs
drop policy if exists "Public read videos" on public.videos;
create policy "Public read videos"
  on public.videos for select
  using (
    (
      is_removed = false
      and (auth.uid() is null or not public.has_block_between(auth.uid(), author_id))
    )
    or auth.uid() = author_id
    or public.is_admin(auth.uid())
  );

drop policy if exists "Authors insert own videos" on public.videos;
create policy "Authors insert own videos"
  on public.videos for insert
  with check (auth.uid() = author_id and public.is_user_active(auth.uid()));

drop policy if exists "Public read posts" on public.posts;
create policy "Public read posts"
  on public.posts for select
  using (
    (
      is_removed = false
      and (auth.uid() is null or not public.has_block_between(auth.uid(), author_id))
    )
    or auth.uid() = author_id
    or public.is_admin(auth.uid())
  );

drop policy if exists "Authors insert own posts" on public.posts;
create policy "Authors insert own posts"
  on public.posts for insert
  with check (auth.uid() = author_id and public.is_user_active(auth.uid()));

drop policy if exists "Public read broadcasts" on public.broadcasts;
create policy "Public read broadcasts"
  on public.broadcasts for select
  using (
    (
      is_removed = false
      and (auth.uid() is null or not public.has_block_between(auth.uid(), host_id))
    )
    or auth.uid() = host_id
    or public.is_admin(auth.uid())
  );

drop policy if exists "Hosts insert own broadcasts" on public.broadcasts;
create policy "Hosts insert own broadcasts"
  on public.broadcasts for insert
  with check (auth.uid() = host_id and public.is_user_active(auth.uid()));

drop policy if exists "Public read comments" on public.comments;
create policy "Public read comments"
  on public.comments for select
  using (
    (
      is_removed = false
      and (auth.uid() is null or not public.has_block_between(auth.uid(), author_id))
    )
    or auth.uid() = author_id
    or public.is_admin(auth.uid())
  );

drop policy if exists "Authors insert own comments" on public.comments;
create policy "Authors insert own comments"
  on public.comments for insert
  with check (
    auth.uid() = author_id
    and public.is_user_active(auth.uid())
    and public.can_comment_on_target(video_id, post_id, auth.uid())
  );

drop policy if exists "Users create own follows" on public.follows;
create policy "Users create own follows"
  on public.follows for insert
  with check (
    auth.uid() = follower_id
    and follower_id <> creator_id
    and public.is_user_active(auth.uid())
    and not public.has_block_between(follower_id, creator_id)
  );

drop policy if exists "Participants send messages" on public.messages;
create policy "Participants send messages"
  on public.messages for insert
  with check (
    auth.uid() = sender_id
    and public.is_user_active(auth.uid())
    and public.is_conversation_participant(conversation_id)
    and not exists (
      select 1
      from public.conversation_participants cp
      where cp.conversation_id = messages.conversation_id
        and cp.user_id <> auth.uid()
        and public.has_block_between(auth.uid(), cp.user_id)
    )
  );

-- Enforce block check inside create_or_get_dm_conversation RPC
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

  if not public.is_user_active(v_me) then
    raise exception 'Your account is restricted from sending messages';
  end if;

  if p_other_user_id is null or p_other_user_id = v_me then
    raise exception 'Valid recipient user id required';
  end if;

  if public.has_block_between(v_me, p_other_user_id) then
    raise exception 'Cannot start a conversation because a block exists between these accounts';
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

-- Update search_videos_fts to exclude removed content & blocked authors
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
  is_mature boolean,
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
    v.is_mature,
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
    and v.is_removed = false
    and p.account_status = 'active'
    and (auth.uid() is null or not public.has_block_between(auth.uid(), v.author_id))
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

-- ----------------------------------------------------------------------------
-- 7. Reports, DMCA Takedown Notices, Support Tickets & Admin Audit Logs
-- ----------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid default gen_random_uuid() primary key,
  reporter_id uuid references public.profiles(id) on delete set null,
  target_type text not null check (target_type in ('video', 'short', 'post', 'comment', 'profile', 'broadcast')),
  target_id text not null,
  target_owner_id uuid references public.profiles(id) on delete set null,
  reason text not null check (
    reason in ('spam', 'harassment', 'hate', 'sexual_content', 'violence', 'copyright', 'self_harm', 'other')
  ),
  details text,
  status text not null default 'pending' check (
    status in ('pending', 'reviewing', 'resolved_removed', 'resolved_warned', 'dismissed')
  ),
  resolution_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_status_created on public.reports (status, created_at desc);
create index if not exists idx_reports_reporter_created on public.reports (reporter_id, created_at desc);
create index if not exists idx_reports_target on public.reports (target_type, target_id);

alter table public.reports enable row level security;

drop policy if exists "Reporters and admins read reports" on public.reports;
create policy "Reporters and admins read reports"
  on public.reports for select
  using (auth.uid() = reporter_id or public.is_admin(auth.uid()));

drop policy if exists "Authenticated users submit reports" on public.reports;
create policy "Authenticated users submit reports"
  on public.reports for insert
  with check (
    (auth.uid() = reporter_id and public.is_user_active(auth.uid()))
    or auth.role() = 'service_role'
  );

drop policy if exists "Admins update reports" on public.reports;
create policy "Admins update reports"
  on public.reports for update
  using (public.is_admin(auth.uid()) or auth.role() = 'service_role')
  with check (public.is_admin(auth.uid()) or auth.role() = 'service_role');

-- DMCA / Copyright Takedown Notices
create table if not exists public.dmca_notices (
  id uuid default gen_random_uuid() primary key,
  claimant_user_id uuid references public.profiles(id) on delete set null,
  claimant_name text not null,
  claimant_company text,
  claimant_email text not null,
  claimant_address text not null,
  target_type text not null check (target_type in ('video', 'short', 'post', 'broadcast', 'profile', 'other')),
  target_id text,
  target_url text not null,
  copyrighted_work_description text not null,
  original_work_url text,
  good_faith_belief boolean not null check (good_faith_belief = true),
  accuracy_statement boolean not null check (accuracy_statement = true),
  signature text not null,
  status text not null default 'pending' check (
    status in ('pending', 'takedown_executed', 'counter_notice_received', 'rejected', 'restored')
  ),
  counter_notice_text text,
  counter_claimant_name text,
  counter_submitted_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null,
  resolution_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_dmca_status_created on public.dmca_notices (status, created_at desc);

drop trigger if exists trg_dmca_notices_updated_at on public.dmca_notices;
create trigger trg_dmca_notices_updated_at
  before update on public.dmca_notices
  for each row execute function public.set_updated_at();

alter table public.dmca_notices enable row level security;

drop policy if exists "Claimants and admins read dmca notices" on public.dmca_notices;
create policy "Claimants and admins read dmca notices"
  on public.dmca_notices for select
  using (auth.uid() = claimant_user_id or public.is_admin(auth.uid()));

drop policy if exists "Anyone can submit dmca notices via server or auth" on public.dmca_notices;
create policy "Anyone can submit dmca notices via server or auth"
  on public.dmca_notices for insert
  with check (
    auth.role() = 'service_role'
    or (auth.uid() is not null and (claimant_user_id is null or claimant_user_id = auth.uid()))
  );

drop policy if exists "Admins manage dmca notices" on public.dmca_notices;
create policy "Admins manage dmca notices"
  on public.dmca_notices for update
  using (public.is_admin(auth.uid()) or auth.role() = 'service_role')
  with check (public.is_admin(auth.uid()) or auth.role() = 'service_role');

-- Contact & Support Tickets
create table if not exists public.support_tickets (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete set null,
  email text not null,
  category text not null default 'general',
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  created_at timestamptz not null default now()
);

create index if not exists idx_support_tickets_status_created on public.support_tickets (status, created_at desc);

alter table public.support_tickets enable row level security;

drop policy if exists "Users and admins read support tickets" on public.support_tickets;
create policy "Users and admins read support tickets"
  on public.support_tickets for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

drop policy if exists "Submit support ticket" on public.support_tickets;
create policy "Submit support ticket"
  on public.support_tickets for insert
  with check (
    auth.role() = 'service_role'
    or (auth.uid() is not null and (user_id is null or user_id = auth.uid()))
  );

-- Admin Audit Log (Server-Only Insert, Immutable)
create table if not exists public.admin_audit_logs (
  id uuid default gen_random_uuid() primary key,
  admin_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created on public.admin_audit_logs (created_at desc);

revoke insert, update, delete, truncate on public.admin_audit_logs from anon, authenticated;
grant select on public.admin_audit_logs to authenticated;
grant all on public.admin_audit_logs to service_role;

alter table public.admin_audit_logs enable row level security;

drop policy if exists "Admins read audit logs" on public.admin_audit_logs;
create policy "Admins read audit logs"
  on public.admin_audit_logs for select
  using (public.is_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 8. Database-Level Spam & Flood Rate Limiting Triggers
-- ----------------------------------------------------------------------------
create or replace function public.enforce_content_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  req_role text := coalesce(auth.role(), '');
  v_user_id uuid;
  v_recent_count integer := 0;
begin
  -- Bypass for server service_role maintenance/batch jobs
  if req_role = 'service_role' or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;

  if tg_table_name = 'videos' then
    v_user_id := new.author_id;
    select count(*) into v_recent_count
    from public.videos
    where author_id = v_user_id and created_at > now() - interval '10 minutes';
    if v_recent_count >= 5 then
      raise exception 'Rate limit exceeded: please wait before uploading another video';
    end if;

  elsif tg_table_name = 'posts' then
    v_user_id := new.author_id;
    select count(*) into v_recent_count
    from public.posts
    where author_id = v_user_id and created_at > now() - interval '10 minutes';
    if v_recent_count >= 5 then
      raise exception 'Rate limit exceeded: please wait before creating another post';
    end if;

  elsif tg_table_name = 'comments' then
    v_user_id := new.author_id;
    select count(*) into v_recent_count
    from public.comments
    where author_id = v_user_id and created_at > now() - interval '1 minute';
    if v_recent_count >= 10 then
      raise exception 'Rate limit exceeded: you are commenting too quickly, please slow down';
    end if;

  elsif tg_table_name = 'messages' then
    v_user_id := new.sender_id;
    select count(*) into v_recent_count
    from public.messages
    where sender_id = v_user_id and created_at > now() - interval '1 minute';
    if v_recent_count >= 20 then
      raise exception 'Rate limit exceeded: you are sending messages too quickly';
    end if;

  elsif tg_table_name = 'reports' and new.reporter_id is not null then
    v_user_id := new.reporter_id;
    select count(*) into v_recent_count
    from public.reports
    where reporter_id = v_user_id and created_at > now() - interval '1 hour';
    if v_recent_count >= 10 then
      raise exception 'Rate limit exceeded: too many reports submitted recently';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_rate_limit_videos on public.videos;
create trigger trg_rate_limit_videos
  before insert on public.videos
  for each row execute function public.enforce_content_rate_limit();

drop trigger if exists trg_rate_limit_posts on public.posts;
create trigger trg_rate_limit_posts
  before insert on public.posts
  for each row execute function public.enforce_content_rate_limit();

drop trigger if exists trg_rate_limit_comments on public.comments;
create trigger trg_rate_limit_comments
  before insert on public.comments
  for each row execute function public.enforce_content_rate_limit();

drop trigger if exists trg_rate_limit_messages on public.messages;
create trigger trg_rate_limit_messages
  before insert on public.messages
  for each row execute function public.enforce_content_rate_limit();

drop trigger if exists trg_rate_limit_reports on public.reports;
create trigger trg_rate_limit_reports
  before insert on public.reports
  for each row execute function public.enforce_content_rate_limit();

-- ============================================================================
-- Migration 0003: Monetization Tables, Profile Money Lock & Immutable Ledger
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extend Profiles with Monetization & Verification Columns
-- ----------------------------------------------------------------------------
alter table public.profiles add column if not exists hype_balance integer not null default 250;
alter table public.profiles add column if not exists payable_balance_cents integer not null default 0;
alter table public.profiles add column if not exists is_monetization_eligible boolean not null default false;
alter table public.profiles add column if not exists stripe_connect_account_id text;
alter table public.profiles add column if not exists total_hype_earned integer not null default 0;

-- Column-level privilege lockdown: authenticated users may ONLY update safe metadata columns
revoke update on public.profiles from anon, authenticated;
grant update (handle, display_name, avatar_url, banner_url, bio) on public.profiles to authenticated;

-- Defense-in-depth trigger: block any client-originated mutation of restricted fields
create or replace function public.protect_profile_sensitive_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  req_role text := coalesce(auth.role(), '');
begin
  -- Allow server service_role requests and direct DB admin maintenance sessions
  if req_role = 'service_role' or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if coalesce(new.verified, false) <> false
       or coalesce(new.hype_balance, 250) <> 250
       or coalesce(new.payable_balance_cents, 0) <> 0
       or coalesce(new.is_monetization_eligible, false) <> false
       or new.stripe_connect_account_id is not null
       or coalesce(new.total_hype_earned, 0) <> 0 then
      raise exception 'Restricted profile verification and financial columns cannot be set by client requests';
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.verified is distinct from old.verified
       or new.hype_balance is distinct from old.hype_balance
       or new.payable_balance_cents is distinct from old.payable_balance_cents
       or new.is_monetization_eligible is distinct from old.is_monetization_eligible
       or new.stripe_connect_account_id is distinct from old.stripe_connect_account_id
       or new.total_hype_earned is distinct from old.total_hype_earned then
      raise exception 'Protected financial and verification fields can only be modified by the server';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_sensitive_columns on public.profiles;
create trigger trg_protect_profile_sensitive_columns
  before insert or update on public.profiles
  for each row execute function public.protect_profile_sensitive_columns();

-- ----------------------------------------------------------------------------
-- 2. Hype Transactions (Server-Only, Append-Only Immutable Ledger)
-- ----------------------------------------------------------------------------
create table if not exists public.hype_transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  type text not null check (
    type in (
      'purchase',
      'gift_sent',
      'gift_received',
      'tip_sent',
      'tip_received',
      'pin_chat',
      'subscription',
      'payout',
      'grant',
      'refund'
    )
  ),
  amount integer not null, -- positive = credit, negative = debit
  related_user_id uuid references public.profiles(id) on delete set null,
  related_content_id text,
  stripe_payment_id text,
  description text,
  created_at timestamptz not null default now()
);

create index if not exists idx_hype_tx_user_id on public.hype_transactions (user_id);
create index if not exists idx_hype_tx_related_user_id on public.hype_transactions (related_user_id);
create index if not exists idx_hype_tx_created_at on public.hype_transactions (created_at desc);

-- Only server (service_role) may insert; nobody may update or delete ledger entries
revoke insert, update, delete, truncate on public.hype_transactions from anon, authenticated;
grant select on public.hype_transactions to authenticated;
grant all on public.hype_transactions to service_role;

create or replace function public.prevent_hype_transaction_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'hype_transactions is an append-only immutable ledger; updates and deletes are forbidden';
end;
$$;

drop trigger if exists trg_immutable_hype_transactions on public.hype_transactions;
create trigger trg_immutable_hype_transactions
  before update or delete on public.hype_transactions
  for each row execute function public.prevent_hype_transaction_mutation();

-- ----------------------------------------------------------------------------
-- 3. Live Gifts
-- ----------------------------------------------------------------------------
create table if not exists public.live_gifts (
  id uuid default gen_random_uuid() primary key,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  recipient_id uuid references public.profiles(id) on delete cascade not null,
  broadcast_id text,
  battle_id text,
  gift_type text not null,
  gift_name text not null,
  gift_icon text not null,
  hype_cost integer not null check (hype_cost > 0),
  creator_cut_cents integer not null check (creator_cut_cents >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_live_gifts_sender on public.live_gifts (sender_id);
create index if not exists idx_live_gifts_recipient on public.live_gifts (recipient_id);
create index if not exists idx_live_gifts_battle on public.live_gifts (battle_id);
create index if not exists idx_live_gifts_broadcast on public.live_gifts (broadcast_id);
create index if not exists idx_live_gifts_created_at on public.live_gifts (created_at desc);

-- ----------------------------------------------------------------------------
-- 4. Subscription Tiers & Active Subscriptions
-- ----------------------------------------------------------------------------
create table if not exists public.subscription_tiers (
  id uuid default gen_random_uuid() primary key,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  price_cents integer not null check (price_cents > 0),
  perks jsonb not null default '[]'::jsonb,
  badge_icon text not null default '👑',
  color_theme text not null default '#FF6A39',
  created_at timestamptz not null default now()
);

create index if not exists idx_sub_tiers_creator on public.subscription_tiers (creator_id);
create index if not exists idx_sub_tiers_created_at on public.subscription_tiers (created_at desc);

create table if not exists public.subscriptions (
  id uuid default gen_random_uuid() primary key,
  subscriber_id uuid references public.profiles(id) on delete cascade not null,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  tier_id uuid references public.subscription_tiers(id) on delete restrict not null,
  stripe_subscription_id text,
  status text not null default 'active' check (status in ('active', 'canceled', 'past_due')),
  gifted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  current_period_end timestamptz not null default (now() + interval '30 days')
);

create index if not exists idx_subs_subscriber on public.subscriptions (subscriber_id);
create index if not exists idx_subs_creator on public.subscriptions (creator_id);
create index if not exists idx_subs_tier_id on public.subscriptions (tier_id);
create index if not exists idx_subs_gifted_by on public.subscriptions (gifted_by);
create index if not exists idx_subs_created_at on public.subscriptions (created_at desc);

-- ----------------------------------------------------------------------------
-- 5. Tips (Super Thanks)
-- ----------------------------------------------------------------------------
create table if not exists public.tips (
  id uuid default gen_random_uuid() primary key,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  video_id text,
  post_id text,
  amount_cents integer not null check (amount_cents > 0),
  message text,
  stripe_payment_id text,
  pinned_until timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_tips_sender on public.tips (sender_id);
create index if not exists idx_tips_creator on public.tips (creator_id);
create index if not exists idx_tips_video on public.tips (video_id);
create index if not exists idx_tips_created_at on public.tips (created_at desc);

-- ----------------------------------------------------------------------------
-- 6. Pinned Paid Chats (Super Chat)
-- ----------------------------------------------------------------------------
create table if not exists public.pinned_chats (
  id uuid default gen_random_uuid() primary key,
  broadcast_id text not null,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  sender_name text not null,
  sender_avatar text,
  message text not null,
  hype_cost integer not null check (hype_cost > 0),
  tier_color text not null default 'blue',
  pin_duration_seconds integer not null check (pin_duration_seconds > 0),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists idx_pinned_chats_sender on public.pinned_chats (sender_id);
create index if not exists idx_pinned_chats_broadcast on public.pinned_chats (broadcast_id);
create index if not exists idx_pinned_chats_expires on public.pinned_chats (expires_at desc);
create index if not exists idx_pinned_chats_created_at on public.pinned_chats (created_at desc);

-- ----------------------------------------------------------------------------
-- 7. Creator Media Kits
-- ----------------------------------------------------------------------------
create table if not exists public.creator_media_kits (
  creator_id uuid references public.profiles(id) on delete cascade primary key,
  categories text[] not null default '{}',
  rate_card jsonb not null default '{"dedicated_video": 50000, "short_integration": 25000, "stream_shoutout": 15000, "pinned_comment": 8000}'::jsonb,
  bio text,
  total_reach integer not null default 15000,
  engagement_rate numeric not null default 4.8,
  is_open_to_brand_deals boolean not null default true,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_creator_media_kits_updated_at on public.creator_media_kits;
create trigger trg_creator_media_kits_updated_at
  before update on public.creator_media_kits
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. Brand Collaboration Requests
-- ----------------------------------------------------------------------------
create table if not exists public.brand_requests (
  id uuid default gen_random_uuid() primary key,
  brand_name text not null,
  brand_contact_email text not null,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  deal_type text not null default 'dedicated_video',
  budget_cents integer not null default 50000 check (budget_cents >= 0),
  message text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);

create index if not exists idx_brand_requests_creator on public.brand_requests (creator_id);
create index if not exists idx_brand_requests_created_at on public.brand_requests (created_at desc);

-- ----------------------------------------------------------------------------
-- 9. Creator Payouts (Server-Written History)
-- ----------------------------------------------------------------------------
create table if not exists public.payouts (
  id uuid default gen_random_uuid() primary key,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  amount_cents integer not null check (amount_cents > 0),
  stripe_transfer_id text,
  destination_email text,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_payouts_creator on public.payouts (creator_id);
create index if not exists idx_payouts_created_at on public.payouts (created_at desc);

revoke insert, update, delete, truncate on public.payouts from anon, authenticated;
grant select on public.payouts to authenticated;
grant all on public.payouts to service_role;

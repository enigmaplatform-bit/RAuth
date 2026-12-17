-- ============================================================================
-- Migration 0007: Server-Authoritative Monetization RPCs, Idempotency & Locks
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Stripe Event Idempotency Table (Server-Only)
-- ----------------------------------------------------------------------------
create table if not exists public.processed_stripe_events (
  event_id text primary key,
  event_type text not null,
  created_at timestamptz not null default now()
);

alter table public.processed_stripe_events enable row level security;

revoke all on public.processed_stripe_events from public, anon, authenticated;
grant all on public.processed_stripe_events to service_role;

drop policy if exists "Service role manages processed stripe events" on public.processed_stripe_events;
create policy "Service role manages processed stripe events"
  on public.processed_stripe_events for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- ----------------------------------------------------------------------------
-- 2. Harden Payouts & Unique Stripe Indexes
-- ----------------------------------------------------------------------------
alter table public.payouts add column if not exists fee_cents integer not null default 0;
alter table public.payouts add column if not exists net_amount_cents integer not null default 0;

create unique index if not exists idx_hype_tx_stripe_payment_uidx
  on public.hype_transactions (stripe_payment_id, user_id, type)
  where stripe_payment_id is not null;

create unique index if not exists idx_subscriptions_stripe_sub_uidx
  on public.subscriptions (stripe_subscription_id)
  where stripe_subscription_id is not null;

-- Lock down direct client inserts on monetary tables; server RPCs handle them
revoke insert, update, delete on public.live_gifts from anon, authenticated;
revoke insert, update, delete on public.tips from anon, authenticated;
revoke insert, update, delete on public.pinned_chats from anon, authenticated;

drop policy if exists "Authenticated send live gifts" on public.live_gifts;
drop policy if exists "Service role inserts live gifts" on public.live_gifts;
create policy "Service role inserts live gifts"
  on public.live_gifts for insert
  with check (auth.role() = 'service_role');

drop policy if exists "Insert own tip" on public.tips;
drop policy if exists "Service role inserts tips" on public.tips;
create policy "Service role inserts tips"
  on public.tips for insert
  with check (auth.role() = 'service_role');

drop policy if exists "Insert own pinned chat" on public.pinned_chats;
drop policy if exists "Service role inserts pinned chats" on public.pinned_chats;
create policy "Service role inserts pinned chats"
  on public.pinned_chats for insert
  with check (auth.role() = 'service_role');

-- ----------------------------------------------------------------------------
-- 3. Atomic & Idempotent Hype Pack Credit (Webhook Fulfillment)
-- ----------------------------------------------------------------------------
create or replace function public.rpc_credit_hype_pack(
  p_stripe_event_id text,
  p_stripe_payment_id text,
  p_user_id uuid,
  p_points integer,
  p_description text
)
returns table(already_processed boolean, new_balance integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event_inserted integer := 0;
  v_balance integer;
begin
  if coalesce(auth.role(), '') <> 'service_role' and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'Server service_role required';
  end if;

  if p_points <= 0 then
    raise exception 'Points must be positive';
  end if;

  insert into public.processed_stripe_events (event_id, event_type)
  values (p_stripe_event_id, 'checkout.session.completed:hype_pack')
  on conflict (event_id) do nothing;

  get diagnostics v_event_inserted = row_count;
  if v_event_inserted = 0 then
    select hype_balance into v_balance from public.profiles where id = p_user_id;
    return query select true, coalesce(v_balance, 0);
    return;
  end if;

  -- Lock profile row to prevent concurrent lost updates
  select hype_balance into v_balance
  from public.profiles
  where id = p_user_id
  for update;

  if not found then
    raise exception 'User profile not found';
  end if;

  -- Secondary idempotency guard by Stripe payment/session reference
  if p_stripe_payment_id is not null and exists (
    select 1 from public.hype_transactions
    where stripe_payment_id = p_stripe_payment_id
      and user_id = p_user_id
      and type = 'purchase'
  ) then
    return query select true, v_balance;
    return;
  end if;

  update public.profiles
  set hype_balance = hype_balance + p_points
  where id = p_user_id
  returning hype_balance into v_balance;

  insert into public.hype_transactions (
    user_id, type, amount, stripe_payment_id, description
  ) values (
    p_user_id, 'purchase', p_points, p_stripe_payment_id, p_description
  );

  return query select false, v_balance;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. Atomic Live Gift Transfer (FOR UPDATE Row Locking)
-- ----------------------------------------------------------------------------
create or replace function public.rpc_send_live_gift(
  p_sender_id uuid,
  p_recipient_id uuid,
  p_broadcast_id text,
  p_battle_id text,
  p_side text,
  p_gift_type text,
  p_gift_name text,
  p_gift_icon text,
  p_hype_cost integer,
  p_creator_cut_cents integer
)
returns table(
  gift_id uuid,
  sender_hype_balance integer,
  recipient_payable_cents integer,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender_balance integer;
  v_recipient_payable integer;
  v_gift_id uuid;
  v_created_at timestamptz;
  v_first_id uuid;
  v_second_id uuid;
  v_battle_points integer;
begin
  if coalesce(auth.role(), '') <> 'service_role' and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'Server service_role required';
  end if;

  if p_hype_cost <= 0 or p_creator_cut_cents < 0 then
    raise exception 'Invalid gift amount';
  end if;

  -- Deterministic lock order prevents deadlocks under concurrent gifting
  if p_sender_id = p_recipient_id then
    perform id from public.profiles where id = p_sender_id for update;
  else
    v_first_id := least(p_sender_id, p_recipient_id);
    v_second_id := greatest(p_sender_id, p_recipient_id);
    perform id from public.profiles where id = v_first_id for update;
    perform id from public.profiles where id = v_second_id for update;
  end if;

  select hype_balance into v_sender_balance
  from public.profiles
  where id = p_sender_id;

  if not found then
    raise exception 'Sender profile not found';
  end if;

  if v_sender_balance < p_hype_cost then
    raise exception 'INSUFFICIENT_HYPE_BALANCE';
  end if;

  perform id from public.profiles where id = p_recipient_id;
  if not found then
    raise exception 'Recipient profile not found';
  end if;

  update public.profiles
  set hype_balance = hype_balance - p_hype_cost
  where id = p_sender_id
  returning hype_balance into v_sender_balance;

  update public.profiles
  set payable_balance_cents = payable_balance_cents + p_creator_cut_cents,
      total_hype_earned = total_hype_earned + p_hype_cost
  where id = p_recipient_id
  returning payable_balance_cents into v_recipient_payable;

  insert into public.live_gifts (
    sender_id, recipient_id, broadcast_id, battle_id,
    gift_type, gift_name, gift_icon, hype_cost, creator_cut_cents
  ) values (
    p_sender_id, p_recipient_id, p_broadcast_id, p_battle_id,
    p_gift_type, p_gift_name, p_gift_icon, p_hype_cost, p_creator_cut_cents
  )
  returning id, public.live_gifts.created_at into v_gift_id, v_created_at;

  insert into public.hype_transactions (
    user_id, type, amount, related_user_id, related_content_id, description
  ) values (
    p_sender_id,
    'gift_sent',
    -p_hype_cost,
    p_recipient_id,
    coalesce(p_broadcast_id, p_battle_id),
    'Sent ' || p_gift_name || ' (' || p_hype_cost || ' HP)'
  );

  if p_recipient_id <> p_sender_id then
    insert into public.hype_transactions (
      user_id, type, amount, related_user_id, related_content_id, description
    ) values (
      p_recipient_id,
      'gift_received',
      p_hype_cost,
      p_sender_id,
      coalesce(p_broadcast_id, p_battle_id),
      'Received ' || p_gift_name || ' (+$' || to_char(p_creator_cut_cents::numeric / 100.0, 'FM999990.00') || ' share)'
    );
  end if;

  -- Update live battle score atomically if battle_id is a valid UUID
  if p_battle_id is not null and p_battle_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    v_battle_points := greatest(1, p_hype_cost / 2);
    if p_side = 'right' then
      update public.battles
      set score_right = score_right + v_battle_points
      where id = p_battle_id::uuid;
    else
      update public.battles
      set score_left = score_left + v_battle_points
      where id = p_battle_id::uuid;
    end if;
  end if;

  return query select v_gift_id, v_sender_balance, v_recipient_payable, v_created_at;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. Atomic Pinned Super Chat (FOR UPDATE Row Locking)
-- ----------------------------------------------------------------------------
create or replace function public.rpc_send_pinned_chat(
  p_sender_id uuid,
  p_recipient_id uuid,
  p_broadcast_id text,
  p_sender_name text,
  p_sender_avatar text,
  p_message text,
  p_hype_cost integer,
  p_tier_color text,
  p_duration_seconds integer,
  p_creator_cut_cents integer
)
returns table(
  pinned_chat_id uuid,
  sender_hype_balance integer,
  created_at timestamptz,
  expires_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender_balance integer;
  v_pin_id uuid;
  v_created_at timestamptz;
  v_expires_at timestamptz;
  v_first_id uuid;
  v_second_id uuid;
begin
  if coalesce(auth.role(), '') <> 'service_role' and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'Server service_role required';
  end if;

  if p_hype_cost <= 0 or p_duration_seconds <= 0 then
    raise exception 'Invalid pinned chat tier';
  end if;

  if p_recipient_id is not null and p_recipient_id <> p_sender_id then
    v_first_id := least(p_sender_id, p_recipient_id);
    v_second_id := greatest(p_sender_id, p_recipient_id);
    perform id from public.profiles where id = v_first_id for update;
    perform id from public.profiles where id = v_second_id for update;
  else
    perform id from public.profiles where id = p_sender_id for update;
  end if;

  select hype_balance into v_sender_balance
  from public.profiles
  where id = p_sender_id;

  if not found then
    raise exception 'Sender profile not found';
  end if;

  if v_sender_balance < p_hype_cost then
    raise exception 'INSUFFICIENT_HYPE_BALANCE';
  end if;

  update public.profiles
  set hype_balance = hype_balance - p_hype_cost
  where id = p_sender_id
  returning hype_balance into v_sender_balance;

  if p_recipient_id is not null then
    update public.profiles
    set payable_balance_cents = payable_balance_cents + p_creator_cut_cents,
        total_hype_earned = total_hype_earned + p_hype_cost
    where id = p_recipient_id;
  end if;

  v_expires_at := now() + make_interval(secs => p_duration_seconds);

  insert into public.pinned_chats (
    broadcast_id, sender_id, sender_name, sender_avatar,
    message, hype_cost, tier_color, pin_duration_seconds, expires_at
  ) values (
    p_broadcast_id, p_sender_id, p_sender_name, p_sender_avatar,
    p_message, p_hype_cost, p_tier_color, p_duration_seconds, v_expires_at
  )
  returning id, public.pinned_chats.created_at, public.pinned_chats.expires_at
  into v_pin_id, v_created_at, v_expires_at;

  insert into public.hype_transactions (
    user_id, type, amount, related_user_id, related_content_id, description
  ) values (
    p_sender_id,
    'pin_chat',
    -p_hype_cost,
    p_recipient_id,
    p_broadcast_id,
    'Pinned Super Chat (' || (p_duration_seconds / 60)::text || 'm)'
  );

  return query select v_pin_id, v_sender_balance, v_created_at, v_expires_at;
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. Atomic Super Thanks Tip (Supports Hype Balance OR Idempotent Stripe Event)
-- ----------------------------------------------------------------------------
create or replace function public.rpc_send_tip(
  p_sender_id uuid,
  p_creator_id uuid,
  p_video_id text,
  p_post_id text,
  p_amount_cents integer,
  p_creator_cut_cents integer,
  p_message text,
  p_stripe_event_id text,
  p_stripe_payment_id text,
  p_use_hype_balance boolean,
  p_hype_cost integer
)
returns table(
  tip_id uuid,
  already_processed boolean,
  sender_hype_balance integer,
  creator_payable_cents integer,
  created_at timestamptz,
  pinned_until timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event_inserted integer := 0;
  v_sender_balance integer := 0;
  v_creator_payable integer := 0;
  v_tip_id uuid;
  v_created_at timestamptz;
  v_pinned_until timestamptz;
  v_first_id uuid;
  v_second_id uuid;
begin
  if coalesce(auth.role(), '') <> 'service_role' and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'Server service_role required';
  end if;

  if p_amount_cents <= 0 or p_creator_cut_cents < 0 then
    raise exception 'Invalid tip amount';
  end if;

  if p_stripe_event_id is not null then
    insert into public.processed_stripe_events (event_id, event_type)
    values (p_stripe_event_id, 'checkout.session.completed:tip')
    on conflict (event_id) do nothing;

    get diagnostics v_event_inserted = row_count;
    if v_event_inserted = 0 then
      select hype_balance into v_sender_balance from public.profiles where id = p_sender_id;
      select payable_balance_cents into v_creator_payable from public.profiles where id = p_creator_id;
      return query select null::uuid, true, coalesce(v_sender_balance, 0), coalesce(v_creator_payable, 0), now(), now();
      return;
    end if;
  end if;

  if p_sender_id = p_creator_id then
    perform id from public.profiles where id = p_sender_id for update;
  else
    v_first_id := least(p_sender_id, p_creator_id);
    v_second_id := greatest(p_sender_id, p_creator_id);
    perform id from public.profiles where id = v_first_id for update;
    perform id from public.profiles where id = v_second_id for update;
  end if;

  select hype_balance into v_sender_balance
  from public.profiles
  where id = p_sender_id;

  if not found then
    raise exception 'Sender profile not found';
  end if;

  if p_use_hype_balance then
    if p_hype_cost <= 0 or v_sender_balance < p_hype_cost then
      raise exception 'INSUFFICIENT_HYPE_BALANCE';
    end if;

    update public.profiles
    set hype_balance = hype_balance - p_hype_cost
    where id = p_sender_id
    returning hype_balance into v_sender_balance;
  end if;

  update public.profiles
  set payable_balance_cents = payable_balance_cents + p_creator_cut_cents,
      total_hype_earned = total_hype_earned + case when p_use_hype_balance then p_hype_cost else p_amount_cents end
  where id = p_creator_id
  returning payable_balance_cents into v_creator_payable;

  if not found then
    raise exception 'Creator profile not found';
  end if;

  v_pinned_until := now() + interval '24 hours';

  insert into public.tips (
    sender_id, creator_id, video_id, post_id, amount_cents, message, stripe_payment_id, pinned_until
  ) values (
    p_sender_id, p_creator_id, p_video_id, p_post_id, p_amount_cents, p_message, p_stripe_payment_id, v_pinned_until
  )
  returning id, public.tips.created_at into v_tip_id, v_created_at;

  insert into public.hype_transactions (
    user_id, type, amount, related_user_id, related_content_id, stripe_payment_id, description
  ) values (
    p_sender_id,
    'tip_sent',
    case when p_use_hype_balance then -p_hype_cost else -p_amount_cents end,
    p_creator_id,
    coalesce(p_video_id, p_post_id),
    p_stripe_payment_id,
    'Sent Super Thanks ($' || to_char(p_amount_cents::numeric / 100.0, 'FM999990.00') || ')'
  );

  if p_creator_id <> p_sender_id then
    insert into public.hype_transactions (
      user_id, type, amount, related_user_id, related_content_id, stripe_payment_id, description
    ) values (
      p_creator_id,
      'tip_received',
      p_creator_cut_cents,
      p_sender_id,
      coalesce(p_video_id, p_post_id),
      p_stripe_payment_id,
      'Received Super Thanks (+$' || to_char(p_creator_cut_cents::numeric / 100.0, 'FM999990.00') || ' creator share)'
    );
  end if;

  return query select v_tip_id, false, v_sender_balance, v_creator_payable, v_created_at, v_pinned_until;
end;
$$;

-- ----------------------------------------------------------------------------
-- 7. Atomic & Idempotent Subscription Webhook Handler
-- ----------------------------------------------------------------------------
create or replace function public.rpc_process_subscription_event(
  p_stripe_event_id text,
  p_stripe_invoice_id text,
  p_subscriber_id uuid,
  p_creator_id uuid,
  p_tier_id uuid,
  p_stripe_subscription_id text,
  p_status text,
  p_current_period_end timestamptz,
  p_credit_creator boolean,
  p_creator_cut_cents integer,
  p_description text,
  p_gifted_by uuid default null
)
returns table(subscription_id uuid, already_processed boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event_inserted integer := 0;
  v_sub_id uuid;
begin
  if coalesce(auth.role(), '') <> 'service_role' and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'Server service_role required';
  end if;

  insert into public.processed_stripe_events (event_id, event_type)
  values (p_stripe_event_id, 'stripe_subscription_event:' || p_status)
  on conflict (event_id) do nothing;

  get diagnostics v_event_inserted = row_count;
  if v_event_inserted = 0 then
    select id into v_sub_id from public.subscriptions where stripe_subscription_id = p_stripe_subscription_id limit 1;
    return query select v_sub_id, true;
    return;
  end if;

  -- Upsert subscription record keyed by stripe_subscription_id
  if p_stripe_subscription_id is not null then
    insert into public.subscriptions (
      subscriber_id, creator_id, tier_id, stripe_subscription_id, status, gifted_by, current_period_end
    ) values (
      p_subscriber_id, p_creator_id, p_tier_id, p_stripe_subscription_id, p_status, p_gifted_by, p_current_period_end
    )
    on conflict (stripe_subscription_id) where stripe_subscription_id is not null do update
      set status = excluded.status,
          current_period_end = excluded.current_period_end,
          tier_id = excluded.tier_id
    returning id into v_sub_id;
  end if;

  if p_credit_creator and p_creator_cut_cents > 0 and p_creator_id is not null then
    perform id from public.profiles where id = p_creator_id for update;

    update public.profiles
    set payable_balance_cents = payable_balance_cents + p_creator_cut_cents
    where id = p_creator_id;

    insert into public.hype_transactions (
      user_id, type, amount, related_user_id, related_content_id, stripe_payment_id, description
    ) values (
      p_creator_id,
      'subscription',
      p_creator_cut_cents,
      p_subscriber_id,
      v_sub_id::text,
      coalesce(p_stripe_invoice_id, p_stripe_subscription_id),
      coalesce(p_description, 'Creator Subscription Revenue (+$' || to_char(p_creator_cut_cents::numeric / 100.0, 'FM999990.00') || ')')
    )
    on conflict (stripe_payment_id, user_id, type) where stripe_payment_id is not null do nothing;
  end if;

  return query select v_sub_id, false;
end;
$$;

-- ----------------------------------------------------------------------------
-- 8. Atomic Creator Payout Reservation & Finalization (FOR UPDATE)
-- ----------------------------------------------------------------------------
create or replace function public.rpc_reserve_creator_payout(
  p_creator_id uuid,
  p_amount_cents integer,
  p_fee_cents integer,
  p_net_cents integer,
  p_destination text
)
returns table(payout_id uuid, stripe_connect_account_id text, remaining_payable_cents integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payable integer;
  v_connect_id text;
  v_payout_id uuid;
begin
  if coalesce(auth.role(), '') <> 'service_role' and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'Server service_role required';
  end if;

  if p_amount_cents < 5000 then
    raise exception 'MINIMUM_PAYOUT_NOT_MET';
  end if;

  if p_net_cents <= 0 or p_fee_cents < 0 or (p_fee_cents + p_net_cents) <> p_amount_cents then
    raise exception 'Invalid payout breakdown';
  end if;

  select p.payable_balance_cents, p.stripe_connect_account_id
  into v_payable, v_connect_id
  from public.profiles p
  where p.id = p_creator_id
  for update;

  if not found then
    raise exception 'Creator profile not found';
  end if;

  if coalesce(v_connect_id, '') = '' then
    raise exception 'STRIPE_CONNECT_NOT_ONBOARDED';
  end if;

  if v_payable < p_amount_cents then
    raise exception 'INSUFFICIENT_PAYABLE_BALANCE';
  end if;

  update public.profiles
  set payable_balance_cents = payable_balance_cents - p_amount_cents
  where id = p_creator_id
  returning payable_balance_cents into v_payable;

  insert into public.payouts (
    creator_id, amount_cents, fee_cents, net_amount_cents, destination_email, status
  ) values (
    p_creator_id, p_amount_cents, p_fee_cents, p_net_cents, p_destination, 'pending'
  )
  returning id into v_payout_id;

  return query select v_payout_id, v_connect_id, v_payable;
end;
$$;

create or replace function public.rpc_finalize_creator_payout(
  p_payout_id uuid,
  p_status text,
  p_stripe_transfer_id text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_creator_id uuid;
  v_amount_cents integer;
  v_current_status text;
  v_dest text;
begin
  if coalesce(auth.role(), '') <> 'service_role' and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'Server service_role required';
  end if;

  if p_status not in ('paid', 'failed') then
    raise exception 'Invalid payout finalization status';
  end if;

  select creator_id, amount_cents, status, destination_email
  into v_creator_id, v_amount_cents, v_current_status, v_dest
  from public.payouts
  where id = p_payout_id
  for update;

  if not found or v_current_status <> 'pending' then
    return;
  end if;

  update public.payouts
  set status = p_status,
      stripe_transfer_id = p_stripe_transfer_id
  where id = p_payout_id;

  if p_status = 'paid' then
    insert into public.hype_transactions (
      user_id, type, amount, related_content_id, stripe_payment_id, description
    ) values (
      v_creator_id,
      'payout',
      -v_amount_cents,
      p_payout_id::text,
      p_stripe_transfer_id,
      'Creator Payout transfer: $' || to_char(v_amount_cents::numeric / 100.0, 'FM999990.00') || ' to ' || coalesce(v_dest, 'Stripe Express')
    );
  else
    -- Atomic refund if Stripe transfer failed
    perform id from public.profiles where id = v_creator_id for update;
    update public.profiles
    set payable_balance_cents = payable_balance_cents + v_amount_cents
    where id = v_creator_id;

    insert into public.hype_transactions (
      user_id, type, amount, related_content_id, description
    ) values (
      v_creator_id,
      'refund',
      v_amount_cents,
      p_payout_id::text,
      'Payout transfer failed; balance restored ($' || to_char(v_amount_cents::numeric / 100.0, 'FM999990.00') || ')'
    );
  end if;
end;
$$;

-- Restrict execution of all financial RPCs strictly to service_role
revoke all on function public.rpc_credit_hype_pack(text, text, uuid, integer, text) from public, anon, authenticated;
revoke all on function public.rpc_send_live_gift(uuid, uuid, text, text, text, text, text, text, integer, integer) from public, anon, authenticated;
revoke all on function public.rpc_send_pinned_chat(uuid, uuid, text, text, text, text, integer, text, integer, integer) from public, anon, authenticated;
revoke all on function public.rpc_send_tip(uuid, uuid, text, text, integer, integer, text, text, text, boolean, integer) from public, anon, authenticated;
revoke all on function public.rpc_process_subscription_event(text, text, uuid, uuid, uuid, text, text, timestamptz, boolean, integer, text, uuid) from public, anon, authenticated;
revoke all on function public.rpc_reserve_creator_payout(uuid, integer, integer, integer, text) from public, anon, authenticated;
revoke all on function public.rpc_finalize_creator_payout(uuid, text, text) from public, anon, authenticated;

grant execute on function public.rpc_credit_hype_pack(text, text, uuid, integer, text) to service_role;
grant execute on function public.rpc_send_live_gift(uuid, uuid, text, text, text, text, text, text, integer, integer) to service_role;
grant execute on function public.rpc_send_pinned_chat(uuid, uuid, text, text, text, text, integer, text, integer, integer) to service_role;
grant execute on function public.rpc_send_tip(uuid, uuid, text, text, integer, integer, text, text, text, boolean, integer) to service_role;
grant execute on function public.rpc_process_subscription_event(text, text, uuid, uuid, uuid, text, text, timestamptz, boolean, integer, text, uuid) to service_role;
grant execute on function public.rpc_reserve_creator_payout(uuid, integer, integer, integer, text) to service_role;
grant execute on function public.rpc_finalize_creator_payout(uuid, text, text) to service_role;

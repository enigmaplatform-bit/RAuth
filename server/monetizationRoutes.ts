import express, { Request, Response } from 'express';
import Stripe from 'stripe';
import { SupabaseClient } from '@supabase/supabase-js';
import {
  MONETIZATION_CONFIG,
  SERVER_HYPE_PACKS,
  SERVER_GIFT_TIERS,
  SERVER_SUPER_CHAT_TIERS,
  SERVER_DEFAULT_SUB_TIERS,
  calculateCreatorShareCentsFromGrossCents,
  calculateCreatorShareCentsFromHype,
  calculatePayoutFeeCents
} from './monetizationConfig';
import { getSupabaseAdmin, requireAuthUser, UUID_REGEX } from './supabaseAdmin';

let stripeInstance: Stripe | null = null;
function getStripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  if (!stripeInstance) {
    stripeInstance = new Stripe(key);
  }
  return stripeInstance;
}

function getServerInfra(res: Response): { stripe: Stripe; supabaseAdmin: SupabaseClient } | null {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({
      error: 'Server Supabase admin client is not configured. Set SUPABASE_SERVICE_ROLE_KEY and VITE_SUPABASE_URL.'
    });
    return null;
  }
  const stripe = getStripeClient();
  if (!stripe) {
    res.status(503).json({
      error: 'Stripe is not configured on the server. Set STRIPE_SECRET_KEY in environment secrets.'
    });
    return null;
  }
  return { stripe, supabaseAdmin };
}

function resolveAppUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl) && !envUrl.includes('MY_APP_URL')) {
    return envUrl.replace(/\/+$/, '');
  }
  const origin = req.headers.origin;
  if (typeof origin === 'string' && /^https?:\/\//i.test(origin)) {
    return origin.replace(/\/+$/, '');
  }
  const host = req.get('host');
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  if (host) {
    return `${proto.split(',')[0].trim()}://${host}`;
  }
  return 'http://localhost:3000';
}

function sanitizeReturnPath(raw?: unknown, fallback = '/'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback;
  return trimmed;
}

function appendQueryParams(baseUrl: string, pathAndQuery: string, params: Record<string, string>): string {
  const url = new URL(pathAndQuery, `${baseUrl}/`);
  for (const [key, val] of Object.entries(params)) {
    url.searchParams.set(key, val);
  }
  return url.toString();
}

function mapStripeSubscriptionStatus(status?: string): 'active' | 'canceled' | 'past_due' {
  switch (status) {
    case 'active':
    case 'trialing':
      return 'active';
    case 'past_due':
    case 'unpaid':
    case 'incomplete':
      return 'past_due';
    case 'canceled':
    case 'incomplete_expired':
    case 'paused':
    default:
      return 'canceled';
  }
}

function extractSubscriptionIdFromInvoice(invoice: Stripe.Invoice): string | null {
  const parentSub = invoice.parent?.subscription_details?.subscription;
  if (typeof parentSub === 'string') return parentSub;
  if (parentSub && typeof parentSub === 'object' && 'id' in parentSub) return parentSub.id;
  const legacySub = (invoice as any).subscription;
  if (typeof legacySub === 'string') return legacySub;
  if (legacySub && typeof legacySub === 'object' && 'id' in legacySub) return legacySub.id;
  return null;
}

function extractCurrentPeriodEndIso(sub: Stripe.Subscription): string {
  const itemPeriodEnd = sub.items?.data?.[0]?.current_period_end;
  const legacyPeriodEnd = (sub as any).current_period_end;
  const epochSeconds = itemPeriodEnd || legacyPeriodEnd || Math.floor(Date.now() / 1000) + 30 * 86400;
  return new Date(epochSeconds * 1000).toISOString();
}

// ============================================================================
// Stripe Webhook Handler (MUST use raw body BEFORE express.json())
// ============================================================================
export async function handleStripeWebhook(req: Request, res: Response) {
  const infra = getServerInfra(res);
  if (!infra) return;
  const { stripe, supabaseAdmin } = infra;

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    res.status(503).json({ error: 'STRIPE_WEBHOOK_SECRET is not configured.' });
    return;
  }

  const signature = req.headers['stripe-signature'];
  if (!signature || typeof signature !== 'string') {
    res.status(400).json({ error: 'Missing stripe-signature header.' });
    return;
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.body as Buffer, signature, webhookSecret);
  } catch (err: any) {
    console.error('Stripe webhook signature verification failed:', err?.message);
    res.status(400).json({ error: `Webhook signature verification failed: ${err?.message || 'invalid signature'}` });
    return;
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const meta = session.metadata || {};
        const kind = meta.kind;

        // Only fulfill paid sessions (or subscriptions whose invoice is handled)
        if (session.payment_status !== 'paid' && session.payment_status !== 'no_payment_required') {
          break;
        }

        if (kind === 'hype_pack') {
          const userId = meta.userId;
          const packId = meta.packId;
          const pack = packId ? SERVER_HYPE_PACKS[packId] : undefined;

          if (!userId || !UUID_REGEX.test(userId) || !pack) {
            console.warn('Invalid hype_pack metadata in webhook:', meta);
            break;
          }

          const paymentRef =
            typeof session.payment_intent === 'string'
              ? session.payment_intent
              : session.id;

          const { error } = await supabaseAdmin.rpc('rpc_credit_hype_pack', {
            p_stripe_event_id: event.id,
            p_stripe_payment_id: paymentRef,
            p_user_id: userId,
            p_points: pack.points,
            p_description: `Purchased ${pack.points.toLocaleString()} Hype Points ($${(pack.priceCents / 100).toFixed(2)})`
          });

          if (error) {
            throw error;
          }
        } else if (kind === 'super_thanks_tip') {
          const senderId = meta.senderId;
          const creatorId = meta.creatorId;
          const amountCents = session.amount_total || parseInt(meta.amountCents || '0', 10);

          if (!senderId || !creatorId || !UUID_REGEX.test(senderId) || !UUID_REGEX.test(creatorId) || amountCents <= 0) {
            console.warn('Invalid super_thanks_tip metadata in webhook:', meta);
            break;
          }

          const creatorCutCents = calculateCreatorShareCentsFromGrossCents(amountCents);
          const paymentRef =
            typeof session.payment_intent === 'string'
              ? session.payment_intent
              : session.id;

          const { error } = await supabaseAdmin.rpc('rpc_send_tip', {
            p_sender_id: senderId,
            p_creator_id: creatorId,
            p_video_id: meta.videoId || null,
            p_post_id: meta.postId || null,
            p_amount_cents: amountCents,
            p_creator_cut_cents: creatorCutCents,
            p_message: meta.message || 'Super Thanks tip!',
            p_stripe_event_id: event.id,
            p_stripe_payment_id: paymentRef,
            p_use_hype_balance: false,
            p_hype_cost: 0
          });

          if (error) {
            throw error;
          }
        } else if (kind === 'creator_subscription') {
          const subscriberId = meta.subscriberId;
          const creatorId = meta.creatorId;
          const tierId = meta.tierId;
          const stripeSubId =
            typeof session.subscription === 'string'
              ? session.subscription
              : session.subscription?.id || null;

          if (!subscriberId || !creatorId || !tierId || !stripeSubId || !UUID_REGEX.test(tierId)) {
            console.warn('Invalid creator_subscription metadata in webhook:', meta);
            break;
          }

          const stripeSub = await stripe.subscriptions.retrieve(stripeSubId);
          const periodEndIso = extractCurrentPeriodEndIso(stripeSub);
          const invoiceId =
            typeof session.invoice === 'string'
              ? session.invoice
              : (session.invoice as any)?.id || null;
          const amountCents = session.amount_total || 0;
          const creatorCutCents = calculateCreatorShareCentsFromGrossCents(amountCents);

          const { error } = await supabaseAdmin.rpc('rpc_process_subscription_event', {
            p_stripe_event_id: event.id,
            p_stripe_invoice_id: invoiceId,
            p_subscriber_id: subscriberId,
            p_creator_id: creatorId,
            p_tier_id: tierId,
            p_stripe_subscription_id: stripeSubId,
            p_status: mapStripeSubscriptionStatus(stripeSub.status),
            p_current_period_end: periodEndIso,
            p_credit_creator: amountCents > 0,
            p_creator_cut_cents: creatorCutCents,
            p_description: `Rauth Sub Initial Payment (+$${(creatorCutCents / 100).toFixed(2)} creator share)`,
            p_gifted_by: meta.isGift === 'true' ? subscriberId : null
          });

          if (error) {
            throw error;
          }
        }
        break;
      }

      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice;
        const stripeSubId = extractSubscriptionIdFromInvoice(invoice);
        if (!stripeSubId) break;

        const stripeSub = await stripe.subscriptions.retrieve(stripeSubId);
        const meta = stripeSub.metadata || {};
        if (meta.kind !== 'creator_subscription') break;

        const { subscriberId, creatorId, tierId } = meta;
        if (!subscriberId || !creatorId || !tierId || !UUID_REGEX.test(tierId)) break;

        const amountPaid = invoice.amount_paid || 0;
        const creatorCutCents = calculateCreatorShareCentsFromGrossCents(amountPaid);
        const periodEndIso = extractCurrentPeriodEndIso(stripeSub);

        const { error } = await supabaseAdmin.rpc('rpc_process_subscription_event', {
          p_stripe_event_id: event.id,
          p_stripe_invoice_id: invoice.id,
          p_subscriber_id: subscriberId,
          p_creator_id: creatorId,
          p_tier_id: tierId,
          p_stripe_subscription_id: stripeSubId,
          p_status: mapStripeSubscriptionStatus(stripeSub.status),
          p_current_period_end: periodEndIso,
          p_credit_creator: amountPaid > 0,
          p_creator_cut_cents: creatorCutCents,
          p_description: `Rauth Sub Renewal (+$${(creatorCutCents / 100).toFixed(2)} creator share)`,
          p_gifted_by: meta.isGift === 'true' ? subscriberId : null
        });

        if (error) throw error;
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const stripeSubId = extractSubscriptionIdFromInvoice(invoice);
        if (!stripeSubId) break;

        const stripeSub = await stripe.subscriptions.retrieve(stripeSubId);
        const meta = stripeSub.metadata || {};
        if (meta.kind !== 'creator_subscription') break;

        const { subscriberId, creatorId, tierId } = meta;
        if (!subscriberId || !creatorId || !tierId || !UUID_REGEX.test(tierId)) break;

        const { error } = await supabaseAdmin.rpc('rpc_process_subscription_event', {
          p_stripe_event_id: event.id,
          p_stripe_invoice_id: invoice.id,
          p_subscriber_id: subscriberId,
          p_creator_id: creatorId,
          p_tier_id: tierId,
          p_stripe_subscription_id: stripeSubId,
          p_status: 'past_due',
          p_current_period_end: extractCurrentPeriodEndIso(stripeSub),
          p_credit_creator: false,
          p_creator_cut_cents: 0,
          p_description: 'Subscription invoice payment failed',
          p_gifted_by: null
        });

        if (error) throw error;
        break;
      }

      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const stripeSub = event.data.object as Stripe.Subscription;
        const meta = stripeSub.metadata || {};
        if (meta.kind !== 'creator_subscription') break;

        const { subscriberId, creatorId, tierId } = meta;
        if (!subscriberId || !creatorId || !tierId || !UUID_REGEX.test(tierId)) break;

        const nextStatus =
          event.type === 'customer.subscription.deleted'
            ? 'canceled'
            : mapStripeSubscriptionStatus(stripeSub.status);

        const { error } = await supabaseAdmin.rpc('rpc_process_subscription_event', {
          p_stripe_event_id: event.id,
          p_stripe_invoice_id: null,
          p_subscriber_id: subscriberId,
          p_creator_id: creatorId,
          p_tier_id: tierId,
          p_stripe_subscription_id: stripeSub.id,
          p_status: nextStatus,
          p_current_period_end: extractCurrentPeriodEndIso(stripeSub),
          p_credit_creator: false,
          p_creator_cut_cents: 0,
          p_description: `Subscription status updated to ${nextStatus}`,
          p_gifted_by: null
        });

        if (error) throw error;
        break;
      }

      default:
        break;
    }

    res.json({ received: true });
  } catch (err: any) {
    console.error('Stripe webhook processing error:', err);
    res.status(500).json({ error: err?.message || 'Webhook processing failed' });
  }
}

// ============================================================================
// Authenticated Monetization API Router (mounted after express.json())
// ============================================================================
export function createMonetizationRouter() {
  const router = express.Router();

  // 1. POST /api/payments/create-checkout-session (Hype Points Pack)
  router.post('/payments/create-checkout-session', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;
    const infra = getServerInfra(res);
    if (!infra) return;

    try {
      const { packId, returnPath } = req.body || {};
      const pack = typeof packId === 'string' ? SERVER_HYPE_PACKS[packId] : undefined;
      if (!pack) {
        res.status(400).json({ error: 'Invalid Hype Points pack selected.' });
        return;
      }

      const appUrl = resolveAppUrl(req);
      const safePath = sanitizeReturnPath(returnPath, '/');

      const session = await infra.stripe.checkout.sessions.create({
        mode: 'payment',
        payment_method_types: ['card'],
        customer_email: auth.user.email || undefined,
        client_reference_id: auth.user.id,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: MONETIZATION_CONFIG.currency,
              unit_amount: pack.priceCents,
              product_data: {
                name: pack.name,
                description: `Rauth wallet top-up (${pack.points.toLocaleString()} HP)`
              }
            }
          }
        ],
        metadata: {
          kind: 'hype_pack',
          packId: pack.id,
          points: String(pack.points),
          userId: auth.user.id
        },
        success_url: appendQueryParams(appUrl, safePath, {
          payment: 'success',
          kind: 'hype_pack',
          points: String(pack.points)
        }),
        cancel_url: appendQueryParams(appUrl, safePath, {
          payment: 'canceled',
          kind: 'hype_pack'
        })
      });

      res.json({ url: session.url, sessionId: session.id });
    } catch (err: any) {
      console.error('Create checkout session error:', err);
      res.status(500).json({ error: err?.message || 'Unable to start Stripe Checkout session.' });
    }
  });

  // 2. POST /api/gifts/send (Atomic Balance Debit + Creator Credit)
  router.post('/gifts/send', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;

    try {
      const { giftId, count, recipientId, broadcastId, battleId, side } = req.body || {};
      const gift = typeof giftId === 'string' ? SERVER_GIFT_TIERS[giftId] : undefined;
      if (!gift) {
        res.status(400).json({ error: 'Unknown gift item.' });
        return;
      }

      const quantity = Number.isInteger(count) ? count : parseInt(String(count || '1'), 10);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > MONETIZATION_CONFIG.maxGiftQuantity) {
        res.status(400).json({
          error: `Gift quantity must be an integer between 1 and ${MONETIZATION_CONFIG.maxGiftQuantity}.`
        });
        return;
      }

      let resolvedRecipientId = typeof recipientId === 'string' ? recipientId.trim() : '';

      if (!UUID_REGEX.test(resolvedRecipientId) && typeof broadcastId === 'string' && UUID_REGEX.test(broadcastId)) {
        const { data: broadcast } = await auth.supabaseAdmin
          .from('broadcasts')
          .select('host_id')
          .eq('id', broadcastId)
          .maybeSingle();
        if (broadcast?.host_id) resolvedRecipientId = broadcast.host_id;
      }

      if (!UUID_REGEX.test(resolvedRecipientId) && typeof battleId === 'string' && UUID_REGEX.test(battleId)) {
        const { data: battle } = await auth.supabaseAdmin
          .from('battles')
          .select('creator_left_id, creator_right_id')
          .eq('id', battleId)
          .maybeSingle();
        if (battle) {
          resolvedRecipientId = side === 'right' ? battle.creator_right_id : battle.creator_left_id;
        }
      }

      if (!UUID_REGEX.test(resolvedRecipientId)) {
        res.status(400).json({ error: 'Valid recipient creator ID is required.' });
        return;
      }

      const totalHypeCost = gift.hypeCost * quantity;
      const creatorCutCents = calculateCreatorShareCentsFromHype(totalHypeCost);

      const { data, error } = await auth.supabaseAdmin.rpc('rpc_send_live_gift', {
        p_sender_id: auth.user.id,
        p_recipient_id: resolvedRecipientId,
        p_broadcast_id: typeof broadcastId === 'string' ? broadcastId : null,
        p_battle_id: typeof battleId === 'string' ? battleId : null,
        p_side: side === 'right' ? 'right' : 'left',
        p_gift_type: gift.id,
        p_gift_name: `${quantity}x ${gift.name}`,
        p_gift_icon: gift.icon,
        p_hype_cost: totalHypeCost,
        p_creator_cut_cents: creatorCutCents
      });

      if (error) {
        if (error.message?.includes('INSUFFICIENT_HYPE_BALANCE')) {
          res.status(400).json({ error: `Insufficient Hype Points for ${quantity}x ${gift.name} (${totalHypeCost} HP).` });
          return;
        }
        throw error;
      }

      const row = Array.isArray(data) ? data[0] : data;
      let battleScores: { scoreLeft: number; scoreRight: number } | undefined;
      if (typeof battleId === 'string' && UUID_REGEX.test(battleId)) {
        const { data: battleRow } = await auth.supabaseAdmin
          .from('battles')
          .select('score_left, score_right')
          .eq('id', battleId)
          .maybeSingle();
        if (battleRow) {
          battleScores = {
            scoreLeft: Number((battleRow as any).score_left || 0),
            scoreRight: Number((battleRow as any).score_right || 0)
          };
        }
      }

      res.json({
        success: true,
        giftId: row?.gift_id,
        senderHypeBalance: row?.sender_hype_balance,
        recipientPayableCents: row?.recipient_payable_cents,
        createdAt: row?.created_at,
        totalHypeCost,
        creatorCutCents,
        battleScores
      });
    } catch (err: any) {
      console.error('Send live gift error:', err);
      res.status(500).json({ error: err?.message || 'Failed to process live gift.' });
    }
  });

  // 3. POST /api/pinned-chat/send (Atomic Super Chat Pin)
  router.post('/pinned-chat/send', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;

    try {
      const { broadcastId, message, hypeCost, recipientId } = req.body || {};
      const cleanMessage = typeof message === 'string' ? message.trim().slice(0, 180) : '';
      if (!broadcastId || typeof broadcastId !== 'string') {
        res.status(400).json({ error: 'broadcastId is required.' });
        return;
      }
      if (!cleanMessage) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }

      const tier = SERVER_SUPER_CHAT_TIERS[Number(hypeCost)];
      if (!tier) {
        res.status(400).json({ error: 'Invalid Super Chat tier.' });
        return;
      }

      let resolvedRecipientId: string | null =
        typeof recipientId === 'string' && UUID_REGEX.test(recipientId) ? recipientId : null;

      if (!resolvedRecipientId && UUID_REGEX.test(broadcastId)) {
        const { data: broadcast } = await auth.supabaseAdmin
          .from('broadcasts')
          .select('host_id')
          .eq('id', broadcastId)
          .maybeSingle();
        if (broadcast?.host_id) {
          resolvedRecipientId = broadcast.host_id;
        }
      }

      const { data: senderProfile } = await auth.supabaseAdmin
        .from('profiles')
        .select('display_name, handle, avatar_url')
        .eq('id', auth.user.id)
        .maybeSingle();

      const senderName = senderProfile?.display_name || senderProfile?.handle || 'Supporter';
      const senderAvatar = senderProfile?.avatar_url || null;
      const creatorCutCents = calculateCreatorShareCentsFromHype(tier.hypeCost);

      const { data, error } = await auth.supabaseAdmin.rpc('rpc_send_pinned_chat', {
        p_sender_id: auth.user.id,
        p_recipient_id: resolvedRecipientId,
        p_broadcast_id: broadcastId,
        p_sender_name: senderName,
        p_sender_avatar: senderAvatar,
        p_message: cleanMessage,
        p_hype_cost: tier.hypeCost,
        p_tier_color: tier.tierColor,
        p_duration_seconds: tier.durationSeconds,
        p_creator_cut_cents: creatorCutCents
      });

      if (error) {
        if (error.message?.includes('INSUFFICIENT_HYPE_BALANCE')) {
          res.status(400).json({ error: `Insufficient Hype Points (requires ${tier.hypeCost} HP).` });
          return;
        }
        throw error;
      }

      const row = Array.isArray(data) ? data[0] : data;
      res.json({
        success: true,
        senderHypeBalance: row?.sender_hype_balance,
        item: {
          id: row?.pinned_chat_id,
          broadcastId,
          senderId: auth.user.id,
          senderName,
          senderAvatar: senderAvatar || '',
          message: cleanMessage,
          hypeCost: tier.hypeCost,
          pinDurationSeconds: tier.durationSeconds,
          tierColor: tier.tierColor,
          createdAt: row?.created_at,
          expiresAt: row?.expires_at
        }
      });
    } catch (err: any) {
      console.error('Pinned super chat error:', err);
      res.status(500).json({ error: err?.message || 'Failed to pin Super Chat.' });
    }
  });

  // 4. POST /api/tips/send (Super Thanks: Stripe Checkout OR Atomic Hype Balance)
  router.post('/tips/send', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;

    try {
      const { creatorId, videoId, postId, amountCents, message, paymentMethod, returnPath } = req.body || {};

      if (typeof creatorId !== 'string' || !UUID_REGEX.test(creatorId)) {
        res.status(400).json({ error: 'Valid creatorId is required.' });
        return;
      }

      const cleanCents = Math.round(Number(amountCents));
      if (
        !Number.isFinite(cleanCents) ||
        cleanCents < MONETIZATION_CONFIG.minTipCents ||
        cleanCents > MONETIZATION_CONFIG.maxTipCents
      ) {
        res.status(400).json({
          error: `Tip must be between $${(MONETIZATION_CONFIG.minTipCents / 100).toFixed(2)} and $${(MONETIZATION_CONFIG.maxTipCents / 100).toFixed(2)}.`
        });
        return;
      }

      const { data: creatorProfile } = await auth.supabaseAdmin
        .from('profiles')
        .select('id, display_name, handle')
        .eq('id', creatorId)
        .maybeSingle();

      if (!creatorProfile) {
        res.status(404).json({ error: 'Creator not found.' });
        return;
      }

      const cleanMessage =
        typeof message === 'string' && message.trim()
          ? message.trim().slice(0, 200)
          : 'Super Thanks tip!';

      if (paymentMethod === 'hype_balance') {
        const hypeCost = cleanCents; // 1 HP = $0.01
        const creatorCutCents = calculateCreatorShareCentsFromGrossCents(cleanCents);

        const { data, error } = await auth.supabaseAdmin.rpc('rpc_send_tip', {
          p_sender_id: auth.user.id,
          p_creator_id: creatorId,
          p_video_id: typeof videoId === 'string' ? videoId : null,
          p_post_id: typeof postId === 'string' ? postId : null,
          p_amount_cents: cleanCents,
          p_creator_cut_cents: creatorCutCents,
          p_message: cleanMessage,
          p_stripe_event_id: null,
          p_stripe_payment_id: null,
          p_use_hype_balance: true,
          p_hype_cost: hypeCost
        });

        if (error) {
          if (error.message?.includes('INSUFFICIENT_HYPE_BALANCE')) {
            res.status(400).json({ error: `Insufficient Hype Points (needs ${hypeCost.toLocaleString()} HP).` });
            return;
          }
          throw error;
        }

        const row = Array.isArray(data) ? data[0] : data;
        res.json({
          mode: 'hype_balance',
          success: true,
          tipId: row?.tip_id,
          senderHypeBalance: row?.sender_hype_balance,
          pinnedUntil: row?.pinned_until,
          createdAt: row?.created_at
        });
        return;
      }

      const infra = getServerInfra(res);
      if (!infra) return;

      const appUrl = resolveAppUrl(req);
      const safePath = sanitizeReturnPath(returnPath, '/');

      const session = await infra.stripe.checkout.sessions.create({
        mode: 'payment',
        payment_method_types: ['card'],
        customer_email: auth.user.email || undefined,
        client_reference_id: auth.user.id,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: MONETIZATION_CONFIG.currency,
              unit_amount: cleanCents,
              product_data: {
                name: `Super Thanks for ${creatorProfile.display_name || `@${creatorProfile.handle}`}`,
                description: cleanMessage
              }
            }
          }
        ],
        metadata: {
          kind: 'super_thanks_tip',
          senderId: auth.user.id,
          creatorId,
          videoId: typeof videoId === 'string' ? videoId : '',
          postId: typeof postId === 'string' ? postId : '',
          amountCents: String(cleanCents),
          message: cleanMessage
        },
        success_url: appendQueryParams(appUrl, safePath, {
          payment: 'success',
          kind: 'tip',
          amountCents: String(cleanCents)
        }),
        cancel_url: appendQueryParams(appUrl, safePath, {
          payment: 'canceled',
          kind: 'tip'
        })
      });

      res.json({ mode: 'stripe_checkout', url: session.url, sessionId: session.id });
    } catch (err: any) {
      console.error('Send tip error:', err);
      res.status(500).json({ error: err?.message || 'Failed to process Super Thanks tip.' });
    }
  });

  // 5. POST /api/subscriptions/create-checkout-session (Stripe Subscription Checkout)
  router.post('/subscriptions/create-checkout-session', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;
    const infra = getServerInfra(res);
    if (!infra) return;

    try {
      const { creatorId, tierId, isGift, giftCount, returnPath } = req.body || {};

      if (typeof creatorId !== 'string' || !UUID_REGEX.test(creatorId)) {
        res.status(400).json({ error: 'Valid creatorId is required.' });
        return;
      }

      if (creatorId === auth.user.id && !isGift) {
        res.status(400).json({ error: 'You cannot subscribe to your own channel.' });
        return;
      }

      const { data: creatorProfile } = await auth.supabaseAdmin
        .from('profiles')
        .select('id, display_name, handle')
        .eq('id', creatorId)
        .maybeSingle();

      if (!creatorProfile) {
        res.status(404).json({ error: 'Creator not found.' });
        return;
      }

      let resolvedTier: { id: string; name: string; priceCents: number } | null = null;

      if (typeof tierId === 'string' && UUID_REGEX.test(tierId)) {
        const { data: dbTier } = await auth.supabaseAdmin
          .from('subscription_tiers')
          .select('id, name, price_cents, creator_id')
          .eq('id', tierId)
          .eq('creator_id', creatorId)
          .maybeSingle();

        if (dbTier) {
          resolvedTier = {
            id: dbTier.id,
            name: dbTier.name,
            priceCents: dbTier.price_cents
          };
        }
      } else if (typeof tierId === 'string' && SERVER_DEFAULT_SUB_TIERS[tierId]) {
        const defTier = SERVER_DEFAULT_SUB_TIERS[tierId];
        const { data: existingTier } = await auth.supabaseAdmin
          .from('subscription_tiers')
          .select('id, name, price_cents')
          .eq('creator_id', creatorId)
          .eq('name', defTier.name)
          .maybeSingle();

        if (existingTier) {
          resolvedTier = {
            id: existingTier.id,
            name: existingTier.name,
            priceCents: existingTier.price_cents
          };
        } else {
          const { data: createdTier, error: createTierError } = await auth.supabaseAdmin
            .from('subscription_tiers')
            .insert({
              creator_id: creatorId,
              name: defTier.name,
              price_cents: defTier.priceCents,
              perks: defTier.perks,
              badge_icon: defTier.badgeIcon,
              color_theme: defTier.colorTheme
            })
            .select('id, name, price_cents')
            .single();

          if (createTierError || !createdTier) {
            throw createTierError || new Error('Could not initialize creator subscription tier.');
          }
          resolvedTier = {
            id: createdTier.id,
            name: createdTier.name,
            priceCents: createdTier.price_cents
          };
        }
      }

      if (!resolvedTier) {
        res.status(400).json({ error: 'Invalid subscription tier selected.' });
        return;
      }

      const quantity = isGift
        ? Math.max(1, Math.min(20, parseInt(String(giftCount || '1'), 10) || 1))
        : 1;

      const appUrl = resolveAppUrl(req);
      const safePath = sanitizeReturnPath(returnPath, '/');
      const creatorTitle = creatorProfile.display_name || `@${creatorProfile.handle}`;

      const subMetadata = {
        kind: 'creator_subscription',
        subscriberId: auth.user.id,
        creatorId,
        tierId: resolvedTier.id,
        isGift: isGift ? 'true' : 'false',
        giftCount: String(quantity)
      };

      const session = await infra.stripe.checkout.sessions.create({
        mode: 'subscription',
        payment_method_types: ['card'],
        customer_email: auth.user.email || undefined,
        client_reference_id: auth.user.id,
        line_items: [
          {
            quantity,
            price_data: {
              currency: MONETIZATION_CONFIG.currency,
              unit_amount: resolvedTier.priceCents,
              recurring: { interval: 'month' },
              product_data: {
                name: `${creatorTitle} — ${resolvedTier.name}`,
                description: isGift
                  ? `${quantity} gifted monthly channel memberships`
                  : `Monthly channel membership on Rauth`
              }
            }
          }
        ],
        subscription_data: {
          metadata: subMetadata
        },
        metadata: subMetadata,
        success_url: appendQueryParams(appUrl, safePath, {
          payment: 'success',
          kind: 'subscription',
          creator: creatorProfile.handle
        }),
        cancel_url: appendQueryParams(appUrl, safePath, {
          payment: 'canceled',
          kind: 'subscription'
        })
      });

      res.json({ url: session.url, sessionId: session.id });
    } catch (err: any) {
      console.error('Subscription checkout error:', err);
      res.status(500).json({ error: err?.message || 'Unable to start subscription checkout.' });
    }
  });

  // 6. GET /api/connect/status & POST /api/connect/onboard (Stripe Connect Express)
  router.get('/connect/status', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;

    try {
      const { data: profile } = await auth.supabaseAdmin
        .from('profiles')
        .select('stripe_connect_account_id')
        .eq('id', auth.user.id)
        .maybeSingle();

      const accountId = profile?.stripe_connect_account_id || null;
      if (!accountId) {
        res.json({
          connected: false,
          accountId: null,
          detailsSubmitted: false,
          payoutsEnabled: false,
          chargesEnabled: false
        });
        return;
      }

      const stripe = getStripeClient();
      if (!stripe) {
        res.json({
          connected: true,
          accountId,
          detailsSubmitted: false,
          payoutsEnabled: false,
          chargesEnabled: false
        });
        return;
      }

      const account = await stripe.accounts.retrieve(accountId);
      res.json({
        connected: true,
        accountId: account.id,
        detailsSubmitted: Boolean(account.details_submitted),
        payoutsEnabled: Boolean(account.payouts_enabled),
        chargesEnabled: Boolean(account.charges_enabled)
      });
    } catch (err: any) {
      console.error('Connect status error:', err);
      res.status(500).json({ error: err?.message || 'Unable to inspect Stripe Connect status.' });
    }
  });

  router.post('/connect/onboard', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;
    const infra = getServerInfra(res);
    if (!infra) return;

    try {
      const { data: profile } = await auth.supabaseAdmin
        .from('profiles')
        .select('stripe_connect_account_id, handle, display_name')
        .eq('id', auth.user.id)
        .maybeSingle();

      let accountId = profile?.stripe_connect_account_id || null;

      if (!accountId) {
        const account = await infra.stripe.accounts.create({
          type: 'express',
          email: auth.user.email || undefined,
          capabilities: {
            transfers: { requested: true }
          },
          business_profile: {
            name: profile?.display_name || profile?.handle || 'Rauth Creator'
          },
          metadata: {
            userId: auth.user.id,
            handle: profile?.handle || ''
          }
        });
        accountId = account.id;

        const { error: updateErr } = await auth.supabaseAdmin
          .from('profiles')
          .update({ stripe_connect_account_id: accountId })
          .eq('id', auth.user.id);

        if (updateErr) throw updateErr;
      }

      const appUrl = resolveAppUrl(req);
      const accountLink = await infra.stripe.accountLinks.create({
        account: accountId,
        refresh_url: `${appUrl}/studio?tab=monetization&connect=refresh`,
        return_url: `${appUrl}/studio?tab=monetization&connect=complete`,
        type: 'account_onboarding'
      });

      res.json({ url: accountLink.url, accountId });
    } catch (err: any) {
      console.error('Connect onboard error:', err);
      res.status(500).json({ error: err?.message || 'Failed to start Stripe Express onboarding.' });
    }
  });

  // 7. POST /api/payouts/request (Atomic DB Reserve + Stripe Express Transfer)
  router.post('/payouts/request', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;
    const infra = getServerInfra(res);
    if (!infra) return;

    let reservedPayoutId: string | null = null;
    try {
      const { amountCents, destination } = req.body || {};
      const cleanAmountCents = Math.round(Number(amountCents));

      if (!Number.isFinite(cleanAmountCents) || cleanAmountCents < MONETIZATION_CONFIG.minPayoutCents) {
        res.status(400).json({
          error: `Minimum payout threshold is $${(MONETIZATION_CONFIG.minPayoutCents / 100).toFixed(2)}.`
        });
        return;
      }

      const feeCents = calculatePayoutFeeCents(cleanAmountCents);
      const netCents = cleanAmountCents - feeCents;

      const { data: profile } = await auth.supabaseAdmin
        .from('profiles')
        .select('stripe_connect_account_id')
        .eq('id', auth.user.id)
        .maybeSingle();

      if (!profile?.stripe_connect_account_id) {
        res.status(400).json({
          error: 'Please complete Stripe Express onboarding before requesting a payout.'
        });
        return;
      }

      const connectAccount = await infra.stripe.accounts.retrieve(profile.stripe_connect_account_id);
      if (!connectAccount.details_submitted && !connectAccount.payouts_enabled) {
        res.status(400).json({
          error: 'Your Stripe Express onboarding is incomplete. Please finish verification before requesting a payout.'
        });
        return;
      }

      const destLabel =
        typeof destination === 'string' && destination.trim()
          ? destination.trim().slice(0, 120)
          : `Stripe Express (${profile.stripe_connect_account_id})`;

      // Step A: Atomically lock profile row, verify payable_balance_cents, deduct funds, create pending payout
      const { data: reserveData, error: reserveError } = await auth.supabaseAdmin.rpc(
        'rpc_reserve_creator_payout',
        {
          p_creator_id: auth.user.id,
          p_amount_cents: cleanAmountCents,
          p_fee_cents: feeCents,
          p_net_cents: netCents,
          p_destination: destLabel
        }
      );

      if (reserveError) {
        if (reserveError.message?.includes('MINIMUM_PAYOUT_NOT_MET')) {
          res.status(400).json({
            error: `Minimum payout threshold is $${(MONETIZATION_CONFIG.minPayoutCents / 100).toFixed(2)}.`
          });
          return;
        }
        if (reserveError.message?.includes('INSUFFICIENT_PAYABLE_BALANCE')) {
          res.status(400).json({ error: 'Requested payout exceeds your verified payable balance.' });
          return;
        }
        if (reserveError.message?.includes('STRIPE_CONNECT_NOT_ONBOARDED')) {
          res.status(400).json({ error: 'Stripe Connect Express account is not linked.' });
          return;
        }
        throw reserveError;
      }

      const reserved = Array.isArray(reserveData) ? reserveData[0] : reserveData;
      reservedPayoutId = reserved?.payout_id;
      const connectId = reserved?.stripe_connect_account_id || profile.stripe_connect_account_id;

      // Step B: Execute real Stripe Transfer to Creator's Express Account
      const transfer = await infra.stripe.transfers.create({
        amount: netCents,
        currency: MONETIZATION_CONFIG.currency,
        destination: connectId,
        metadata: {
          payoutId: reservedPayoutId || '',
          creatorId: auth.user.id
        }
      });

      // Step C: Mark payout paid & write immutable ledger entry
      await auth.supabaseAdmin.rpc('rpc_finalize_creator_payout', {
        p_payout_id: reservedPayoutId,
        p_status: 'paid',
        p_stripe_transfer_id: transfer.id
      });

      res.json({
        success: true,
        payout: {
          id: reservedPayoutId,
          creatorId: auth.user.id,
          amountCents: cleanAmountCents,
          amountFormatted: `$${(cleanAmountCents / 100).toFixed(2)}`,
          feeCents,
          netAmountFormatted: `$${(netCents / 100).toFixed(2)}`,
          destination: destLabel,
          stripeTransferId: transfer.id,
          status: 'paid',
          createdAt: new Date().toISOString()
        },
        remainingPayableCents: reserved?.remaining_payable_cents
      });
    } catch (err: any) {
      console.error('Creator payout error:', err);
      // Rollback reserved balance atomically if Stripe transfer failed
      if (reservedPayoutId) {
        try {
          await auth.supabaseAdmin.rpc('rpc_finalize_creator_payout', {
            p_payout_id: reservedPayoutId,
            p_status: 'failed',
            p_stripe_transfer_id: null
          });
        } catch (rollbackErr) {
          console.error('CRITICAL: Failed to rollback payout reservation:', reservedPayoutId, rollbackErr);
        }
      }
      res.status(502).json({ error: err?.message || 'Stripe transfer failed. Your payable balance has been restored.' });
    }
  });

  return router;
}

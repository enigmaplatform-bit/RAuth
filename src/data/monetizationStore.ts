import {
  HypePack,
  GiftTierItem,
  HypeTransaction,
  LiveGiftEvent,
  SubscriptionTier,
  UserSubscription,
  SuperThanksTip,
  PinnedPaidChat,
  CreatorMediaKit,
  BrandDealRequest,
  CreatorPayout,
  MonetizationEligibility
} from '../types';
import { supabase, isSupabaseConfigured, isDemoModeEnabled } from '../lib/supabase';
import confetti from 'canvas-confetti';

// ---------------------------------------------------------------------------
// 1. In-App Currency: Hype Point Packs (Display metadata; prices enforced on server)
// ---------------------------------------------------------------------------
export const HYPE_PACKS: HypePack[] = [
  {
    id: 'pack-100',
    points: 100,
    priceUsd: 0.99,
    priceCents: 99,
    bonusPercentage: 0,
    badge: 'Starter'
  },
  {
    id: 'pack-500',
    points: 500,
    priceUsd: 4.49,
    priceCents: 449,
    bonusPercentage: 10,
    badge: '+10% Bonus'
  },
  {
    id: 'pack-1200',
    points: 1200,
    priceUsd: 9.99,
    priceCents: 999,
    bonusPercentage: 20,
    isPopular: true,
    badge: 'Most Popular'
  },
  {
    id: 'pack-2500',
    points: 2500,
    priceUsd: 19.99,
    priceCents: 1999,
    bonusPercentage: 25,
    badge: '+25% Extra'
  },
  {
    id: 'pack-6500',
    points: 6500,
    priceUsd: 49.99,
    priceCents: 4999,
    bonusPercentage: 30,
    isBestValue: true,
    badge: 'Best Value'
  },
  {
    id: 'pack-15000',
    points: 15000,
    priceUsd: 99.99,
    priceCents: 9999,
    bonusPercentage: 50,
    badge: 'Whale Tier 🔥'
  }
];

// ---------------------------------------------------------------------------
// 2. LIVE Gift Catalog (Display metadata; costs enforced on server)
// ---------------------------------------------------------------------------
export const GIFT_TIERS: GiftTierItem[] = [
  {
    id: 'gift-spark',
    name: 'Spark',
    icon: '✨',
    hypeCost: 10,
    rarity: 'common',
    animationType: 'spark',
    hypeScoreBoost: 2
  },
  {
    id: 'gift-flame',
    name: 'Ember Flame',
    icon: '🔥',
    hypeCost: 50,
    rarity: 'rare',
    animationType: 'flame',
    hypeScoreBoost: 5
  },
  {
    id: 'gift-rocket',
    name: 'Hype Rocket',
    icon: '🚀',
    hypeCost: 150,
    rarity: 'epic',
    animationType: 'rocket',
    hypeScoreBoost: 12
  },
  {
    id: 'gift-dragon',
    name: 'Neon Dragon',
    icon: '🐉',
    hypeCost: 500,
    rarity: 'epic',
    animationType: 'dragon',
    hypeScoreBoost: 25
  },
  {
    id: 'gift-hammer',
    name: 'Battle Hammer',
    icon: '🔨',
    hypeCost: 1200,
    rarity: 'legendary',
    animationType: 'hammer',
    hypeScoreBoost: 45
  },
  {
    id: 'gift-crown',
    name: 'Galaxy Crown',
    icon: '👑',
    hypeCost: 5000,
    rarity: 'mythic',
    animationType: 'crown',
    hypeScoreBoost: 80
  }
];

// ---------------------------------------------------------------------------
// 3. Default Subscription Tiers (Rauth Subs)
// ---------------------------------------------------------------------------
export const DEFAULT_SUBSCRIPTION_TIERS: SubscriptionTier[] = [
  {
    id: 'tier-1',
    creatorId: 'default',
    tierNumber: 1,
    name: 'Tier 1: Initiate',
    priceCents: 499,
    priceFormatted: '$4.99/mo',
    badgeIcon: '🥉',
    colorTheme: '#3B82F6',
    perks: [
      { id: 'p1', title: 'Subscriber Badge', description: 'Loyalty star badge next to username in chat & comments', icon: '⭐' },
      { id: 'p2', title: 'Sub-Only Emotes', description: 'Access to 10+ custom channel emotes & reactions', icon: '🎭' },
      { id: 'p3', title: 'Ad-Free Streams', description: 'Watch all broadcasts without commercial interruptions', icon: '🛡️' }
    ],
    subscriberCount: 0
  },
  {
    id: 'tier-2',
    creatorId: 'default',
    tierNumber: 2,
    name: 'Tier 2: Champion',
    priceCents: 999,
    priceFormatted: '$9.99/mo',
    badgeIcon: '🥈',
    colorTheme: '#8B5CF6',
    perks: [
      { id: 'p1', title: 'All Tier 1 Perks', description: 'Everything in Tier 1 Initiate', icon: '⭐' },
      { id: 'p4', title: 'Sub Space Private Chat', description: 'Direct access to creator-only Sub Space live room', icon: '💬' },
      { id: 'p5', title: 'Early Premiere Access', description: 'Watch new videos 48 hours before public release', icon: '⚡' },
      { id: 'p6', title: '2x Hype Boosts', description: '2x bonus multiplier on Live Battle cheers', icon: '🔥' }
    ],
    subscriberCount: 0
  },
  {
    id: 'tier-3',
    creatorId: 'default',
    tierNumber: 3,
    name: 'Tier 3: Legend',
    priceCents: 2499,
    priceFormatted: '$24.99/mo',
    badgeIcon: '🥇',
    colorTheme: '#FF6A39',
    perks: [
      { id: 'p1', title: 'All Tier 1 & 2 Perks', description: 'Full access to all Initiate & Champion benefits', icon: '⭐' },
      { id: 'p7', title: 'Golden VIP Chat Highlight', description: 'Glow gold and priority message placement in live chats', icon: '✨' },
      { id: 'p8', title: 'Monthly Private Stream', description: 'Invite to monthly 1-on-1 AMA stream & Discord VIP role', icon: '🎙️' },
      { id: 'p9', title: 'Exclusive Merch Discount', description: '20% off all official creator merch drops', icon: '👕' }
    ],
    subscriberCount: 0
  }
];

export interface ConnectStatus {
  connected: boolean;
  accountId: string | null;
  detailsSubmitted: boolean;
  payoutsEnabled: boolean;
  chargesEnabled: boolean;
}

const LEGACY_LOCAL_KEYS = [
  'rauth_hype_balance_v1',
  'rauth_payable_balance_v1',
  'rauth_hype_txs_v1',
  'rauth_user_subs_v1',
  'rauth_user_tips_v1',
  'rauth_payouts_v1',
  'rauth_media_kit_v1',
  'rauth_brand_requests_v1'
];

function createEmptyEligibility(): MonetizationEligibility {
  return {
    isEligible: false,
    accountAgeDays: 0,
    requiredAccountAgeDays: 30,
    viewsLast30Days: 0,
    requiredViewsLast30Days: 1000,
    postsLast30Days: 0,
    requiredPostsLast30Days: 3,
    communityStrikes: 0,
    maxAllowedStrikes: 0,
    ageVerified: false,
    completionPercentage: 0
  };
}

function createEmptyMediaKit(creatorId = ''): CreatorMediaKit {
  return {
    creatorId,
    categories: ['Gaming', 'Streaming', 'Tech'],
    bio: '',
    totalReach: 0,
    engagementRate: 0,
    monthlyViews: 0,
    isOpenToBrandDeals: true,
    rateCard: {
      dedicatedVideoCents: 50000,
      shortIntegrationCents: 25000,
      streamShoutoutCents: 15000,
      pinnedCommentCents: 8000
    },
    pastSponsors: [],
    contactEmail: ''
  };
}

function purgeLegacyLocalStorage() {
  try {
    LEGACY_LOCAL_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // ignore storage errors
  }
}

class MonetizationStore {
  private hypeBalance: number = 0;
  private payableBalanceCents: number = 0;
  private isMonetizationEligible: boolean = false;
  private stripeConnectAccountId: string | null = null;
  private connectStatus: ConnectStatus = {
    connected: false,
    accountId: null,
    detailsSubmitted: false,
    payoutsEnabled: false,
    chargesEnabled: false
  };
  private transactions: HypeTransaction[] = [];
  private subscriptions: UserSubscription[] = [];
  private subscriptionTiers: SubscriptionTier[] = DEFAULT_SUBSCRIPTION_TIERS;
  private creatorTiersCache: Record<string, SubscriptionTier[]> = {};
  private tips: SuperThanksTip[] = [];
  private pinnedChats: Record<string, PinnedPaidChat[]> = {};
  private payouts: CreatorPayout[] = [];
  private mediaKit: CreatorMediaKit = createEmptyMediaKit();
  private brandRequests: BrandDealRequest[] = [];
  private eligibility: MonetizationEligibility = createEmptyEligibility();
  private isRefreshing: boolean = false;

  private listeners: Array<() => void> = [];
  private giftEventListeners: Array<(event: LiveGiftEvent) => void> = [];

  constructor() {
    purgeLegacyLocalStorage();
    if (isDemoModeEnabled && !isSupabaseConfigured) {
      this.seedDemoState();
    }
  }

  private seedDemoState() {
    this.hypeBalance = 1550;
    this.payableBalanceCents = 24550;
    this.eligibility = {
      isEligible: true,
      accountAgeDays: 42,
      requiredAccountAgeDays: 30,
      viewsLast30Days: 14250,
      requiredViewsLast30Days: 1000,
      postsLast30Days: 8,
      requiredPostsLast30Days: 3,
      communityStrikes: 0,
      maxAllowedStrikes: 0,
      ageVerified: true,
      completionPercentage: 100
    };
  }

  private notify() {
    this.listeners.forEach((listener) => listener());
  }

  public subscribe(listener: () => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public onGiftEvent(listener: (event: LiveGiftEvent) => void) {
    this.giftEventListeners.push(listener);
    return () => {
      this.giftEventListeners = this.giftEventListeners.filter((l) => l !== listener);
    };
  }

  public resetUserState() {
    purgeLegacyLocalStorage();
    this.hypeBalance = 0;
    this.payableBalanceCents = 0;
    this.isMonetizationEligible = false;
    this.stripeConnectAccountId = null;
    this.connectStatus = {
      connected: false,
      accountId: null,
      detailsSubmitted: false,
      payoutsEnabled: false,
      chargesEnabled: false
    };
    this.transactions = [];
    this.subscriptions = [];
    this.subscriptionTiers = DEFAULT_SUBSCRIPTION_TIERS;
    this.creatorTiersCache = {};
    this.tips = [];
    this.pinnedChats = {};
    this.payouts = [];
    this.mediaKit = createEmptyMediaKit();
    this.brandRequests = [];
    this.eligibility = createEmptyEligibility();

    if (isDemoModeEnabled && !isSupabaseConfigured) {
      this.seedDemoState();
    }
    this.notify();
  }

  private async getAuthHeaders(): Promise<Record<string, string>> {
    if (!isSupabaseConfigured) {
      throw new Error('Authentication backend is not configured.');
    }
    const {
      data: { session }
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      throw new Error('Please sign in to complete this action.');
    }

    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`
    };
  }

  // ---------------------------------------------------------------------------
  // Server Refresh (Single Source of Truth from Supabase + Connect Status)
  // ---------------------------------------------------------------------------
  public async refreshFromServer(): Promise<void> {
    if (!isSupabaseConfigured) {
      if (isDemoModeEnabled) this.seedDemoState();
      this.notify();
      return;
    }

    if (this.isRefreshing) return;
    this.isRefreshing = true;

    try {
      const {
        data: { session }
      } = await supabase.auth.getSession();

      if (!session?.user) {
        this.resetUserState();
        return;
      }

      const userId = session.user.id;

      const [
        profileRes,
        txRes,
        subsRes,
        tiersRes,
        payoutsRes,
        mediaKitRes,
        brandReqRes,
        videosStatsRes,
        postsCountRes,
        followersCountRes
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select(
            'id, created_at, hype_balance, payable_balance_cents, is_monetization_eligible, stripe_connect_account_id, total_hype_earned'
          )
          .eq('id', userId)
          .maybeSingle(),
        supabase
          .from('hype_transactions')
          .select('id, user_id, type, amount, related_user_id, related_content_id, stripe_payment_id, description, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('subscriptions')
          .select(
            'id, subscriber_id, creator_id, tier_id, status, current_period_end, created_at, creator:profiles!subscriptions_creator_id_fkey(id, handle, display_name, avatar_url), tier:subscription_tiers(id, name, badge_icon, price_cents)'
          )
          .eq('subscriber_id', userId)
          .order('created_at', { ascending: false }),
        supabase
          .from('subscription_tiers')
          .select('id, creator_id, name, price_cents, perks, badge_icon, color_theme')
          .eq('creator_id', userId)
          .order('price_cents', { ascending: true }),
        supabase
          .from('payouts')
          .select('id, creator_id, amount_cents, fee_cents, net_amount_cents, stripe_transfer_id, destination_email, status, created_at')
          .eq('creator_id', userId)
          .order('created_at', { ascending: false })
          .limit(30),
        supabase
          .from('creator_media_kits')
          .select('*')
          .eq('creator_id', userId)
          .maybeSingle(),
        supabase
          .from('brand_requests')
          .select('*')
          .eq('creator_id', userId)
          .order('created_at', { ascending: false })
          .limit(30),
        supabase
          .from('videos')
          .select('views, created_at')
          .eq('author_id', userId),
        supabase
          .from('posts')
          .select('id', { count: 'exact', head: true })
          .eq('author_id', userId),
        supabase
          .from('follows')
          .select('follower_id', { count: 'exact', head: true })
          .eq('creator_id', userId)
      ]);

      const prof = profileRes.data;
      if (prof) {
        this.hypeBalance = Number(prof.hype_balance) || 0;
        this.payableBalanceCents = Number(prof.payable_balance_cents) || 0;
        this.isMonetizationEligible = Boolean(prof.is_monetization_eligible);
        this.stripeConnectAccountId = prof.stripe_connect_account_id || null;
      }

      if (txRes.data) {
        this.transactions = txRes.data.map((row: any) => ({
          id: row.id,
          userId: row.user_id,
          type: row.type,
          amount: row.amount,
          relatedUserId: row.related_user_id || undefined,
          relatedContentId: row.related_content_id || undefined,
          stripePaymentId: row.stripe_payment_id || undefined,
          description: row.description || row.type,
          createdAt: row.created_at
        }));
      }

      if (subsRes.data) {
        this.subscriptions = subsRes.data.map((row: any) => {
          const tierPrice = row.tier?.price_cents || 499;
          const tierNum: 1 | 2 | 3 = tierPrice >= 2000 ? 3 : tierPrice >= 800 ? 2 : 1;
          return {
            id: row.id,
            subscriberId: row.subscriber_id,
            creatorId: row.creator_id,
            creatorName: row.creator?.display_name || row.creator?.handle || 'Creator',
            creatorAvatar: row.creator?.avatar_url || '',
            creatorHandle: row.creator?.handle ? `@${row.creator.handle}` : '@creator',
            tierId: row.tier_id,
            tierName: row.tier?.name || `Tier ${tierNum}`,
            tierNumber: tierNum,
            badgeIcon: row.tier?.badge_icon || '👑',
            status: row.status,
            currentPeriodEnd: row.current_period_end,
            createdAt: row.created_at
          };
        });
      }

      if (tiersRes.data && tiersRes.data.length > 0) {
        const mappedTiers: SubscriptionTier[] = tiersRes.data.map((t: any, idx: number) => ({
          id: t.id,
          creatorId: t.creator_id,
          tierNumber: (Math.min(3, idx + 1) as 1 | 2 | 3),
          name: t.name,
          priceCents: t.price_cents,
          priceFormatted: `$${(t.price_cents / 100).toFixed(2)}/mo`,
          badgeIcon: t.badge_icon || '👑',
          colorTheme: t.color_theme || '#FF6A39',
          perks: Array.isArray(t.perks) ? t.perks : [],
          subscriberCount: 0
        }));

        // Count active subscribers per tier for this creator
        const { data: activeTierCounts } = await supabase
          .from('subscriptions')
          .select('tier_id')
          .eq('creator_id', userId)
          .eq('status', 'active');

        if (activeTierCounts) {
          const counts: Record<string, number> = {};
          activeTierCounts.forEach((s: any) => {
            counts[s.tier_id] = (counts[s.tier_id] || 0) + 1;
          });
          mappedTiers.forEach((tier) => {
            tier.subscriberCount = counts[tier.id] || 0;
          });
        }

        this.subscriptionTiers = mappedTiers;
      } else {
        this.subscriptionTiers = DEFAULT_SUBSCRIPTION_TIERS;
      }

      if (payoutsRes.data) {
        this.payouts = payoutsRes.data.map((p: any) => {
          const feeCents = typeof p.fee_cents === 'number' ? p.fee_cents : 0;
          const netCents =
            typeof p.net_amount_cents === 'number' && p.net_amount_cents > 0
              ? p.net_amount_cents
              : p.amount_cents - feeCents;
          return {
            id: p.id,
            creatorId: p.creator_id,
            amountCents: p.amount_cents,
            amountFormatted: `$${(p.amount_cents / 100).toFixed(2)}`,
            feeCents,
            netAmountFormatted: `$${(netCents / 100).toFixed(2)}`,
            destination: p.destination_email || 'Stripe Express',
            stripeTransferId: p.stripe_transfer_id || undefined,
            status: p.status,
            createdAt: p.created_at
          };
        });
      }

      const followerCount = followersCountRes.count || 0;
      const allVideos = videosStatsRes.data || [];
      const totalViews = allVideos.reduce((sum: number, v: any) => sum + (Number(v.views) || 0), 0);

      if (mediaKitRes.data) {
        const mk = mediaKitRes.data;
        const rc = mk.rate_card || {};
        this.mediaKit = {
          creatorId: mk.creator_id,
          categories: Array.isArray(mk.categories) ? mk.categories : [],
          bio: mk.bio || '',
          totalReach: Number(mk.total_reach) || followerCount,
          engagementRate: Number(mk.engagement_rate) || 0,
          monthlyViews: totalViews,
          isOpenToBrandDeals: Boolean(mk.is_open_to_brand_deals),
          rateCard: {
            dedicatedVideoCents: Number(rc.dedicated_video) || 50000,
            shortIntegrationCents: Number(rc.short_integration) || 25000,
            streamShoutoutCents: Number(rc.stream_shoutout) || 15000,
            pinnedCommentCents: Number(rc.pinned_comment) || 8000
          },
          pastSponsors: [],
          contactEmail: session.user.email || ''
        };
      } else {
        this.mediaKit = {
          ...createEmptyMediaKit(userId),
          totalReach: followerCount,
          monthlyViews: totalViews,
          contactEmail: session.user.email || ''
        };
      }

      if (brandReqRes.data) {
        this.brandRequests = brandReqRes.data.map((r: any) => ({
          id: r.id,
          brandName: r.brand_name,
          brandContactEmail: r.brand_contact_email,
          creatorId: r.creator_id,
          dealType: r.deal_type,
          budgetCents: r.budget_cents,
          budgetFormatted: `$${(r.budget_cents / 100).toFixed(2)}`,
          message: r.message || '',
          status: r.status,
          createdAt: r.created_at
        }));
      }

      // Compute creator eligibility from verified DB profile & content stats
      const createdAtMs = prof?.created_at ? new Date(prof.created_at).getTime() : Date.now();
      const accountAgeDays = Math.max(0, Math.floor((Date.now() - createdAtMs) / 86400000));
      const postsCount = (postsCountRes.count || 0) + allVideos.length;
      const ageVerified = Boolean(this.stripeConnectAccountId);
      const checksPassed = [
        accountAgeDays >= 30,
        totalViews >= 1000,
        postsCount >= 3,
        true,
        ageVerified
      ];
      const passedCount = checksPassed.filter(Boolean).length;
      this.eligibility = {
        isEligible: this.isMonetizationEligible || passedCount === checksPassed.length,
        accountAgeDays,
        requiredAccountAgeDays: 30,
        viewsLast30Days: totalViews,
        requiredViewsLast30Days: 1000,
        postsLast30Days: postsCount,
        requiredPostsLast30Days: 3,
        communityStrikes: 0,
        maxAllowedStrikes: 0,
        ageVerified,
        completionPercentage: Math.round((passedCount / checksPassed.length) * 100)
      };

      // Fetch live Connect Express status if connected or checking Studio
      if (this.stripeConnectAccountId) {
        await this.fetchConnectStatus(session.access_token);
      } else {
        this.connectStatus = {
          connected: false,
          accountId: null,
          detailsSubmitted: false,
          payoutsEnabled: false,
          chargesEnabled: false
        };
      }
    } catch (err) {
      console.warn('Monetization server refresh failed:', err);
    } finally {
      this.isRefreshing = false;
      this.notify();
    }
  }

  public async fetchConnectStatus(existingToken?: string): Promise<ConnectStatus> {
    if (!isSupabaseConfigured) return this.connectStatus;
    try {
      let token = existingToken;
      if (!token) {
        const {
          data: { session }
        } = await supabase.auth.getSession();
        token = session?.access_token;
      }
      if (!token) return this.connectStatus;

      const resp = await fetch('/api/connect/status', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resp.ok) {
        const status = (await resp.json()) as ConnectStatus;
        this.connectStatus = status;
        if (status.accountId) {
          this.stripeConnectAccountId = status.accountId;
        }
        this.notify();
      }
    } catch (err) {
      console.warn('Could not fetch Connect status:', err);
    }
    return this.connectStatus;
  }

  // ---------------------------------------------------------------------------
  // Balance & Currency Getters
  // ---------------------------------------------------------------------------
  public getHypeBalance(): number {
    return this.hypeBalance;
  }

  public getPayableBalanceCents(): number {
    return this.payableBalanceCents;
  }

  public getPayableBalanceFormatted(): string {
    return `$${(this.payableBalanceCents / 100).toFixed(2)}`;
  }

  public getTransactions(): HypeTransaction[] {
    return [...this.transactions];
  }

  public getStripeConnectAccountId(): string | null {
    return this.stripeConnectAccountId;
  }

  public getConnectStatus(): ConnectStatus {
    return { ...this.connectStatus };
  }

  // ---------------------------------------------------------------------------
  // Buy Hype Points via Server Stripe Checkout
  // ---------------------------------------------------------------------------
  public async purchaseHypePack(
    pack: HypePack,
    returnPath?: string
  ): Promise<{ success: boolean; checkoutUrl?: string; error?: string }> {
    if (!isSupabaseConfigured && isDemoModeEnabled) {
      this.hypeBalance += pack.points;
      this.transactions = [
        {
          id: `tx-demo-${Date.now()}`,
          userId: 'demo-user',
          type: 'purchase',
          amount: pack.points,
          description: `[Demo] Purchased ${pack.points.toLocaleString()} Hype Points ($${pack.priceUsd.toFixed(2)})`,
          createdAt: new Date().toISOString()
        },
        ...this.transactions
      ];
      this.notify();
      try {
        confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
      } catch {}
      return { success: true };
    }

    try {
      const headers = await this.getAuthHeaders();
      const resp = await fetch('/api/payments/create-checkout-session', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          packId: pack.id,
          returnPath: returnPath || `${window.location.pathname}${window.location.search}`
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data.url) {
        return { success: false, error: data?.error || 'Could not start Stripe Checkout.' };
      }

      window.location.assign(data.url);
      return { success: true, checkoutUrl: data.url };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Payment initiation failed.' };
    }
  }

  // Demo-only promo helper (never usable when Supabase is configured)
  public grantHypePoints(amount: number, reason: string): boolean {
    if (isSupabaseConfigured || !isDemoModeEnabled) {
      return false;
    }
    this.hypeBalance += amount;
    this.transactions = [
      {
        id: `tx-grant-${Date.now()}`,
        userId: 'demo-user',
        type: 'grant',
        amount,
        description: `Grant: ${reason}`,
        createdAt: new Date().toISOString()
      },
      ...this.transactions
    ];
    this.notify();
    return true;
  }

  // ---------------------------------------------------------------------------
  // Live Gifting System (Server-Authoritative Atomic Debit + Credit)
  // ---------------------------------------------------------------------------
  public async sendLiveGift(params: {
    gift: GiftTierItem;
    count?: number;
    recipientId: string;
    recipientName: string;
    broadcastId?: string;
    battleId?: string;
    side?: 'left' | 'right';
  }): Promise<{
    success: boolean;
    error?: string;
    event?: LiveGiftEvent;
    battleScores?: { scoreLeft: number; scoreRight: number };
  }> {
    const count = params.count || 1;
    const totalCost = params.gift.hypeCost * count;

    if (!isSupabaseConfigured && isDemoModeEnabled) {
      if (this.hypeBalance < totalCost) {
        return {
          success: false,
          error: `Insufficient Hype Points (${this.hypeBalance} HP available, need ${totalCost} HP)`
        };
      }
      this.hypeBalance -= totalCost;
      const demoEvent: LiveGiftEvent = {
        id: `gift-demo-${Date.now()}`,
        senderId: 'demo-user',
        senderName: 'You',
        senderAvatar: '',
        recipientId: params.recipientId,
        recipientName: params.recipientName,
        broadcastId: params.broadcastId,
        battleId: params.battleId,
        gift: params.gift,
        amount: count,
        totalHypeCost: totalCost,
        timestamp: new Date().toISOString()
      };
      this.giftEventListeners.forEach((cb) => cb(demoEvent));
      this.notify();
      return { success: true, event: demoEvent };
    }

    try {
      const headers = await this.getAuthHeaders();
      const resp = await fetch('/api/gifts/send', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          giftId: params.gift.id,
          count,
          recipientId: params.recipientId,
          broadcastId: params.broadcastId,
          battleId: params.battleId,
          side: params.side || 'left'
        })
      });

      const data = await resp.json();
      if (!resp.ok || !data.success) {
        return { success: false, error: data?.error || 'Could not send gift.' };
      }

      if (typeof data.senderHypeBalance === 'number') {
        this.hypeBalance = data.senderHypeBalance;
      }

      const {
        data: { session }
      } = await supabase.auth.getSession();
      const senderMeta = session?.user?.user_metadata || {};

      const giftEvent: LiveGiftEvent = {
        id: data.giftId || `gift-${Date.now()}`,
        senderId: session?.user?.id || '',
        senderName: senderMeta.display_name || senderMeta.handle || 'Supporter',
        senderAvatar: senderMeta.avatar_url || '',
        recipientId: params.recipientId,
        recipientName: params.recipientName,
        broadcastId: params.broadcastId,
        battleId: params.battleId,
        gift: params.gift,
        amount: count,
        totalHypeCost: data.totalHypeCost ?? totalCost,
        timestamp: data.createdAt || new Date().toISOString()
      };

      if (params.gift.hypeCost >= 150) {
        try {
          confetti({
            particleCount: params.gift.hypeCost >= 1000 ? 120 : 50,
            spread: 80,
            origin: { y: 0.5 },
            colors: ['#FF6A39', '#EC4899', '#8B5CF6', '#F59E0B']
          });
        } catch {}
      }

      this.giftEventListeners.forEach((cb) => cb(giftEvent));
      this.notify();
      void this.refreshFromServer();

      return {
        success: true,
        event: giftEvent,
        battleScores: data.battleScores
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to send gift.' };
    }
  }

  // ---------------------------------------------------------------------------
  // Pinned Super Chat (Server-Authoritative Atomic Debit + Pin)
  // ---------------------------------------------------------------------------
  public async fetchPinnedChats(broadcastId: string): Promise<PinnedPaidChat[]> {
    if (!isSupabaseConfigured) {
      return this.getPinnedChats(broadcastId);
    }

    try {
      const { data, error } = await supabase
        .from('pinned_chats')
        .select('*')
        .eq('broadcast_id', broadcastId)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(10);

      if (!error && data) {
        this.pinnedChats[broadcastId] = data.map((row: any) => ({
          id: row.id,
          broadcastId: row.broadcast_id,
          senderId: row.sender_id,
          senderName: row.sender_name,
          senderAvatar: row.sender_avatar || '',
          message: row.message,
          hypeCost: row.hype_cost,
          pinDurationSeconds: row.pin_duration_seconds,
          tierColor: row.tier_color,
          createdAt: row.created_at,
          expiresAt: row.expires_at
        }));
        this.notify();
      }
    } catch (err) {
      console.warn('Could not load pinned chats:', err);
    }
    return this.getPinnedChats(broadcastId);
  }

  public async pinSuperChat(params: {
    broadcastId: string;
    message: string;
    hypeCost: number;
    recipientId?: string;
  }): Promise<{ success: boolean; error?: string; item?: PinnedPaidChat }> {
    if (!isSupabaseConfigured && isDemoModeEnabled) {
      if (this.hypeBalance < params.hypeCost) {
        return {
          success: false,
          error: `Insufficient Hype Points (${this.hypeBalance} HP, requires ${params.hypeCost} HP)`
        };
      }
      this.hypeBalance -= params.hypeCost;
      const demoItem: PinnedPaidChat = {
        id: `pin-demo-${Date.now()}`,
        broadcastId: params.broadcastId,
        senderId: 'demo-user',
        senderName: 'You (Demo)',
        senderAvatar: '',
        message: params.message,
        hypeCost: params.hypeCost,
        pinDurationSeconds: 180,
        tierColor: 'yellow',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 180000).toISOString()
      };
      this.pinnedChats[params.broadcastId] = [demoItem, ...(this.pinnedChats[params.broadcastId] || [])];
      this.notify();
      return { success: true, item: demoItem };
    }

    try {
      const headers = await this.getAuthHeaders();
      const resp = await fetch('/api/pinned-chat/send', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          broadcastId: params.broadcastId,
          message: params.message,
          hypeCost: params.hypeCost,
          recipientId: params.recipientId
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        return { success: false, error: data?.error || 'Could not pin Super Chat.' };
      }

      if (typeof data.senderHypeBalance === 'number') {
        this.hypeBalance = data.senderHypeBalance;
      }
      if (data.item) {
        this.pinnedChats[params.broadcastId] = [
          data.item,
          ...(this.pinnedChats[params.broadcastId] || [])
        ];
      }
      this.notify();
      void this.refreshFromServer();

      return { success: true, item: data.item };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Could not send Super Chat.' };
    }
  }

  public getPinnedChats(broadcastId: string): PinnedPaidChat[] {
    const list = this.pinnedChats[broadcastId] || [];
    const now = Date.now();
    return list.filter((p) => new Date(p.expiresAt).getTime() > now);
  }

  // ---------------------------------------------------------------------------
  // Super Thanks (One-Time Video/Post Tips via Server Stripe or Hype Balance)
  // ---------------------------------------------------------------------------
  public async sendSuperThanksTip(params: {
    creatorId: string;
    videoId?: string;
    postId?: string;
    amountCents: number;
    message: string;
    paymentMethod?: 'stripe_checkout' | 'hype_balance';
    returnPath?: string;
  }): Promise<{
    success: boolean;
    redirected?: boolean;
    error?: string;
    tip?: SuperThanksTip;
  }> {
    if (!isSupabaseConfigured && isDemoModeEnabled) {
      const tip: SuperThanksTip = {
        id: `tip-demo-${Date.now()}`,
        senderId: 'demo-user',
        senderName: 'You (Demo)',
        senderAvatar: '',
        creatorId: params.creatorId,
        videoId: params.videoId,
        postId: params.postId,
        amountCents: params.amountCents,
        amountFormatted: `$${(params.amountCents / 100).toFixed(2)}`,
        message: params.message,
        pinnedUntil: new Date(Date.now() + 86400000).toISOString(),
        createdAt: new Date().toISOString(),
        colorTier: 'cyan'
      };
      this.tips = [tip, ...this.tips];
      this.notify();
      return { success: true, tip };
    }

    try {
      const headers = await this.getAuthHeaders();
      const resp = await fetch('/api/tips/send', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          creatorId: params.creatorId,
          videoId: params.videoId,
          postId: params.postId,
          amountCents: params.amountCents,
          message: params.message,
          paymentMethod: params.paymentMethod || 'stripe_checkout',
          returnPath: params.returnPath || `${window.location.pathname}${window.location.search}`
        })
      });

      const data = await resp.json();
      if (!resp.ok) {
        return { success: false, error: data?.error || 'Could not process Super Thanks tip.' };
      }

      if (data.mode === 'stripe_checkout' && data.url) {
        window.location.assign(data.url);
        return { success: true, redirected: true };
      }

      if (typeof data.senderHypeBalance === 'number') {
        this.hypeBalance = data.senderHypeBalance;
      }

      try {
        confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 } });
      } catch {}

      this.notify();
      void this.refreshFromServer();
      await this.fetchTipsForContent(params.videoId || params.postId || '');

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to send Super Thanks tip.' };
    }
  }

  public async fetchTipsForContent(contentId: string): Promise<SuperThanksTip[]> {
    if (!isSupabaseConfigured || !contentId) return this.getTipsForContent(contentId);
    try {
      const { data } = await supabase
        .from('tips')
        .select('*, sender:profiles!tips_sender_id_fkey(display_name, handle, avatar_url)')
        .or(`video_id.eq.${contentId},post_id.eq.${contentId}`)
        .order('created_at', { ascending: false })
        .limit(30);

      if (data) {
        const mapped: SuperThanksTip[] = data.map((t: any) => ({
          id: t.id,
          senderId: t.sender_id,
          senderName: t.sender?.display_name || t.sender?.handle || 'Supporter',
          senderAvatar: t.sender?.avatar_url || '',
          creatorId: t.creator_id,
          videoId: t.video_id || undefined,
          postId: t.post_id || undefined,
          amountCents: t.amount_cents,
          amountFormatted: `$${(t.amount_cents / 100).toFixed(2)}`,
          message: t.message || '',
          stripePaymentId: t.stripe_payment_id || undefined,
          pinnedUntil: t.pinned_until || undefined,
          createdAt: t.created_at,
          colorTier:
            t.amount_cents >= 5000
              ? 'red'
              : t.amount_cents >= 2500
              ? 'magenta'
              : t.amount_cents >= 1000
              ? 'orange'
              : t.amount_cents >= 500
              ? 'green'
              : 'cyan'
        }));
        const others = this.tips.filter((t) => t.videoId !== contentId && t.postId !== contentId);
        this.tips = [...mapped, ...others];
        this.notify();
      }
    } catch (err) {
      console.warn('Failed to fetch tips for content:', err);
    }
    return this.getTipsForContent(contentId);
  }

  public getTipsForContent(contentId: string): SuperThanksTip[] {
    return this.tips.filter((t) => t.videoId === contentId || t.postId === contentId);
  }

  // ---------------------------------------------------------------------------
  // Subscriptions ("Rauth Sub" via Stripe Checkout)
  // ---------------------------------------------------------------------------
  public getSubscriptionTiers(creatorId?: string): SubscriptionTier[] {
    if (creatorId && this.creatorTiersCache[creatorId]?.length) {
      return this.creatorTiersCache[creatorId];
    }
    return this.subscriptionTiers;
  }

  public async fetchCreatorSubscriptionTiers(creatorId: string): Promise<SubscriptionTier[]> {
    if (!isSupabaseConfigured || !creatorId) return DEFAULT_SUBSCRIPTION_TIERS;
    try {
      const { data } = await supabase
        .from('subscription_tiers')
        .select('*')
        .eq('creator_id', creatorId)
        .order('price_cents', { ascending: true });

      if (data && data.length > 0) {
        const mapped: SubscriptionTier[] = data.map((t: any, idx: number) => ({
          id: t.id,
          creatorId: t.creator_id,
          tierNumber: (Math.min(3, idx + 1) as 1 | 2 | 3),
          name: t.name,
          priceCents: t.price_cents,
          priceFormatted: `$${(t.price_cents / 100).toFixed(2)}/mo`,
          badgeIcon: t.badge_icon || '👑',
          colorTheme: t.color_theme || '#FF6A39',
          perks: Array.isArray(t.perks) ? t.perks : []
        }));
        this.creatorTiersCache[creatorId] = mapped;
        this.notify();
        return mapped;
      }
    } catch (err) {
      console.warn('Could not load creator tiers:', err);
    }
    return DEFAULT_SUBSCRIPTION_TIERS;
  }

  public getUserSubscriptions(): UserSubscription[] {
    return [...this.subscriptions];
  }

  public isSubscribedToCreator(creatorId: string): boolean {
    return this.subscriptions.some((s) => s.creatorId === creatorId && s.status === 'active');
  }

  public getSubscriptionForCreator(creatorId: string): UserSubscription | undefined {
    return this.subscriptions.find((s) => s.creatorId === creatorId && s.status === 'active');
  }

  public async subscribeToCreator(params: {
    creatorId: string;
    creatorName: string;
    creatorAvatar: string;
    creatorHandle: string;
    tier: SubscriptionTier;
    isGift?: boolean;
    giftCount?: number;
    returnPath?: string;
  }): Promise<{ success: boolean; redirected?: boolean; error?: string }> {
    if (!isSupabaseConfigured && isDemoModeEnabled) {
      const newSub: UserSubscription = {
        id: `sub-demo-${Date.now()}`,
        subscriberId: 'demo-user',
        creatorId: params.creatorId,
        creatorName: params.creatorName,
        creatorAvatar: params.creatorAvatar,
        creatorHandle: params.creatorHandle,
        tierId: params.tier.id,
        tierName: params.tier.name,
        tierNumber: params.tier.tierNumber,
        badgeIcon: params.tier.badgeIcon,
        status: 'active',
        currentPeriodEnd: new Date(Date.now() + 86400000 * 30).toISOString(),
        createdAt: new Date().toISOString()
      };
      this.subscriptions = [newSub, ...this.subscriptions.filter((s) => s.creatorId !== params.creatorId)];
      this.notify();
      return { success: true };
    }

    try {
      const headers = await this.getAuthHeaders();
      const resp = await fetch('/api/subscriptions/create-checkout-session', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          creatorId: params.creatorId,
          tierId: params.tier.id,
          isGift: Boolean(params.isGift),
          giftCount: params.giftCount || 1,
          returnPath: params.returnPath || `${window.location.pathname}${window.location.search}`
        })
      });

      const data = await resp.json();
      if (!resp.ok || !data.url) {
        return { success: false, error: data?.error || 'Could not start Stripe Subscription checkout.' };
      }

      window.location.assign(data.url);
      return { success: true, redirected: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Subscription checkout failed.' };
    }
  }

  // ---------------------------------------------------------------------------
  // Creator Marketplace & Media Kit (Persisted in Supabase)
  // ---------------------------------------------------------------------------
  public getMediaKit(): CreatorMediaKit {
    return { ...this.mediaKit };
  }

  public async updateMediaKit(updates: Partial<CreatorMediaKit>): Promise<{ success: boolean; error?: string }> {
    const merged = { ...this.mediaKit, ...updates };
    this.mediaKit = merged;
    this.notify();

    if (!isSupabaseConfigured) return { success: true };

    try {
      const {
        data: { session }
      } = await supabase.auth.getSession();
      if (!session?.user) return { success: false, error: 'Sign in required.' };

      const { error } = await supabase.from('creator_media_kits').upsert(
        {
          creator_id: session.user.id,
          categories: merged.categories,
          bio: merged.bio,
          total_reach: merged.totalReach,
          engagement_rate: merged.engagementRate,
          is_open_to_brand_deals: merged.isOpenToBrandDeals,
          rate_card: {
            dedicated_video: merged.rateCard.dedicatedVideoCents,
            short_integration: merged.rateCard.shortIntegrationCents,
            stream_shoutout: merged.rateCard.streamShoutoutCents,
            pinned_comment: merged.rateCard.pinnedCommentCents
          }
        },
        { onConflict: 'creator_id' }
      );

      if (error) return { success: false, error: error.message };
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Could not save media kit.' };
    }
  }

  public getBrandRequests(): BrandDealRequest[] {
    return [...this.brandRequests];
  }

  public async submitBrandDealRequest(
    req: Omit<BrandDealRequest, 'id' | 'createdAt' | 'status' | 'budgetFormatted'>
  ): Promise<{ success: boolean; error?: string; request?: BrandDealRequest }> {
    if (!isSupabaseConfigured && isDemoModeEnabled) {
      const newReq: BrandDealRequest = {
        ...req,
        id: `br-demo-${Date.now()}`,
        budgetFormatted: `$${(req.budgetCents / 100).toFixed(2)}`,
        status: 'pending',
        createdAt: new Date().toISOString()
      };
      this.brandRequests = [newReq, ...this.brandRequests];
      this.notify();
      return { success: true, request: newReq };
    }

    try {
      const {
        data: { session }
      } = await supabase.auth.getSession();
      if (!session?.user) {
        return { success: false, error: 'Please sign in to submit a brand offer.' };
      }

      const { data, error } = await supabase
        .from('brand_requests')
        .insert({
          brand_name: req.brandName,
          brand_contact_email: req.brandContactEmail,
          creator_id: req.creatorId,
          deal_type: req.dealType,
          budget_cents: req.budgetCents,
          message: req.message
        })
        .select('*')
        .single();

      if (error || !data) {
        return { success: false, error: error?.message || 'Could not submit brand request.' };
      }

      const created: BrandDealRequest = {
        id: data.id,
        brandName: data.brand_name,
        brandContactEmail: data.brand_contact_email,
        creatorId: data.creator_id,
        dealType: data.deal_type,
        budgetCents: data.budget_cents,
        budgetFormatted: `$${(data.budget_cents / 100).toFixed(2)}`,
        message: data.message || '',
        status: data.status,
        createdAt: data.created_at
      };
      this.brandRequests = [created, ...this.brandRequests];
      this.notify();
      return { success: true, request: created };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Could not submit brand request.' };
    }
  }

  public async respondToBrandRequest(id: string, status: 'accepted' | 'declined'): Promise<void> {
    this.brandRequests = this.brandRequests.map((r) =>
      r.id === id ? { ...r, status } : r
    );
    this.notify();

    if (!isSupabaseConfigured) return;

    await supabase.from('brand_requests').update({ status }).eq('id', id);
  }

  // ---------------------------------------------------------------------------
  // Creator Eligibility & Stripe Connect Express Payouts
  // ---------------------------------------------------------------------------
  public getEligibility(): MonetizationEligibility {
    return { ...this.eligibility };
  }

  public getPayouts(): CreatorPayout[] {
    return [...this.payouts];
  }

  public async startStripeConnectOnboarding(): Promise<{ success: boolean; url?: string; error?: string }> {
    if (!isSupabaseConfigured) {
      return { success: false, error: 'Stripe Connect onboarding requires live backend configuration.' };
    }

    try {
      const headers = await this.getAuthHeaders();
      const resp = await fetch('/api/connect/onboard', {
        method: 'POST',
        headers,
        body: JSON.stringify({})
      });
      const data = await resp.json();
      if (!resp.ok || !data.url) {
        return { success: false, error: data?.error || 'Could not start Stripe Express onboarding.' };
      }

      if (data.accountId) {
        this.stripeConnectAccountId = data.accountId;
        this.notify();
      }
      window.location.assign(data.url);
      return { success: true, url: data.url };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Stripe onboarding error.' };
    }
  }

  public async requestPayout(
    amountCents: number,
    destination?: string
  ): Promise<{ success: boolean; error?: string; payout?: CreatorPayout }> {
    if (amountCents < 5000) {
      return { success: false, error: 'Minimum payout threshold is $50.00' };
    }

    if (!isSupabaseConfigured && isDemoModeEnabled) {
      if (amountCents > this.payableBalanceCents) {
        return {
          success: false,
          error: `Requested amount exceeds available balance ($${(this.payableBalanceCents / 100).toFixed(2)})`
        };
      }
      this.payableBalanceCents -= amountCents;
      const demoPayout: CreatorPayout = {
        id: `payout-demo-${Date.now()}`,
        creatorId: 'demo-user',
        amountCents,
        amountFormatted: `$${(amountCents / 100).toFixed(2)}`,
        feeCents: 0,
        netAmountFormatted: `$${(amountCents / 100).toFixed(2)}`,
        destination: destination || 'Stripe Express (Demo)',
        status: 'paid',
        createdAt: new Date().toISOString()
      };
      this.payouts = [demoPayout, ...this.payouts];
      this.notify();
      return { success: true, payout: demoPayout };
    }

    try {
      const headers = await this.getAuthHeaders();
      const resp = await fetch('/api/payouts/request', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          amountCents,
          destination
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        return { success: false, error: data?.error || 'Could not process payout transfer.' };
      }

      if (typeof data.remainingPayableCents === 'number') {
        this.payableBalanceCents = data.remainingPayableCents;
      }
      if (data.payout) {
        this.payouts = [data.payout, ...this.payouts];
      }
      this.notify();
      void this.refreshFromServer();
      return { success: true, payout: data.payout };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Payout request failed.' };
    }
  }
}

export const monetizationStore = new MonetizationStore();

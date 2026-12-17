// ============================================================================
// Rauth Platform Monetization Configuration (Server-Authoritative Source)
// ============================================================================
// All prices, point bundles, gift costs, super-chat tiers, subscription prices,
// revenue splits, and payout thresholds are defined here on the server.
// The client must NEVER supply or override prices or revenue shares.

export const MONETIZATION_CONFIG = {
  currency: 'usd' as const,
  // 70% creator revenue share / 30% platform fee
  platformFeePercent: 30,
  creatorRevSharePercent: 70,
  // 1 Hype Point = $0.01 gross -> $0.007 net to creator (100 HP = $0.70 net)
  hypePointGrossCents: 1,
  // Minimum creator withdrawal threshold ($50.00)
  minPayoutCents: 5000,
  // Stripe Connect Express transfer fee passed through (0% platform transfer fee)
  payoutFeePercent: 0,
  // Tip guardrails ($1.00 - $500.00)
  minTipCents: 100,
  maxTipCents: 50000,
  // Maximum gift multiplier per request
  maxGiftQuantity: 100
} as const;

export interface ServerHypePack {
  id: string;
  name: string;
  points: number;
  priceCents: number;
}

export const SERVER_HYPE_PACKS: Record<string, ServerHypePack> = {
  'pack-100': { id: 'pack-100', name: '100 Hype Points', points: 100, priceCents: 99 },
  'pack-500': { id: 'pack-500', name: '500 Hype Points', points: 500, priceCents: 449 },
  'pack-1200': { id: 'pack-1200', name: '1,200 Hype Points', points: 1200, priceCents: 999 },
  'pack-2500': { id: 'pack-2500', name: '2,500 Hype Points', points: 2500, priceCents: 1999 },
  'pack-6500': { id: 'pack-6500', name: '6,500 Hype Points', points: 6500, priceCents: 4999 },
  'pack-15000': { id: 'pack-15000', name: '15,000 Hype Points', points: 15000, priceCents: 9999 }
};

export interface ServerGiftTier {
  id: string;
  name: string;
  icon: string;
  hypeCost: number;
}

export const SERVER_GIFT_TIERS: Record<string, ServerGiftTier> = {
  'gift-spark': { id: 'gift-spark', name: 'Spark', icon: '✨', hypeCost: 10 },
  'gift-flame': { id: 'gift-flame', name: 'Ember Flame', icon: '🔥', hypeCost: 50 },
  'gift-rocket': { id: 'gift-rocket', name: 'Hype Rocket', icon: '🚀', hypeCost: 150 },
  'gift-dragon': { id: 'gift-dragon', name: 'Neon Dragon', icon: '🐉', hypeCost: 500 },
  'gift-hammer': { id: 'gift-hammer', name: 'Battle Hammer', icon: '🔨', hypeCost: 1200 },
  'gift-crown': { id: 'gift-crown', name: 'Galaxy Crown', icon: '👑', hypeCost: 5000 },
  // Live Battle arena shelf aliases mapped server-side to authoritative costs
  rose: { id: 'rose', name: 'Rose', icon: '🌹', hypeCost: 1 },
  'spooky-rock': { id: 'spooky-rock', name: 'Spooky Rock', icon: '🪨', hypeCost: 2200 },
  'halloween-idol': { id: 'halloween-idol', name: 'Halloween Idol', icon: '🧙‍♂️', hypeCost: 3200 },
  dolphin: { id: 'dolphin', name: 'Dolphin', icon: '🐬', hypeCost: 10 },
  moped: { id: 'moped', name: 'Moped', icon: '🛵', hypeCost: 400 },
  'eye-for-eye': { id: 'eye-for-eye', name: 'Eye for an Eye', icon: '👁️', hypeCost: 1 },
  'finger-heart': { id: 'finger-heart', name: 'Finger Heart', icon: '🫰', hypeCost: 5 },
  'hand-heart': { id: 'hand-heart', name: 'Hand Heart', icon: '🫶', hypeCost: 100 },
  'anybody-home': { id: 'anybody-home', name: 'Anybody Home', icon: '🏚️', hypeCost: 1500 }
};

export interface ServerSuperChatTier {
  hypeCost: number;
  durationSeconds: number;
  tierColor: 'blue' | 'green' | 'yellow' | 'orange' | 'magenta' | 'red';
  label: string;
}

export const SERVER_SUPER_CHAT_TIERS: Record<number, ServerSuperChatTier> = {
  100: { hypeCost: 100, durationSeconds: 60, tierColor: 'green', label: 'Bronze (1m)' },
  300: { hypeCost: 300, durationSeconds: 180, tierColor: 'yellow', label: 'Silver (3m)' },
  600: { hypeCost: 600, durationSeconds: 300, tierColor: 'orange', label: 'Gold (5m)' },
  1500: { hypeCost: 1500, durationSeconds: 600, tierColor: 'magenta', label: 'Ruby (10m)' },
  3000: { hypeCost: 3000, durationSeconds: 1800, tierColor: 'red', label: 'Diamond (30m)' }
};

export interface ServerDefaultSubTier {
  key: 'tier-1' | 'tier-2' | 'tier-3';
  name: string;
  priceCents: number;
  badgeIcon: string;
  colorTheme: string;
  perks: Array<{ id: string; title: string; description: string; icon: string }>;
}

export const SERVER_DEFAULT_SUB_TIERS: Record<string, ServerDefaultSubTier> = {
  'tier-1': {
    key: 'tier-1',
    name: 'Tier 1: Initiate',
    priceCents: 499,
    badgeIcon: '🥉',
    colorTheme: '#3B82F6',
    perks: [
      { id: 'p1', title: 'Subscriber Badge', description: 'Loyalty star badge next to username in chat & comments', icon: '⭐' },
      { id: 'p2', title: 'Sub-Only Emotes', description: 'Access to 10+ custom channel emotes & reactions', icon: '🎭' },
      { id: 'p3', title: 'Ad-Free Streams', description: 'Watch all broadcasts without commercial interruptions', icon: '🛡️' }
    ]
  },
  'tier-2': {
    key: 'tier-2',
    name: 'Tier 2: Champion',
    priceCents: 999,
    badgeIcon: '🥈',
    colorTheme: '#8B5CF6',
    perks: [
      { id: 'p1', title: 'All Tier 1 Perks', description: 'Everything in Tier 1 Initiate', icon: '⭐' },
      { id: 'p4', title: 'Sub Space Private Chat', description: 'Direct access to creator-only Sub Space live room', icon: '💬' },
      { id: 'p5', title: 'Early Premiere Access', description: 'Watch new videos 48 hours before public release', icon: '⚡' },
      { id: 'p6', title: '2x Hype Boosts', description: '2x bonus multiplier on Live Battle cheers', icon: '🔥' }
    ]
  },
  'tier-3': {
    key: 'tier-3',
    name: 'Tier 3: Legend',
    priceCents: 2499,
    badgeIcon: '🥇',
    colorTheme: '#FF6A39',
    perks: [
      { id: 'p1', title: 'All Tier 1 & 2 Perks', description: 'Full access to all Initiate & Champion benefits', icon: '⭐' },
      { id: 'p7', title: 'Golden VIP Chat Highlight', description: 'Glow gold and priority message placement in live chats', icon: '✨' },
      { id: 'p8', title: 'Monthly Private Stream', description: 'Invite to monthly 1-on-1 AMA stream & Discord VIP role', icon: '🎙️' },
      { id: 'p9', title: 'Exclusive Merch Discount', description: '20% off all official creator merch drops', icon: '👕' }
    ]
  }
};

export function calculateCreatorShareCentsFromGrossCents(grossCents: number): number {
  return Math.max(0, Math.round((grossCents * MONETIZATION_CONFIG.creatorRevSharePercent) / 100));
}

export function calculateCreatorShareCentsFromHype(hypeCost: number): number {
  const grossCents = hypeCost * MONETIZATION_CONFIG.hypePointGrossCents;
  return calculateCreatorShareCentsFromGrossCents(grossCents);
}

export function calculatePayoutFeeCents(amountCents: number): number {
  return Math.max(0, Math.round((amountCents * MONETIZATION_CONFIG.payoutFeePercent) / 100));
}

export interface ShortComment {
  id: string;
  author: string;
  avatar: string;
  text: string;
  timeAgo: string;
  likes: number;
  isLiked?: boolean;
}

export interface ShortPost {
  id: string;
  creator: {
    id?: string;
    name: string;
    handle: string;
    avatar: string;
    verified: boolean;
    isFollowing?: boolean;
  };
  overlayText?: string;
  caption: string;
  tags?: string[];
  audioTrack: string;
  videoUrl?: string;
  posterUrl: string;
  likes: number;
  likesFormatted: string;
  commentsCount: number;
  commentsCountFormatted: string;
  bookmarksCount: number;
  bookmarksCountFormatted: string;
  sharesCount: number;
  sharesCountFormatted: string;
  isLiked?: boolean;
  isBookmarked?: boolean;
  isMature?: boolean;
  comments: ShortComment[];
}

export interface ExplorePost {
  id: string;
  type: 'photo' | 'carousel' | 'video';
  images: string[];
  videoUrl?: string;
  aspectRatio?: 'square' | 'portrait' | 'tall';
  creator: {
    id?: string;
    name: string;
    handle: string;
    avatar: string;
    verified?: boolean;
    isFollowing?: boolean;
  };
  caption: string;
  tags?: string[];
  likes: number;
  likesFormatted: string;
  commentsCount: number;
  commentsCountFormatted: string;
  timeAgo: string;
  location?: string;
  likedByPreview?: string;
  comments: ShortComment[];
  category?: string;
  isLiked?: boolean;
  isSaved?: boolean;
  isMature?: boolean;
}

export interface VideoPost {
  id: string;
  title: string;
  url: string;
  videoUrl?: string;
  youtubeId?: string;
  thumbnail: string;
  duration: string;
  durationIcon?: 'music' | 'clock' | 'live';
  author: {
    id?: string;
    name: string;
    handle?: string;
    avatar: string;
    verified: boolean;
    subscribers?: string;
  };
  views: string;
  publishedTime: string;
  category: string;
  isSponsored?: boolean;
  sponsorName?: string;
  sponsorCtaPrimary?: string;
  sponsorCtaSecondary?: string;
  description: string;
  likes: number;
  commentsCount: number;
  playlists?: string[];
  tags?: string[];
  visibility?: 'private' | 'unlisted' | 'public' | 'scheduled';
  scheduledDate?: string;
  madeForKids?: boolean;
  ageRestricted?: boolean;
  isMature?: boolean;
  paidPromotion?: boolean;
  aiContentDisclosure?: boolean;
  license?: string;
  allowEmbedding?: boolean;
  showLikeCount?: boolean;
  relatedVideoId?: string;
  subtitlesName?: string;
  comments: Array<{
    id: string;
    author: string;
    avatar: string;
    text: string;
    timeAgo: string;
    likes: number;
    replies?: Array<{
      id: string;
      author: string;
      avatar: string;
      text: string;
      timeAgo: string;
      likes: number;
    }>;
  }>;
}

// Backwards compatibility alias
export type BloggerPost = VideoPost;

export interface SkillCard {
  id: string;
  name: string;
  icon: string;
  description: string;
  manaCost: number;
  hypeBoost: number;
  effect: 'boost' | 'shield' | 'combo' | 'freeze';
  cooldownSeconds: number;
}

export interface LiveBattleCreator {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  verified: boolean;
  score: number;
  streak: number;
  currentCombo: number;
  activeCards: SkillCard[];
  streamUrl?: string;
  poster: string;
  cameraFilter?: string;
}

export interface LiveBattle {
  id: string;
  title: string;
  category: string;
  viewerCount: string;
  round: number;
  maxRounds: number;
  roundTimeLeft: number; // in seconds
  roundStartedAt?: string | null;
  roundEndsAt?: string | null;
  roundDurationSeconds?: number;
  status?: 'live' | 'active' | 'upcoming' | 'completed';
  winnerSide?: 'left' | 'right' | 'draw' | null;
  streamCallId?: string | null;
  streamCallType?: string | null;
  creatorLeft: LiveBattleCreator;
  creatorRight: LiveBattleCreator;
  hypeBalance: number; // 0 to 100 (50 is dead center)
  mvpViewer?: {
    name: string;
    avatar: string;
    giftSent: string;
  };
}

export interface CasualLiveBroadcast {
  id: string;
  hostId?: string;
  hostName: string;
  hostHandle: string;
  hostAvatar: string;
  verified: boolean;
  title: string;
  topic: string;
  viewerCount: string;
  likes: number;
  previewImage: string;
  videoUrl?: string;
  filter?: string;
  streamCallId?: string | null;
  streamCallType?: string | null;
  streamChatCid?: string | null;
  slowModeSeconds?: number;
  bannedWords?: string[];
  isLive?: boolean;
  isMature?: boolean;
}

export interface LandscapeStream {
  id: string;
  hostId?: string;
  hostHandle?: string;
  streamerName: string;
  streamerAvatar: string;
  verified: boolean;
  game: string;
  category: string;
  title: string;
  viewers: string;
  thumbnail: string;
  bannerImage: string;
  videoUrl?: string;
  tags: string[];
  isLive: boolean;
  isMature?: boolean;
  streamCallId?: string | null;
  streamCallType?: string | null;
  streamChatCid?: string | null;
  slowModeSeconds?: number;
  bannedWords?: string[];
  fps?: number;
  bitrate?: string;
  uptime?: string;
  subGoal?: { current: number; total: number };
}

export interface TwitchStream {
  id: string;
  hostId?: string;
  title: string;
  streamerName: string;
  streamerHandle?: string;
  streamerAvatar: string;
  verified?: boolean;
  game: string;
  viewers: string;
  thumbnail: string;
  videoPreviewUrl?: string;
  webcamUrl?: string;
  tags: string[];
  isFeatured?: boolean;
  isPartner?: boolean;
  streamCallId?: string | null;
  streamCallType?: string | null;
  streamChatCid?: string | null;
  slowModeSeconds?: number;
  bannedWords?: string[];
}

export type ArticleCategory =
  | 'All'
  | 'Independent Media'
  | 'World News'
  | 'Technology'
  | 'Science & Climate'
  | 'Culture & Music'
  | 'Business & Economy'
  | 'Investigations'
  | 'Opinion & Essays';

export type ArticleSourceType =
  | 'All Sources'
  | 'Independent Media'
  | 'Global Wire'
  | 'Investigative Desk'
  | 'Tech & Science'
  | 'Cultural Journal';

export interface NewsArticle {
  id: string;
  slug: string;
  title: string;
  deck: string;
  category: Exclude<ArticleCategory, 'All'>;
  sourceType: Exclude<ArticleSourceType, 'All Sources'>;
  publication: string;
  author: string;
  authorRole: string;
  publishedDate: string;
  readTime: string;
  coverImage?: string;
  figureCaption?: string;
  pullQuote: string;
  keyTakeaways: string[];
  paragraphs: string[];
  footnotes?: string[];
  featuredTier?: 'lead' | 'secondary' | 'archive';
}

export type FeedSortOption = 'newest' | 'trending';

export interface PaginatedResult<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
  page: number;
  pageSize: number;
}

export interface ThemeConfig {
  appName: string;
  appDescription: string;
  // Legacy aliases supported
  blogTitle?: string;
  blogDescription?: string;
  themeMode: 'dark' | 'light';
  accentColor: string; // e.g. '#FF6A39' ember orange
  gridColumns: 3 | 4 | 2;
  showSubscriptions: boolean;
  showComments: boolean;
  enableMonetization: boolean;
  creatorRevSharePercent: number; // e.g. 70
  enableLiveGifting: boolean;
  channelName: string;
  channelHandle: string;
  enableVideoModal: boolean;
  sidebarCollapsed: boolean;
}

// ---------------------------------------------------------------------------
// Monetization & Virtual Currency ("Hype Points") System
// ---------------------------------------------------------------------------

export type HypeTransactionType =
  | 'purchase'
  | 'gift_sent'
  | 'gift_received'
  | 'tip_sent'
  | 'tip_received'
  | 'pin_chat'
  | 'subscription'
  | 'payout'
  | 'grant'
  | 'refund';

export interface HypeTransaction {
  id: string;
  userId: string;
  type: HypeTransactionType;
  amount: number; // positive = credit, negative = debit
  relatedUserId?: string;
  relatedUserName?: string;
  relatedContentId?: string;
  stripePaymentId?: string;
  description: string;
  createdAt: string;
}

export interface HypePack {
  id: string;
  points: number;
  priceUsd: number;
  priceCents: number;
  bonusPercentage: number;
  isPopular?: boolean;
  isBestValue?: boolean;
  badge?: string;
}

export interface GiftTierItem {
  id: string;
  name: string;
  icon: string;
  hypeCost: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
  animationType: 'spark' | 'flame' | 'rocket' | 'dragon' | 'hammer' | 'crown';
  soundFx?: string;
  hypeScoreBoost: number; // For Live Battles
}

export interface LiveGiftEvent {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  recipientId: string;
  recipientName: string;
  broadcastId?: string;
  battleId?: string;
  gift: GiftTierItem;
  amount: number; // count
  totalHypeCost: number;
  timestamp: string;
}

export interface SubscriptionPerk {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface SubscriptionTier {
  id: string;
  creatorId: string;
  tierNumber: 1 | 2 | 3;
  name: string;
  priceCents: number;
  priceFormatted: string;
  badgeIcon: string;
  colorTheme: string;
  perks: SubscriptionPerk[];
  subscriberCount?: number;
}

export interface UserSubscription {
  id: string;
  subscriberId: string;
  creatorId: string;
  creatorName: string;
  creatorAvatar: string;
  creatorHandle: string;
  tierId: string;
  tierName: string;
  tierNumber: 1 | 2 | 3;
  badgeIcon: string;
  status: 'active' | 'canceled' | 'past_due';
  giftedBy?: string;
  giftedByName?: string;
  currentPeriodEnd: string;
  createdAt: string;
}

export interface SuperThanksTip {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  creatorId: string;
  videoId?: string;
  postId?: string;
  amountCents: number;
  amountFormatted: string;
  message: string;
  stripePaymentId?: string;
  pinnedUntil: string;
  createdAt: string;
  colorTier: 'blue' | 'cyan' | 'green' | 'yellow' | 'orange' | 'magenta' | 'red';
}

export interface PinnedPaidChat {
  id: string;
  broadcastId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  message: string;
  hypeCost: number;
  pinDurationSeconds: number;
  tierColor: 'blue' | 'cyan' | 'green' | 'yellow' | 'orange' | 'magenta' | 'red';
  createdAt: string;
  expiresAt: string;
}

export interface CreatorMediaKit {
  creatorId: string;
  categories: string[];
  bio: string;
  totalReach: number;
  engagementRate: number;
  monthlyViews: number;
  isOpenToBrandDeals: boolean;
  rateCard: {
    dedicatedVideoCents: number;
    shortIntegrationCents: number;
    streamShoutoutCents: number;
    pinnedCommentCents: number;
  };
  pastSponsors?: string[];
  contactEmail: string;
}

export interface BrandDealRequest {
  id: string;
  brandName: string;
  brandContactEmail: string;
  creatorId: string;
  dealType: 'dedicated_video' | 'short_integration' | 'stream_shoutout' | 'pinned_comment' | 'custom';
  budgetCents: number;
  budgetFormatted: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface CreatorPayout {
  id: string;
  creatorId: string;
  amountCents: number;
  amountFormatted: string;
  feeCents: number;
  netAmountFormatted: string;
  destination: string;
  stripeTransferId?: string;
  status: 'pending' | 'paid' | 'failed';
  createdAt: string;
}

export interface MonetizationEligibility {
  isEligible: boolean;
  accountAgeDays: number;
  requiredAccountAgeDays: number;
  viewsLast30Days: number;
  requiredViewsLast30Days: number;
  postsLast30Days: number;
  requiredPostsLast30Days: number;
  communityStrikes: number;
  maxAllowedStrikes: number;
  ageVerified: boolean;
  completionPercentage: number;
}

// ---------------------------------------------------------------------------
// Social Engagement & Platform Extension Types
// ---------------------------------------------------------------------------

export interface BookmarkItem {
  id: string;
  userId: string;
  videoId?: string;
  postId?: string;
  itemType: 'video' | 'short' | 'photo';
  title: string;
  thumbnail: string;
  creatorName: string;
  creatorAvatar: string;
  createdAt: string;
}

export interface RepostItem {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  targetId: string;
  itemType: 'video' | 'short' | 'post';
  caption?: string;
  createdAt: string;
}

export interface ThreadedCommentItem {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  authorHandle: string;
  authorVerified?: boolean;
  videoId?: string;
  postId?: string;
  parentCommentId?: string | null;
  body: string;
  likes: number;
  isLiked?: boolean;
  timeAgo: string;
  createdAt: string;
  replies?: ThreadedCommentItem[];
}

export type NotificationType =
  | 'like'
  | 'follow'
  | 'comment'
  | 'reply'
  | 'repost'
  | 'mention'
  | 'gift'
  | 'tip'
  | 'live_start';

export interface NotificationItem {
  id: string;
  recipientId: string;
  actorId: string;
  actorName: string;
  actorHandle: string;
  actorAvatar: string;
  type: NotificationType;
  targetId?: string;
  targetTitle?: string;
  targetThumbnail?: string;
  message?: string;
  isRead: boolean;
  createdAt: string;
}

export interface DirectMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  body: string;
  createdAt: string;
  status?: 'sending' | 'sent' | 'read';
}

export interface Conversation {
  id: string;
  participantId: string;
  participantName: string;
  participantHandle: string;
  participantAvatar: string;
  participantVerified?: boolean;
  isOnline?: boolean;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount: number;
  updatedAt: string;
}

export interface HashtagItem {
  id: string;
  tag: string;
  usageCount: number;
  viewsCount?: string;
  description?: string;
  bannerImage?: string;
  trendingRank?: number;
}

export type ReportTargetType =
  | 'video'
  | 'short'
  | 'post'
  | 'comment'
  | 'profile'
  | 'broadcast';

export type ReportReason =
  | 'spam'
  | 'harassment'
  | 'hate'
  | 'sexual_content'
  | 'violence'
  | 'copyright'
  | 'self_harm'
  | 'other';

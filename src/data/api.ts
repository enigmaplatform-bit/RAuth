import {
  VideoPost,
  ShortPost,
  ExplorePost,
  LandscapeStream,
  CasualLiveBroadcast,
  LiveBattle,
  SkillCard,
  NewsArticle,
  FeedSortOption,
  PaginatedResult,
  ThreadedCommentItem,
  BookmarkItem,
  NotificationItem
} from '../types';
import {
  supabase,
  isSupabaseConfigured,
  isDemoModeEnabled,
  DbProfile,
  DbVideo,
  DbBroadcast,
  DbPost,
  DbBattle,
  DbArticle
} from '../lib/supabase';
import { useSafetyStore } from '../stores/useSafetyStore';

export const PAGE_SIZE = 20;
export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const SKILL_CARDS: SkillCard[] = [
  {
    id: 'card-hype-boost',
    name: 'Hype Surge',
    icon: '⚡',
    description: '+150 Hype Points & 5s Boost Aura',
    manaCost: 30,
    hypeBoost: 15,
    effect: 'boost',
    cooldownSeconds: 8
  },
  {
    id: 'card-aegis-shield',
    name: 'Aegis Shield',
    icon: '🛡️',
    description: 'Absorbs next 2 enemy gift attacks for 6 seconds',
    manaCost: 45,
    hypeBoost: 5,
    effect: 'shield',
    cooldownSeconds: 12
  },
  {
    id: 'card-combo-multiplier',
    name: '2x Multiplier',
    icon: '🔥',
    description: 'Doubles all incoming viewer gifts for 10 seconds',
    manaCost: 60,
    hypeBoost: 25,
    effect: 'combo',
    cooldownSeconds: 15
  },
  {
    id: 'card-frost-freeze',
    name: 'Glacial Freeze',
    icon: '❄️',
    description: 'Freezes opponent hype gains for 4 seconds',
    manaCost: 50,
    hypeBoost: 10,
    effect: 'freeze',
    cooldownSeconds: 14
  }
];

// ---------------------------------------------------------------------------
// Demo-only runtime cache (hydrated lazily ONLY when VITE_DEMO_MODE=true)
// ---------------------------------------------------------------------------
let demoVideosCache: VideoPost[] | null = null;
let demoShortsCache: ShortPost[] | null = null;
let demoExploreCache: ExplorePost[] | null = null;

async function getDemoVideos(): Promise<VideoPost[]> {
  if (!demoVideosCache) {
    const mod = await import('./mockPosts');
    demoVideosCache = [...mod.INITIAL_POSTS];
  }
  return demoVideosCache;
}

async function getDemoShorts(): Promise<ShortPost[]> {
  if (!demoShortsCache) {
    const mod = await import('./mockShorts');
    demoShortsCache = [...mod.INITIAL_SHORTS];
  }
  return demoShortsCache;
}

async function getDemoExplore(): Promise<ExplorePost[]> {
  if (!demoExploreCache) {
    const mod = await import('./mockExplore');
    demoExploreCache = [...mod.INITIAL_EXPLORE_POSTS];
  }
  return demoExploreCache;
}

// ---------------------------------------------------------------------------
// Formatting & Mapping Helpers
// ---------------------------------------------------------------------------

export function formatCount(num: number | undefined | null): string {
  const n = Number(num || 0);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}

export function formatRelativeTime(isoString?: string | null): string {
  if (!isoString) return 'Just now';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 86400 * 30) return `${Math.floor(diffSec / 86400)}d ago`;
  return date.toLocaleDateString();
}

export function extractYoutubeId(url?: string | null): string | undefined {
  if (!url) return undefined;
  const regExp = /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2] && match[2].length === 11 ? match[2] : undefined;
}

export function mapDbVideoToVideoPost(
  row: DbVideo & { author?: DbProfile | null; author_handle?: string; author_display_name?: string; author_avatar_url?: string; author_verified?: boolean }
): VideoPost {
  const authorHandle = row.author?.handle || row.author_handle || 'creator';
  const authorName = row.author?.display_name || row.author_display_name || authorHandle;
  const authorAvatar =
    row.author?.avatar_url ||
    row.author_avatar_url ||
    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(authorHandle)}`;
  const authorVerified = Boolean(row.author?.verified ?? row.author_verified);
  const ytId = extractYoutubeId(row.video_url);

  return {
    id: row.id,
    title: row.title,
    url: row.video_url || '',
    videoUrl: row.video_url || undefined,
    youtubeId: ytId,
    thumbnail:
      row.thumbnail_url ||
      (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80'),
    duration: row.duration || '0:00',
    views: `${formatCount(row.views)} views`,
    publishedTime: formatRelativeTime(row.created_at),
    category: row.category || 'General',
    description: row.description || '',
    likes: Number(row.likes || 0),
    commentsCount: 0,
    isMature: Boolean(row.is_mature),
    ageRestricted: Boolean(row.is_mature),
    author: {
      id: row.author_id,
      name: authorName,
      handle: authorHandle,
      avatar: authorAvatar,
      verified: authorVerified
    },
    comments: []
  };
}

export function mapDbVideoToShortPost(
  row: DbVideo & { author?: DbProfile | null },
  likedSet?: Set<string>,
  bookmarkedSet?: Set<string>,
  followingSet?: Set<string>
): ShortPost {
  const handleRaw = row.author?.handle || 'creator';
  const handle = handleRaw.startsWith('@') ? handleRaw : `@${handleRaw}`;
  const likesNum = Number(row.likes || 0);
  const tagMatches = `${row.title || ''} ${row.description || ''}`.match(/#[a-zA-Z0-9_]+/g) || [];

  return {
    id: row.id,
    creator: {
      id: row.author_id,
      name: row.author?.display_name || handleRaw,
      handle,
      avatar:
        row.author?.avatar_url ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(handleRaw)}`,
      verified: Boolean(row.author?.verified),
      isFollowing: followingSet ? followingSet.has(row.author_id) : false
    },
    overlayText: row.title,
    caption: row.description || row.title,
    tags: tagMatches.length > 0 ? tagMatches : row.category ? [`#${row.category.toLowerCase().replace(/\s+/g, '')}`] : [],
    audioTrack: 'Original Sound',
    videoUrl: row.video_url || undefined,
    posterUrl:
      row.thumbnail_url ||
      'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&auto=format&fit=crop&q=80',
    likes: likesNum,
    likesFormatted: formatCount(likesNum),
    commentsCount: 0,
    commentsCountFormatted: '0',
    bookmarksCount: 0,
    bookmarksCountFormatted: '0',
    sharesCount: 0,
    sharesCountFormatted: '0',
    isLiked: likedSet ? likedSet.has(row.id) : false,
    isBookmarked: bookmarkedSet ? bookmarkedSet.has(row.id) : false,
    isMature: Boolean(row.is_mature),
    comments: []
  };
}

export function mapDbPostToExplorePost(
  row: DbPost & { author?: DbProfile | null },
  likedSet?: Set<string>,
  followingSet?: Set<string>
): ExplorePost {
  const handleRaw = row.author?.handle || 'creator';
  const likesNum = Number(row.likes || 0);
  const caption = row.caption || '';
  const tags = caption.match(/#[a-zA-Z0-9_]+/g) || [];

  return {
    id: row.id,
    type: row.post_type || (row.video_url ? 'video' : 'photo'),
    images: row.image_url ? [row.image_url] : [],
    videoUrl: row.video_url || undefined,
    creator: {
      id: row.author_id,
      name: row.author?.display_name || handleRaw,
      handle: handleRaw,
      avatar:
        row.author?.avatar_url ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(handleRaw)}`,
      verified: Boolean(row.author?.verified),
      isFollowing: followingSet ? followingSet.has(row.author_id) : false
    },
    caption,
    tags,
    likes: likesNum,
    likesFormatted: formatCount(likesNum),
    commentsCount: 0,
    commentsCountFormatted: '0',
    timeAgo: formatRelativeTime(row.created_at),
    category: row.category || 'Daily Life',
    isLiked: likedSet ? likedSet.has(row.id) : false,
    isSaved: false,
    isMature: Boolean(row.is_mature),
    comments: []
  };
}

export function mapDbBroadcastToLandscapeStream(
  row: DbBroadcast & { host?: DbProfile | null }
): LandscapeStream {
  const hostName = row.host?.display_name || row.host?.handle || 'Creator';
  const viewerNum = Number(row.viewer_count || 0);
  const thumb =
    row.preview_image ||
    'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&auto=format&fit=crop&q=80';

  return {
    id: row.id,
    hostId: row.host_id,
    hostHandle: row.host?.handle || hostName.toLowerCase(),
    streamerName: hostName,
    streamerAvatar:
      row.host?.avatar_url ||
      `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(hostName)}`,
    verified: Boolean(row.host?.verified),
    game: row.category || 'Just Chatting',
    category: row.category || 'Just Chatting',
    title: row.title,
    viewers: `${formatCount(viewerNum)} viewers`,
    thumbnail: thumb,
    bannerImage: thumb,
    videoUrl: row.video_url || undefined,
    tags: Array.isArray(row.tags) && row.tags.length > 0 ? row.tags : [row.category || 'LIVE'],
    isLive: Boolean(row.is_live),
    isMature: Boolean(row.is_mature),
    streamCallId: row.stream_call_id || null,
    streamCallType: row.stream_call_type || 'livestream',
    streamChatCid: row.stream_chat_cid || (row.stream_call_id ? `livestream:${row.stream_call_id}` : null),
    slowModeSeconds: Number(row.slow_mode_seconds || 0),
    bannedWords: Array.isArray(row.banned_words) ? row.banned_words : [],
    fps: 60,
    bitrate: '6500 kbps',
    uptime: formatRelativeTime(row.started_at || row.created_at)
  };
}

export function mapDbBroadcastToCasualLive(
  row: DbBroadcast & { host?: DbProfile | null }
): CasualLiveBroadcast {
  const hostHandle = row.host?.handle || 'creator';
  const viewerNum = Number(row.viewer_count || 0);
  return {
    id: row.id,
    hostId: row.host_id,
    hostName: row.host?.display_name || hostHandle,
    hostHandle: hostHandle.startsWith('@') ? hostHandle : `@${hostHandle}`,
    hostAvatar:
      row.host?.avatar_url ||
      `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(hostHandle)}`,
    verified: Boolean(row.host?.verified),
    title: row.title,
    topic: row.category || 'Live',
    viewerCount: formatCount(viewerNum),
    likes: 0,
    previewImage:
      row.preview_image ||
      'https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=800&auto=format&fit=crop&q=80',
    videoUrl: row.video_url || undefined,
    streamCallId: row.stream_call_id || null,
    streamCallType: row.stream_call_type || 'livestream',
    streamChatCid: row.stream_chat_cid || (row.stream_call_id ? `livestream:${row.stream_call_id}` : null),
    slowModeSeconds: Number(row.slow_mode_seconds || 0),
    bannedWords: Array.isArray(row.banned_words) ? row.banned_words : [],
    isLive: Boolean(row.is_live),
    isMature: Boolean(row.is_mature)
  };
}

export function mapDbBattleToLiveBattle(row: DbBattle): LiveBattle {
  const left = row.creator_left;
  const right = row.creator_right;
  const scoreLeft = Number(row.score_left || 0);
  const scoreRight = Number(row.score_right || 0);
  const totalScore = scoreLeft + scoreRight;
  const hypeBalance = totalScore > 0 ? Math.max(5, Math.min(95, Math.round((scoreLeft / totalScore) * 100))) : 50;
  const endsMs = row.round_ends_at ? new Date(row.round_ends_at).getTime() : 0;
  const roundTimeLeft =
    row.status === 'completed'
      ? 0
      : endsMs > 0
      ? Math.max(0, Math.ceil((endsMs - Date.now()) / 1000))
      : Number(row.round_duration_seconds || 180);

  return {
    id: row.id,
    title: row.title,
    category: row.category || 'Arena Clash',
    viewerCount: String(row.viewer_count || 0),
    round: row.round || 1,
    maxRounds: row.max_rounds || 3,
    roundTimeLeft,
    roundStartedAt: row.round_started_at || null,
    roundEndsAt: row.round_ends_at || null,
    roundDurationSeconds: row.round_duration_seconds || 180,
    status: (row.status as LiveBattle['status']) || 'live',
    winnerSide: row.winner_side || null,
    streamCallId: row.stream_call_id || null,
    streamCallType: row.stream_call_type || 'livestream',
    hypeBalance,
    creatorLeft: {
      id: row.creator_left_id,
      name: left?.display_name || left?.handle || 'Challenger 1',
      handle: left?.handle ? (left.handle.startsWith('@') ? left.handle : `@${left.handle}`) : '@challenger1',
      avatar:
        left?.avatar_url ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(row.creator_left_id)}`,
      verified: Boolean(left?.verified),
      score: scoreLeft,
      streak: 0,
      currentCombo: 0,
      activeCards: [],
      poster:
        left?.banner_url ||
        left?.avatar_url ||
        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80'
    },
    creatorRight: {
      id: row.creator_right_id,
      name: right?.display_name || right?.handle || 'Challenger 2',
      handle: right?.handle ? (right.handle.startsWith('@') ? right.handle : `@${right.handle}`) : '@challenger2',
      avatar:
        right?.avatar_url ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(row.creator_right_id)}`,
      verified: Boolean(right?.verified),
      score: scoreRight,
      streak: 0,
      currentCombo: 0,
      activeCards: [],
      poster:
        right?.banner_url ||
        right?.avatar_url ||
        'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80'
    }
  };
}

export function mapDbArticleToNewsArticle(row: DbArticle): NewsArticle {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    deck: row.deck || '',
    category: (row.category || 'Independent Media') as NewsArticle['category'],
    sourceType: (row.source_type || 'Independent Media') as NewsArticle['sourceType'],
    publication: row.publication || 'Rauth Dispatch',
    author: row.author_name || 'Editorial Desk',
    authorRole: row.author_role || 'Correspondent',
    publishedDate: row.published_date || formatRelativeTime(row.created_at),
    readTime: row.read_time || '5 min read',
    coverImage: row.cover_image || undefined,
    figureCaption: row.figure_caption || undefined,
    pullQuote: row.pull_quote || '',
    keyTakeaways: Array.isArray(row.key_takeaways) ? row.key_takeaways : [],
    paragraphs: Array.isArray(row.paragraphs) ? row.paragraphs : [],
    footnotes: Array.isArray(row.footnotes) ? row.footnotes : undefined,
    featuredTier: row.featured_tier || 'archive'
  };
}

// ---------------------------------------------------------------------------
// 1. Videos Feed (Paginated: 20 items per page, newest | trending)
// ---------------------------------------------------------------------------

export interface GetPostsOptions {
  page?: number;
  pageSize?: number;
  cursor?: string | null;
  category?: string;
  sort?: FeedSortOption;
  searchQuery?: string;
}

export async function getPostsPaginated(
  options: GetPostsOptions = {}
): Promise<PaginatedResult<VideoPost>> {
  const {
    page = 1,
    pageSize = PAGE_SIZE,
    cursor = null,
    category = 'All',
    sort = 'newest',
    searchQuery = ''
  } = options;

  if (isDemoModeEnabled && !isSupabaseConfigured) {
    let pool = [...(await getDemoVideos())];
    if (category && category !== 'All' && category !== 'Recently uploaded' && category !== 'New to you') {
      const catLow = category.toLowerCase();
      pool = pool.filter(
        (p) => p.category.toLowerCase() === catLow || p.title.toLowerCase().includes(catLow)
      );
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      pool = pool.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.author.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }
    if (sort === 'trending') {
      pool.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    }
    const start = cursor ? Number(cursor) || 0 : (page - 1) * pageSize;
    const slice = pool.slice(start, start + pageSize);
    const hasMore = start + pageSize < pool.length;
    return {
      items: slice,
      nextCursor: hasMore ? String(start + pageSize) : null,
      hasMore,
      page,
      pageSize
    };
  }

  if (!isSupabaseConfigured) {
    return { items: [], nextCursor: null, hasMore: false, page, pageSize };
  }

  try {
    const safety = useSafetyStore.getState();
    let query = supabase
      .from('videos')
      .select('*, author:profiles!videos_author_id_fkey(*)')
      .eq('is_short', false)
      .eq('is_removed', false);

    if (safety.hideMatureContent) {
      query = query.eq('is_mature', false);
    }

    if (category && category !== 'All' && category !== 'Recently uploaded' && category !== 'New to you') {
      query = query.or(`category.ilike.%${category}%,title.ilike.%${category}%`);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim();
      query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%,category.ilike.%${q}%`);
    }

    if (sort === 'trending') {
      query = query
        .order('views', { ascending: false })
        .order('likes', { ascending: false })
        .order('created_at', { ascending: false });
      const offset = (page - 1) * pageSize;
      query = query.range(offset, offset + pageSize);
    } else {
      query = query.order('created_at', { ascending: false });
      if (cursor) {
        query = query.lt('created_at', cursor).limit(pageSize + 1);
      } else {
        const offset = (page - 1) * pageSize;
        query = query.range(offset, offset + pageSize);
      }
    }

    const { data, error } = await query;
    if (error) {
      console.error('Supabase getPostsPaginated error:', error);
      return { items: [], nextCursor: null, hasMore: false, page, pageSize };
    }

    const rows = ((data || []) as Array<DbVideo & { author?: DbProfile | null }>).filter(
      (r) => !safety.isUserHidden(r.author_id) && r.author?.account_status !== 'banned'
    );
    const hasMore = rows.length > pageSize;
    const trimmed = hasMore ? rows.slice(0, pageSize) : rows;
    const nextCursor =
      hasMore && trimmed.length > 0 && sort === 'newest'
        ? trimmed[trimmed.length - 1].created_at || null
        : hasMore
        ? String(page + 1)
        : null;

    return {
      items: trimmed.map(mapDbVideoToVideoPost),
      nextCursor,
      hasMore,
      page,
      pageSize
    };
  } catch (err) {
    console.error('Error fetching paginated posts:', err);
    return { items: [], nextCursor: null, hasMore: false, page, pageSize };
  }
}

export async function getPosts(sort: FeedSortOption = 'newest'): Promise<VideoPost[]> {
  const res = await getPostsPaginated({ page: 1, pageSize: PAGE_SIZE, sort });
  return res.items;
}

export async function getInfinitePostsBatch(
  page: number,
  size = PAGE_SIZE,
  category?: string,
  sort: FeedSortOption = 'newest'
): Promise<VideoPost[]> {
  const res = await getPostsPaginated({ page, pageSize: size, category, sort });
  return res.items;
}

export async function getPostById(id: string): Promise<VideoPost | undefined> {
  if (isDemoModeEnabled && !isSupabaseConfigured) {
    const videos = await getDemoVideos();
    const match = videos.find((p) => p.id === id);
    if (match) return match;
    const mod = await import('./mockTwitch');
    const stream = [...mod.FEATURED_CAROUSEL_STREAMS, ...mod.LIVE_TWITCH_STREAMS].find((s) => s.id === id);
    if (stream) {
      return {
        id: stream.id,
        title: stream.title,
        url: stream.videoPreviewUrl || '',
        videoUrl: stream.videoPreviewUrl,
        description: `Live broadcast on Rauth by ${stream.streamerName}. Category: ${stream.game}.`,
        thumbnail: stream.thumbnail,
        duration: 'LIVE',
        durationIcon: 'live',
        views: stream.viewers,
        publishedTime: 'Live now',
        category: stream.game,
        author: {
          name: stream.streamerName,
          handle: stream.streamerHandle || stream.streamerName.toLowerCase(),
          avatar: stream.streamerAvatar,
          verified: Boolean(stream.verified)
        },
        likes: 0,
        commentsCount: 0,
        comments: []
      };
    }
    return undefined;
  }

  if (!isSupabaseConfigured || !UUID_REGEX.test(id)) {
    return undefined;
  }

  try {
    const { data, error } = await supabase
      .from('videos')
      .select('*, author:profiles!videos_author_id_fkey(*)')
      .eq('id', id)
      .maybeSingle();

    if (!error && data) {
      return mapDbVideoToVideoPost(data as DbVideo & { author?: DbProfile | null });
    }

    const { data: broadcastRow } = await supabase
      .from('broadcasts')
      .select('*, host:profiles!broadcasts_host_id_fkey(*)')
      .eq('id', id)
      .maybeSingle();

    if (broadcastRow) {
      const b = broadcastRow as DbBroadcast & { host?: DbProfile | null };
      const mapped = mapDbBroadcastToLandscapeStream(b);
      return {
        id: mapped.id,
        title: mapped.title,
        url: mapped.videoUrl || '',
        videoUrl: mapped.videoUrl,
        description: `Live broadcast on Rauth by ${mapped.streamerName}. Category: ${mapped.category}.`,
        thumbnail: mapped.thumbnail,
        duration: mapped.isLive ? 'LIVE' : '0:00',
        durationIcon: mapped.isLive ? 'live' : undefined,
        views: mapped.viewers,
        publishedTime: mapped.uptime || 'Live now',
        category: mapped.category,
        author: {
          id: mapped.hostId,
          name: mapped.streamerName,
          handle: mapped.hostHandle,
          avatar: mapped.streamerAvatar,
          verified: mapped.verified
        },
        likes: 0,
        commentsCount: 0,
        comments: []
      };
    }
  } catch (err) {
    console.error('Error fetching post by id:', err);
  }

  return undefined;
}

export async function addPost(post: VideoPost): Promise<VideoPost> {
  if (isDemoModeEnabled && !isSupabaseConfigured) {
    const current = await getDemoVideos();
    demoVideosCache = [post, ...current];
    return post;
  }

  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured. Cannot publish video.');
  }

  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Please sign in to publish a video.');
  }

  const { data: inserted, error } = await supabase
    .from('videos')
    .insert({
      author_id: user.id,
      title: post.title,
      description: post.description || '',
      category: post.category || 'General',
      thumbnail_url: post.thumbnail,
      video_url: post.videoUrl || (post.url && post.url !== '#' ? post.url : null),
      duration: post.duration || '0:00',
      is_short: false,
      is_mature: Boolean(post.isMature || post.ageRestricted)
    })
    .select('*, author:profiles!videos_author_id_fkey(*)')
    .single();

  if (error || !inserted) {
    throw new Error(error?.message || 'Failed to publish video');
  }

  // Register hashtags in hashtags & video_hashtags tables
  const extracted = Array.from(
    new Set([
      ...(`${post.title} ${post.description || ''}`.match(/#[a-zA-Z0-9_]+/g) || []).map((t) =>
        t.replace(/^#/, '').toLowerCase()
      ),
      ...(post.tags || []).map((t) => t.replace(/^#/, '').toLowerCase())
    ])
  ).filter(Boolean);

  for (const tag of extracted.slice(0, 10)) {
    try {
      const { data: tagId } = await supabase.rpc('increment_hashtag_usage', { p_tag: tag });
      if (tagId) {
        await supabase
          .from('video_hashtags')
          .upsert({ video_id: inserted.id, hashtag_id: tagId }, { onConflict: 'video_id,hashtag_id' });
      }
    } catch {
      // Non-fatal hashtag sync error
    }
  }

  return mapDbVideoToVideoPost(inserted as DbVideo & { author?: DbProfile | null });
}

export async function incrementVideoViews(videoId: string): Promise<number> {
  if (!isSupabaseConfigured || !UUID_REGEX.test(videoId)) return 0;
  try {
    const { data, error } = await supabase.rpc('increment_video_views', { p_video_id: videoId });
    if (error) {
      console.warn('increment_video_views RPC error:', error.message);
      return 0;
    }
    return Number(data || 0);
  } catch {
    return 0;
  }
}

export async function toggleVideoLike(videoId: string): Promise<{ liked: boolean; likes: number }> {
  if (isDemoModeEnabled && !isSupabaseConfigured) {
    return { liked: true, likes: 1 };
  }
  if (!isSupabaseConfigured || !UUID_REGEX.test(videoId)) {
    throw new Error('Valid video ID and authentication required');
  }
  const { data, error } = await supabase.rpc('toggle_video_like', { p_video_id: videoId });
  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  return {
    liked: Boolean(row?.liked),
    likes: Number(row?.likes || 0)
  };
}

export async function hasLikedVideo(videoId: string, userId?: string): Promise<boolean> {
  if (!isSupabaseConfigured || !userId || !UUID_REGEX.test(videoId) || !UUID_REGEX.test(userId)) {
    return false;
  }
  const { data } = await supabase
    .from('video_likes')
    .select('video_id')
    .eq('user_id', userId)
    .eq('video_id', videoId)
    .maybeSingle();
  return Boolean(data);
}

export async function togglePostLike(postId: string): Promise<{ liked: boolean; likes: number }> {
  if (isDemoModeEnabled && !isSupabaseConfigured) {
    return { liked: true, likes: 1 };
  }
  if (!isSupabaseConfigured || !UUID_REGEX.test(postId)) {
    throw new Error('Valid post ID required');
  }
  const { data, error } = await supabase.rpc('toggle_post_like', { p_post_id: postId });
  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  return {
    liked: Boolean(row?.liked),
    likes: Number(row?.likes || 0)
  };
}

// ---------------------------------------------------------------------------
// 2. Shorts / Klips (Paginated: 20 items per page)
// ---------------------------------------------------------------------------

export async function getShorts(options: {
  page?: number;
  pageSize?: number;
  sort?: FeedSortOption;
} = {}): Promise<ShortPost[]> {
  const { page = 1, pageSize = PAGE_SIZE, sort = 'newest' } = options;

  if (isDemoModeEnabled && !isSupabaseConfigured) {
    const pool = [...(await getDemoShorts())];
    if (sort === 'trending') pool.sort((a, b) => b.likes - a.likes);
    const start = (page - 1) * pageSize;
    return pool.slice(start, start + pageSize);
  }

  if (!isSupabaseConfigured) return [];

  try {
    const safety = useSafetyStore.getState();
    let query = supabase
      .from('videos')
      .select('*, author:profiles!videos_author_id_fkey(*)')
      .eq('is_short', true)
      .eq('is_removed', false);

    if (safety.hideMatureContent) {
      query = query.eq('is_mature', false);
    }

    if (sort === 'trending') {
      query = query.order('likes', { ascending: false }).order('views', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    const offset = (page - 1) * pageSize;
    const { data, error } = await query.range(offset, offset + pageSize - 1);
    if (error || !data) return [];

    const rows = (data as Array<DbVideo & { author?: DbProfile | null }>).filter(
      (r) => !safety.isUserHidden(r.author_id) && r.author?.account_status !== 'banned'
    );
    const { data: authRes } = await supabase.auth.getUser();
    const uid = authRes?.user?.id;

    let likedSet: Set<string> | undefined;
    let bookmarkedSet: Set<string> | undefined;
    let followingSet: Set<string> | undefined;

    if (uid && rows.length > 0) {
      const videoIds = rows.map((r) => r.id);
      const authorIds = Array.from(new Set(rows.map((r) => r.author_id)));
      const [likesRes, bmsRes, followsRes] = await Promise.all([
        supabase.from('video_likes').select('video_id').eq('user_id', uid).in('video_id', videoIds),
        supabase.from('bookmarks').select('video_id').eq('user_id', uid).in('video_id', videoIds),
        supabase.from('follows').select('creator_id').eq('follower_id', uid).in('creator_id', authorIds)
      ]);
      likedSet = new Set((likesRes.data || []).map((x) => x.video_id));
      bookmarkedSet = new Set((bmsRes.data || []).map((x) => x.video_id));
      followingSet = new Set((followsRes.data || []).map((x) => x.creator_id));
    }

    return rows.map((r) => mapDbVideoToShortPost(r, likedSet, bookmarkedSet, followingSet));
  } catch (err) {
    console.error('Error fetching shorts:', err);
    return [];
  }
}

export async function getShortById(id: string): Promise<ShortPost | undefined> {
  if (isDemoModeEnabled && !isSupabaseConfigured) {
    const pool = await getDemoShorts();
    return pool.find((s) => s.id === id);
  }
  if (!isSupabaseConfigured || !UUID_REGEX.test(id)) return undefined;

  const { data, error } = await supabase
    .from('videos')
    .select('*, author:profiles!videos_author_id_fkey(*)')
    .eq('id', id)
    .maybeSingle();

  if (error || !data) return undefined;
  return mapDbVideoToShortPost(data as DbVideo & { author?: DbProfile | null });
}

// ---------------------------------------------------------------------------
// 3. Explore Posts (Paginated: 20 items per page)
// ---------------------------------------------------------------------------

export async function getExplorePosts(options: {
  page?: number;
  pageSize?: number;
  category?: string;
  sort?: FeedSortOption;
} = {}): Promise<ExplorePost[]> {
  const { page = 1, pageSize = PAGE_SIZE, category = 'All', sort = 'newest' } = options;

  if (isDemoModeEnabled && !isSupabaseConfigured) {
    let pool = [...(await getDemoExplore())];
    if (category && category !== 'All') {
      pool = pool.filter((p) => (p.category || '').toLowerCase() === category.toLowerCase());
    }
    if (sort === 'trending') pool.sort((a, b) => b.likes - a.likes);
    const start = (page - 1) * pageSize;
    return pool.slice(start, start + pageSize);
  }

  if (!isSupabaseConfigured) return [];

  try {
    const safety = useSafetyStore.getState();
    let query = supabase
      .from('posts')
      .select('*, author:profiles!posts_author_id_fkey(*)')
      .eq('is_removed', false);

    if (safety.hideMatureContent) {
      query = query.eq('is_mature', false);
    }

    if (category && category !== 'All') {
      query = query.ilike('category', category);
    }

    if (sort === 'trending') {
      query = query.order('likes', { ascending: false }).order('created_at', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    const offset = (page - 1) * pageSize;
    const { data, error } = await query.range(offset, offset + pageSize - 1);
    if (error || !data) return [];

    const rows = (data as Array<DbPost & { author?: DbProfile | null }>).filter(
      (r) => !safety.isUserHidden(r.author_id) && r.author?.account_status !== 'banned'
    );
    const { data: authRes } = await supabase.auth.getUser();
    const uid = authRes?.user?.id;
    let likedSet: Set<string> | undefined;
    let followingSet: Set<string> | undefined;

    if (uid && rows.length > 0) {
      const postIds = rows.map((r) => r.id);
      const authorIds = Array.from(new Set(rows.map((r) => r.author_id)));
      const [likesRes, followsRes] = await Promise.all([
        supabase.from('post_likes').select('post_id').eq('user_id', uid).in('post_id', postIds),
        supabase.from('follows').select('creator_id').eq('follower_id', uid).in('creator_id', authorIds)
      ]);
      likedSet = new Set((likesRes.data || []).map((x) => x.post_id));
      followingSet = new Set((followsRes.data || []).map((x) => x.creator_id));
    }

    return rows.map((r) => mapDbPostToExplorePost(r, likedSet, followingSet));
  } catch (err) {
    console.error('Error fetching explore posts:', err);
    return [];
  }
}

export async function getExplorePostById(id: string): Promise<ExplorePost | undefined> {
  if (isDemoModeEnabled && !isSupabaseConfigured) {
    const pool = await getDemoExplore();
    return pool.find((e) => e.id === id);
  }
  if (!isSupabaseConfigured || !UUID_REGEX.test(id)) return undefined;

  const { data, error } = await supabase
    .from('posts')
    .select('*, author:profiles!posts_author_id_fkey(*)')
    .eq('id', id)
    .maybeSingle();

  if (error || !data) return undefined;
  return mapDbPostToExplorePost(data as DbPost & { author?: DbProfile | null });
}

// ---------------------------------------------------------------------------
// 4. Broadcasts & Landscape Streams (Paginated: 20 items per page)
// ---------------------------------------------------------------------------

export async function getLandscapeStreams(options: {
  page?: number;
  pageSize?: number;
  category?: string;
} = {}): Promise<LandscapeStream[]> {
  const { page = 1, pageSize = PAGE_SIZE, category } = options;

  if (isDemoModeEnabled && !isSupabaseConfigured) {
    const mod = await import('./mockTwitch');
    const allStreams: LandscapeStream[] = [
      ...mod.FEATURED_CAROUSEL_STREAMS,
      ...mod.LIVE_TWITCH_STREAMS
    ].map((s, idx) => ({
      id: s.id,
      hostHandle: s.streamerHandle || s.streamerName.toLowerCase(),
      streamerName: s.streamerName,
      streamerAvatar: s.streamerAvatar,
      verified: Boolean(s.verified),
      game: s.game,
      category: s.game,
      title: s.title,
      viewers: s.viewers,
      thumbnail: s.thumbnail,
      bannerImage: s.thumbnail,
      videoUrl: s.videoPreviewUrl,
      tags: s.tags,
      isLive: true,
      fps: 60,
      bitrate: idx === 0 ? '8000 kbps' : '6500 kbps',
      uptime: idx === 0 ? '4h 18m' : '2h 10m',
      subGoal: { current: 1420, total: 2000 }
    }));
    const filtered =
      category && category !== 'All' && category !== 'For You'
        ? allStreams.filter((s) => s.category.toLowerCase().includes(category.toLowerCase()))
        : allStreams;
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }

  if (!isSupabaseConfigured) return [];

  try {
    const safety = useSafetyStore.getState();
    let query = supabase
      .from('broadcasts')
      .select('*, host:profiles!broadcasts_host_id_fkey(*)')
      .eq('is_live', true)
      .eq('is_removed', false)
      .order('viewer_count', { ascending: false })
      .order('created_at', { ascending: false });

    if (safety.hideMatureContent) {
      query = query.eq('is_mature', false);
    }

    if (category && category !== 'All' && category !== 'For You' && category !== 'Following') {
      query = query.ilike('category', `%${category}%`);
    }

    const offset = (page - 1) * pageSize;
    const { data, error } = await query.range(offset, offset + pageSize - 1);
    if (error || !data) return [];

    return (data as Array<DbBroadcast & { host?: DbProfile | null }>)
      .filter((r) => !safety.isUserHidden(r.host_id) && r.host?.account_status !== 'banned')
      .map(mapDbBroadcastToLandscapeStream);
  } catch (err) {
    console.error('Error fetching landscape streams:', err);
    return [];
  }
}

export async function getLandscapeStreamById(id: string): Promise<LandscapeStream | undefined> {
  if (isDemoModeEnabled && !isSupabaseConfigured) {
    const list = await getLandscapeStreams({ page: 1, pageSize: 50 });
    return list.find((s) => s.id === id);
  }
  if (!isSupabaseConfigured || !UUID_REGEX.test(id)) return undefined;

  const { data, error } = await supabase
    .from('broadcasts')
    .select('*, host:profiles!broadcasts_host_id_fkey(*)')
    .eq('id', id)
    .maybeSingle();

  if (error || !data) return undefined;
  return mapDbBroadcastToLandscapeStream(data as DbBroadcast & { host?: DbProfile | null });
}

export async function getCasualLiveBroadcasts(options: {
  page?: number;
  pageSize?: number;
} = {}): Promise<CasualLiveBroadcast[]> {
  const { page = 1, pageSize = PAGE_SIZE } = options;

  if (isDemoModeEnabled && !isSupabaseConfigured) {
    const streams = await getLandscapeStreams({ page, pageSize });
    return streams.map((s) => ({
      id: s.id,
      hostName: s.streamerName,
      hostHandle: `@${s.hostHandle || s.streamerName.toLowerCase()}`,
      hostAvatar: s.streamerAvatar,
      verified: s.verified,
      title: s.title,
      topic: s.category,
      viewerCount: s.viewers.replace(' viewers', ''),
      likes: 0,
      previewImage: s.thumbnail,
      videoUrl: s.videoUrl
    }));
  }

  if (!isSupabaseConfigured) return [];

  try {
    const safety = useSafetyStore.getState();
    const offset = (page - 1) * pageSize;
    let query = supabase
      .from('broadcasts')
      .select('*, host:profiles!broadcasts_host_id_fkey(*)')
      .eq('is_live', true)
      .eq('is_removed', false)
      .order('viewer_count', { ascending: false });

    if (safety.hideMatureContent) {
      query = query.eq('is_mature', false);
    }

    const { data, error } = await query.range(offset, offset + pageSize - 1);
    if (error || !data) return [];
    return (data as Array<DbBroadcast & { host?: DbProfile | null }>)
      .filter((r) => !safety.isUserHidden(r.host_id) && r.host?.account_status !== 'banned')
      .map(mapDbBroadcastToCasualLive);
  } catch {
    return [];
  }
}

export async function getCasualLiveById(id: string): Promise<CasualLiveBroadcast | undefined> {
  if (!isSupabaseConfigured || !UUID_REGEX.test(id)) return undefined;
  const { data } = await supabase
    .from('broadcasts')
    .select('*, host:profiles!broadcasts_host_id_fkey(*)')
    .eq('id', id)
    .maybeSingle();
  return data ? mapDbBroadcastToCasualLive(data as DbBroadcast & { host?: DbProfile | null }) : undefined;
}

export async function startLiveBroadcast(input: {
  title: string;
  category: string;
  previewImage?: string;
  streamCallId?: string;
  isMature?: boolean;
}): Promise<DbBroadcast | null> {
  if (!isSupabaseConfigured) return null;
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('broadcasts')
    .insert({
      host_id: user.id,
      title: input.title,
      category: input.category || 'Just Chatting',
      preview_image: input.previewImage || null,
      stream_call_id: input.streamCallId || null,
      is_live: true,
      is_mature: Boolean(input.isMature),
      viewer_count: 1
    })
    .select('*')
    .single();

  if (error) {
    console.error('Failed to start broadcast:', error);
    return null;
  }
  return data as DbBroadcast;
}

export async function endLiveBroadcast(broadcastId: string): Promise<void> {
  if (!isSupabaseConfigured || !UUID_REGEX.test(broadcastId)) return;
  await supabase.from('broadcasts').update({ is_live: false }).eq('id', broadcastId);
}

// ---------------------------------------------------------------------------
// 5. Live Battles (Paginated: 20 items per page)
// ---------------------------------------------------------------------------

export async function getLiveBattles(options: {
  page?: number;
  pageSize?: number;
  status?: string;
} = {}): Promise<LiveBattle[]> {
  const { page = 1, pageSize = PAGE_SIZE, status } = options;

  if (isDemoModeEnabled && !isSupabaseConfigured) {
    return [
      {
        id: 'battle-apex-showdown',
        title: 'Kai Cenat vs IShowSpeed - Mega Showdown',
        category: 'Just Chatting & Freestyle',
        viewerCount: '184.2K',
        round: 2,
        maxRounds: 3,
        roundTimeLeft: 145,
        hypeBalance: 54,
        creatorLeft: {
          id: 'creator-kai',
          name: 'Kai Cenat',
          handle: '@kaicenat',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
          verified: true,
          score: 18420,
          streak: 4,
          currentCombo: 7,
          activeCards: [SKILL_CARDS[0], SKILL_CARDS[2]],
          poster: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80'
        },
        creatorRight: {
          id: 'creator-speed',
          name: 'IShowSpeed',
          handle: '@ishowspeed',
          avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&auto=format&fit=crop&q=80',
          verified: true,
          score: 16950,
          streak: 2,
          currentCombo: 4,
          activeCards: [SKILL_CARDS[1], SKILL_CARDS[3]],
          poster: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80'
        }
      }
    ];
  }

  if (!isSupabaseConfigured) return [];

  try {
    let query = supabase
      .from('battles')
      .select(
        '*, creator_left:profiles!battles_creator_left_id_fkey(*), creator_right:profiles!battles_creator_right_id_fkey(*)'
      )
      .order('created_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    } else {
      query = query.in('status', ['live', 'active', 'upcoming']);
    }

    const offset = (page - 1) * pageSize;
    const { data, error } = await query.range(offset, offset + pageSize - 1);
    if (error || !data) return [];

    return (data as DbBattle[]).map(mapDbBattleToLiveBattle);
  } catch (err) {
    console.error('Error fetching live battles:', err);
    return [];
  }
}

export async function getLiveBattleById(id: string): Promise<LiveBattle | undefined> {
  if (isDemoModeEnabled && !isSupabaseConfigured) {
    const list = await getLiveBattles();
    return list.find((b) => b.id === id);
  }
  if (!isSupabaseConfigured || !UUID_REGEX.test(id)) return undefined;

  const { data, error } = await supabase
    .from('battles')
    .select(
      '*, creator_left:profiles!battles_creator_left_id_fkey(*), creator_right:profiles!battles_creator_right_id_fkey(*)'
    )
    .eq('id', id)
    .maybeSingle();

  if (error || !data) return undefined;
  return mapDbBattleToLiveBattle(data as DbBattle);
}

// ---------------------------------------------------------------------------
// 6. Follows & Subscriptions (Paginated: 20 items per page)
// ---------------------------------------------------------------------------

export interface SubscriptionChannelItem {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  verified: boolean;
  hasNew: boolean;
  subscribers?: string;
}

export async function getSubscriptions(
  userId?: string,
  options: { page?: number; pageSize?: number } = {}
): Promise<SubscriptionChannelItem[]> {
  const { page = 1, pageSize = PAGE_SIZE } = options;

  if (isDemoModeEnabled && !isSupabaseConfigured) {
    const mod = await import('./mockPosts');
    return mod.SUBSCRIPTION_CHANNELS.map((c, idx) => ({
      id: `demo-sub-${idx}`,
      name: c.name,
      handle: `@${c.name.toLowerCase().replace(/[^a-z0-9_]/g, '')}`,
      avatar: c.avatar,
      verified: true,
      hasNew: Boolean(c.hasNew),
      subscribers: c.subscribers
    }));
  }

  if (!isSupabaseConfigured || !userId || !UUID_REGEX.test(userId)) {
    return [];
  }

  try {
    const offset = (page - 1) * pageSize;
    const { data, error } = await supabase
      .from('follows')
      .select('creator_id, created_at, creator:profiles!follows_creator_id_fkey(*)')
      .eq('follower_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error || !data) return [];

    return data
      .map((row: { creator_id: string; creator?: DbProfile | DbProfile[] | null }) => {
        const prof = Array.isArray(row.creator) ? row.creator[0] : row.creator;
        if (!prof) return null;
        return {
          id: prof.id,
          name: prof.display_name || prof.handle,
          handle: prof.handle.startsWith('@') ? prof.handle : `@${prof.handle}`,
          avatar:
            prof.avatar_url ||
            `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(prof.handle)}`,
          verified: Boolean(prof.verified),
          hasNew: false
        };
      })
      .filter((x): x is SubscriptionChannelItem => x !== null);
  } catch (err) {
    console.error('Error fetching subscriptions:', err);
    return [];
  }
}

export async function isFollowingCreator(creatorId: string, followerId?: string): Promise<boolean> {
  if (!isSupabaseConfigured || !followerId || !UUID_REGEX.test(creatorId) || !UUID_REGEX.test(followerId)) {
    return false;
  }
  const { data } = await supabase
    .from('follows')
    .select('creator_id')
    .eq('follower_id', followerId)
    .eq('creator_id', creatorId)
    .maybeSingle();
  return Boolean(data);
}

export async function getCreatorFollowerCount(creatorId: string): Promise<number> {
  if (!isSupabaseConfigured || !UUID_REGEX.test(creatorId)) return 0;
  const { count } = await supabase
    .from('follows')
    .select('*', { count: 'exact', head: true })
    .eq('creator_id', creatorId);
  return count || 0;
}

export async function toggleFollowCreator(
  creatorId: string,
  currentlyFollowing: boolean
): Promise<boolean> {
  if (isDemoModeEnabled && !isSupabaseConfigured) {
    return !currentlyFollowing;
  }
  if (!isSupabaseConfigured || !UUID_REGEX.test(creatorId)) {
    throw new Error('Authentication and valid creator ID required');
  }
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Please sign in to follow creators.');
  if (user.id === creatorId) return false;

  if (currentlyFollowing) {
    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('follower_id', user.id)
      .eq('creator_id', creatorId);
    if (error) throw new Error(error.message);
    return false;
  }

  const { error } = await supabase
    .from('follows')
    .insert({ follower_id: user.id, creator_id: creatorId });
  if (error) throw new Error(error.message);
  return true;
}

// ---------------------------------------------------------------------------
// 7. Channel Lookup by Handle
// ---------------------------------------------------------------------------

export interface ChannelBundle {
  profile: DbProfile;
  followerCount: number;
  videos: DbVideo[];
  shorts: DbVideo[];
  broadcasts: DbBroadcast[];
  posts: DbPost[];
  battles: DbBattle[];
  isBlockedByOwner?: boolean;
}

export async function getChannelByHandle(rawHandle: string): Promise<ChannelBundle | null> {
  const cleanHandle = rawHandle.trim().replace(/^@+/, '').toLowerCase();
  if (!cleanHandle) return null;

  if (isSupabaseConfigured) {
    const { data: profileData, error } = await supabase
      .from('profiles')
      .select('*')
      .ilike('handle', cleanHandle)
      .maybeSingle();

    if (!error && profileData) {
      const safety = useSafetyStore.getState();
      const isBlockedByOwner = safety.isBlockedByUser(profileData.id);
      if (isBlockedByOwner) {
        return {
          profile: profileData as DbProfile,
          followerCount: 0,
          videos: [],
          shorts: [],
          broadcasts: [],
          posts: [],
          battles: [],
          isBlockedByOwner: true
        };
      }

      const [
        { count: followers },
        { data: videoRows },
        { data: shortRows },
        { data: broadcastRows },
        { data: postRows },
        { data: battleRows }
      ] = await Promise.all([
        supabase
          .from('follows')
          .select('*', { count: 'exact', head: true })
          .eq('creator_id', profileData.id),
        supabase
          .from('videos')
          .select('*')
          .eq('author_id', profileData.id)
          .eq('is_short', false)
          .eq('is_removed', false)
          .order('created_at', { ascending: false })
          .limit(PAGE_SIZE),
        supabase
          .from('videos')
          .select('*')
          .eq('author_id', profileData.id)
          .eq('is_short', true)
          .eq('is_removed', false)
          .order('created_at', { ascending: false })
          .limit(PAGE_SIZE),
        supabase
          .from('broadcasts')
          .select('*')
          .eq('host_id', profileData.id)
          .eq('is_removed', false)
          .order('created_at', { ascending: false })
          .limit(PAGE_SIZE),
        supabase
          .from('posts')
          .select('*')
          .eq('author_id', profileData.id)
          .eq('is_removed', false)
          .order('created_at', { ascending: false })
          .limit(PAGE_SIZE),
        supabase
          .from('battles')
          .select('*')
          .or(`creator_left_id.eq.${profileData.id},creator_right_id.eq.${profileData.id}`)
          .order('created_at', { ascending: false })
          .limit(PAGE_SIZE)
      ]);

      return {
        profile: profileData as DbProfile,
        followerCount: followers || 0,
        videos: ((videoRows || []) as DbVideo[]).filter((v) => !safety.hideMatureContent || !v.is_mature),
        shorts: ((shortRows || []) as DbVideo[]).filter((v) => !safety.hideMatureContent || !v.is_mature),
        broadcasts: ((broadcastRows || []) as DbBroadcast[]).filter((b) => !safety.hideMatureContent || !b.is_mature),
        posts: ((postRows || []) as DbPost[]).filter((p) => !safety.hideMatureContent || !p.is_mature),
        battles: (battleRows || []) as DbBattle[],
        isBlockedByOwner: false
      };
    }

    if (!isDemoModeEnabled) {
      return null;
    }
  }

  if (!isDemoModeEnabled) {
    return null;
  }

  // Demo-only synthesized channel
  const demoId = cleanHandle === 'codewithantonio' ? 'usr-demo-creator-1' : `creator-${cleanHandle}`;
  return {
    profile: {
      id: demoId,
      handle: `@${cleanHandle}`,
      display_name: cleanHandle.charAt(0).toUpperCase() + cleanHandle.slice(1).replace(/_/g, ' '),
      avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${cleanHandle}&backgroundColor=FF6A39`,
      banner_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80',
      bio: `Demo creator channel for @${cleanHandle}.`,
      verified: true,
      created_at: new Date().toISOString()
    },
    followerCount: 12400,
    videos: [],
    shorts: [],
    broadcasts: [],
    posts: [],
    battles: []
  };
}

// ---------------------------------------------------------------------------
// 8. Articles (Paginated: 20 items per page)
// ---------------------------------------------------------------------------

export async function getArticles(options: {
  page?: number;
  pageSize?: number;
  category?: string;
  sourceType?: string;
  query?: string;
} = {}): Promise<NewsArticle[]> {
  const {
    page = 1,
    pageSize = PAGE_SIZE,
    category = 'All',
    sourceType = 'All Sources',
    query = ''
  } = options;

  if (isDemoModeEnabled && !isSupabaseConfigured) {
    const mod = await import('./mockArticles');
    let pool = [...mod.MOCK_ARTICLES];
    if (category !== 'All') pool = pool.filter((a) => a.category === category);
    if (sourceType !== 'All Sources') pool = pool.filter((a) => a.sourceType === sourceType);
    if (query.trim()) {
      const q = query.toLowerCase().trim();
      pool = pool.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.deck.toLowerCase().includes(q) ||
          a.author.toLowerCase().includes(q) ||
          a.publication.toLowerCase().includes(q)
      );
    }
    const start = (page - 1) * pageSize;
    return pool.slice(start, start + pageSize);
  }

  if (!isSupabaseConfigured) return [];

  try {
    let qBuilder = supabase
      .from('articles')
      .select('*')
      .order('created_at', { ascending: false });

    if (category && category !== 'All') {
      qBuilder = qBuilder.eq('category', category);
    }
    if (sourceType && sourceType !== 'All Sources') {
      qBuilder = qBuilder.eq('source_type', sourceType);
    }
    if (query.trim()) {
      const cleanQ = query.trim();
      qBuilder = qBuilder.or(
        `title.ilike.%${cleanQ}%,deck.ilike.%${cleanQ}%,author_name.ilike.%${cleanQ}%,publication.ilike.%${cleanQ}%`
      );
    }

    const offset = (page - 1) * pageSize;
    const { data, error } = await qBuilder.range(offset, offset + pageSize - 1);
    if (error || !data) return [];

    return (data as DbArticle[]).map(mapDbArticleToNewsArticle);
  } catch (err) {
    console.error('Error fetching articles:', err);
    return [];
  }
}

export async function getArticleBySlug(slug: string): Promise<NewsArticle | undefined> {
  if (isDemoModeEnabled && !isSupabaseConfigured) {
    const mod = await import('./mockArticles');
    return mod.MOCK_ARTICLES.find((a) => a.slug === slug);
  }
  if (!isSupabaseConfigured) return undefined;

  const { data, error } = await supabase
    .from('articles')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (error || !data) return undefined;
  return mapDbArticleToNewsArticle(data as DbArticle);
}

// ---------------------------------------------------------------------------
// 9. Library Queries (Liked Videos, Your Videos, Bookmarks)
// ---------------------------------------------------------------------------

export async function getUserLibraryVideos(
  section: string,
  userId?: string,
  page = 1,
  pageSize = PAGE_SIZE
): Promise<VideoPost[]> {
  if (isDemoModeEnabled && !isSupabaseConfigured) {
    const all = (await getDemoVideos()).filter((p) => !p.isSponsored);
    const start = (page - 1) * pageSize;
    return all.slice(start, start + pageSize);
  }

  if (!isSupabaseConfigured) return [];
  const offset = (page - 1) * pageSize;

  if (section === 'liked-videos') {
    if (!userId || !UUID_REGEX.test(userId)) return [];
    const { data, error } = await supabase
      .from('video_likes')
      .select('created_at, video:videos!video_likes_video_id_fkey(*, author:profiles!videos_author_id_fkey(*))')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error || !data) return [];
    return data
      .map((r: { video?: (DbVideo & { author?: DbProfile | null }) | Array<DbVideo & { author?: DbProfile | null }> | null }) => {
        const v = Array.isArray(r.video) ? r.video[0] : r.video;
        return v ? mapDbVideoToVideoPost(v) : null;
      })
      .filter((x): x is VideoPost => x !== null);
  }

  if (section === 'your-videos') {
    if (!userId || !UUID_REGEX.test(userId)) return [];
    const { data, error } = await supabase
      .from('videos')
      .select('*, author:profiles!videos_author_id_fkey(*)')
      .eq('author_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error || !data) return [];
    return (data as Array<DbVideo & { author?: DbProfile | null }>).map(mapDbVideoToVideoPost);
  }

  if (section === 'watch-later' || section === 'playlists') {
    if (!userId || !UUID_REGEX.test(userId)) return [];
    const { data, error } = await supabase
      .from('bookmarks')
      .select('created_at, video:videos!bookmarks_video_id_fkey(*, author:profiles!videos_author_id_fkey(*))')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error || !data) return [];
    return data
      .map((r: { video?: (DbVideo & { author?: DbProfile | null }) | Array<DbVideo & { author?: DbProfile | null }> | null }) => {
        const v = Array.isArray(r.video) ? r.video[0] : r.video;
        return v ? mapDbVideoToVideoPost(v) : null;
      })
      .filter((x): x is VideoPost => x !== null);
  }

  if (section === 'courses' || section === 'movies-tv') {
    const keyword = section === 'courses' ? 'Lessons' : 'Documentary';
    const { data, error } = await supabase
      .from('videos')
      .select('*, author:profiles!videos_author_id_fkey(*)')
      .eq('is_short', false)
      .ilike('category', `%${keyword}%`)
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error || !data) return [];
    return (data as Array<DbVideo & { author?: DbProfile | null }>).map(mapDbVideoToVideoPost);
  }

  return [];
}

// ---------------------------------------------------------------------------
// 10. Comments, Bookmarks, Notifications Helpers
// ---------------------------------------------------------------------------

export async function fetchCommentsByTarget(
  targetId: string,
  page = 1,
  pageSize = PAGE_SIZE
): Promise<ThreadedCommentItem[]> {
  if (!isSupabaseConfigured) return [];
  const offset = (page - 1) * pageSize;

  let query = supabase
    .from('comments')
    .select('*, author:profiles!comments_author_id_fkey(*)')
    .eq('is_removed', false)
    .order('created_at', { ascending: true })
    .range(offset, offset + pageSize - 1);

  if (UUID_REGEX.test(targetId)) {
    query = query.or(`video_id.eq.${targetId},post_id.eq.${targetId}`);
  } else {
    query = query.eq('post_id', targetId);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  const safety = useSafetyStore.getState();
  const visibleData = data.filter((c: { author_id: string }) => !safety.isUserHidden(c.author_id));
  if (visibleData.length === 0) return [];

  const { data: authRes } = await supabase.auth.getUser();
  const uid = authRes?.user?.id;
  let likedSet = new Set<string>();
  if (uid && visibleData.length > 0) {
    const cIds = visibleData.map((c: { id: string }) => c.id);
    const { data: likeRows } = await supabase
      .from('comment_likes')
      .select('comment_id')
      .eq('user_id', uid)
      .in('comment_id', cIds);
    likedSet = new Set((likeRows || []).map((l: { comment_id: string }) => l.comment_id));
  }

  const flat = visibleData.map((row: {
    id: string;
    author_id: string;
    video_id?: string | null;
    post_id?: string | null;
    parent_comment_id?: string | null;
    body: string;
    likes?: number;
    created_at: string;
    author?: DbProfile | null;
  }) => {
    const prof = row.author;
    const handle = prof?.handle || 'user';
    return {
      id: row.id,
      authorId: row.author_id,
      authorName: prof?.display_name || handle,
      authorAvatar:
        prof?.avatar_url ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(handle)}`,
      authorHandle: handle.startsWith('@') ? handle : `@${handle}`,
      authorVerified: Boolean(prof?.verified),
      videoId: row.video_id || undefined,
      postId: row.post_id || undefined,
      parentCommentId: row.parent_comment_id || null,
      body: row.body,
      likes: Number(row.likes || 0),
      isLiked: likedSet.has(row.id),
      timeAgo: formatRelativeTime(row.created_at),
      createdAt: row.created_at,
      replies: [] as ThreadedCommentItem[]
    };
  });

  const byId = new Map<string, ThreadedCommentItem>();
  flat.forEach((c) => byId.set(c.id, c));

  const roots: ThreadedCommentItem[] = [];
  flat.forEach((c) => {
    if (c.parentCommentId && byId.has(c.parentCommentId)) {
      const parent = byId.get(c.parentCommentId)!;
      parent.replies = [...(parent.replies || []), c];
    } else {
      roots.push(c);
    }
  });

  return roots;
}

export async function toggleCommentLikeRpc(commentId: string): Promise<{ liked: boolean; likes: number }> {
  if (!isSupabaseConfigured || !UUID_REGEX.test(commentId)) {
    return { liked: true, likes: 1 };
  }
  const { data, error } = await supabase.rpc('toggle_comment_like', { p_comment_id: commentId });
  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  return {
    liked: Boolean(row?.liked),
    likes: Number(row?.likes || 0)
  };
}

export async function fetchUserBookmarks(
  userId: string,
  page = 1,
  pageSize = PAGE_SIZE
): Promise<BookmarkItem[]> {
  if (!isSupabaseConfigured || !UUID_REGEX.test(userId)) return [];
  const offset = (page - 1) * pageSize;
  const { data, error } = await supabase
    .from('bookmarks')
    .select('created_at, video:videos!bookmarks_video_id_fkey(*, author:profiles!videos_author_id_fkey(*))')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(offset, offset + pageSize - 1);

  if (error || !data) return [];

  return data
    .map(
      (r: {
        created_at: string;
        video?: (DbVideo & { author?: DbProfile | null }) | Array<DbVideo & { author?: DbProfile | null }> | null;
      }): BookmarkItem | null => {
        const v = Array.isArray(r.video) ? r.video[0] : r.video;
        if (!v) return null;
        return {
          id: `bm-${v.id}`,
          userId,
          videoId: v.id,
          itemType: (v.is_short ? 'short' : 'video') as BookmarkItem['itemType'],
          title: v.title,
          thumbnail:
            v.thumbnail_url ||
            'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80',
          creatorName: v.author?.display_name || v.author?.handle || 'Creator',
          creatorAvatar:
            v.author?.avatar_url ||
            'https://api.dicebear.com/7.x/initials/svg?seed=creator',
          createdAt: r.created_at
        };
      }
    )
    .filter((x): x is BookmarkItem => x !== null);
}

export async function fetchUserNotifications(
  userId: string,
  page = 1,
  pageSize = PAGE_SIZE
): Promise<NotificationItem[]> {
  if (!isSupabaseConfigured || !UUID_REGEX.test(userId)) return [];
  const offset = (page - 1) * pageSize;
  const { data, error } = await supabase
    .from('notifications')
    .select(
      '*, actor:profiles!notifications_actor_id_fkey(*), target_video:videos!notifications_target_video_id_fkey(id, title, thumbnail_url)'
    )
    .eq('recipient_id', userId)
    .order('created_at', { ascending: false })
    .range(offset, offset + pageSize - 1);

  if (error || !data) return [];

  return data.map((row: {
    id: string;
    recipient_id: string;
    actor_id: string;
    type: NotificationItem['type'];
    target_video_id?: string | null;
    message?: string | null;
    is_read: boolean;
    created_at: string;
    actor?: DbProfile | null;
    target_video?: { id: string; title: string; thumbnail_url?: string | null } | null;
  }) => {
    const actor = row.actor;
    const handle = actor?.handle || 'user';
    return {
      id: row.id,
      recipientId: row.recipient_id,
      actorId: row.actor_id,
      actorName: actor?.display_name || handle,
      actorHandle: handle.startsWith('@') ? handle : `@${handle}`,
      actorAvatar:
        actor?.avatar_url ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(handle)}`,
      type: row.type,
      targetId: row.target_video_id || undefined,
      targetTitle: row.target_video?.title || undefined,
      targetThumbnail: row.target_video?.thumbnail_url || undefined,
      message: row.message || undefined,
      isRead: Boolean(row.is_read),
      createdAt: row.created_at
    };
  });
}

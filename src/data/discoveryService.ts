import { VideoPost, ShortPost, HashtagItem, FeedSortOption } from '../types';
import {
  supabase,
  isSupabaseConfigured,
  isDemoModeEnabled,
  DbProfile,
  DbVideo
} from '../lib/supabase';
import {
  PAGE_SIZE,
  UUID_REGEX,
  formatCount,
  getPostsPaginated,
  mapDbVideoToVideoPost,
  mapDbVideoToShortPost
} from './api';

// Demo-only hashtags cache
let demoHashtagsCache: HashtagItem[] = [];

/**
 * Extract hashtag tokens from caption or title
 */
export function extractHashtags(text: string): string[] {
  if (!text) return [];
  const matches = text.match(/#[a-zA-Z0-9_]+/g);
  if (!matches) return [];
  return Array.from(new Set(matches.map((t) => t.replace('#', '').toLowerCase())));
}

/**
 * Register newly discovered hashtags in Supabase (or demo registry)
 */
export async function registerHashtags(tags: string[], videoId?: string): Promise<void> {
  const cleanTags = Array.from(
    new Set(tags.map((t) => t.replace(/^#+/, '').toLowerCase().trim()).filter(Boolean))
  );
  if (cleanTags.length === 0) return;

  if (isSupabaseConfigured) {
    for (const tag of cleanTags) {
      try {
        const { data: tagId } = await supabase.rpc('increment_hashtag_usage', { p_tag: tag });
        if (tagId && videoId && UUID_REGEX.test(videoId)) {
          await supabase
            .from('video_hashtags')
            .upsert({ video_id: videoId, hashtag_id: tagId }, { onConflict: 'video_id,hashtag_id' });
        }
      } catch {
        // Non-fatal
      }
    }
    return;
  }

  if (isDemoModeEnabled) {
    cleanTags.forEach((clean) => {
      const existing = demoHashtagsCache.find((h) => h.tag === clean);
      if (existing) {
        existing.usageCount += 1;
      } else {
        demoHashtagsCache.push({
          id: `tag-${clean}`,
          tag: clean,
          usageCount: 1,
          viewsCount: '1 view',
          description: `Explore #${clean} videos and creators on Rauth`
        });
      }
    });
  }
}

/**
 * Get trending hashtags (20 items)
 */
export async function getTrendingHashtags(limit = PAGE_SIZE): Promise<HashtagItem[]> {
  if (isDemoModeEnabled && !isSupabaseConfigured) {
    return [...demoHashtagsCache].sort((a, b) => b.usageCount - a.usageCount).slice(0, limit);
  }

  if (!isSupabaseConfigured) return [];

  try {
    const { data, error } = await supabase
      .from('hashtags')
      .select('*')
      .order('usage_count', { ascending: false })
      .limit(limit);

    if (error || !data) return [];

    return data.map((row: { id: string; tag: string; usage_count: number }, idx: number) => ({
      id: row.id,
      tag: row.tag,
      usageCount: Number(row.usage_count || 0),
      viewsCount: `${formatCount(row.usage_count)} posts`,
      description: `Discover videos, klips, and creators tagged #${row.tag} on Rauth`,
      trendingRank: idx + 1
    }));
  } catch {
    return [];
  }
}

/**
 * Get hashtag by tag name
 */
export async function getHashtagDetails(tag: string): Promise<HashtagItem> {
  const clean = tag.toLowerCase().replace(/^#+/, '').trim();

  if (isSupabaseConfigured && clean) {
    const { data } = await supabase
      .from('hashtags')
      .select('*')
      .ilike('tag', clean)
      .maybeSingle();

    if (data) {
      return {
        id: data.id,
        tag: data.tag,
        usageCount: Number(data.usage_count || 0),
        viewsCount: `${formatCount(data.usage_count)} posts`,
        description: `Discover all videos and klips tagged with #${data.tag} on Rauth`
      };
    }
  }

  return {
    id: `tag-${clean}`,
    tag: clean,
    usageCount: 0,
    viewsCount: '0 posts',
    description: `Content tagged with #${clean} on Rauth`
  };
}

/**
 * Fetch all content tagged with a specific hashtag (20 items per page)
 */
export async function getPostsByHashtag(
  tag: string,
  page = 1,
  pageSize = PAGE_SIZE
): Promise<{
  videos: VideoPost[];
  shorts: ShortPost[];
  totalViews: string;
}> {
  const clean = tag.toLowerCase().replace(/^#+/, '').trim();
  if (!clean) {
    return { videos: [], shorts: [], totalViews: '0 views' };
  }

  if (isDemoModeEnabled && !isSupabaseConfigured) {
    const [postsMod, shortsMod] = await Promise.all([import('./mockPosts'), import('./mockShorts')]);
    const videos = postsMod.INITIAL_POSTS.filter(
      (p) =>
        p.title.toLowerCase().includes(clean) ||
        p.description.toLowerCase().includes(clean) ||
        p.category.toLowerCase().includes(clean)
    ).slice((page - 1) * pageSize, page * pageSize);

    const shorts = shortsMod.INITIAL_SHORTS.filter(
      (s) =>
        s.caption.toLowerCase().includes(clean) ||
        s.tags?.some((t) => t.toLowerCase().includes(clean))
    ).slice((page - 1) * pageSize, page * pageSize);

    return {
      videos,
      shorts,
      totalViews: `${formatCount(videos.length + shorts.length)} posts`
    };
  }

  if (!isSupabaseConfigured) {
    return { videos: [], shorts: [], totalViews: '0 views' };
  }

  try {
    const offset = (page - 1) * pageSize;

    // 1. Check relational video_hashtags join
    const { data: tagRow } = await supabase
      .from('hashtags')
      .select('id')
      .ilike('tag', clean)
      .maybeSingle();

    const matchedMap = new Map<string, DbVideo & { author?: DbProfile | null }>();

    if (tagRow?.id) {
      const { data: joinRows } = await supabase
        .from('video_hashtags')
        .select('video:videos!video_hashtags_video_id_fkey(*, author:profiles!videos_author_id_fkey(*))')
        .eq('hashtag_id', tagRow.id)
        .range(offset, offset + pageSize - 1);

      (joinRows || []).forEach(
        (r: { video?: (DbVideo & { author?: DbProfile | null }) | Array<DbVideo & { author?: DbProfile | null }> | null }) => {
          const v = Array.isArray(r.video) ? r.video[0] : r.video;
          if (v) matchedMap.set(v.id, v);
        }
      );
    }

    // 2. Also match inline #tag mentions in title / description / category
    const { data: textRows } = await supabase
      .from('videos')
      .select('*, author:profiles!videos_author_id_fkey(*)')
      .or(`title.ilike.%#${clean}%,description.ilike.%#${clean}%,category.ilike.%${clean}%`)
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    (textRows || []).forEach((v: DbVideo & { author?: DbProfile | null }) => {
      if (!matchedMap.has(v.id)) matchedMap.set(v.id, v);
    });

    const allRows = Array.from(matchedMap.values());
    const videos = allRows.filter((v) => !v.is_short).map(mapDbVideoToVideoPost);
    const shorts = allRows.filter((v) => v.is_short).map((v) => mapDbVideoToShortPost(v));
    const totalViewsNum = allRows.reduce((acc, r) => acc + Number(r.views || 0), 0);

    return {
      videos,
      shorts,
      totalViews: `${formatCount(totalViewsNum)} views`
    };
  } catch (err) {
    console.error('Error fetching hashtag posts:', err);
    return { videos: [], shorts: [], totalViews: '0 views' };
  }
}

/**
 * Cursor-based infinite scroll pagination for videos (20 items per page)
 */
export interface CursorPaginationResult {
  items: VideoPost[];
  nextCursor: string | null;
  hasMore: boolean;
  totalCount: number;
}

export async function getPostsCursor(
  cursor?: string | null,
  limit = PAGE_SIZE,
  category = 'All',
  sort: FeedSortOption = 'newest'
): Promise<CursorPaginationResult> {
  const res = await getPostsPaginated({
    cursor: cursor || null,
    pageSize: limit,
    category,
    sort
  });

  return {
    items: res.items,
    nextCursor: res.nextCursor,
    hasMore: res.hasMore,
    totalCount: res.items.length
  };
}

/**
 * Universal Search across Videos, Creators, and Hashtags using Postgres Full-Text Search
 */
export interface UniversalSearchResult {
  query: string;
  videos: VideoPost[];
  creators: Array<{
    id: string;
    name: string;
    handle: string;
    avatar: string;
    verified: boolean;
    subscribers: string;
    bio?: string;
  }>;
  hashtags: HashtagItem[];
  shorts: ShortPost[];
}

export async function universalSearch(
  query: string,
  options: { page?: number; pageSize?: number } = {}
): Promise<UniversalSearchResult> {
  const { page = 1, pageSize = PAGE_SIZE } = options;
  const trimmed = query.trim();
  if (!trimmed) {
    return { query, videos: [], creators: [], hashtags: [], shorts: [] };
  }

  if (isDemoModeEnabled && !isSupabaseConfigured) {
    const [postsMod, shortsMod] = await Promise.all([import('./mockPosts'), import('./mockShorts')]);
    const cleanQ = trimmed.toLowerCase();
    const videos = postsMod.INITIAL_POSTS.filter(
      (p) =>
        p.title.toLowerCase().includes(cleanQ) ||
        p.description.toLowerCase().includes(cleanQ) ||
        p.category.toLowerCase().includes(cleanQ) ||
        p.author.name.toLowerCase().includes(cleanQ)
    ).slice(0, pageSize);

    const shorts = shortsMod.INITIAL_SHORTS.filter(
      (s) =>
        s.caption.toLowerCase().includes(cleanQ) ||
        s.creator.name.toLowerCase().includes(cleanQ) ||
        s.tags?.some((t) => t.toLowerCase().includes(cleanQ))
    ).slice(0, pageSize);

    return {
      query,
      videos,
      creators: [],
      hashtags: demoHashtagsCache.filter((h) => h.tag.includes(cleanQ.replace('#', ''))),
      shorts
    };
  }

  if (!isSupabaseConfigured) {
    return { query, videos: [], creators: [], hashtags: [], shorts: [] };
  }

  const offset = (page - 1) * pageSize;

  try {
    const [videosRes, profilesRes, hashtagsRes] = await Promise.all([
      supabase.rpc('search_videos_fts', {
        p_query: trimmed,
        p_limit: pageSize,
        p_offset: offset
      }),
      supabase.rpc('search_profiles_fts', {
        p_query: trimmed,
        p_limit: pageSize,
        p_offset: offset
      }),
      supabase.rpc('search_hashtags_fts', {
        p_query: trimmed,
        p_limit: pageSize,
        p_offset: offset
      })
    ]);

    const rawVideos = (videosRes.data || []) as Array<
      DbVideo & {
        author_handle?: string;
        author_display_name?: string;
        author_avatar_url?: string;
        author_verified?: boolean;
      }
    >;

    const videos = rawVideos.filter((v) => !v.is_short).map(mapDbVideoToVideoPost);
    const shorts = rawVideos
      .filter((v) => v.is_short)
      .map((v) =>
        mapDbVideoToShortPost({
          ...v,
          author: {
            id: v.author_id,
            handle: v.author_handle || 'creator',
            display_name: v.author_display_name || v.author_handle || 'Creator',
            avatar_url: v.author_avatar_url || null,
            verified: Boolean(v.author_verified)
          }
        })
      );

    const creators = ((profilesRes.data || []) as Array<{
      id: string;
      handle: string;
      display_name: string;
      avatar_url?: string | null;
      bio?: string | null;
      verified?: boolean;
      follower_count?: number;
    }>).map((p) => ({
      id: p.id,
      name: p.display_name || p.handle,
      handle: p.handle.startsWith('@') ? p.handle : `@${p.handle}`,
      avatar:
        p.avatar_url ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(p.handle)}`,
      verified: Boolean(p.verified),
      subscribers: `${formatCount(p.follower_count || 0)} followers`,
      bio: p.bio || undefined
    }));

    const hashtags: HashtagItem[] = ((hashtagsRes.data || []) as Array<{
      id: string;
      tag: string;
      usage_count: number;
    }>).map((h) => ({
      id: h.id,
      tag: h.tag,
      usageCount: Number(h.usage_count || 0),
      viewsCount: `${formatCount(h.usage_count)} posts`,
      description: `Explore #${h.tag} on Rauth`
    }));

    return {
      query,
      videos,
      creators,
      hashtags,
      shorts
    };
  } catch (err) {
    console.error('Universal FTS search failed:', err);
    return { query, videos: [], creators: [], hashtags: [], shorts: [] };
  }
}

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChipsBar } from '../components/ChipsBar';
import { VideoCard } from '../components/VideoCard';
import { StreamCarouselWidget } from '../components/StreamCarouselWidget';
import { VideoPost, ThemeConfig, FeedSortOption } from '../types';
import { getPostsPaginated, PAGE_SIZE } from '../data/api';
import { LEGAL_FOOTER_LINKS } from '../data/platformInfo';
import { useSafetyStore } from '../stores/useSafetyStore';
import { Filter, Loader2, Clock, Flame, ShieldCheck } from 'lucide-react';

interface HomeFeedPageProps {
  config: ThemeConfig;
  searchQuery: string;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  onOpenCreateModal: () => void;
}

export const HomeFeedPage: React.FC<HomeFeedPageProps> = ({
  config,
  searchQuery,
  selectedCategory,
  onSelectCategory,
  onOpenCreateModal
}) => {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<VideoPost[]>([]);
  const [sortBy, setSortBy] = useState<FeedSortOption>('newest');
  const [cursor, setCursor] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const isLoadingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const isDark = config.themeMode === 'dark';

  // Initial & filter-driven paginated fetch (20 items per page)
  useEffect(() => {
    let active = true;
    setIsInitialLoading(true);
    setCursor(null);
    setPage(1);

    getPostsPaginated({
      page: 1,
      pageSize: PAGE_SIZE,
      category: selectedCategory,
      sort: sortBy,
      searchQuery
    })
      .then((res) => {
        if (!active) return;
        setPosts(res.items);
        setCursor(res.nextCursor);
        setHasMore(res.hasMore);
        setPage(1);
      })
      .catch((err) => {
        console.error('Error loading feed posts:', err);
        if (active) {
          setPosts([]);
          setHasMore(false);
        }
      })
      .finally(() => {
        if (active) setIsInitialLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategory, searchQuery, sortBy]);

  // Paginated infinite scroll loader (stops cleanly when hasMore === false)
  const loadMoreVideos = useCallback(async () => {
    if (isLoadingRef.current || !hasMore || isInitialLoading) return;
    isLoadingRef.current = true;
    setIsLoadingMore(true);

    try {
      const nextPage = page + 1;
      const res = await getPostsPaginated({
        page: nextPage,
        pageSize: PAGE_SIZE,
        cursor: sortBy === 'newest' ? cursor : null,
        category: selectedCategory,
        sort: sortBy,
        searchQuery
      });

      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const uniqueNew = res.items.filter((p) => !seen.has(p.id));
        return [...prev, ...uniqueNew];
      });
      setCursor(res.nextCursor);
      setHasMore(res.hasMore);
      setPage(nextPage);
    } catch (err) {
      console.error('Error fetching next page of videos:', err);
    } finally {
      setIsLoadingMore(false);
      isLoadingRef.current = false;
    }
  }, [hasMore, isInitialLoading, page, cursor, selectedCategory, sortBy, searchQuery]);

  useEffect(() => {
    if (!hasMore) return;
    const sentinel = sentinelRef.current;
    let observer: IntersectionObserver | null = null;

    if (sentinel) {
      observer = new IntersectionObserver(
        (entries) => {
          const [entry] = entries;
          if (entry.isIntersecting && !isLoadingRef.current && hasMore) {
            loadMoreVideos();
          }
        },
        { root: null, rootMargin: '600px 0px', threshold: 0 }
      );
      observer.observe(sentinel);
    }

    const handleWindowScroll = () => {
      if (isLoadingRef.current || !hasMore) return;
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      const windowHeight = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      if (windowHeight + scrollY >= docHeight - 800) {
        loadMoreVideos();
      }
    };

    window.addEventListener('scroll', handleWindowScroll, { passive: true });

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('scroll', handleWindowScroll);
    };
  }, [loadMoreVideos, hasMore]);

  return (
    <div className="pb-16 min-w-0">
      {/* Category Chips Ribbon */}
      <ChipsBar
        config={config}
        selectedCategory={selectedCategory}
        onSelectCategory={(cat) => {
          if (cat === 'Live' || cat === 'Streams') {
            navigate('/streams');
          } else if (cat === 'For Me' || cat === 'Shorts' || cat === 'Klips') {
            navigate('/shorts');
          } else if (cat === 'Explore') {
            navigate('/explore');
          } else if (cat === 'Battles') {
            navigate('/battles');
          } else {
            onSelectCategory(cat);
          }
        }}
        onAddCustomFeed={onOpenCreateModal}
      />

      {/* Main Video Feed Grid */}
      <div className="px-3 md:px-6 pt-2">
        {/* Live Stream Carousel Widget (Home Feed Only) */}
        {!searchQuery && <StreamCarouselWidget config={config} />}

        {/* Sort Controls Bar */}
        <div className="flex items-center justify-between mb-4">
          <h2 className={`text-sm font-bold ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
            {selectedCategory === 'All' ? 'Recommended Videos' : selectedCategory}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSortBy('newest')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                sortBy === 'newest'
                  ? 'bg-[#FF6A39] text-white'
                  : isDark
                  ? 'bg-[#212121] text-gray-300 hover:bg-[#2f2f2f]'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Newest</span>
            </button>
            <button
              type="button"
              onClick={() => setSortBy('trending')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                sortBy === 'trending'
                  ? 'bg-[#FF6A39] text-white'
                  : isDark
                  ? 'bg-[#212121] text-gray-300 hover:bg-[#2f2f2f]'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Trending</span>
            </button>
          </div>
        </div>

        {isInitialLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-8">
            {Array.from({ length: 6 }).map((_, sIdx) => (
              <div key={`init-skeleton-${sIdx}`} className="flex flex-col space-y-3 animate-pulse">
                <div className="w-full aspect-video rounded-xl bg-[#222] relative overflow-hidden" />
                <div className="flex gap-3 px-0.5">
                  <div className="w-9 h-9 rounded-full bg-[#272727] shrink-0" />
                  <div className="flex-1 space-y-2 py-0.5">
                    <div className="h-3.5 bg-[#272727] rounded w-5/6" />
                    <div className="h-2.5 bg-[#222] rounded w-3/5" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="py-20 text-center text-gray-400 space-y-3">
            <Filter className="w-12 h-12 mx-auto text-gray-500 opacity-50" />
            <h3 className="text-base font-semibold text-gray-300">No videos yet</h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              {selectedCategory !== 'All' || searchQuery.trim()
                ? 'Try searching with different keywords or switch back to the "All" category.'
                : 'No videos have been published yet. Upload the first video from Creator Studio.'}
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              {(selectedCategory !== 'All' || searchQuery.trim()) && (
                <button
                  onClick={() => onSelectCategory('All')}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-[#272727] hover:bg-[#3f3f3f] text-white border border-[#333] cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
              <button
                onClick={() => navigate('/studio/upload')}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#FF6A39] hover:bg-[#ff7e54] text-white cursor-pointer"
              >
                Upload Video
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-8">
              {posts.map((post, idx) => (
                <VideoCard
                  key={`feed-post-${post.id}-${idx}`}
                  post={post}
                  config={config}
                  onSelectPost={(p) => navigate(`/watch/${p.id}`)}
                />
              ))}

              {/* Skeletons while loading more pages */}
              {isLoadingMore &&
                Array.from({ length: 3 }).map((_, sIdx) => (
                  <div key={`skeleton-${sIdx}`} className="flex flex-col space-y-3 animate-pulse">
                    <div className="w-full aspect-video rounded-xl bg-[#222] relative overflow-hidden" />
                    <div className="flex gap-3 px-0.5">
                      <div className="w-9 h-9 rounded-full bg-[#272727] shrink-0" />
                      <div className="flex-1 space-y-2 py-0.5">
                        <div className="h-3.5 bg-[#272727] rounded w-5/6" />
                        <div className="h-2.5 bg-[#222] rounded w-3/5" />
                      </div>
                    </div>
                  </div>
                ))}
            </div>

            {hasMore && (
              <div
                ref={sentinelRef}
                className="mt-8 py-6 flex flex-col items-center justify-center text-center min-h-[60px] w-full"
              >
                {isLoadingMore && (
                  <div className="flex items-center gap-3 px-5 py-2.5 rounded-full bg-[#181818] border border-[#2a2a2a] text-sm text-gray-300 shadow-lg">
                    <Loader2 className="w-4 h-4 animate-spin text-[#FF542E]" />
                    <span className="font-medium text-xs sm:text-sm">Loading more videos...</span>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Legal, Trust & Safety Footer */}
        <footer
          className={`mt-14 pt-6 border-t flex flex-wrap items-center justify-between gap-3 text-xs ${
            isDark ? 'border-[#242428] text-gray-400' : 'border-gray-200 text-gray-600'
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {LEGAL_FOOTER_LINKS.map((item) => (
              <button
                key={item.slug}
                type="button"
                onClick={() => navigate(`/info/${item.slug}`)}
                className="hover:underline hover:text-white cursor-pointer transition-colors"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => useSafetyStore.getState().openCookieSettings()}
              className="hover:underline text-[#FF6A39] font-medium cursor-pointer"
            >
              Cookie Settings
            </button>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-gray-500">
            <ShieldCheck className="w-3.5 h-3.5 text-[#FF6A39]" />
            © 2026 Rauth
          </span>
        </footer>
      </div>
    </div>
  );
};

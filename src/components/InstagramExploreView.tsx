import React, { useRef, useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Play,
  Layers,
  Heart,
  MessageCircle,
  Bookmark,
  Send,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  X,
  Volume2,
  VolumeX,
  Image as ImageIcon,
  Film,
  Compass,
  Flag,
  Ban,
  ShieldAlert
} from 'lucide-react';
import { ExplorePost, ThemeConfig } from '../types';
import { EXPLORE_CATEGORIES } from '../data/categories';
import {
  getExplorePosts,
  togglePostLike,
  formatCount,
  UUID_REGEX
} from '../data/api';
import { VerifiedBadge } from './VerifiedBadge';
import { useAuthStore } from '../stores/useAuthStore';
import { useSocialStore } from '../stores/useSocialStore';
import { useSafetyStore } from '../stores/useSafetyStore';

interface InstagramExploreViewProps {
  config: ThemeConfig;
  onOpenShorts?: () => void;
}

export const InstagramExploreView: React.FC<InstagramExploreViewProps> = ({
  config
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuthStore();
  const {
    toggleBookmark,
    isBookmarked,
    getCommentsForTarget,
    fetchCommentsForTarget,
    addComment
  } = useSocialStore();

  const [posts, setPosts] = useState<ExplorePost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterType, setFilterType] = useState<'all' | 'pictures' | 'videos' | 'carousels'>('all');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [selectedPost, setSelectedPost] = useState<ExplorePost | null>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [postMenuOpen, setPostMenuOpen] = useState(false);
  const [revealedMatureIds, setRevealedMatureIds] = useState<Record<string, boolean>>({});
  const categoryScrollRef = useRef<HTMLDivElement>(null);

  const {
    openReportModal,
    blockUser,
    muteUser,
    isUserHidden,
    hideMatureContent,
    isMinorLocked
  } = useSafetyStore();

  const isDark = config.themeMode === 'dark';

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    getExplorePosts({ page: 1, pageSize: 20, category: activeCategory })
      .then((res) => {
        if (active) setPosts(res);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeCategory]);

  useEffect(() => {
    if (selectedPost?.id) {
      void fetchCommentsForTarget(selectedPost.id);
    }
  }, [selectedPost?.id, fetchCommentsForTarget]);

  const scrollCategoriesRight = () => {
    categoryScrollRef.current?.scrollBy({ left: 260, behavior: 'smooth' });
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const requireAuth = (action: () => void) => {
    if (!isAuthenticated) {
      navigate('/login', {
        state: { from: `${location.pathname}${location.search}` }
      });
      return;
    }
    action();
  };

  const handleToggleLike = (postId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    requireAuth(async () => {
      const target = posts.find((p) => p.id === postId);
      if (!target) return;
      const prevLiked = Boolean(target.isLiked);
      const prevLikes = target.likes;
      const nextLiked = !prevLiked;
      const optimisticLikes = nextLiked ? prevLikes + 1 : Math.max(0, prevLikes - 1);

      const applyState = (likedVal: boolean, likesVal: number) => {
        setPosts((prev) =>
          prev.map((post) => {
            if (post.id === postId) {
              const updated = {
                ...post,
                isLiked: likedVal,
                likes: likesVal,
                likesFormatted: formatCount(likesVal)
              };
              if (selectedPost?.id === postId) setSelectedPost(updated);
              return updated;
            }
            return post;
          })
        );
      };

      applyState(nextLiked, optimisticLikes);

      if (UUID_REGEX.test(postId)) {
        try {
          const res = await togglePostLike(postId);
          applyState(res.liked, res.likes);
        } catch {
          applyState(prevLiked, prevLikes);
        }
      }
    });
  };

  const handleToggleSave = (postId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    requireAuth(() => {
      const target = posts.find((p) => p.id === postId) || selectedPost;
      if (!target) return;
      const savedNow = toggleBookmark({
        id: target.id,
        title: target.caption || 'Explore post',
        thumbnail: target.images[0] || '',
        creatorName: target.creator.name,
        creatorAvatar: target.creator.avatar,
        itemType: 'photo'
      });

      setPosts((prev) =>
        prev.map((post) => {
          if (post.id === postId) {
            const updated = { ...post, isSaved: savedNow };
            if (selectedPost?.id === postId) setSelectedPost(updated);
            return updated;
          }
          return post;
        })
      );
      showToast(savedNow ? 'Saved to collection' : 'Removed from saved');
    });
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPost) return;
    requireAuth(() => {
      if (!newComment.trim()) return;
      addComment(selectedPost.id, newComment.trim());
      setNewComment('');
    });
  };

  const handlePostClick = (post: ExplorePost) => {
    setSelectedPost(post);
    setCarouselIndex(0);
    setPostMenuOpen(false);
  };

  const handleNextMedia = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedPost && selectedPost.images.length > 1) {
      setCarouselIndex((prev) => (prev + 1) % selectedPost.images.length);
    }
  };

  const handlePrevMedia = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedPost && selectedPost.images.length > 1) {
      setCarouselIndex((prev) =>
        prev === 0 ? selectedPost.images.length - 1 : prev - 1
      );
    }
  };

  const handleDoubleTapMedia = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedPost) {
      if (!selectedPost.isLiked) {
        handleToggleLike(selectedPost.id);
      }
      setShowHeartBurst(true);
      setTimeout(() => setShowHeartBurst(false), 700);
    }
  };

  // Filter posts by media type, category, and safety block/mute rules
  const filteredPosts = posts.filter((post) => {
    if (isUserHidden(post.creator.id)) return false;
    const matchesType =
      filterType === 'all'
        ? true
        : filterType === 'pictures'
        ? post.type === 'photo' || post.type === 'carousel'
        : filterType === 'videos'
        ? post.type === 'video'
        : post.type === 'carousel';

    const matchesCategory =
      activeCategory === 'All' || post.category === activeCategory;

    return matchesType && matchesCategory;
  });

  const hasHeroMosaic = filteredPosts.length >= 5;
  const heroMainPost = hasHeroMosaic ? filteredPosts[0] : null;
  const heroSidePosts = hasHeroMosaic ? filteredPosts.slice(1, 5) : [];
  const lowerGridPosts = hasHeroMosaic ? filteredPosts.slice(5) : filteredPosts;

  return (
    <div className={`w-full min-h-screen ${isDark ? 'bg-[#000000] text-white' : 'bg-gray-50 text-gray-900'}`}>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-[#272727]/95 border border-[#3a3a3a] text-white text-xs font-semibold rounded-full shadow-2xl backdrop-blur-md">
          {toastMessage}
        </div>
      )}

      {/* Explore Navigation & Filters Bar */}
      <div className={`sticky top-14 z-30 px-4 py-3 backdrop-blur-md border-b ${isDark ? 'bg-black/80 border-[#222]' : 'bg-white/80 border-gray-200'}`}>
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Section Title */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 p-0.5 flex items-center justify-center shadow-md">
              <div className="w-full h-full bg-black rounded-[7px] flex items-center justify-center">
                <Compass className="w-4 h-4 text-white" />
              </div>
            </div>
            <div>
              <h1 className="text-base md:text-lg font-bold flex items-center gap-2 tracking-tight">
                <span>Explore</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 font-semibold border border-rose-500/30">
                  Pictures & 1 Min For Me
                </span>
              </h1>
            </div>
          </div>

          {/* Quick Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                filterType === 'all'
                  ? 'bg-white text-black shadow-md'
                  : isDark
                  ? 'bg-[#1e1e1e] text-gray-300 hover:bg-[#2a2a2a]'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              All Posts
            </button>

            <button
              onClick={() => setFilterType('pictures')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                filterType === 'pictures'
                  ? 'bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-md'
                  : isDark
                  ? 'bg-[#1e1e1e] text-gray-300 hover:bg-[#2a2a2a]'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Pictures Only</span>
            </button>

            <button
              onClick={() => setFilterType('videos')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                filterType === 'videos'
                  ? 'bg-gradient-to-r from-red-600 to-orange-600 text-white shadow-md'
                  : isDark
                  ? 'bg-[#1e1e1e] text-gray-300 hover:bg-[#2a2a2a]'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>1 Min For Me (Videos)</span>
            </button>

            <button
              onClick={() => setFilterType('carousels')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                filterType === 'carousels'
                  ? 'bg-purple-600 text-white shadow-md'
                  : isDark
                  ? 'bg-[#1e1e1e] text-gray-300 hover:bg-[#2a2a2a]'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Carousels</span>
            </button>
          </div>
        </div>
      </div>

      {/* Explore Category Strip + Hero Showcase + Image Grid */}
      <div className="max-w-7xl mx-auto px-3 sm:px-5 py-4 space-y-6">
        {/* Horizontal Scrollable Category Filter Strip (All, Singing & Dancing, Comedy, ...) */}
        <div className="relative flex items-center gap-2">
          <div
            ref={categoryScrollRef}
            className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar py-1 pr-8"
          >
            {EXPLORE_CATEGORIES.map((category) => {
              const isSelected = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    isSelected
                      ? isDark
                        ? 'bg-[#2b2b2b] text-white font-semibold'
                        : 'bg-gray-900 text-white font-semibold'
                      : isDark
                      ? 'text-gray-400 hover:text-white hover:bg-[#1a1a1a]'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/70'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={scrollCategoriesRight}
            aria-label="Scroll categories right"
            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#1a1a1a] hover:bg-[#2a2a2a] text-gray-300'
                : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
            }`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Loading Skeleton / Empty State / Content */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 animate-pulse">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="aspect-[3/4] rounded-xl bg-[#18181b]" />
            ))}
          </div>
        ) : filteredPosts.length === 0 ? (
          <div
            className={`rounded-2xl border p-14 text-center space-y-3 ${
              isDark ? 'bg-[#121212] border-[#262626] text-gray-400' : 'bg-white border-gray-200 text-gray-600'
            }`}
          >
            <p className="text-sm font-semibold">
              {activeCategory === 'All' && filterType === 'all'
                ? 'No Explore posts published yet.'
                : `No Explore posts match ${activeCategory} with this media filter.`}
            </p>
            {(activeCategory !== 'All' || filterType !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  setFilterType('all');
                }}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-[#FF6A39] text-white cursor-pointer"
              >
                Show All Explore Posts
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Top Bento Hero Row (1 Large Featured + 4 Right Mosaic Cards) */}
            {hasHeroMosaic && heroMainPost && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Large Featured Card */}
                <div className="lg:col-span-6 flex flex-col gap-2">
                  <div
                    onClick={() => handlePostClick(heroMainPost)}
                    className="group relative flex-1 min-h-[280px] lg:min-h-[380px] rounded-xl overflow-hidden bg-[#121212] cursor-pointer"
                  >
                    <img
                      src={heroMainPost.images[0]}
                      alt={heroMainPost.caption}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />

                    {/* Type Badge */}
                    <div className="absolute top-3 right-3 z-10 pointer-events-none">
                      {heroMainPost.type === 'video' && (
                        <div className="w-7 h-7 rounded-full bg-black/50 backdrop-blur-xs flex items-center justify-center text-white">
                          <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                        </div>
                      )}
                      {heroMainPost.type === 'carousel' && (
                        <div className="w-7 h-7 rounded-full bg-black/50 backdrop-blur-xs flex items-center justify-center text-white">
                          <Layers className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>

                    {/* Bottom Gradient + Heart Count + Mute Button */}
                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-end justify-between px-3.5 pb-3 text-white">
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <Heart
                          className={`w-4 h-4 ${
                            heroMainPost.isLiked ? 'fill-red-500 text-red-500' : 'text-white'
                          }`}
                        />
                        <span>{heroMainPost.likesFormatted}</span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsMuted((m) => !m);
                        }}
                        aria-label={isMuted ? 'Unmute preview' : 'Mute preview'}
                        className="w-7 h-7 rounded-full bg-black/50 hover:bg-black/75 flex items-center justify-center text-white cursor-pointer"
                      >
                        {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Creator Attribution Below Card */}
                  <div
                    onClick={() => handlePostClick(heroMainPost)}
                    className="flex items-center gap-2 px-0.5 cursor-pointer"
                  >
                    <img
                      src={heroMainPost.creator.avatar}
                      alt={heroMainPost.creator.name}
                      className="w-5 h-5 rounded-full object-cover shrink-0"
                    />
                    <span className="text-xs font-medium truncate">
                      {heroMainPost.creator.handle}
                    </span>
                    {heroMainPost.creator.verified && (
                      <VerifiedBadge className="w-3.5 h-3.5 shrink-0" color="#3897F0" />
                    )}
                  </div>
                </div>

                {/* Right 2x2 Mosaic Grid */}
                <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {heroSidePosts.map((post) => (
                    <div key={post.id} className="flex flex-col gap-2">
                      <div
                        onClick={() => handlePostClick(post)}
                        className="group relative aspect-[16/10] rounded-xl overflow-hidden bg-[#121212] cursor-pointer"
                      >
                        <img
                          src={post.images[0]}
                          alt={post.caption}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />

                        <div className="absolute top-2 right-2 z-10 pointer-events-none">
                          {post.type === 'video' && (
                            <div className="w-6 h-6 rounded-full bg-black/50 backdrop-blur-xs flex items-center justify-center text-white">
                              <Play className="w-3 h-3 fill-white ml-0.5" />
                            </div>
                          )}
                          {post.type === 'carousel' && (
                            <div className="w-6 h-6 rounded-full bg-black/50 backdrop-blur-xs flex items-center justify-center text-white">
                              <Layers className="w-3 h-3" />
                            </div>
                          )}
                        </div>

                        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/80 to-transparent flex items-end justify-between px-3 pb-2.5 text-white">
                          <div className="flex items-center gap-1.5 text-xs font-bold">
                            <Heart
                              className={`w-3.5 h-3.5 ${
                                post.isLiked ? 'fill-red-500 text-red-500' : 'text-white'
                              }`}
                            />
                            <span>{post.likesFormatted}</span>
                          </div>
                        </div>
                      </div>

                      <div
                        onClick={() => handlePostClick(post)}
                        className="flex items-center gap-2 px-0.5 cursor-pointer"
                      >
                        <img
                          src={post.creator.avatar}
                          alt={post.creator.name}
                          className="w-5 h-5 rounded-full object-cover shrink-0"
                        />
                        <span className="text-xs font-medium truncate">
                          {post.creator.handle}
                        </span>
                        {post.creator.verified && (
                          <VerifiedBadge className="w-3.5 h-3.5 shrink-0" color="#3897F0" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Lower Multi-Column Portrait / Image Showcase Grid */}
            {lowerGridPosts.length > 0 && (
              <div
                className={`grid gap-3 ${
                  hasHeroMosaic
                    ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'
                    : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
                }`}
              >
                {lowerGridPosts.map((post) => (
                  <div
                    key={post.id}
                    onClick={() => handlePostClick(post)}
                    className="group relative aspect-[3/4] bg-[#121212] overflow-hidden cursor-pointer rounded-xl transition-transform duration-200 hover:z-10"
                  >
                    <img
                      src={post.images[0]}
                      alt={post.caption}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />

                    {/* Top Right Media Badge */}
                    <div className="absolute top-2 right-2 z-10 pointer-events-none drop-shadow-md">
                      {post.type === 'video' && (
                        <div className="w-6 h-6 rounded-full bg-black/50 backdrop-blur-xs flex items-center justify-center text-white">
                          <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                        </div>
                      )}
                      {post.type === 'carousel' && (
                        <div className="w-6 h-6 rounded-full bg-black/50 backdrop-blur-xs flex items-center justify-center text-white">
                          <Layers className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>

                    {/* Persistent Bottom-Left Like Count (Matching Screenshot) */}
                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex items-end justify-between px-3 pb-2.5 text-white pointer-events-none">
                      <div className="flex items-center gap-1.5 text-xs font-bold drop-shadow">
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            post.isLiked ? 'fill-red-500 text-red-500' : 'text-white'
                          }`}
                        />
                        <span>{post.likesFormatted}</span>
                      </div>
                      <span className="text-[10px] font-medium text-gray-300 truncate max-w-[90px]">
                        {post.creator.handle}
                      </span>
                    </div>

                    {/* Hover Overlay Stats */}
                    <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-4 text-white font-bold text-xs">
                      <div className="flex items-center gap-1 drop-shadow">
                        <Heart className="w-4 h-4 fill-white text-white" />
                        <span>{post.likesFormatted}</span>
                      </div>
                      <div className="flex items-center gap-1 drop-shadow">
                        <MessageCircle className="w-4 h-4 fill-white text-white" />
                        <span>{post.commentsCountFormatted}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Instagram Post Detail Modal (Matching Screenshot 2) */}
      {selectedPost && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in duration-200"
          onClick={() => setSelectedPost(null)}
        >
          {/* Close Modal Button */}
          <button
            onClick={() => setSelectedPost(null)}
            className="fixed top-4 right-4 z-60 w-10 h-10 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Instagram Post Card */}
          <div
            className="relative w-full max-w-4xl max-h-[92vh] bg-black border border-[#262626] rounded-xl overflow-hidden shadow-2xl flex flex-col md:flex-row text-white animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left / Top Media Player or Photo Gallery */}
            <div
              className="relative flex-1 bg-black flex items-center justify-center min-h-[350px] md:min-h-[550px] max-h-[600px] overflow-hidden select-none group"
              onDoubleClick={handleDoubleTapMedia}
            >
              {selectedPost.type === 'video' && selectedPost.videoUrl ? (
                <div className="relative w-full h-full flex items-center justify-center bg-black">
                  <video
                    src={selectedPost.videoUrl}
                    poster={selectedPost.images[0]}
                    controls
                    autoPlay
                    loop
                    muted={isMuted}
                    className="max-h-[580px] w-full object-contain"
                  />
                </div>
              ) : (
                <div className="relative w-full h-full flex items-center justify-center bg-black">
                  <img
                    src={selectedPost.images[carouselIndex] || selectedPost.images[0]}
                    alt={selectedPost.caption}
                    className="max-h-[580px] w-full object-contain"
                  />

                  {/* Carousel Previous / Next Arrows (Matching Screenshot 2) */}
                  {selectedPost.images.length > 1 && (
                    <>
                      {carouselIndex > 0 && (
                        <button
                          onClick={handlePrevMedia}
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center transition-transform active:scale-95 shadow-lg"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                      )}
                      {carouselIndex < selectedPost.images.length - 1 && (
                        <button
                          onClick={handleNextMedia}
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 hover:bg-white text-black flex items-center justify-center transition-transform active:scale-95 shadow-lg"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      )}

                      {/* Pagination Indicator Dots (Blue active dot matching Screenshot 2) */}
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20">
                        {selectedPost.images.map((_, idx) => (
                          <span
                            key={idx}
                            className={`w-1.5 h-1.5 rounded-full transition-all ${
                              idx === carouselIndex
                                ? 'bg-sky-400 w-2 h-2 shadow'
                                : 'bg-white/40'
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Heart Double Tap Burst */}
              {showHeartBurst && (
                <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
                  <Heart className="w-24 h-24 fill-red-500 text-red-500 drop-shadow-2xl animate-ping duration-500" />
                </div>
              )}

              {/* Mature Content Gate */}
              {selectedPost.isMature &&
                (isMinorLocked || (hideMatureContent && !revealedMatureIds[selectedPost.id])) && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute inset-0 z-35 bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center space-y-3"
                  >
                    <ShieldAlert className="w-8 h-8 text-amber-400" />
                    <h3 className="text-sm font-black text-white">Mature Content (18+)</h3>
                    <p className="text-xs text-gray-300 max-w-xs leading-relaxed">
                      {isMinorLocked
                        ? 'This post is flagged as mature (18+) and restricted for underage accounts.'
                        : 'This post is marked 18+. Your Mature Content filter is currently active.'}
                    </p>
                    {!isMinorLocked && (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedMatureIds((prev) => ({ ...prev, [selectedPost.id]: true }))
                        }
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold cursor-pointer"
                      >
                        Reveal Post
                      </button>
                    )}
                  </div>
                )}
            </div>

            {/* Right / Bottom Details & Social Column (Matching Screenshot 2) */}
            <div className="w-full md:w-[380px] lg:w-[420px] bg-black flex flex-col border-t md:border-t-0 md:border-l border-[#262626]">
              {/* Header: User Profile */}
              <div className="relative px-4 py-3 border-b border-[#262626] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full p-[2px] bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 flex items-center justify-center">
                    <img
                      src={selectedPost.creator.avatar}
                      alt={selectedPost.creator.name}
                      className="w-full h-full rounded-full object-cover border border-black"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-xs hover:underline cursor-pointer">
                        {selectedPost.creator.handle}
                      </span>
                      {selectedPost.creator.verified && (
                        <VerifiedBadge className="w-3.5 h-3.5" color="#3897F0" />
                      )}
                      <span className="text-gray-500 text-xs">• {selectedPost.timeAgo}</span>
                    </div>
                    {selectedPost.location && (
                      <p className="text-[10px] text-gray-400">{selectedPost.location}</p>
                    )}
                  </div>
                </div>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setPostMenuOpen((o) => !o)}
                    className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
                    aria-label="Post options"
                  >
                    <MoreHorizontal className="w-5 h-5" />
                  </button>
                  {postMenuOpen && (
                    <div className="absolute right-0 top-full mt-1 w-48 rounded-xl bg-[#18181b] border border-[#2c2c34] shadow-2xl py-1 z-40 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setPostMenuOpen(false);
                          requireAuth(() =>
                            openReportModal({
                              targetType: 'post',
                              targetId: selectedPost.id,
                              targetOwnerId: selectedPost.creator.id,
                              targetTitle: selectedPost.caption || 'Explore post',
                              targetAuthorName: selectedPost.creator.handle
                            })
                          );
                        }}
                        className="w-full px-3.5 py-2 text-left text-rose-400 hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>Report Post</span>
                      </button>
                      {selectedPost.creator.id && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setPostMenuOpen(false);
                              requireAuth(async () => {
                                await muteUser({
                                  id: selectedPost.creator.id!,
                                  handle: selectedPost.creator.handle,
                                  displayName: selectedPost.creator.name,
                                  avatarUrl: selectedPost.creator.avatar
                                });
                                setSelectedPost(null);
                                showToast(`Muted ${selectedPost.creator.handle}`);
                              });
                            }}
                            className="w-full px-3.5 py-2 text-left text-gray-200 hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                          >
                            <VolumeX className="w-3.5 h-3.5 text-amber-400" />
                            <span>Mute Creator</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPostMenuOpen(false);
                              requireAuth(async () => {
                                await blockUser({
                                  id: selectedPost.creator.id!,
                                  handle: selectedPost.creator.handle,
                                  displayName: selectedPost.creator.name,
                                  avatarUrl: selectedPost.creator.avatar
                                });
                                setSelectedPost(null);
                                showToast(`Blocked ${selectedPost.creator.handle}`);
                              });
                            }}
                            className="w-full px-3.5 py-2 text-left text-rose-300 hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Block Creator</span>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Middle: Comments & Caption Feed */}
              <div className="flex-1 p-4 overflow-y-auto max-h-[300px] md:max-h-[360px] space-y-3 text-xs">
                {/* Author Caption */}
                <div className="flex items-start gap-3">
                  <img
                    src={selectedPost.creator.avatar}
                    alt={selectedPost.creator.handle}
                    className="w-8 h-8 rounded-full object-cover shrink-0"
                  />
                  <div className="leading-relaxed">
                    <span className="font-bold mr-1.5">{selectedPost.creator.handle}</span>
                    <span>{selectedPost.caption}</span>
                    {selectedPost.tags && (
                      <div className="mt-1 flex flex-wrap gap-1 text-sky-400 text-[11px]">
                        {selectedPost.tags.map((tag, i) => (
                          <span key={i} className="hover:underline cursor-pointer">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-1 text-[10px] text-gray-500">{selectedPost.timeAgo}</div>
                  </div>
                </div>

                {/* Comment Thread */}
                {(getCommentsForTarget(selectedPost.id).length > 0
                  ? getCommentsForTarget(selectedPost.id).map((c) => ({
                      id: c.id,
                      authorId: c.authorId,
                      author: c.authorName,
                      avatar: c.authorAvatar,
                      text: c.body,
                      timeAgo: c.timeAgo
                    }))
                  : selectedPost.comments.map((c) => ({
                      ...c,
                      authorId: undefined as string | undefined
                    }))
                ).map((comment) => (
                  <div key={comment.id} className="flex items-start gap-3 pt-1">
                    <img
                      src={comment.avatar}
                      alt={comment.author}
                      className="w-7 h-7 rounded-full object-cover shrink-0"
                    />
                    <div className="flex-1 leading-relaxed">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs">{comment.author}</span>
                          <span className="text-[10px] text-gray-500">{comment.timeAgo}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            requireAuth(() =>
                              openReportModal({
                                targetType: 'comment',
                                targetId: comment.id,
                                targetOwnerId: comment.authorId,
                                targetTitle: comment.text,
                                targetAuthorName: comment.author
                              })
                            )
                          }
                          className="text-gray-500 hover:text-rose-400 cursor-pointer"
                          title="Report comment"
                        >
                          <Flag className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-gray-200">{comment.text}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Action Bar (Heart, Comment, Share, Report, Bookmark) - Matching Screenshot 2 */}
              <div className="p-4 border-t border-[#262626] space-y-2 bg-black">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={(e) => handleToggleLike(selectedPost.id, e)}
                      className="flex items-center gap-1 text-white hover:text-gray-300 transition-colors"
                    >
                      <Heart
                        className={`w-6 h-6 ${
                          selectedPost.isLiked
                            ? 'fill-red-500 text-red-500 animate-bounce'
                            : 'text-white hover:text-gray-300'
                        }`}
                      />
                    </button>
                    <button className="text-white hover:text-gray-300">
                      <MessageCircle className="w-6 h-6" />
                    </button>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(window.location.href);
                        showToast('Link copied!');
                      }}
                      className="text-white hover:text-gray-300"
                    >
                      <Send className="w-6 h-6 -rotate-12" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        requireAuth(() =>
                          openReportModal({
                            targetType: 'post',
                            targetId: selectedPost.id,
                            targetOwnerId: selectedPost.creator.id,
                            targetTitle: selectedPost.caption || 'Explore post',
                            targetAuthorName: selectedPost.creator.handle
                          })
                        )
                      }
                      className="text-gray-400 hover:text-rose-400 cursor-pointer"
                      title="Report post"
                    >
                      <Flag className="w-5 h-5" />
                    </button>
                  </div>

                  <button
                    onClick={(e) => handleToggleSave(selectedPost.id, e)}
                    className="text-white hover:text-gray-300"
                  >
                    <Bookmark
                      className={`w-6 h-6 ${
                        (isAuthenticated && isBookmarked(selectedPost.id)) || selectedPost.isSaved
                          ? 'fill-white text-white'
                          : 'text-white'
                      }`}
                    />
                  </button>
                </div>

                {/* "Liked by ... and ... others" (Matching Screenshot 2) */}
                <div className="pt-1">
                  <p className="text-xs font-semibold text-white">
                    {selectedPost.likedByPreview ? (
                      <>
                        Liked by <span className="font-bold">{selectedPost.likedByPreview}</span> and{' '}
                        <span className="font-bold">{selectedPost.likesFormatted} others</span>
                      </>
                    ) : (
                      <>{selectedPost.likesFormatted} likes</>
                    )}
                  </p>
                  <p className="text-[10px] uppercase text-gray-500 font-medium tracking-wider pt-0.5">
                    {selectedPost.timeAgo} AGO
                  </p>
                </div>

                {/* Comment Input */}
                <form
                  onSubmit={handleAddComment}
                  className="pt-2 border-t border-[#1f1f1f] flex items-center gap-2"
                >
                  <input
                    type="text"
                    placeholder="Add a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="flex-1 bg-transparent text-xs text-white placeholder:text-gray-500 outline-none"
                  />
                  {newComment.trim() && (
                    <button
                      type="submit"
                      className="text-xs font-bold text-sky-400 hover:text-sky-300"
                    >
                      Post
                    </button>
                  )}
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

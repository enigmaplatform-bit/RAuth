import React, { useState, useRef, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Heart,
  MessageSquare,
  Bookmark,
  Share2,
  Plus,
  Check,
  Music2,
  ChevronUp,
  ChevronDown,
  Play,
  Pause,
  Send,
  X,
  Film,
  Loader2,
  Flag,
  ShieldAlert
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ShortPost, ThemeConfig } from '../types';
import {
  getShorts,
  toggleVideoLike,
  toggleFollowCreator,
  formatCount,
  UUID_REGEX
} from '../data/api';
import { VerifiedBadge } from './VerifiedBadge';
import { useAuthStore } from '../stores/useAuthStore';
import { useSocialStore } from '../stores/useSocialStore';
import { useSafetyStore } from '../stores/useSafetyStore';

interface RauthKlipsViewProps {
  config: ThemeConfig;
  onSelectCategory?: (category: string) => void;
  initialShortId?: string;
  onSelectPost?: (post: unknown) => void;
}

export const RauthKlipsView: React.FC<RauthKlipsViewProps> = ({ config, initialShortId }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuthStore();
  const {
    toggleBookmark,
    isBookmarked,
    getCommentsForTarget,
    fetchCommentsForTarget,
    isLoadingComments,
    addComment,
    toggleLikeComment
  } = useSocialStore();

  const [shortsList, setShortsList] = useState<ShortPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [showPlayPulse, setShowPlayPulse] = useState(false);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [newCommentText, setNewCommentText] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [revealedMatureIds, setRevealedMatureIds] = useState<Record<string, boolean>>({});

  const { openReportModal, hideMatureContent, isMinorLocked, isUserHidden } = useSafetyStore();
  const visibleShorts = shortsList.filter((s) => !isUserHidden(s.creator.id));

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const currentShort = visibleShorts[currentIndex] || visibleShorts[0] || null;
  const isDark = config.themeMode === 'dark';
  const isShortMatureGated = Boolean(
    currentShort?.isMature &&
      (isMinorLocked || (hideMatureContent && !revealedMatureIds[currentShort.id]))
  );

  // Fetch Shorts from Supabase (or demo seed if VITE_DEMO_MODE=true)
  useEffect(() => {
    let active = true;
    setIsLoading(true);

    getShorts({ page: 1, pageSize: 20 })
      .then((items) => {
        if (!active) return;
        setShortsList(items);
        if (initialShortId) {
          const idx = items.findIndex((s) => s.id === initialShortId);
          setCurrentIndex(idx >= 0 ? idx : 0);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialShortId]);

  useEffect(() => {
    if (isCommentsOpen && currentShort?.id) {
      void fetchCommentsForTarget(currentShort.id);
    }
  }, [isCommentsOpen, currentShort?.id, fetchCommentsForTarget]);

  // Handle auto-advance keyboard shortcuts
  useEffect(() => {
    if (shortsList.length === 0) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isCommentsOpen) return;
      if (e.key === 'ArrowDown' || e.key === 'j' || e.key === 's') {
        e.preventDefault();
        handleNextShort();
      } else if (e.key === 'ArrowUp' || e.key === 'k' || e.key === 'w') {
        e.preventDefault();
        handlePrevShort();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key === 'm') {
        e.preventDefault();
        setIsMuted((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, isCommentsOpen, shortsList.length]);

  useEffect(() => {
    if (videoRef.current && currentShort?.videoUrl) {
      videoRef.current.currentTime = 0;
      videoRef.current.muted = isMuted;
      videoRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
    setProgress(0);
  }, [currentIndex, currentShort?.id]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const handleTimeUpdate = () => {
    if (videoRef.current && videoRef.current.duration) {
      const current = videoRef.current.currentTime;
      const duration = videoRef.current.duration;
      setProgress((current / duration) * 100);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleNextShort = () => {
    if (visibleShorts.length === 0) return;
    setCurrentIndex((prev) => (prev < visibleShorts.length - 1 ? prev + 1 : 0));
  };

  const handlePrevShort = () => {
    if (visibleShorts.length === 0) return;
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : visibleShorts.length - 1));
  };

  const togglePlayPause = () => {
    if (videoRef.current && currentShort?.videoUrl) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      setShowPlayPulse(true);
      setTimeout(() => setShowPlayPulse(false), 500);
    }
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

  const handleDoubleTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentShort) return;
    requireAuth(() => {
      handleToggleLike();
      setShowHeartBurst(true);
      setTimeout(() => setShowHeartBurst(false), 800);
    });
  };

  const handleToggleLike = () => {
    if (!currentShort) return;
    requireAuth(async () => {
      const targetId = currentShort.id;
      const prevLiked = Boolean(currentShort.isLiked);
      const prevLikes = currentShort.likes;
      const nextLiked = !prevLiked;
      const optimisticLikes = nextLiked ? prevLikes + 1 : Math.max(0, prevLikes - 1);

      setShortsList((prev) =>
        prev.map((item) =>
          item.id === targetId
            ? {
                ...item,
                isLiked: nextLiked,
                likes: optimisticLikes,
                likesFormatted: formatCount(optimisticLikes)
              }
            : item
        )
      );

      if (UUID_REGEX.test(targetId)) {
        try {
          const res = await toggleVideoLike(targetId);
          setShortsList((prev) =>
            prev.map((item) =>
              item.id === targetId
                ? {
                    ...item,
                    isLiked: res.liked,
                    likes: res.likes,
                    likesFormatted: formatCount(res.likes)
                  }
                : item
            )
          );
        } catch {
          setShortsList((prev) =>
            prev.map((item) =>
              item.id === targetId
                ? {
                    ...item,
                    isLiked: prevLiked,
                    likes: prevLikes,
                    likesFormatted: formatCount(prevLikes)
                  }
                : item
            )
          );
        }
      }
    });
  };

  const handleToggleBookmark = () => {
    if (!currentShort) return;
    requireAuth(() => {
      const savedNow = toggleBookmark({
        id: currentShort.id,
        title: currentShort.caption,
        thumbnail: currentShort.posterUrl,
        creatorName: currentShort.creator.name,
        creatorAvatar: currentShort.creator.avatar,
        itemType: 'short'
      });

      setShortsList((prev) =>
        prev.map((item) =>
          item.id === currentShort.id
            ? {
                ...item,
                isBookmarked: savedNow,
                bookmarksCount: Math.max(0, item.bookmarksCount + (savedNow ? 1 : -1)),
                bookmarksCountFormatted: formatCount(
                  Math.max(0, item.bookmarksCount + (savedNow ? 1 : -1))
                )
              }
            : item
        )
      );
      showToast(savedNow ? 'Saved to Bookmarks' : 'Removed from Bookmarks');
    });
  };

  const handleToggleFollow = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentShort) return;
    requireAuth(async () => {
      const creatorId = currentShort.creator.id;
      const prevFollowing = Boolean(currentShort.creator.isFollowing);
      const nextFollowing = !prevFollowing;

      setShortsList((prev) =>
        prev.map((item) =>
          item.creator.id === creatorId
            ? { ...item, creator: { ...item.creator, isFollowing: nextFollowing } }
            : item
        )
      );

      if (creatorId && UUID_REGEX.test(creatorId)) {
        try {
          const persisted = await toggleFollowCreator(creatorId, prevFollowing);
          setShortsList((prev) =>
            prev.map((item) =>
              item.creator.id === creatorId
                ? { ...item, creator: { ...item.creator, isFollowing: persisted } }
                : item
            )
          );
        } catch {
          setShortsList((prev) =>
            prev.map((item) =>
              item.creator.id === creatorId
                ? { ...item, creator: { ...item.creator, isFollowing: prevFollowing } }
                : item
            )
          );
        }
      }

      showToast(
        nextFollowing ? `Following ${currentShort.creator.name}!` : `Unfollowed ${currentShort.creator.name}`
      );
    });
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    showToast('Link copied to clipboard!');
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentShort) return;
    requireAuth(() => {
      if (!newCommentText.trim()) return;
      addComment(currentShort.id, newCommentText.trim());
      setShortsList((prev) =>
        prev.map((item) =>
          item.id === currentShort.id
            ? {
                ...item,
                commentsCount: item.commentsCount + 1,
                commentsCountFormatted: formatCount(item.commentsCount + 1)
              }
            : item
        )
      );
      setNewCommentText('');
    });
  };

  if (isLoading) {
    return (
      <div className="w-full h-[calc(100vh-56px)] flex flex-col items-center justify-center bg-black text-white gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#FF6A39]" />
        <p className="text-xs text-gray-400">Loading Klips...</p>
      </div>
    );
  }

  if (!currentShort) {
    return (
      <div className="w-full h-[calc(100vh-56px)] flex flex-col items-center justify-center bg-black text-white px-4 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-[#18181b] border border-[#2a2a2a] flex items-center justify-center">
          <Film className="w-8 h-8 text-[#FF6A39]" />
        </div>
        <div className="space-y-1 max-w-sm">
          <h2 className="text-lg font-bold">No Klips uploaded yet</h2>
          <p className="text-xs text-gray-400">
            Short vertical videos shared by creators will appear here.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/studio/upload')}
            className="px-4 py-2 rounded-xl bg-[#FF6A39] hover:bg-[#ff7e54] text-white text-xs font-bold cursor-pointer"
          >
            Upload a Klip
          </button>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 rounded-xl bg-[#272727] hover:bg-[#333] text-white text-xs font-semibold cursor-pointer"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const activeComments = getCommentsForTarget(currentShort.id);
  const displayComments = activeComments.length > 0
    ? activeComments
    : currentShort.comments.map((c) => ({
        id: c.id,
        authorId: c.author,
        authorName: c.author,
        authorAvatar: c.avatar,
        authorHandle: `@${c.author.toLowerCase().replace(/\s+/g, '')}`,
        authorVerified: false,
        body: c.text,
        likes: c.likes,
        isLiked: false,
        timeAgo: c.timeAgo,
        createdAt: new Date().toISOString(),
        replies: []
      }));
  const bookmarkedNow = isAuthenticated ? isBookmarked(currentShort.id) || currentShort.isBookmarked : false;

  return (
    <div
      className={`relative w-full h-[calc(100vh-56px)] flex items-center justify-center overflow-hidden select-none ${
        isDark ? 'bg-black text-white' : 'bg-neutral-950 text-white'
      }`}
    >
      {toastMessage && (
        <div className="absolute top-6 z-50 px-4 py-2 bg-[#272727]/95 border border-[#3a3a3a] text-white text-xs font-semibold rounded-full shadow-2xl backdrop-blur-md">
          {toastMessage}
        </div>
      )}

      {/* Main For Me / Shorts Stage Wrapper */}
      <div className="relative flex items-center justify-center gap-4 h-full max-h-[820px] py-2 md:py-4 px-2 w-full">
        {/* The 9:16 Vertical Video Container */}
        <div
          className="relative w-full max-w-[390px] md:max-w-[430px] h-full max-h-[800px] rounded-2xl md:rounded-3xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.8)] bg-black border border-white/10 group cursor-pointer flex items-center justify-center"
          onClick={togglePlayPause}
          onDoubleClick={handleDoubleTap}
        >
          <img
            src={currentShort.posterUrl}
            alt={currentShort.caption}
            className="absolute inset-0 w-full h-full object-cover filter blur-sm scale-105 opacity-40 pointer-events-none"
          />

          {currentShort.videoUrl ? (
            <video
              ref={videoRef}
              src={currentShort.videoUrl}
              poster={currentShort.posterUrl}
              loop
              playsInline
              muted={isMuted}
              onTimeUpdate={handleTimeUpdate}
              className="relative z-10 w-full h-full object-cover"
            />
          ) : (
            <img
              src={currentShort.posterUrl}
              alt={currentShort.caption}
              className="relative z-10 w-full h-full object-cover"
            />
          )}

          <div className="absolute inset-0 z-20 pointer-events-none bg-gradient-to-b from-black/50 via-transparent 40% to-black/85" />

          {isShortMatureGated && currentShort && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-0 z-35 bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center space-y-3"
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-black text-white">Mature Content (18+)</h3>
              <p className="text-xs text-gray-300 max-w-xs leading-relaxed">
                {isMinorLocked
                  ? 'This short is flagged as mature (18+) and is restricted for accounts under 18.'
                  : 'This short may contain adult themes. Your Mature Content filter is currently on.'}
              </p>
              {!isMinorLocked && (
                <button
                  type="button"
                  onClick={() =>
                    setRevealedMatureIds((prev) => ({ ...prev, [currentShort.id]: true }))
                  }
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold cursor-pointer"
                >
                  Reveal Klip
                </button>
              )}
            </div>
          )}

          {/* Top Bar Controls */}
          <div className="absolute top-4 left-4 right-4 z-30 flex items-center justify-between pointer-events-auto">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsMuted(!isMuted);
              }}
              className="w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md flex items-center justify-center text-white transition-transform active:scale-95 shadow-md border border-white/10"
              title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-[11px] font-bold text-white/90">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span>For Me</span>
            </div>
          </div>

          {currentShort.overlayText && (
            <div className="absolute top-28 left-0 right-0 z-25 px-6 text-center pointer-events-none">
              <h2 className="text-xl md:text-2xl font-black text-white tracking-tight leading-tight uppercase drop-shadow-[0_3px_6px_rgba(0,0,0,0.95)]">
                {currentShort.overlayText}
              </h2>
            </div>
          )}

          {showPlayPulse && (
            <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
              <div className="w-16 h-16 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center text-white">
                {isPlaying ? <Play className="w-8 h-8 fill-white ml-1" /> : <Pause className="w-8 h-8 fill-white" />}
              </div>
            </div>
          )}

          {showHeartBurst && (
            <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
              <Heart className="w-24 h-24 fill-red-500 text-red-500 drop-shadow-2xl animate-ping duration-500" />
            </div>
          )}

          <div className="absolute bottom-4 left-4 right-16 z-30 space-y-2 pointer-events-auto text-left">
            <div
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/channel/${currentShort.creator.handle.replace(/^@/, '')}`);
              }}
              className="flex items-center gap-2 cursor-pointer hover:underline"
            >
              <span className="font-bold text-sm text-white drop-shadow-md flex items-center gap-1">
                {currentShort.creator.name}
                {currentShort.creator.verified && (
                  <VerifiedBadge className="w-3.5 h-3.5" color="#3897F0" />
                )}
              </span>
            </div>

            <p className="text-xs text-white/95 leading-snug drop-shadow-md line-clamp-2">
              {currentShort.caption}
            </p>

            <div className="flex items-center gap-2 pt-1 text-[11px] text-white/90 font-medium">
              <Music2 className="w-3.5 h-3.5 shrink-0 animate-pulse text-white" />
              <div className="overflow-hidden whitespace-nowrap w-48">
                <span className="inline-block animate-marquee">{currentShort.audioTrack}</span>
              </div>
            </div>
          </div>

          <div className="absolute bottom-0 left-0 right-0 z-30 h-1 bg-white/20">
            <div
              className="h-full bg-red-600 transition-all duration-100 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Right Side Vertical Action Bar */}
        <div className="flex flex-col items-center justify-end pb-6 gap-4 z-40">
          <div className="relative mb-2">
            <div className="w-11 h-11 rounded-full border-2 border-white overflow-hidden shadow-lg bg-black">
              <img
                src={currentShort.creator.avatar}
                alt={currentShort.creator.name}
                className="w-full h-full object-cover"
              />
            </div>
            <button
              onClick={handleToggleFollow}
              className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full flex items-center justify-center text-white shadow-md transition-transform active:scale-90 ${
                currentShort.creator.isFollowing ? 'bg-zinc-700' : 'bg-red-600 hover:bg-red-500'
              }`}
              title={currentShort.creator.isFollowing ? 'Following' : 'Follow'}
            >
              {currentShort.creator.isFollowing ? (
                <Check className="w-3 h-3 text-white" />
              ) : (
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
              )}
            </button>
          </div>

          <button
            onClick={handleToggleLike}
            className="flex flex-col items-center gap-1 group/btn focus:outline-none"
            title="Like (Double click video)"
          >
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md transition-transform active:scale-90 shadow-lg ${
                currentShort.isLiked
                  ? 'bg-red-600/20 text-red-500'
                  : 'bg-[#222222]/80 hover:bg-[#333333] text-white'
              }`}
            >
              <Heart
                className={`w-5 h-5 transition-transform group-hover/btn:scale-110 ${
                  currentShort.isLiked ? 'fill-red-500 text-red-500 scale-110' : 'text-white'
                }`}
              />
            </div>
            <span className="text-[11px] font-bold text-white drop-shadow">
              {currentShort.likesFormatted}
            </span>
          </button>

          <button
            onClick={() => setIsCommentsOpen(true)}
            className="flex flex-col items-center gap-1 group/btn focus:outline-none"
            title="View Comments"
          >
            <div className="w-11 h-11 rounded-full bg-[#222222]/80 hover:bg-[#333333] text-white flex items-center justify-center backdrop-blur-md transition-transform active:scale-90 shadow-lg">
              <MessageSquare className="w-5 h-5 group-hover/btn:scale-110 transition-transform text-white fill-white/10" />
            </div>
            <span className="text-[11px] font-bold text-white drop-shadow">
              {displayComments.length > currentShort.commentsCount
                ? formatCount(displayComments.length)
                : currentShort.commentsCountFormatted}
            </span>
          </button>

          <button
            onClick={handleToggleBookmark}
            className="flex flex-col items-center gap-1 group/btn focus:outline-none"
            title="Save to favorites"
          >
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md transition-transform active:scale-90 shadow-lg ${
                bookmarkedNow
                  ? 'bg-amber-500/20 text-amber-400'
                  : 'bg-[#222222]/80 hover:bg-[#333333] text-white'
              }`}
            >
              <Bookmark
                className={`w-5 h-5 transition-transform group-hover/btn:scale-110 ${
                  bookmarkedNow ? 'fill-amber-400 text-amber-400 scale-110' : 'text-white'
                }`}
              />
            </div>
            <span className="text-[11px] font-bold text-white drop-shadow">
              {currentShort.bookmarksCountFormatted}
            </span>
          </button>

          <button
            onClick={handleShare}
            className="flex flex-col items-center gap-1 group/btn focus:outline-none"
            title="Share"
          >
            <div className="w-11 h-11 rounded-full bg-[#222222]/80 hover:bg-[#333333] text-white flex items-center justify-center backdrop-blur-md transition-transform active:scale-90 shadow-lg">
              <Share2 className="w-5 h-5 group-hover/btn:scale-110 transition-transform text-white" />
            </div>
            <span className="text-[11px] font-bold text-white drop-shadow">
              {currentShort.sharesCountFormatted}
            </span>
          </button>

          <button
            onClick={() =>
              requireAuth(() =>
                openReportModal({
                  targetType: 'short',
                  targetId: currentShort.id,
                  targetOwnerId: currentShort.creator.id,
                  targetTitle: currentShort.caption || currentShort.overlayText || 'Klip',
                  targetAuthorName: currentShort.creator.handle
                })
              )
            }
            className="flex flex-col items-center gap-1 group/btn focus:outline-none cursor-pointer"
            title="Report Klip"
          >
            <div className="w-11 h-11 rounded-full bg-[#222222]/80 hover:bg-rose-500/20 text-white hover:text-rose-400 flex items-center justify-center backdrop-blur-md transition-transform active:scale-90 shadow-lg">
              <Flag className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-gray-300 drop-shadow">Report</span>
          </button>

          <div
            className={`w-10 h-10 rounded-full border-4 border-zinc-800 bg-black flex items-center justify-center shadow-xl ${
              isPlaying ? 'animate-spin' : ''
            }`}
            style={{ animationDuration: '4s' }}
          >
            <img
              src={currentShort.creator.avatar}
              alt="audio"
              className="w-5 h-5 rounded-full object-cover"
            />
          </div>
        </div>

        {/* Up / Down Navigation Controls for Desktop */}
        {shortsList.length > 1 && (
          <div className="hidden lg:flex flex-col gap-3 absolute right-6 top-1/2 -translate-y-1/2 z-40">
            <button
              onClick={handlePrevShort}
              className="w-11 h-11 rounded-full bg-[#222]/90 hover:bg-[#333] border border-white/10 text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              title="Previous Short (Up Arrow / W)"
            >
              <ChevronUp className="w-6 h-6" />
            </button>
            <button
              onClick={handleNextShort}
              className="w-11 h-11 rounded-full bg-[#222]/90 hover:bg-[#333] border border-white/10 text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              title="Next Short (Down Arrow / S)"
            >
              <ChevronDown className="w-6 h-6" />
            </button>
          </div>
        )}
      </div>

      {/* Slide-Over Comments Drawer */}
      {isCommentsOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-md bg-[#181818] h-full flex flex-col border-l border-[#2a2a2a] text-white shadow-2xl">
            <div className="px-5 py-4 border-b border-[#2a2a2a] flex items-center justify-between bg-[#121212]">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-gray-400" />
                <h3 className="font-bold text-sm">
                  Comments ({displayComments.length})
                </h3>
              </div>
              <button
                onClick={() => setIsCommentsOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-[#272727] flex items-center justify-center text-gray-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
              {isLoadingComments && displayComments.length === 0 ? (
                <div className="space-y-3 animate-pulse">
                  {[1, 2, 3].map((k) => (
                    <div key={k} className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#272727] shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 w-28 bg-[#272727] rounded" />
                        <div className="h-3 w-4/5 bg-[#222] rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : displayComments.length === 0 ? (
                <div className="text-center py-12 text-gray-500 space-y-2">
                  <MessageSquare className="w-10 h-10 mx-auto text-gray-600 opacity-40" />
                  <p>No comments yet. Be the first to say something!</p>
                </div>
              ) : (
                displayComments.map((comment) => (
                  <div key={comment.id} className="flex gap-3 items-start">
                    <img
                      src={comment.authorAvatar}
                      alt={comment.authorName}
                      className="w-8 h-8 rounded-full object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-semibold text-gray-200 text-xs">
                          {comment.authorName}
                        </span>
                        <span className="text-[10px] text-gray-500">{comment.timeAgo}</span>
                      </div>
                      <p className="text-gray-300 text-xs leading-relaxed">{comment.body}</p>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() => requireAuth(() => toggleLikeComment(currentShort.id, comment.id))}
                        className={`flex flex-col items-center gap-0.5 cursor-pointer ${
                          comment.isLiked ? 'text-red-400' : 'text-gray-400 hover:text-red-400'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${comment.isLiked ? 'fill-red-500' : ''}`} />
                        <span className="text-[10px]">{comment.likes > 0 ? comment.likes : ''}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          requireAuth(() =>
                            openReportModal({
                              targetType: 'comment',
                              targetId: comment.id,
                              targetOwnerId: comment.authorId,
                              targetTitle: comment.body,
                              targetAuthorName: comment.authorName
                            })
                          )
                        }
                        className="text-gray-500 hover:text-rose-400 cursor-pointer"
                        title="Report comment"
                      >
                        <Flag className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddComment}
              className="p-3 border-t border-[#2a2a2a] bg-[#121212] flex items-center gap-2"
            >
              <input
                type="text"
                placeholder={isAuthenticated ? 'Add a comment...' : 'Sign in to add a comment...'}
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                className="flex-1 bg-[#222222] border border-[#333] rounded-full px-4 py-2 text-xs text-white placeholder:text-gray-500 outline-none focus:border-red-500"
              />
              <button
                type="submit"
                disabled={isAuthenticated && !newCommentText.trim()}
                className="w-8 h-8 rounded-full bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-red-500 flex items-center justify-center text-white transition-colors cursor-pointer"
                title={isAuthenticated ? 'Post comment' : 'Sign in to comment'}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

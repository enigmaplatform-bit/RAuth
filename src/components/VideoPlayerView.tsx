import React, { useState, useEffect } from 'react';
import {
  ThumbsUp,
  ThumbsDown,
  Share2,
  Download,
  Bookmark,
  ArrowLeft,
  HeartHandshake,
  Crown,
  Flag,
  ShieldAlert
} from 'lucide-react';
import { VideoPost, ThemeConfig, SuperThanksTip } from '../types';
import { VerifiedBadge } from './VerifiedBadge';
import { SuperThanksModal } from './SuperThanksModal';
import { SubscribeModal } from './SubscribeModal';
import { ThreadedCommentsSection } from './ThreadedCommentsSection';
import { useSocialStore } from '../stores/useSocialStore';
import { useAuthStore } from '../stores/useAuthStore';
import { useSafetyStore } from '../stores/useSafetyStore';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  UUID_REGEX,
  formatCount,
  hasLikedVideo,
  toggleVideoLike,
  isFollowingCreator,
  getCreatorFollowerCount,
  toggleFollowCreator
} from '../data/api';

interface VideoPlayerViewProps {
  post: VideoPost;
  config: ThemeConfig;
  recommendedPosts: VideoPost[];
  onSelectPost: (post: VideoPost) => void;
  onBack: () => void;
}

export const VideoPlayerView: React.FC<VideoPlayerViewProps> = ({
  post,
  config,
  recommendedPosts,
  onSelectPost,
  onBack
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuthStore();
  const { isBookmarked, toggleBookmark } = useSocialStore();
  const saved = isAuthenticated && isBookmarked(post.id);

  const [isSubscribed, setIsSubscribed] = useState(false);
  const [followerCount, setFollowerCount] = useState<number>(0);
  const [likes, setLikes] = useState<number>(post.likes ?? 0);
  const [hasLiked, setHasLiked] = useState(false);
  const [hasDisliked, setHasDisliked] = useState(false);
  const [isDescExpanded, setIsDescExpanded] = useState(false);
  const [showShareToast, setShowShareToast] = useState(false);
  const [isThanksModalOpen, setIsThanksModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [tippedComments, setTippedComments] = useState<SuperThanksTip[]>([]);
  const [matureConfirmed, setMatureConfirmed] = useState(false);
  const { hideMatureContent, isMinorLocked, openReportModal } = useSafetyStore();

  const isDark = config.themeMode === 'dark';
  const showMatureGate = Boolean(post.isMature || post.ageRestricted) && (isMinorLocked || (hideMatureContent && !matureConfirmed));

  useEffect(() => {
    setLikes(post.likes ?? 0);
    setHasLiked(false);
    setIsSubscribed(false);

    let active = true;
    const authorId = post.author.id;
    Promise.all([
      hasLikedVideo(post.id, user?.id),
      authorId && UUID_REGEX.test(authorId)
        ? isFollowingCreator(authorId, user?.id)
        : Promise.resolve(false),
      authorId && UUID_REGEX.test(authorId)
        ? getCreatorFollowerCount(authorId)
        : Promise.resolve(0)
    ]).then(([liked, following, count]) => {
      if (!active) return;
      setHasLiked(liked);
      setIsSubscribed(following);
      setFollowerCount(count);
    });

    return () => {
      active = false;
    };
  }, [post.id, post.likes, post.author.id, user?.id]);

  const requireAuth = (action: () => void) => {
    if (!isAuthenticated) {
      navigate('/login', {
        state: { from: `${location.pathname}${location.search}` }
      });
      return;
    }
    action();
  };

  const handleTipSent = () => {
    setTippedComments([
      {
        id: `tip-${Date.now()}`,
        senderId: user?.id || 'current-user',
        senderName: user?.displayName || post.author.name,
        senderAvatar: user?.avatarUrl || post.author.avatar,
        creatorId: post.author.id || 'creator-1',
        videoId: post.id,
        amountCents: 500,
        amountFormatted: '$5.00',
        message: 'Sent Super Thanks!',
        pinnedUntil: new Date(Date.now() + 86400000).toISOString(),
        createdAt: new Date().toISOString(),
        colorTier: 'cyan'
      },
      ...tippedComments
    ]);
  };

  const handleLike = () => {
    requireAuth(async () => {
      const prevLiked = hasLiked;
      const prevLikes = likes;
      const optimisticLiked = !prevLiked;
      setHasLiked(optimisticLiked);
      setLikes(optimisticLiked ? prevLikes + 1 : Math.max(0, prevLikes - 1));
      if (optimisticLiked && hasDisliked) setHasDisliked(false);

      if (UUID_REGEX.test(post.id)) {
        try {
          const res = await toggleVideoLike(post.id);
          setHasLiked(res.liked);
          setLikes(res.likes);
        } catch {
          setHasLiked(prevLiked);
          setLikes(prevLikes);
        }
      }
    });
  };

  const handleToggleFollow = () => {
    requireAuth(async () => {
      const prevFollowing = isSubscribed;
      const nextFollowing = !prevFollowing;
      setIsSubscribed(nextFollowing);
      setFollowerCount((c) => Math.max(0, c + (nextFollowing ? 1 : -1)));

      if (post.author.id && UUID_REGEX.test(post.author.id)) {
        try {
          const persisted = await toggleFollowCreator(post.author.id, prevFollowing);
          setIsSubscribed(persisted);
        } catch {
          setIsSubscribed(prevFollowing);
          setFollowerCount((c) => Math.max(0, c + (prevFollowing ? 1 : -1)));
        }
      }
    });
  };

  const handleDislike = () => {
    requireAuth(() => {
      setHasDisliked(!hasDisliked);
      if (hasLiked) {
        void handleLike();
      }
    });
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setShowShareToast(true);
    setTimeout(() => setShowShareToast(false), 3000);
  };

  return (
    <div className="max-w-7xl mx-auto px-2 md:px-6 py-4 animate-in fade-in duration-200">
      {/* Back button */}
      <button
        onClick={onBack}
        className={`mb-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
          isDark ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-800'
        }`}
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Feed</span>
      </button>

      {/* Share Toast */}
      {showShareToast && (
        <div className="fixed bottom-6 right-6 bg-blue-600 text-white px-4 py-2.5 rounded-xl shadow-2xl z-50 text-xs font-semibold flex items-center gap-2 animate-bounce">
          <Share2 className="w-4 h-4" />
          <span>Link copied to clipboard!</span>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left / Main Watch Column */}
        <div className="flex-1 min-w-0">
          {/* 16:9 Video Embed / Native Video Player */}
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black shadow-2xl">
            {showMatureGate ? (
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#121215] p-6 text-center space-y-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
                  <ShieldAlert size={24} />
                </span>
                <h3 className="text-base font-bold text-white">Mature Content Warning (18+)</h3>
                <p className="max-w-md text-xs text-gray-400">
                  {isMinorLocked
                    ? 'This video is flagged for mature audiences (18+) and is restricted for your account age or safety settings.'
                    : 'This video is flagged as mature content (18+). Your Mature Content Filter is currently enabled.'}
                </p>
                {!isMinorLocked && (
                  <button
                    type="button"
                    onClick={() => setMatureConfirmed(true)}
                    className="rounded-xl bg-[#FF6A39] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff5822]"
                  >
                    I am 18+ — Show Video
                  </button>
                )}
              </div>
            ) : post.youtubeId ? (
              <iframe
                src={`https://www.youtube.com/embed/${post.youtubeId}?autoplay=1&rel=0`}
                title={post.title}
                className="w-full h-full border-none"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : post.videoUrl ||
              (post.url &&
                (post.url.startsWith('blob:') ||
                  post.url.startsWith('data:video') ||
                  /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(post.url))) ? (
              <video
                src={post.videoUrl || post.url}
                poster={post.thumbnail}
                controls
                autoPlay
                playsInline
                className="w-full h-full object-contain bg-black"
              />
            ) : (
              <div className="w-full h-full relative flex items-center justify-center bg-zinc-900">
                <img
                  src={post.thumbnail}
                  alt={post.title}
                  className="w-full h-full object-cover opacity-60"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 p-6 text-center">
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center text-white shadow-2xl mb-3 cursor-pointer hover:scale-110 transition-transform"
                    style={{ backgroundColor: config.accentColor }}
                  >
                    <div className="w-0 h-0 border-y-[10px] border-y-transparent border-l-[18px] border-l-white ml-1" />
                  </div>
                  <h4 className="text-white font-bold text-lg">{post.title}</h4>
                  <p className="text-gray-300 text-xs mt-1">Rauth Video Player</p>
                </div>
              </div>
            )}
          </div>

          {/* Title */}
          <h1
            className={`text-lg md:text-xl font-bold mt-4 leading-snug ${
              isDark ? 'text-white' : 'text-gray-900'
            }`}
          >
            {post.title}
          </h1>

          {/* Channel Info & Action Buttons Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 mt-3 pb-3 border-b border-[#2a2a2a]">
            {/* Channel Info */}
            <div className="flex items-center gap-3">
              <img
                src={post.author.avatar}
                alt={post.author.name}
                className="w-10 h-10 rounded-full object-cover bg-zinc-800"
              />
              <div>
                <div className="flex items-center gap-1 font-semibold text-sm">
                  <span>{post.author.name}</span>
                  {post.author.verified && (
                    <VerifiedBadge className="w-3.5 h-3.5" color="#3897F0" />
                  )}
                </div>
                <div className="text-xs text-gray-400">
                  {post.author.subscribers || `${formatCount(followerCount)} subscribers`}
                </div>
              </div>

              <button
                onClick={handleToggleFollow}
                className={`ml-2 px-4 py-2 rounded-lg text-xs md:text-sm font-medium transition-all ${
                  isSubscribed
                    ? isDark
                      ? 'bg-[#272727] hover:bg-[#3f3f3f] text-white border border-[#333]'
                      : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
                    : isDark
                    ? 'bg-white hover:bg-gray-200 text-black shadow'
                    : 'bg-black hover:bg-gray-800 text-white shadow'
                }`}
              >
                {isSubscribed ? 'Subscribed' : 'Subscribe'}
              </button>

              {/* Join / Membership Button */}
              <button
                onClick={() => requireAuth(() => setIsJoinModalOpen(true))}
                className={`px-3.5 py-2 rounded-lg text-xs md:text-sm font-bold transition-all flex items-center gap-1.5 border shadow-sm ${
                  isDark
                    ? 'bg-purple-950/60 hover:bg-purple-900 text-purple-300 border-purple-500/40'
                    : 'bg-purple-50 hover:bg-purple-100 text-purple-800 border-purple-300'
                }`}
              >
                <Crown className="w-3.5 h-3.5 text-purple-400" />
                <span>Join</span>
              </button>
            </div>

            {/* Actions Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {/* Like / Dislike Combined Pill */}
              <div
                className={`flex items-center rounded-lg text-xs font-medium overflow-hidden border ${
                  isDark ? 'bg-[#272727] border-[#333]' : 'bg-gray-100 border-gray-300'
                }`}
              >
                <button
                  onClick={handleLike}
                  className={`flex items-center gap-1.5 px-3 py-2 transition-colors ${
                    hasLiked
                      ? 'text-blue-400'
                      : isDark
                      ? 'hover:bg-[#3f3f3f] text-white'
                      : 'hover:bg-gray-200 text-gray-800'
                  }`}
                  title="Like"
                >
                  <ThumbsUp className="w-4 h-4" />
                  <span>{likes.toLocaleString()}</span>
                </button>
                <div className={`w-[1px] h-5 ${isDark ? 'bg-[#3f3f3f]' : 'bg-gray-300'}`} />
                <button
                  onClick={handleDislike}
                  className={`px-3 py-2 transition-colors ${
                    hasDisliked
                      ? 'text-blue-400'
                      : isDark
                      ? 'hover:bg-[#3f3f3f] text-white'
                      : 'hover:bg-gray-200 text-gray-800'
                  }`}
                  title="Dislike"
                >
                  <ThumbsDown className="w-4 h-4" />
                </button>
              </div>

              {/* Super Thanks (Tip) Button */}
              <button
                onClick={() => requireAuth(() => setIsThanksModalOpen(true))}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all border shadow-sm ${
                  isDark
                    ? 'bg-gradient-to-r from-emerald-950 to-teal-950 hover:from-emerald-900 hover:to-teal-900 text-emerald-300 border-emerald-500/50'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                }`}
                title="Send Super Thanks tip to creator"
              >
                <HeartHandshake className="w-4 h-4 text-emerald-400" />
                <span>Thanks</span>
              </button>

              {/* Share */}
              <button
                onClick={handleShare}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors border ${
                  isDark ? 'bg-[#272727] hover:bg-[#3f3f3f] text-white border-[#333]' : 'bg-gray-100 hover:bg-gray-200 text-gray-800 border-gray-300'
                }`}
              >
                <Share2 className="w-4 h-4" />
                <span>Share</span>
              </button>

              {/* Download */}
              <button
                className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors border ${
                  isDark ? 'bg-[#272727] hover:bg-[#3f3f3f] text-white border-[#333]' : 'bg-gray-100 hover:bg-gray-200 text-gray-800 border-gray-300'
                }`}
              >
                <Download className="w-4 h-4" />
                <span>Download</span>
              </button>

              {/* Save / Bookmark */}
              <button
                onClick={() => requireAuth(() => toggleBookmark({
                  id: post.id,
                  title: post.title,
                  thumbnail: post.thumbnail,
                  creatorName: post.author.name,
                  creatorAvatar: post.author.avatar,
                  itemType: 'video'
                }))}
                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all border cursor-pointer ${
                  saved
                    ? 'bg-purple-600/30 text-purple-300 border-purple-500/50 shadow-sm'
                    : isDark
                    ? 'bg-[#272727] hover:bg-[#3f3f3f] text-white border-[#333]'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-800 border-gray-300'
                }`}
                title={saved ? 'Saved in Collections' : 'Save to Collections'}
              >
                <Bookmark className={`w-4 h-4 ${saved ? 'fill-current text-purple-400' : ''}`} />
              </button>

              {/* Report Video */}
              <button
                type="button"
                onClick={() =>
                  openReportModal({
                    targetType: 'video',
                    targetId: post.id,
                    targetOwnerId: post.author.id,
                    targetTitle: post.title,
                    targetAuthorName: post.author.name
                  })
                }
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors border cursor-pointer ${
                  isDark
                    ? 'bg-[#272727] hover:bg-rose-950/60 hover:border-rose-500/40 text-gray-300 hover:text-rose-300 border-[#333]'
                    : 'bg-gray-100 hover:bg-rose-50 text-gray-700 hover:text-rose-700 border-gray-300'
                }`}
                title="Report video"
              >
                <Flag className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Report</span>
              </button>
            </div>
          </div>

          {/* Description Box */}
          <div
            className={`mt-4 p-4 rounded-xl text-xs md:text-sm transition-colors border ${
              isDark ? 'bg-[#181818] text-gray-200 border-[#2a2a2a]' : 'bg-gray-100 text-gray-800 border-gray-200'
            }`}
          >
            <div className="flex items-center gap-3 font-semibold text-xs text-gray-300 mb-2">
              <span>{post.views}</span>
              <span>•</span>
              <span>{post.publishedTime}</span>
              <button
                onClick={() => navigate(`/hashtag/${encodeURIComponent(post.category.toLowerCase().replace(/[^a-z0-9]/g, ''))}`)}
                className="px-2 py-0.5 rounded bg-[#272727] text-[11px] text-[#FF6A39] hover:bg-[#333] transition-colors font-medium cursor-pointer"
              >
                #{post.category}
              </button>
            </div>

            <p className={`whitespace-pre-line leading-relaxed ${isDescExpanded ? '' : 'line-clamp-3'}`}>
              {post.description}
            </p>

            <button
              onClick={() => setIsDescExpanded(!isDescExpanded)}
              className="mt-2 font-bold text-xs text-gray-400 hover:text-white cursor-pointer"
            >
              {isDescExpanded ? 'Show less' : '...more'}
            </button>
          </div>

          {/* Highlighted Super Thanks Tipped Comments */}
          {tippedComments.length > 0 && (
            <div className="mt-4 space-y-3">
              {tippedComments.map((tip) => (
                <div
                  key={tip.id}
                  className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/80 to-teal-950/80 border border-emerald-500/50 shadow-lg text-xs md:text-sm flex gap-3 animate-in slide-in-from-top duration-300"
                >
                  <img
                    src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80"
                    alt={tip.senderName}
                    className="w-9 h-9 rounded-full object-cover shrink-0 ring-2 ring-emerald-400"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-emerald-300">
                        @{tip.senderName.toLowerCase().replace(/\s+/g, '')}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500 text-black font-black font-mono shadow">
                        {tip.amountFormatted} Super Thanks
                      </span>
                      <span className="text-[10px] text-gray-400">Just now</span>
                    </div>
                    <p className="mt-1 text-emerald-100 font-medium leading-normal">{tip.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Threaded Discussion Comments */}
          <div className="mt-6">
            <ThreadedCommentsSection
              targetId={post.id}
              isDark={isDark}
              initialCommentsCount={0}
            />
          </div>
        </div>

        {/* Right / Recommended Videos Column */}
        <div className="w-full lg:w-96 shrink-0 space-y-3">
          <h3 className="font-bold text-sm text-gray-300 mb-2">Up next</h3>
          {recommendedPosts
            .filter((p) => p.id !== post.id)
            .map((recPost) => (
              <div
                key={recPost.id}
                onClick={() => onSelectPost(recPost)}
                className="flex gap-2.5 group cursor-pointer"
              >
                {/* 16:9 Mini Thumbnail */}
                <div className="relative w-40 aspect-video rounded-lg overflow-hidden bg-zinc-800 shrink-0">
                  <img
                    src={recPost.thumbnail}
                    alt={recPost.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  {recPost.duration === 'LIVE' || recPost.durationIcon === 'live' ? (
                    <span className="absolute bottom-1 right-1 bg-[#CC0000] text-white text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider flex items-center gap-1 shadow animate-pulse">
                      <span className="w-1 h-1 rounded-full bg-white inline-block" />
                      LIVE
                    </span>
                  ) : (
                    <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded">
                      {recPost.duration}
                    </span>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <h4
                    className={`text-xs md:text-sm font-semibold line-clamp-2 leading-snug group-hover:text-blue-400 transition-colors ${
                      isDark ? 'text-white' : 'text-gray-900'
                    }`}
                  >
                    {recPost.title}
                  </h4>
                  <div className="text-[11px] text-gray-400 mt-1 flex items-center gap-1">
                    <span className="truncate">{recPost.author.name}</span>
                    {recPost.author.verified && (
                      <VerifiedBadge className="w-3 h-3" size={12} color="#3897F0" />
                    )}
                  </div>
                  <div className="text-[11px] text-gray-400">
                    <span>{recPost.views}</span> • <span>{recPost.publishedTime}</span>
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Super Thanks Modal */}
      <SuperThanksModal
        isOpen={isThanksModalOpen}
        onClose={() => setIsThanksModalOpen(false)}
        creatorName={post.author.name}
        creatorId={post.author.id || 'creator-1'}
        onTipSent={handleTipSent}
        isDark={isDark}
      />

      {/* Subscribe Membership Modal */}
      <SubscribeModal
        isOpen={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
        creatorName={post.author.name}
        creatorId={post.author.id || 'creator-1'}
        creatorAvatar={post.author.avatar}
        creatorHandle={post.author.handle || `@${post.author.name.toLowerCase().replace(/\s+/g, '')}`}
        isDark={isDark}
      />
    </div>
  );
};

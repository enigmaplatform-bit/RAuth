import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Video,
  Flame,
  Radio,
  Image as ImageIcon,
  Swords,
  Eye,
  Heart,
  Calendar,
  CheckCircle2,
  Users,
  AlertCircle,
  Clock,
  RadioTower,
  Play,
  Crown,
  Gift,
  MessageSquare,
  Share2,
  Check,
  UserPlus,
  UserMinus,
  Info,
  Flag,
  Ban,
  VolumeX,
  ShieldAlert
} from 'lucide-react';
import {
  DbProfile,
  DbVideo,
  DbBroadcast,
  DbPost,
  DbBattle
} from '../lib/supabase';
import {
  getChannelByHandle,
  isFollowingCreator,
  toggleFollowCreator
} from '../data/api';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { SubscribeModal } from '../components/SubscribeModal';
import { SuperThanksModal } from '../components/SuperThanksModal';
import { useAuthStore } from '../stores/useAuthStore';
import { useSafetyStore } from '../stores/useSafetyStore';

type ChannelTab = 'videos' | 'for-me' | 'live' | 'posts' | 'battles' | 'about';

export const ChannelPage: React.FC = () => {
  const { handle } = useParams<{ handle: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();

  const [loading, setLoading] = useState<boolean>(true);
  const [profile, setProfile] = useState<DbProfile | null>(null);
  const [followerCount, setFollowerCount] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<ChannelTab>('videos');

  // Interactive local states
  const [isFollowing, setIsFollowing] = useState<boolean>(false);
  const [followLoading, setFollowLoading] = useState<boolean>(false);
  const [isSubscribeOpen, setIsSubscribeOpen] = useState<boolean>(false);
  const [isSuperThanksOpen, setIsSuperThanksOpen] = useState<boolean>(false);
  const [copiedShare, setCopiedShare] = useState<boolean>(false);
  const [isBlockedByOwner, setIsBlockedByOwner] = useState<boolean>(false);
  const [safetyActionLoading, setSafetyActionLoading] = useState<boolean>(false);
  const [safetyToast, setSafetyToast] = useState<string | null>(null);

  const {
    openReportModal,
    blockUser,
    muteUser,
    unblockOrUnmuteUser,
    isUserBlocked,
    isUserMuted
  } = useSafetyStore();

  // Real Supabase content collections
  const [videos, setVideos] = useState<DbVideo[]>([]);
  const [shorts, setShorts] = useState<DbVideo[]>([]);
  const [broadcasts, setBroadcasts] = useState<DbBroadcast[]>([]);
  const [posts, setPosts] = useState<DbPost[]>([]);
  const [battles, setBattles] = useState<DbBattle[]>([]);

  // Check if currently authenticated user already follows this creator
  useEffect(() => {
    let mounted = true;
    if (!user?.id || !profile?.id) {
      setIsFollowing(false);
      return;
    }
    isFollowingCreator(profile.id, user.id).then((following) => {
      if (mounted) setIsFollowing(following);
    });
    return () => {
      mounted = false;
    };
  }, [user?.id, profile?.id]);

  // Fetch real channel bundle via api.ts
  useEffect(() => {
    let mounted = true;
    async function fetchChannelData() {
      if (!handle) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const bundle = await getChannelByHandle(handle);
        if (!mounted) return;
        if (!bundle) {
          setProfile(null);
          setIsBlockedByOwner(false);
          setFollowerCount(0);
          setVideos([]);
          setShorts([]);
          setBroadcasts([]);
          setPosts([]);
          setBattles([]);
          return;
        }
        setProfile(bundle.profile);
        setIsBlockedByOwner(Boolean(bundle.isBlockedByOwner));
        setFollowerCount(bundle.followerCount);
        setVideos(bundle.videos);
        setShorts(bundle.shorts);
        setBroadcasts(bundle.broadcasts);
        setPosts(bundle.posts);
        setBattles(bundle.battles);
      } catch (err) {
        console.error('Failed to load channel:', err);
        if (mounted) setProfile(null);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchChannelData();
    return () => {
      mounted = false;
    };
  }, [handle]);

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0F0E] text-white flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 rounded-full border-2 border-[#FF6A39] border-t-transparent animate-spin mb-4" />
        <p className="text-sm text-gray-400 font-medium tracking-wide">Loading creator channel...</p>
      </div>
    );
  }

  // 404 Not Found state
  if (!profile) {
    return (
      <div className="min-h-screen bg-[#0B0F0E] text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 rounded-2xl bg-[#14201C] border border-[#24312C] flex items-center justify-center mb-6 shadow-xl text-[#FF6A39]">
          <AlertCircle className="w-10 h-10" />
        </div>
        <h1 className="text-3xl font-black text-white mb-2">404 — Channel Not Found</h1>
        <p className="text-gray-400 max-w-md mb-6 text-sm leading-relaxed">
          The creator channel with handle <span className="text-[#FF6A39] font-mono">@{handle?.replace(/^@/, '')}</span> does not exist or has been removed.
        </p>
        <Link
          to="/"
          className="px-6 py-2.5 rounded-xl bg-[#FF6A39] hover:bg-[#ff7d4f] text-white text-sm font-bold shadow-lg transition-all"
        >
          Return to Home Feed
        </Link>
      </div>
    );
  }

  const formattedHandle = profile.handle.startsWith('@') ? profile.handle : `@${profile.handle}`;
  const isOwnChannel = Boolean(
    user &&
    profile &&
    (user.id === profile.id ||
      user.handle?.replace(/^@/, '').toLowerCase() === profile.handle?.replace(/^@/, '').toLowerCase())
  );

  if (isBlockedByOwner && !isOwnChannel) {
    return (
      <div className="min-h-screen bg-[#0B0F0E] text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 rounded-2xl bg-[#14201C] border border-[#24312C] flex items-center justify-center mb-6 shadow-xl text-rose-400">
          <ShieldAlert className="w-10 h-10" />
        </div>
        <h1 className="text-2xl font-black text-white mb-2">Channel Unavailable</h1>
        <p className="text-gray-400 max-w-md mb-6 text-sm leading-relaxed">
          You cannot view {formattedHandle}&apos;s channel content or interact with this creator due to account block settings.
        </p>
        <Link
          to="/"
          className="px-6 py-2.5 rounded-xl bg-[#FF6A39] hover:bg-[#ff7d4f] text-white text-sm font-bold shadow-lg transition-all"
        >
          Return to Home Feed
        </Link>
      </div>
    );
  }

  const viewerHasBlocked = isUserBlocked(profile.id);
  const viewerHasMuted = isUserMuted(profile.id);

  const showSafetyToast = (msg: string) => {
    setSafetyToast(msg);
    setTimeout(() => setSafetyToast(null), 2600);
  };

  const handleToggleBlockCreator = async () => {
    if (!user) {
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }
    if (safetyActionLoading || isOwnChannel) return;
    setSafetyActionLoading(true);
    try {
      if (viewerHasBlocked) {
        await unblockOrUnmuteUser(profile.id);
        showSafetyToast(`Unblocked ${formattedHandle}`);
      } else {
        await blockUser({
          id: profile.id,
          handle: profile.handle,
          displayName: profile.display_name,
          avatarUrl: profile.avatar_url || undefined
        });
        showSafetyToast(`Blocked ${formattedHandle}. They can no longer message or comment on your content.`);
      }
    } catch (err: any) {
      showSafetyToast(err?.message || 'Could not update block status');
    } finally {
      setSafetyActionLoading(false);
    }
  };

  const handleToggleMuteCreator = async () => {
    if (!user) {
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }
    if (safetyActionLoading || isOwnChannel) return;
    setSafetyActionLoading(true);
    try {
      if (viewerHasMuted) {
        await unblockOrUnmuteUser(profile.id);
        showSafetyToast(`Unmuted ${formattedHandle}`);
      } else {
        await muteUser({
          id: profile.id,
          handle: profile.handle,
          displayName: profile.display_name,
          avatarUrl: profile.avatar_url || undefined
        });
        showSafetyToast(`Muted ${formattedHandle}`);
      }
    } catch (err: any) {
      showSafetyToast(err?.message || 'Could not update mute status');
    } finally {
      setSafetyActionLoading(false);
    }
  };

  const handleReportChannel = () => {
    if (!user) {
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }
    openReportModal({
      targetType: 'profile',
      targetId: profile.id,
      targetOwnerId: profile.id,
      targetTitle: profile.display_name || formattedHandle,
      targetAuthorName: formattedHandle
    });
  };

  const liveBroadcast = broadcasts.find((b) => b.is_live);
  const totalViews = [...videos, ...shorts].reduce((acc, item) => acc + (item.views || 0), 0);
  const formattedJoinedDate = profile.created_at
    ? new Intl.DateTimeFormat(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }).format(Date.parse(profile.created_at))
    : 'Recently joined';

  const handleToggleFollow = async () => {
    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }

    if (!profile || followLoading || isOwnChannel) return;

    const prevFollowing = isFollowing;
    const prevCount = followerCount;

    setIsFollowing(!prevFollowing);
    setFollowerCount(prevFollowing ? Math.max(0, prevCount - 1) : prevCount + 1);
    setFollowLoading(true);

    try {
      const next = await toggleFollowCreator(profile.id, prevFollowing);
      setIsFollowing(next);
    } catch (err) {
      console.error('Failed to update follow in database:', err);
      setIsFollowing(prevFollowing);
      setFollowerCount(prevCount);
    } finally {
      setFollowLoading(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: `${profile.display_name || profile.handle} on Rauth`,
      text: `Check out ${profile.display_name || profile.handle}'s channel on Rauth!`,
      url: shareUrl
    };

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // Share sheet dismissed by user
      }
    } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2000);
      } catch (err) {
        console.warn('Clipboard error:', err);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F0E] text-white pb-20">
      {/* 1. Channel Banner */}
      <div className="relative w-full h-48 sm:h-64 md:h-80 overflow-hidden bg-[#14201C] border-b border-[#24312C]">
        {profile.banner_url ? (
          <img
            src={profile.banner_url}
            alt={`${profile.display_name} Banner`}
            className="w-full h-full object-cover"
          />
        ) : (
          /* Brand color fallback diagonal gradient (#FF8A5C -> #FF6A39 -> #16302C) */
          <div
            className="w-full h-full"
            style={{
              background: 'linear-gradient(135deg, #FF8A5C 0%, #FF6A39 45%, #16302C 100%)'
            }}
          />
        )}
      </div>

      {/* 2. Channel Header Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 -mt-16 sm:-mt-20 mb-8">
          {/* Avatar + Name + Metadata */}
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 text-center sm:text-left">
            {/* Circular Avatar overlapping banner */}
            <div className="relative">
              <img
                src={
                  profile.avatar_url ||
                  `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                    profile.display_name || profile.handle
                  )}&backgroundColor=FF6A39`
                }
                alt={profile.display_name}
                className="w-28 h-28 sm:w-36 sm:h-36 rounded-full object-cover border-4 border-[#0B0F0E] shadow-2xl bg-[#14201C]"
              />
            </div>

            {/* Profile Info */}
            <div className="space-y-1.5 pb-2">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  {profile.display_name}
                </h1>
                {profile.verified && <VerifiedBadge size={20} />}
              </div>

              <p className="text-sm font-medium text-gray-400 font-mono">
                {formattedHandle}
              </p>

              <div className="flex items-center justify-center sm:justify-start gap-4 text-xs text-gray-400 pt-1">
                <span className="flex items-center gap-1.5 font-semibold text-gray-300">
                  <Users className="w-3.5 h-3.5 text-[#FF6A39]" />
                  {followerCount.toLocaleString()} {followerCount === 1 ? 'follower' : 'followers'}
                </span>
                <span>•</span>
                <span>{videos.length + shorts.length} uploads</span>
              </div>

              {profile.bio && (
                <p className="text-xs text-gray-300 max-w-xl line-clamp-2 pt-1">
                  {profile.bio}
                </p>
              )}
            </div>
          </div>

          {/* Action Buttons (Follow, Subscribe, Super Thanks, Message, Share) */}
          {/* Entirely hidden when the visitor is viewing their own channel */}
          {!isOwnChannel && (
            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 sm:gap-2.5 pb-2">
              {/* Follow / Following Toggle Button */}
              <button
                id="btn-channel-follow"
                onClick={handleToggleFollow}
                disabled={followLoading}
                className={`px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-lg transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                  isFollowing
                    ? 'bg-[#14201C] hover:bg-[#1e2f29] border border-[#24312C] text-gray-200 group'
                    : 'bg-[#FF6A39] hover:bg-[#ff7d4f] text-white'
                }`}
              >
                {isFollowing ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400 group-hover:hidden" />
                    <span className="group-hover:hidden">Following</span>
                    <UserMinus className="w-4 h-4 text-rose-400 hidden group-hover:inline" />
                    <span className="hidden group-hover:inline text-rose-400">Unfollow</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Follow</span>
                  </>
                )}
              </button>

              {/* Subscribe Button */}
              <button
                id="btn-channel-subscribe"
                onClick={() => {
                  if (!user) {
                    navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
                    return;
                  }
                  setIsSubscribeOpen(true);
                }}
                className="px-3.5 sm:px-4 py-2 rounded-xl bg-[#14201C] hover:bg-[#1e2f29] border border-[#FF6A39]/50 hover:border-[#FF6A39] text-white text-xs sm:text-sm font-bold shadow-md transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                title="Subscribe to creator membership tiers"
              >
                <Crown className="w-4 h-4 text-amber-400" />
                <span>Subscribe</span>
              </button>

              {/* Super Thanks / Tip Button */}
              <button
                id="btn-channel-super-thanks"
                onClick={() => {
                  if (!user) {
                    navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
                    return;
                  }
                  setIsSuperThanksOpen(true);
                }}
                className="p-2 sm:px-3 sm:py-2 rounded-xl bg-[#14201C] hover:bg-[#1e2f29] border border-[#24312C] text-[#FF6A39] hover:text-[#ff8052] text-xs sm:text-sm font-bold shadow-md transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                title="Send Super Thanks tip"
              >
                <Gift className="w-4 h-4" />
                <span className="hidden md:inline">Super Thanks</span>
              </button>

              {/* Direct Message Button */}
              <button
                id="btn-channel-message"
                onClick={() => {
                  const clean = profile.handle.replace(/^@/, '');
                  const target = `/messages?with=${encodeURIComponent(clean)}`;
                  if (!user) {
                    navigate('/login', { state: { from: target } });
                    return;
                  }
                  navigate(target);
                }}
                className="p-2 sm:px-3 sm:py-2 rounded-xl bg-[#14201C] hover:bg-[#1e2f29] border border-[#24312C] text-gray-200 hover:text-white text-xs sm:text-sm font-bold shadow-md transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                title="Send Direct Message"
              >
                <MessageSquare className="w-4 h-4" />
                <span className="hidden md:inline">Message</span>
              </button>

              {/* Share Button */}
              <button
                id="btn-channel-share"
                onClick={handleShare}
                className="p-2 sm:px-3 sm:py-2 rounded-xl bg-[#14201C] hover:bg-[#1e2f29] border border-[#24312C] text-gray-200 hover:text-white text-xs sm:text-sm font-bold shadow-md transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                title="Share Channel"
              >
                {copiedShare ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span className="hidden md:inline text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" />
                    <span className="hidden md:inline">Share</span>
                  </>
                )}
              </button>

              {/* Mute Toggle Button */}
              <button
                id="btn-channel-mute"
                onClick={handleToggleMuteCreator}
                disabled={safetyActionLoading}
                className={`p-2 sm:px-3 sm:py-2 rounded-xl border text-xs font-bold shadow-md transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                  viewerHasMuted
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                    : 'bg-[#14201C] hover:bg-[#1e2f29] border-[#24312C] text-gray-300 hover:text-white'
                }`}
                title={viewerHasMuted ? 'Unmute creator' : 'Mute creator'}
              >
                <VolumeX className="w-4 h-4" />
                <span className="hidden xl:inline">{viewerHasMuted ? 'Muted' : 'Mute'}</span>
              </button>

              {/* Block Toggle Button */}
              <button
                id="btn-channel-block"
                onClick={handleToggleBlockCreator}
                disabled={safetyActionLoading}
                className={`p-2 sm:px-3 sm:py-2 rounded-xl border text-xs font-bold shadow-md transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                  viewerHasBlocked
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                    : 'bg-[#14201C] hover:bg-[#1e2f29] border-[#24312C] text-gray-300 hover:text-rose-400'
                }`}
                title={viewerHasBlocked ? 'Unblock user' : 'Block user'}
              >
                <Ban className="w-4 h-4" />
                <span className="hidden xl:inline">{viewerHasBlocked ? 'Unblock' : 'Block'}</span>
              </button>

              {/* Report Profile Button */}
              <button
                id="btn-channel-report"
                onClick={handleReportChannel}
                className="p-2 rounded-xl bg-[#14201C] hover:bg-[#1e2f29] border border-[#24312C] text-gray-300 hover:text-rose-400 text-xs font-bold shadow-md transition-all active:scale-95 flex items-center justify-center cursor-pointer"
                title="Report Channel"
                aria-label="Report Channel"
              >
                <Flag className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {safetyToast && (
          <div className="mb-6 px-4 py-2.5 rounded-xl bg-[#14201C] border border-[#24312C] text-xs text-gray-200 flex items-center justify-between">
            <span>{safetyToast}</span>
          </div>
        )}

        {viewerHasBlocked && !isOwnChannel && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-rose-200 font-medium">
              You have blocked {formattedHandle}. They cannot see your channel, comment on your content, or message you.
            </span>
            <button
              type="button"
              onClick={handleToggleBlockCreator}
              disabled={safetyActionLoading}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
            >
              Unblock {formattedHandle}
            </button>
          </div>
        )}

        {/* 3. LIVE NOW Prominent Leading Banner (Above Tab Navigation) */}
        {liveBroadcast && (
          <Link
            to={`/stream/${liveBroadcast.id}`}
            className="group block mb-8 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#14201C] via-[#1a2b25] to-[#14201C] border-2 border-red-500/60 hover:border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.2)] transition-all overflow-hidden relative"
          >
            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 relative z-10">
              {/* Thumbnail + Pulsing live badge */}
              <div className="relative w-full sm:w-64 aspect-video rounded-xl overflow-hidden bg-black shrink-0 border border-white/10 shadow-inner">
                <img
                  src={
                    liveBroadcast.preview_image ||
                    'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=80'
                  }
                  alt={liveBroadcast.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-red-600 text-white font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-lg animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                  LIVE NOW
                </div>
                <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/85 text-[11px] font-mono font-bold text-white flex items-center gap-1">
                  <Users className="w-3 h-3 text-red-400" />
                  {(liveBroadcast.viewer_count || 0).toLocaleString()} watching
                </div>
              </div>

              {/* Stream Info + CTA */}
              <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-red-500/20 text-red-400 border border-red-500/30 flex items-center gap-1">
                    <Radio className="w-3 h-3 animate-pulse" />
                    Broadcasting Live
                  </span>
                  {liveBroadcast.category && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#24312C] text-gray-300">
                      {liveBroadcast.category}
                    </span>
                  )}
                </div>

                <h2 className="text-lg sm:text-xl font-black text-white group-hover:text-red-400 transition-colors line-clamp-2">
                  {liveBroadcast.title}
                </h2>

                <p className="text-xs text-gray-400 line-clamp-1">
                  {profile.display_name} is currently live! Click to join the stream, chat with the community, and participate in live battles.
                </p>

                <div className="pt-1">
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-red-600/30 transition-all group-hover:scale-102">
                    <Play className="w-4 h-4 fill-white" />
                    Watch Live Stream
                  </span>
                </div>
              </div>
            </div>
          </Link>
        )}

        {/* 4. Tabbed Content Navigation (6 Tabs) */}
        <div className="border-b border-[#24312C] mb-8">
          <nav className="flex space-x-2 sm:space-x-8 overflow-x-auto scrollbar-none">
            {/* Videos Tab */}
            <button
              id="tab-videos"
              onClick={() => setActiveTab('videos')}
              className={`pb-4 px-2 text-sm font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'videos'
                  ? 'border-[#FF6A39] text-[#FF6A39]'
                  : 'border-transparent text-gray-400 hover:text-gray-200'
              }`}
            >
              <Video className="w-4 h-4" />
              <span>Videos ({videos.length})</span>
            </button>

            {/* For Me Tab (Shorts) */}
            <button
              id="tab-for-me"
              onClick={() => setActiveTab('for-me')}
              className={`pb-4 px-2 text-sm font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'for-me'
                  ? 'border-[#FF6A39] text-[#FF6A39]'
                  : 'border-transparent text-gray-400 hover:text-gray-200'
              }`}
            >
              <Flame className="w-4 h-4" />
              <span>For Me ({shorts.length})</span>
            </button>

            {/* Live & Streams Tab */}
            <button
              id="tab-live"
              onClick={() => setActiveTab('live')}
              className={`pb-4 px-2 text-sm font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'live'
                  ? 'border-[#FF6A39] text-[#FF6A39]'
                  : 'border-transparent text-gray-400 hover:text-gray-200'
              }`}
            >
              <Radio className="w-4 h-4" />
              <span>Live &amp; Streams ({broadcasts.length})</span>
            </button>

            {/* Posts Tab */}
            <button
              id="tab-posts"
              onClick={() => setActiveTab('posts')}
              className={`pb-4 px-2 text-sm font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'posts'
                  ? 'border-[#FF6A39] text-[#FF6A39]'
                  : 'border-transparent text-gray-400 hover:text-gray-200'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              <span>Posts ({posts.length})</span>
            </button>

            {/* Battles Tab */}
            <button
              id="tab-battles"
              onClick={() => setActiveTab('battles')}
              className={`pb-4 px-2 text-sm font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'battles'
                  ? 'border-[#FF6A39] text-[#FF6A39]'
                  : 'border-transparent text-gray-400 hover:text-gray-200'
              }`}
            >
              <Swords className="w-4 h-4" />
              <span>Battles ({battles.length})</span>
            </button>

            {/* About Tab (New 6th Tab) */}
            <button
              id="tab-about"
              onClick={() => setActiveTab('about')}
              className={`pb-4 px-2 text-sm font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'about'
                  ? 'border-[#FF6A39] text-[#FF6A39]'
                  : 'border-transparent text-gray-400 hover:text-gray-200'
              }`}
            >
              <Info className="w-4 h-4" />
              <span>About</span>
            </button>
          </nav>
        </div>

        {/* 4. Tab Panes */}
        {/* VIDEOS TAB */}
        {activeTab === 'videos' && (
          <div>
            {videos.length === 0 ? (
              <div className="py-16 px-4 text-center bg-[#14201C] rounded-2xl border border-[#24312C]">
                <Video className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-gray-200">No videos yet.</h3>
                <p className="text-sm text-gray-400 mt-1 max-w-sm mx-auto">
                  {profile.display_name} has not published any standard long-form videos.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {videos.map((vid) => (
                  <Link
                    key={vid.id}
                    to={`/watch/${vid.id}`}
                    className="group flex flex-col bg-[#14201C] border border-[#24312C] rounded-xl overflow-hidden hover:border-[#FF6A39]/50 transition-all shadow-md"
                  >
                    <div className="relative aspect-video bg-black overflow-hidden">
                      <img
                        src={vid.thumbnail_url || 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80'}
                        alt={vid.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {vid.duration && (
                        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-[11px] font-mono font-medium text-white">
                          {vid.duration}
                        </span>
                      )}
                    </div>
                    <div className="p-3.5 flex-1 flex flex-col justify-between">
                      <h4 className="text-sm font-bold text-gray-100 group-hover:text-[#FF6A39] transition-colors line-clamp-2">
                        {vid.title}
                      </h4>
                      <div className="flex items-center justify-between text-xs text-gray-400 mt-3 pt-2 border-t border-[#24312C]">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5 text-gray-500" />
                          {(vid.views || 0).toLocaleString()} views
                        </span>
                        {vid.created_at && (
                          <span>
                            {new Date(vid.created_at).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric'
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* FOR ME / SHORTS TAB */}
        {activeTab === 'for-me' && (
          <div>
            {shorts.length === 0 ? (
              <div className="py-16 px-4 text-center bg-[#14201C] rounded-2xl border border-[#24312C]">
                <Flame className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-gray-200">No shorts yet.</h3>
                <p className="text-sm text-gray-400 mt-1 max-w-sm mx-auto">
                  {profile.display_name} has not uploaded any 9:16 vertical shorts.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {shorts.map((short) => (
                  <Link
                    key={short.id}
                    to={`/shorts`}
                    className="group relative aspect-[9/16] bg-[#14201C] rounded-xl overflow-hidden border border-[#24312C] hover:border-[#FF6A39] transition-all shadow-md flex flex-col justify-end p-3"
                  >
                    <img
                      src={short.thumbnail_url || 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&auto=format&fit=crop&q=80'}
                      alt={short.title}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                    <div className="relative z-10 space-y-1">
                      <p className="text-xs font-bold text-white line-clamp-2 drop-shadow">
                        {short.title}
                      </p>
                      <div className="flex items-center gap-1.5 text-[11px] text-gray-300 font-semibold">
                        <Eye className="w-3 h-3 text-[#FF6A39]" />
                        {(short.views || 0).toLocaleString()} views
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* LIVE & STREAMS TAB */}
        {activeTab === 'live' && (
          <div>
            {broadcasts.length === 0 ? (
              <div className="py-16 px-4 text-center bg-[#14201C] rounded-2xl border border-[#24312C]">
                <Radio className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-gray-200">No broadcasts recorded.</h3>
                <p className="text-sm text-gray-400 mt-1 max-w-sm mx-auto">
                  {profile.display_name} has no live streams or saved broadcasts.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                {broadcasts.map((stream) => (
                  <div
                    key={stream.id}
                    className="bg-[#14201C] border border-[#24312C] rounded-xl overflow-hidden shadow-md flex flex-col"
                  >
                    <div className="relative aspect-video bg-black overflow-hidden">
                      <img
                        src={stream.preview_image || 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=600&auto=format&fit=crop&q=80'}
                        alt={stream.title}
                        className="w-full h-full object-cover"
                      />
                      {stream.is_live && (
                        <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded bg-red-600 text-white font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-lg animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                          LIVE
                        </div>
                      )}
                    </div>
                    <div className="p-4 space-y-2">
                      <h4 className="text-sm font-bold text-white line-clamp-2">
                        {stream.title}
                      </h4>
                      <div className="flex items-center justify-between text-xs text-gray-400 pt-2 border-t border-[#24312C]">
                        <span className="px-2 py-0.5 rounded bg-[#24312C] text-gray-300 font-medium">
                          {stream.category || 'Streaming'}
                        </span>
                        <span className="text-gray-400">
                          {stream.is_live
                            ? `${stream.viewer_count || 0} watching`
                            : 'Broadcast Ended'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* POSTS TAB */}
        {activeTab === 'posts' && (
          <div>
            {posts.length === 0 ? (
              <div className="py-16 px-4 text-center bg-[#14201C] rounded-2xl border border-[#24312C]">
                <ImageIcon className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-gray-200">No community posts yet.</h3>
                <p className="text-sm text-gray-400 mt-1 max-w-sm mx-auto">
                  {profile.display_name} has not shared any photo or text updates.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {posts.map((post) => (
                  <div
                    key={post.id}
                    className="group relative aspect-square bg-[#14201C] rounded-xl overflow-hidden border border-[#24312C] hover:border-[#FF6A39]/60 transition-all shadow-md"
                  >
                    <img
                      src={post.image_url}
                      alt={post.caption || 'Community Post'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                      {post.caption && (
                        <p className="text-xs text-white line-clamp-2 font-medium drop-shadow">
                          {post.caption}
                        </p>
                      )}
                      <div className="flex items-center gap-2 text-xs text-[#FF6A39] font-bold mt-2">
                        <Heart className="w-3.5 h-3.5 fill-[#FF6A39]" />
                        {(post.likes || 0).toLocaleString()} likes
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* BATTLES TAB */}
        {activeTab === 'battles' && (
          <div>
            {battles.length === 0 ? (
              <div className="py-16 px-4 text-center bg-[#14201C] rounded-2xl border border-[#24312C]">
                <Swords className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-gray-200">No battles recorded.</h3>
                <p className="text-sm text-gray-400 mt-1 max-w-sm mx-auto">
                  {profile.display_name} has not participated in live arena battles yet.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                {battles.map((battle) => (
                  <div
                    key={battle.id}
                    className="bg-[#14201C] border border-[#24312C] rounded-xl p-4 shadow-md space-y-4 hover:border-[#FF6A39]/50 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-red-600/20 text-red-400 border border-red-500/30">
                        {battle.status || 'Match'}
                      </span>
                      <span className="text-xs text-gray-400 font-mono">
                        Round {battle.round || 1} / {battle.max_rounds || 3}
                      </span>
                    </div>

                    <h4 className="text-base font-bold text-white line-clamp-2">
                      {battle.title}
                    </h4>

                    <div className="flex items-center justify-between text-xs text-gray-400 pt-3 border-t border-[#24312C]">
                      <span>{battle.category || 'Creator Duel'}</span>
                      <Link
                        to={`/battles`}
                        className="text-[#FF6A39] hover:underline font-bold flex items-center gap-1"
                      >
                        Enter Arena ⚔️
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ABOUT TAB */}
        {activeTab === 'about' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Description / Bio & Channel Details */}
            <div className="lg:col-span-2 space-y-6">
              {/* Description Card */}
              <div className="bg-[#14201C] border border-[#24312C] rounded-2xl p-6 shadow-md">
                <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                  <Info className="w-4 h-4 text-[#FF6A39]" />
                  Description
                </h3>
                <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">
                  {profile.bio || 'This creator has not added a channel description yet.'}
                </p>
              </div>

              {/* Channel Links & Metadata */}
              <div className="bg-[#14201C] border border-[#24312C] rounded-2xl p-6 shadow-md">
                <h3 className="text-base font-bold text-white mb-4">Channel Details</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between py-2 border-b border-[#24312C]/60">
                    <span className="text-gray-400">Handle</span>
                    <span className="text-white font-mono font-medium">{formattedHandle}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-[#24312C]/60">
                    <span className="text-gray-400">Verification</span>
                    {profile.verified ? (
                      <span className="text-emerald-400 flex items-center gap-1 font-medium">
                        <CheckCircle2 className="w-4 h-4" /> Verified Creator
                      </span>
                    ) : (
                      <span className="text-gray-400 font-medium">Standard Creator</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-[#24312C]/60">
                    <span className="text-gray-400">Channel URL</span>
                    <span className="text-[#FF6A39] font-mono text-xs truncate max-w-xs">
                      {window.location.origin}/channel/{profile.handle.replace(/^@/, '')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 1 Col: Stats Sidebar Card */}
            <div className="space-y-6">
              <div className="bg-[#14201C] border border-[#24312C] rounded-2xl p-6 shadow-md space-y-5">
                <h3 className="text-base font-bold text-white">Stats</h3>

                <div className="space-y-4">
                  {/* Joined Date */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#24312C] flex items-center justify-center text-gray-300 shrink-0">
                      <Calendar className="w-5 h-5 text-[#FF6A39]" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Joined</p>
                      <p className="text-sm font-bold text-white">{formattedJoinedDate}</p>
                    </div>
                  </div>

                  {/* Total Views */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#24312C] flex items-center justify-center text-gray-300 shrink-0">
                      <Eye className="w-5 h-5 text-[#FF6A39]" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Total Views</p>
                      <p className="text-sm font-bold text-white">{totalViews.toLocaleString()} views</p>
                    </div>
                  </div>

                  {/* Followers */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#24312C] flex items-center justify-center text-gray-300 shrink-0">
                      <Users className="w-5 h-5 text-[#FF6A39]" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Followers</p>
                      <p className="text-sm font-bold text-white">{followerCount.toLocaleString()}</p>
                    </div>
                  </div>

                  {/* Total Videos & Shorts */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#24312C] flex items-center justify-center text-gray-300 shrink-0">
                      <Video className="w-5 h-5 text-[#FF6A39]" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Total Uploads</p>
                      <p className="text-sm font-bold text-white">
                        {videos.length} videos • {shorts.length} klips
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#24312C]">
                  <button
                    onClick={handleShare}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#24312C] hover:bg-[#2d3d37] text-white text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 text-[#FF6A39]" />
                    <span>Share Channel</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Monetization Modals */}
      <SubscribeModal
        isOpen={isSubscribeOpen}
        onClose={() => setIsSubscribeOpen(false)}
        creatorId={profile.id}
        creatorName={profile.display_name || profile.handle}
        creatorAvatar={
          profile.avatar_url ||
          `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
            profile.display_name || profile.handle
          )}&backgroundColor=FF6A39`
        }
        creatorHandle={formattedHandle}
      />

      <SuperThanksModal
        isOpen={isSuperThanksOpen}
        onClose={() => setIsSuperThanksOpen(false)}
        creatorId={profile.id}
        creatorName={profile.display_name || profile.handle}
      />
    </div>
  );
};

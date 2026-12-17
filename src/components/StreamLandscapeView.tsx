import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Radio,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Flag,
  ShieldAlert
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LandscapeStream, LiveGiftEvent, ThemeConfig } from '../types';
import { VerifiedBadge } from './VerifiedBadge';
import { useAuthStore } from '../stores/useAuthStore';
import { useSafetyStore } from '../stores/useSafetyStore';
import { isDemoModeEnabled, isSupabaseConfigured } from '../lib/supabase';
import {
  formatCount,
  getCreatorFollowerCount,
  isFollowingCreator,
  toggleFollowCreator
} from '../data/api';
import { StreamLiveVideoPlayer } from './StreamLiveVideoPlayer';
import { StreamLiveChat, LocalLiveChatMessage } from './StreamLiveChat';
import { LiveGiftTray } from './LiveGiftTray';
import { HypePointsModal } from './HypePointsModal';

interface StreamLandscapeViewProps {
  stream: LandscapeStream;
  config: ThemeConfig;
  onBack: () => void;
  onSelectStream?: (id: string) => void;
}

const DEMO_INITIAL_CHAT: LocalLiveChatMessage[] = [
  {
    id: '1',
    user: 'NightBot',
    text: 'Welcome to the live broadcast on Rauth! Follow the streamer to join community chat.',
    badge: 'MOD',
    color: '#10B981'
  },
  {
    id: '2',
    user: 'CyberStriker',
    text: 'Audio and stream bitrate looking super clean tonight 🔥',
    badge: 'SUB',
    color: '#3B82F6'
  }
];

export const StreamLandscapeView: React.FC<StreamLandscapeViewProps> = ({
  stream,
  onBack
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuthStore();
  const isDemo = isDemoModeEnabled && !isSupabaseConfigured;

  const [isMuted, setIsMuted] = useState(false);
  const [viewerCount, setViewerCount] = useState<string>(stream.viewers);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [subGoalProgress, setSubGoalProgress] = useState(stream.subGoal?.current ?? 0);
  const [streamEnded, setStreamEnded] = useState(false);
  const [isBuyPointsOpen, setIsBuyPointsOpen] = useState(false);
  const [giftToast, setGiftToast] = useState<string | null>(null);
  const [matureRevealed, setMatureRevealed] = useState(false);
  const { openReportModal, hideMatureContent, isMinorLocked } = useSafetyStore();
  const isMatureGated = Boolean(
    stream.isMature && (isMinorLocked || (hideMatureContent && !matureRevealed))
  );

  useEffect(() => {
    let mounted = true;
    if (stream.hostId) {
      getCreatorFollowerCount(stream.hostId).then((cnt) => {
        if (mounted) setFollowerCount(cnt);
      });
      if (user?.id) {
        isFollowingCreator(stream.hostId, user.id).then((following) => {
          if (mounted) setIsFollowing(following);
        });
      }
    }
    return () => {
      mounted = false;
    };
  }, [stream.hostId, user?.id]);

  const requireAuth = (action: () => void) => {
    if (!isAuthenticated && !isDemo) {
      navigate('/login', {
        state: { from: `${location.pathname}${location.search}` }
      });
      return;
    }
    action();
  };

  const handleToggleFollow = () => {
    requireAuth(async () => {
      const prevFollowing = isFollowing;
      setIsFollowing(!prevFollowing);
      setFollowerCount((c) => (prevFollowing ? Math.max(0, c - 1) : c + 1));
      if (stream.hostId && isSupabaseConfigured) {
        try {
          const next = await toggleFollowCreator(stream.hostId, prevFollowing);
          setIsFollowing(next);
        } catch {
          setIsFollowing(prevFollowing);
          setFollowerCount((c) => (prevFollowing ? c + 1 : Math.max(0, c - 1)));
        }
      }
    });
  };

  const handleGiftSent = (event: LiveGiftEvent) => {
    setSubGoalProgress((p) => p + event.amount);
    setGiftToast(`Sent ${event.amount}x ${event.gift.name} ${event.gift.icon}!`);
    setTimeout(() => setGiftToast(null), 3000);
  };

  return (
    <div className="min-h-screen bg-[#0e0e10] text-white flex flex-col">
      {/* Top Stream Control Bar */}
      <div className="h-12 px-4 bg-[#18181b] border-b border-[#2d2d35] flex items-center justify-between z-20">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#26262c] hover:bg-[#32323a] text-xs font-semibold text-gray-200 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Streams</span>
        </button>

        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-white text-[11px] font-black uppercase tracking-wider ${
              streamEnded ? 'bg-gray-600' : 'bg-[#cc0000] animate-pulse'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>{streamEnded ? 'ENDED' : 'LIVE'}</span>
          </div>
          <span className="text-xs text-gray-300 font-semibold flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-[#FF6A39]" /> {viewerCount}
          </span>
          <span className="text-xs text-gray-400 font-mono hidden sm:inline-block">
            {stream.fps || 60} FPS • {stream.bitrate || 'WebRTC HD'}
          </span>
        </div>
      </div>

      {/* Main Broadcast Split Grid: Video (Left) + Real GetStream Chat Dock (Right) */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        <div className="flex-1 flex flex-col overflow-y-auto bg-[#0e0e10] p-3 md:p-6">
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black shadow-2xl border border-[#27272e] group">
            <StreamLiveVideoPlayer
              mode="broadcast"
              broadcastId={stream.id}
              callId={stream.streamCallId}
              callType={stream.streamCallType || 'livestream'}
              hostId={stream.hostId}
              posterUrl={stream.bannerImage || stream.thumbnail}
              fallbackVideoUrl={stream.videoUrl}
              title={stream.title}
              muted={isMuted}
              isDemo={isDemo}
              onViewerCountChange={(cnt) => setViewerCount(`${cnt} viewers`)}
              onStreamEnded={() => setStreamEnded(true)}
            />

            <div className="absolute top-4 left-4 flex items-center gap-2 pointer-events-none z-20">
              <span className="px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-md text-white text-xs font-bold border border-white/10">
                {stream.game}
              </span>
            </div>

            {streamEnded && (
              <div className="absolute inset-0 z-30 bg-black/80 flex flex-col items-center justify-center p-6 text-center gap-3">
                <Radio className="w-10 h-10 text-red-400" />
                <p className="text-base font-bold text-white">Broadcast has ended</p>
                <p className="text-xs text-gray-400">The creator closed this live stream session.</p>
                <button
                  onClick={onBack}
                  className="px-4 py-2 rounded-xl bg-[#FF6A39] text-white text-xs font-bold cursor-pointer"
                >
                  Browse Other Live Streams
                </button>
              </div>
            )}

            {isMatureGated && !streamEnded && (
              <div className="absolute inset-0 z-35 bg-black/92 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center gap-3">
                <ShieldAlert className="w-10 h-10 text-amber-400" />
                <h3 className="text-base font-black text-white">Mature Broadcast (18+)</h3>
                <p className="text-xs text-gray-300 max-w-sm">
                  {isMinorLocked
                    ? 'This broadcast is flagged 18+ and restricted for accounts under 18.'
                    : 'This broadcast contains mature (18+) content.'}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onBack}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                  >
                    Go Back
                  </button>
                  {!isMinorLocked && (
                    <button
                      type="button"
                      onClick={() => setMatureRevealed(true)}
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold cursor-pointer"
                    >
                      Enter Stream
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between z-20">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="w-9 h-9 rounded-full bg-black/70 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-white/20 cursor-pointer"
                >
                  {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <span className="text-xs font-medium text-gray-200 bg-black/50 px-2.5 py-1 rounded-md">
                  {stream.uptime || 'LIVE'}
                </span>
              </div>

              {giftToast && (
                <span className="px-3 py-1 rounded-full bg-amber-500 text-black text-xs font-black shadow-lg">
                  {giftToast}
                </span>
              )}
            </div>
          </div>

          {/* Streamer Profile & Action Row */}
          <div className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#222]">
            <div className="flex items-center gap-3">
              <div className="relative">
                <img
                  src={stream.streamerAvatar}
                  alt={stream.streamerName}
                  className="w-12 h-12 rounded-full object-cover border-2 border-[#FF6A39]"
                />
                <span className="absolute -bottom-1 -right-1 bg-red-600 text-white text-[8px] font-black px-1 rounded-full uppercase tracking-tighter">
                  {streamEnded ? 'OFF' : 'LIVE'}
                </span>
              </div>

              <div>
                <div className="flex items-center gap-1.5">
                  <h1 className="text-lg font-bold text-white">{stream.streamerName}</h1>
                  {stream.verified && <VerifiedBadge size={14} color="#3897F0" />}
                </div>
                <p className="text-xs text-gray-400 font-medium">
                  {stream.game} • {formatCount(followerCount)} Followers
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleToggleFollow}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow cursor-pointer ${
                  isFollowing
                    ? 'bg-[#27272a] text-white hover:bg-[#333338]'
                    : 'bg-[#FF6A39] hover:bg-[#ff7e54] text-white'
                }`}
              >
                {isFollowing ? 'Following' : '+ Follow'}
              </button>

              {stream.hostId && (
                <LiveGiftTray
                  recipientId={stream.hostId}
                  recipientName={stream.streamerName}
                  broadcastId={stream.id}
                  onOpenBuyPoints={() => setIsBuyPointsOpen(true)}
                  onGiftSent={handleGiftSent}
                />
              )}

              <button
                type="button"
                onClick={() =>
                  requireAuth(() =>
                    openReportModal({
                      targetType: 'broadcast',
                      targetId: stream.id,
                      targetOwnerId: stream.hostId,
                      targetTitle: stream.title,
                      targetAuthorName: stream.streamerName
                    })
                  )
                }
                className="px-3 py-2 rounded-xl bg-[#27272a] hover:bg-[#333338] text-gray-300 hover:text-rose-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Report live stream"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Report</span>
              </button>
            </div>
          </div>

          {/* Stream Details & Sub Goal */}
          <div className="mt-4 space-y-4">
            <h2 className="text-sm font-semibold text-gray-200">{stream.title}</h2>

            <div className="p-3.5 rounded-xl bg-[#18181b] border border-[#2d2d35] space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-gray-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#FF6A39]" /> Stream Support Goal
                </span>
                <span className="text-[#FF6A39] font-mono">
                  {subGoalProgress} / {stream.subGoal?.total || 2000}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#27272e] overflow-hidden">
                <div
                  style={{
                    width: `${Math.min(100, (subGoalProgress / (stream.subGoal?.total || 2000)) * 100)}%`
                  }}
                  className="h-full bg-gradient-to-r from-[#FF6A39] to-rose-500 rounded-full transition-all duration-300"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {stream.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-md bg-[#1f1f23] text-gray-400 text-xs font-medium border border-white/5"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: Real GetStream Live Chat Dock with Moderation */}
        <div className="w-full lg:w-80 h-[420px] lg:h-auto bg-[#18181b] border-t lg:border-t-0 lg:border-l border-[#2d2d35] flex flex-col shrink-0">
          <StreamLiveChat
            broadcastId={stream.id}
            chatCid={stream.streamChatCid}
            callId={stream.streamCallId}
            hostId={stream.hostId}
            isDemo={isDemo}
            initialMessages={isDemo ? DEMO_INITIAL_CHAT : []}
            slowModeSeconds={stream.slowModeSeconds}
            bannedWords={stream.bannedWords}
            theme="twitch"
          />
        </div>
      </div>

      <HypePointsModal
        isOpen={isBuyPointsOpen}
        onClose={() => setIsBuyPointsOpen(false)}
        isDark={true}
      />
    </div>
  );
};

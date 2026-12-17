import React, { useEffect, useState } from 'react';
import {
  Flame,
  Heart,
  Radio,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
  Flag,
  ShieldAlert
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CasualLiveBroadcast, LiveGiftEvent, ThemeConfig } from '../types';
import { VerifiedBadge } from './VerifiedBadge';
import { useAuthStore } from '../stores/useAuthStore';
import { useSafetyStore } from '../stores/useSafetyStore';
import { isDemoModeEnabled, isSupabaseConfigured } from '../lib/supabase';
import { toggleFollowCreator, isFollowingCreator } from '../data/api';
import { StreamLiveVideoPlayer } from './StreamLiveVideoPlayer';
import { StreamLiveChat, LocalLiveChatMessage } from './StreamLiveChat';
import { LiveGiftTray } from './LiveGiftTray';
import { HypePointsModal } from './HypePointsModal';

interface LiveBroadcastViewProps {
  liveData: CasualLiveBroadcast;
  config: ThemeConfig;
  onClose: () => void;
  onSelectOtherLive?: (id: string) => void;
}

const DEMO_SAMPLE_MESSAGES: LocalLiveChatMessage[] = [
  { id: '1', user: 'AlexGamer', text: 'Hey everyone! Happy Friday 🙌' },
  { id: '2', user: 'Sakura_99', text: 'Love the setup lighting tonight! 🔥', badge: 'VIP' }
];

export const LiveBroadcastView: React.FC<LiveBroadcastViewProps> = ({
  liveData,
  onClose
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuthStore();
  const isDemo = isDemoModeEnabled && !isSupabaseConfigured;

  const [isMuted, setIsMuted] = useState(false);
  const [likesCount, setLikesCount] = useState(liveData.likes ?? 0);
  const [viewerCount, setViewerCount] = useState<string>(liveData.viewerCount || '0');
  const [floatingHearts, setFloatingHearts] = useState<{ id: number; x: number; color: string }[]>([]);
  const [activeFilter, setActiveFilter] = useState<'normal' | 'warm' | 'cyber' | 'noir'>('normal');
  const [isFollowing, setIsFollowing] = useState(false);
  const [isBuyPointsOpen, setIsBuyPointsOpen] = useState(false);
  const [streamEnded, setStreamEnded] = useState(false);
  const [lastGiftBanner, setLastGiftBanner] = useState<string | null>(null);
  const [matureRevealed, setMatureRevealed] = useState(false);
  const { openReportModal, hideMatureContent, isMinorLocked } = useSafetyStore();
  const isMatureGated = Boolean(
    liveData.isMature && (isMinorLocked || (hideMatureContent && !matureRevealed))
  );

  useEffect(() => {
    let mounted = true;
    if (liveData.hostId && user?.id && isSupabaseConfigured) {
      isFollowingCreator(liveData.hostId, user.id).then((res) => {
        if (mounted) setIsFollowing(res);
      });
    }
    return () => {
      mounted = false;
    };
  }, [liveData.hostId, user?.id]);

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
      const prev = isFollowing;
      setIsFollowing(!prev);
      if (liveData.hostId && isSupabaseConfigured) {
        try {
          const next = await toggleFollowCreator(liveData.hostId, prev);
          setIsFollowing(next);
        } catch {
          setIsFollowing(prev);
        }
      }
    });
  };

  const handleTapScreen = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isAuthenticated && !isDemo) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const colors = ['#FF6A39', '#FF416C', '#FF4B2B', '#8A2387', '#FFD700'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];

    const heartId = Date.now() + Math.random();
    setFloatingHearts((prev) => [
      ...prev.slice(-10),
      { id: heartId, x: Math.max(30, Math.min(x, rect.width - 40)), color: randomColor }
    ]);
    setLikesCount((prev) => prev + 1);

    setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((h) => h.id !== heartId));
    }, 1800);
  };

  const handleGiftSent = (event: LiveGiftEvent) => {
    setLastGiftBanner(`${event.amount}x ${event.gift.name} ${event.gift.icon}`);
    setTimeout(() => setLastGiftBanner(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center p-0 md:p-4">
      <div className="absolute inset-0 bg-black/90 backdrop-blur-md" onClick={onClose} />

      <div
        className="relative w-full h-full md:max-w-[440px] md:h-[92vh] md:max-h-[860px] md:rounded-3xl overflow-hidden bg-[#111] shadow-2xl border border-white/10 flex flex-col z-10 select-none"
        onClick={handleTapScreen}
      >
        {/* GetStream Video Background */}
        <div
          className={`absolute inset-0 z-0 transition-all duration-300 ${
            activeFilter === 'warm'
              ? 'sepia-[0.15] contrast-105'
              : activeFilter === 'cyber'
              ? 'hue-rotate-15 saturate-125'
              : activeFilter === 'noir'
              ? 'grayscale contrast-125'
              : ''
          }`}
        >
          <StreamLiveVideoPlayer
            mode="broadcast"
            broadcastId={liveData.id}
            callId={liveData.streamCallId}
            callType={liveData.streamCallType || 'livestream'}
            hostId={liveData.hostId}
            posterUrl={liveData.previewImage}
            fallbackVideoUrl={liveData.videoUrl}
            title={liveData.title}
            muted={isMuted}
            isDemo={isDemo}
            onViewerCountChange={(cnt) => setViewerCount(String(cnt))}
            onStreamEnded={() => setStreamEnded(true)}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/85 pointer-events-none" />
        </div>

        {isMatureGated && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-0 z-40 bg-black/92 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center space-y-3"
          >
            <ShieldAlert className="w-10 h-10 text-amber-400" />
            <h3 className="text-base font-black text-white">Mature Stream (18+)</h3>
            <p className="text-xs text-gray-300 max-w-xs leading-relaxed">
              {isMinorLocked
                ? 'This broadcast is rated 18+ and restricted for accounts under 18.'
                : 'This live broadcast is marked 18+. Your Mature Content filter is enabled.'}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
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

        {/* Floating Hearts */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
          {floatingHearts.map((heart) => (
            <div
              key={heart.id}
              style={{ left: `${heart.x}px`, bottom: '120px', color: heart.color }}
              className="absolute animate-[floatUp_1.8s_ease-out_forwards] text-2xl drop-shadow-md"
            >
              ❤️
            </div>
          ))}
        </div>

        {/* Top Header Overlay */}
        <div
          className="relative z-30 p-3 flex items-center justify-between pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md rounded-full p-1 pr-3 border border-white/15">
            <div className="relative">
              <img
                src={liveData.hostAvatar}
                alt={liveData.hostName}
                className="w-9 h-9 rounded-full object-cover border-2 border-[#FF6A39]"
              />
              <span className="absolute -bottom-1 -right-1 bg-red-600 text-white text-[8px] font-black px-1 rounded-full uppercase tracking-tighter">
                {streamEnded ? 'END' : 'LIVE'}
              </span>
            </div>
            <div className="flex flex-col text-left">
              <div className="flex items-center gap-1">
                <span className="text-white text-xs font-bold truncate max-w-[100px]">
                  {liveData.hostName}
                </span>
                {liveData.verified && <VerifiedBadge size={12} color="#3897F0" />}
              </div>
              <span className="text-[10px] text-gray-300 flex items-center gap-1">
                <Users className="w-2.5 h-2.5 text-gray-400" />
                {viewerCount}
              </span>
            </div>

            <button
              onClick={handleToggleFollow}
              className={`ml-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                isFollowing
                  ? 'bg-white/20 text-white hover:bg-white/30'
                  : 'bg-[#FF6A39] hover:bg-[#ff7e54] text-white shadow-sm'
              }`}
            >
              {isFollowing ? 'Following' : '+ Follow'}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                const filters: Array<'normal' | 'warm' | 'cyber' | 'noir'> = ['normal', 'warm', 'cyber', 'noir'];
                setActiveFilter(filters[(filters.indexOf(activeFilter) + 1) % filters.length]);
              }}
              className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-white/20 cursor-pointer"
              title="Visual Filter"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
            </button>

            <button
              onClick={() => setIsMuted(!isMuted)}
              className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-white/20 cursor-pointer"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-white" />}
            </button>

            <button
              type="button"
              onClick={() =>
                requireAuth(() =>
                  openReportModal({
                    targetType: 'broadcast',
                    targetId: liveData.id,
                    targetOwnerId: liveData.hostId,
                    targetTitle: liveData.title,
                    targetAuthorName: liveData.hostName
                  })
                )
              }
              className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-gray-200 hover:text-rose-400 flex items-center justify-center hover:bg-white/20 cursor-pointer"
              title="Report Stream"
              aria-label="Report Stream"
            >
              <Flag className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-red-600 cursor-pointer"
              title="Close Live"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Topic Banner */}
        <div className="relative z-20 px-3.5 py-1 pointer-events-none">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/45 backdrop-blur-md border border-white/10 text-white text-[11px]">
            <Flame className="w-3 h-3 text-[#FF6A39]" />
            <span className="font-medium text-gray-200 truncate max-w-[280px]">
              {liveData.title}
            </span>
          </div>
        </div>

        {streamEnded && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative z-30 mx-3 mt-2 p-2.5 rounded-xl bg-black/85 border border-red-500/40 text-xs text-red-200 flex items-center justify-between"
          >
            <span className="flex items-center gap-1.5 font-bold">
              <Radio className="w-3.5 h-3.5 text-red-400" /> Host ended this broadcast
            </span>
            <button onClick={onClose} className="underline text-white font-bold cursor-pointer">
              Exit
            </button>
          </div>
        )}

        {lastGiftBanner && (
          <div className="relative z-30 mx-auto mt-2 px-3 py-1 rounded-full bg-amber-500/90 text-black text-xs font-black shadow-lg">
            🎁 Sent {lastGiftBanner}
          </div>
        )}

        <div className="flex-1" />

        {/* Real GetStream Live Chat + Moderation Drawer */}
        <div
          className="relative z-30 mx-2 mb-2 rounded-2xl overflow-hidden border border-white/15 bg-black/75 backdrop-blur-md h-[240px] pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <StreamLiveChat
            broadcastId={liveData.id}
            chatCid={liveData.streamChatCid}
            callId={liveData.streamCallId}
            hostId={liveData.hostId}
            isDemo={isDemo}
            initialMessages={isDemo ? DEMO_SAMPLE_MESSAGES : []}
            slowModeSeconds={liveData.slowModeSeconds}
            bannedWords={liveData.bannedWords}
            theme="tiktok"
            headerExtra={
              <div className="flex items-center gap-1.5">
                {liveData.hostId && (
                  <LiveGiftTray
                    recipientId={liveData.hostId}
                    recipientName={liveData.hostName}
                    broadcastId={liveData.id}
                    onOpenBuyPoints={() => setIsBuyPointsOpen(true)}
                    onGiftSent={handleGiftSent}
                  />
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    requireAuth(() => setLikesCount((prev) => prev + 1));
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold cursor-pointer"
                >
                  <Heart className="w-3 h-3 text-red-500 fill-red-500" />
                  <span>{likesCount > 1000 ? `${(likesCount / 1000).toFixed(1)}k` : likesCount}</span>
                </button>
              </div>
            }
          />
        </div>

        <HypePointsModal
          isOpen={isBuyPointsOpen}
          onClose={() => setIsBuyPointsOpen(false)}
          isDark={true}
        />
      </div>
    </div>
  );
};

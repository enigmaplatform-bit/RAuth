import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Coins,
  Info,
  Maximize2,
  Mic,
  MicOff,
  MoreHorizontal,
  Share2,
  SkipForward,
  Square,
  Swords,
  Trophy,
  Users,
  Video,
  VideoOff,
  Volume2,
  VolumeX
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { LiveBattle, ThemeConfig } from '../types';
import { getLiveBattles } from '../data/api';
import { isDemoModeEnabled, isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/useAuthStore';
import { monetizationStore } from '../data/monetizationStore';
import { controlServerBattle, fetchServerBattleState } from '../lib/streamClient';
import { HypePointsModal } from './HypePointsModal';
import { StreamLiveVideoPlayer } from './StreamLiveVideoPlayer';
import { StreamLiveChat, LocalLiveChatMessage } from './StreamLiveChat';

export interface BattleData {
  id: string;
  title: string;
  category: string;
  round: number;
  maxRounds: number;
  timeLeftSeconds: number;
  roundEndsAt?: string | null;
  status?: 'live' | 'active' | 'upcoming' | 'completed';
  winnerSide?: 'left' | 'right' | 'draw' | null;
  streamCallId?: string | null;
  streamCallType?: string | null;
  viewerCount: string;
  creatorLeft: {
    id?: string;
    name: string;
    handle: string;
    avatar: string;
    score: number;
    badge?: string;
    isPro?: boolean;
    streamVideo?: string;
    poster: string;
    topContributors: Array<{ id: string; name: string; avatar: string; score: number }>;
  };
  creatorRight: {
    id?: string;
    name: string;
    handle: string;
    avatar: string;
    score: number;
    followers: string;
    streamVideo?: string;
    poster: string;
    topContributors: Array<{ id: string; name: string; avatar: string; score: number }>;
  };
}

export const ARENA_BATTLES: BattleData[] = [
  {
    id: 'battle-young-rum-hassan',
    title: 'Young Rum vs hassabdul - Live PK Battle',
    category: 'Gaming & Banter',
    round: 1,
    maxRounds: 3,
    timeLeftSeconds: 217,
    viewerCount: '123',
    creatorLeft: {
      name: 'Young Rum',
      handle: '@young_rum',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
      score: 27,
      badge: 'LIVE Pro',
      isPro: true,
      poster: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=800&auto=format&fit=crop&q=80',
      streamVideo: 'https://assets.mixkit.co/videos/preview/mixkit-game-animation-of-a-robot-in-a-futuristic-city-42626-large.mp4',
      topContributors: [
        { id: 'c1', name: 'KOSA', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80', score: 382 },
        { id: 'c2', name: 'Muffy', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80', score: 73 }
      ]
    },
    creatorRight: {
      name: 'Hassan 💜',
      handle: 'hassabdul',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
      score: 21,
      followers: '1.5M Followers',
      poster: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800&auto=format&fit=crop&q=80',
      streamVideo: 'https://assets.mixkit.co/videos/preview/mixkit-man-working-on-his-laptop-308-large.mp4',
      topContributors: [
        { id: 'r1', name: 'ari', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80', score: 195 }
      ]
    }
  }
];

const BATTLE_GIFTS = [
  { id: 'rose', name: 'Rose', cost: 1, icon: '🌹' },
  { id: 'finger-heart', name: 'Finger Heart', cost: 5, icon: '🫰' },
  { id: 'dolphin', name: 'Dolphin', cost: 10, icon: '🐬' },
  { id: 'hand-heart', name: 'Hand Heart', cost: 100, icon: '🫶' },
  { id: 'moped', name: 'Moped', cost: 400, icon: '🛵' },
  { id: 'anybody-home', name: 'Anybody Home', cost: 1500, icon: '🏚️' },
  { id: 'spooky-rock', name: 'Spooky Rock', cost: 2200, icon: '🪨' },
  { id: 'halloween-idol', name: 'Halloween Idol', cost: 3200, icon: '🧙‍♂️' }
];

const DEMO_INITIAL_CHAT: LocalLiveChatMessage[] = [
  { id: 'c1', user: 'KOSA', text: 'Let’s gooo Round 1! 🔥', badge: 'VIP', color: '#EC4899' },
  { id: 'c2', user: 'ari', text: 'Drop gifts to push the score bar!', color: '#EAB308' }
];

interface TikTokLiveBattleSectionProps {
  config: ThemeConfig;
  initialBattleId?: string;
  onNavigateToFullBattles?: () => void;
}

function mapLiveBattleToBattleData(b: LiveBattle): BattleData {
  return {
    id: b.id,
    title: b.title,
    category: b.category,
    round: b.round,
    maxRounds: b.maxRounds,
    timeLeftSeconds: b.roundTimeLeft,
    roundEndsAt: b.roundEndsAt,
    status: b.status,
    winnerSide: b.winnerSide,
    streamCallId: b.streamCallId,
    streamCallType: b.streamCallType,
    viewerCount: b.viewerCount,
    creatorLeft: {
      id: b.creatorLeft.id,
      name: b.creatorLeft.name,
      handle: b.creatorLeft.handle.startsWith('@') ? b.creatorLeft.handle : `@${b.creatorLeft.handle}`,
      avatar: b.creatorLeft.avatar,
      score: b.creatorLeft.score,
      badge: b.creatorLeft.verified ? 'LIVE Pro' : 'LIVE',
      isPro: b.creatorLeft.verified,
      streamVideo: b.creatorLeft.streamUrl,
      poster: b.creatorLeft.poster,
      topContributors: []
    },
    creatorRight: {
      id: b.creatorRight.id,
      name: b.creatorRight.name,
      handle: b.creatorRight.handle.replace(/^@/, ''),
      avatar: b.creatorRight.avatar,
      score: b.creatorRight.score,
      followers: '',
      streamVideo: b.creatorRight.streamUrl,
      poster: b.creatorRight.poster,
      topContributors: []
    }
  };
}

export const TikTokLiveBattleSection: React.FC<TikTokLiveBattleSectionProps> = ({
  initialBattleId
}) => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const isDemo = isDemoModeEnabled && !isSupabaseConfigured;

  const [battles, setBattles] = useState<BattleData[]>(isDemo ? ARENA_BATTLES : []);
  const [isLoading, setIsLoading] = useState(!isDemo);
  const [battleIndex, setBattleIndex] = useState(0);

  const [leftScore, setLeftScore] = useState(0);
  const [rightScore, setRightScore] = useState(0);
  const [currentRound, setCurrentRound] = useState(1);
  const [timeLeft, setTimeLeft] = useState(0);
  const [roundEndsAt, setRoundEndsAt] = useState<string | null>(null);
  const [battleStatus, setBattleStatus] = useState<BattleData['status']>('live');
  const [winnerSide, setWinnerSide] = useState<BattleData['winnerSide']>(null);
  const [topLeftGifters, setTopLeftGifters] = useState<BattleData['creatorLeft']['topContributors']>([]);
  const [topRightGifters, setTopRightGifters] = useState<BattleData['creatorRight']['topContributors']>([]);

  const [selectedSide, setSelectedSide] = useState<'left' | 'right'>('left');
  const [isMuted, setIsMuted] = useState(true);
  const [userCoins, setUserCoins] = useState(monetizationStore.getHypeBalance());
  const [showRechargeModal, setShowRechargeModal] = useState(false);
  const [selectedFilterCategory, setSelectedFilterCategory] = useState('All');
  const [activeFlyingGift, setActiveFlyingGift] = useState<{
    id: string;
    name: string;
    icon: string;
    target: 'left' | 'right';
  } | null>(null);
  const [giftError, setGiftError] = useState<string | null>(null);
  const [controlBusy, setControlBusy] = useState(false);

  useEffect(() => {
    const unsub = monetizationStore.subscribe(() => {
      setUserCoins(monetizationStore.getHypeBalance());
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (isDemo) {
      setBattles(ARENA_BATTLES);
      if (initialBattleId) {
        const idx = ARENA_BATTLES.findIndex((b) => b.id === initialBattleId);
        if (idx !== -1) setBattleIndex(idx);
      }
      setIsLoading(false);
      return;
    }

    let mounted = true;
    setIsLoading(true);
    getLiveBattles({ page: 1, pageSize: 20 })
      .then((list) => {
        if (!mounted) return;
        const mapped = list.map(mapLiveBattleToBattleData);
        setBattles(mapped);
        if (initialBattleId) {
          const idx = mapped.findIndex((b) => b.id === initialBattleId);
          setBattleIndex(idx !== -1 ? idx : 0);
        } else {
          setBattleIndex(0);
        }
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [isDemo, initialBattleId]);

  const currentBattle = battles[battleIndex] || battles[0];

  const applyServerState = (srv: any) => {
    if (!srv) return;
    if (typeof srv.scoreLeft === 'number') setLeftScore(srv.scoreLeft);
    if (typeof srv.scoreRight === 'number') setRightScore(srv.scoreRight);
    if (typeof srv.round === 'number') setCurrentRound(srv.round);
    if (typeof srv.roundTimeLeft === 'number') setTimeLeft(srv.roundTimeLeft);
    setRoundEndsAt(srv.roundEndsAt || null);
    setBattleStatus(srv.status || 'live');
    setWinnerSide(srv.winnerSide || null);
    if (srv.creatorLeft?.topContributors) setTopLeftGifters(srv.creatorLeft.topContributors);
    if (srv.creatorRight?.topContributors) setTopRightGifters(srv.creatorRight.topContributors);
  };

  // Sync from selected battle + Supabase Realtime + periodic server state refresh
  useEffect(() => {
    if (!currentBattle) return;
    setLeftScore(currentBattle.creatorLeft.score);
    setRightScore(currentBattle.creatorRight.score);
    setCurrentRound(currentBattle.round);
    setTimeLeft(currentBattle.timeLeftSeconds);
    setRoundEndsAt(currentBattle.roundEndsAt || null);
    setBattleStatus(currentBattle.status || 'live');
    setWinnerSide(currentBattle.winnerSide || null);
    setTopLeftGifters(currentBattle.creatorLeft.topContributors);
    setTopRightGifters(currentBattle.creatorRight.topContributors);

    if (isDemo) return;

    let active = true;
    const syncState = () => {
      void fetchServerBattleState(currentBattle.id)
        .then((srv) => {
          if (active) applyServerState(srv);
        })
        .catch(() => {});
    };

    syncState();
    const poll = setInterval(syncState, 10_000);

    const channel = isSupabaseConfigured
      ? supabase
          .channel(`arena_battle_${currentBattle.id}`)
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'battles',
              filter: `id=eq.${currentBattle.id}`
            },
            (payload) => {
              const row = payload.new as any;
              if (!row) return;
              setLeftScore(Number(row.score_left || 0));
              setRightScore(Number(row.score_right || 0));
              setCurrentRound(Number(row.round || 1));
              setBattleStatus(row.status || 'live');
              setWinnerSide(row.winner_side || null);
              setRoundEndsAt(row.round_ends_at || null);
              if (row.status === 'completed') {
                setTimeLeft(0);
              } else if (row.round_ends_at) {
                setTimeLeft(
                  Math.max(0, Math.ceil((Date.parse(String(row.round_ends_at)) - Date.now()) / 1000))
                );
              }
            }
          )
          .subscribe()
      : null;

    return () => {
      active = false;
      clearInterval(poll);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [isDemo, currentBattle?.id]);

  // Authoritative server-synced countdown timer
  useEffect(() => {
    if (!currentBattle || battleStatus === 'completed') return;

    const interval = setInterval(() => {
      if (!isDemo && roundEndsAt) {
        const secs = Math.max(0, Math.ceil((Date.parse(roundEndsAt) - Date.now()) / 1000));
        setTimeLeft(secs);
        if (secs === 0) {
          void fetchServerBattleState(currentBattle.id).then(applyServerState).catch(() => {});
        }
      } else {
        setTimeLeft((prev) => Math.max(0, prev - 1));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isDemo, currentBattle?.id, roundEndsAt, battleStatus]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleNextBattle = () => {
    if (battles.length === 0) return;
    setBattleIndex((prev) => (prev + 1) % battles.length);
  };

  const handlePrevBattle = () => {
    if (battles.length === 0) return;
    setBattleIndex((prev) => (prev - 1 + battles.length) % battles.length);
  };

  const handleSendGift = async (gift: typeof BATTLE_GIFTS[0]) => {
    if (!currentBattle) return;
    setGiftError(null);

    if (!isAuthenticated && !isDemo) {
      navigate('/login');
      return;
    }
    if (userCoins < gift.cost) {
      setShowRechargeModal(true);
      return;
    }

    const recipient =
      selectedSide === 'left' ? currentBattle.creatorLeft : currentBattle.creatorRight;

    const res = await monetizationStore.sendLiveGift({
      gift: {
        id: gift.id,
        name: gift.name,
        icon: gift.icon,
        hypeCost: gift.cost,
        rarity: gift.cost >= 1000 ? 'legendary' : gift.cost >= 100 ? 'epic' : 'common',
        animationType: 'spark',
        hypeScoreBoost: Math.max(1, gift.cost)
      },
      count: 1,
      recipientId: recipient.id || recipient.handle,
      recipientName: recipient.name,
      battleId: currentBattle.id,
      side: selectedSide
    });

    if (!res.success) {
      if (res.error?.toLowerCase().includes('insufficient')) {
        setShowRechargeModal(true);
      } else if (res.error) {
        setGiftError(res.error);
      }
      return;
    }

    if (res.battleScores) {
      setLeftScore(res.battleScores.scoreLeft);
      setRightScore(res.battleScores.scoreRight);
    } else if (isDemo) {
      if (selectedSide === 'left') {
        setLeftScore((s) => s + Math.max(1, gift.cost));
      } else {
        setRightScore((s) => s + Math.max(1, gift.cost));
      }
    } else {
      void fetchServerBattleState(currentBattle.id).then(applyServerState).catch(() => {});
    }

    setActiveFlyingGift({
      id: gift.id,
      name: gift.name,
      icon: gift.icon,
      target: selectedSide
    });
    setTimeout(() => setActiveFlyingGift(null), 1800);
  };

  const handleHostControl = async (action: 'next_round' | 'end_battle') => {
    if (!currentBattle || isDemo) return;
    setControlBusy(true);
    try {
      const res = await controlServerBattle(currentBattle.id, action);
      if (res?.battle) applyServerState(res.battle);
    } finally {
      setControlBusy(false);
    }
  };

  const isHostCompetitor = Boolean(
    user?.id &&
      currentBattle &&
      (user.id === currentBattle.creatorLeft.id || user.id === currentBattle.creatorRight.id)
  );

  const totalPoints = leftScore + rightScore;
  const leftPercent = totalPoints > 0 ? Math.round((leftScore / totalPoints) * 100) : 50;

  const filteredBattles = battles.filter((b) => {
    if (selectedFilterCategory === 'All') return true;
    return b.category.toLowerCase().includes(selectedFilterCategory.toLowerCase());
  });

  if (isLoading) {
    return (
      <div className="w-full space-y-6">
        <div className="rounded-3xl bg-[#121212] border border-[#262626] min-h-[540px] animate-pulse flex flex-col xl:flex-row overflow-hidden">
          <div className="flex-1 bg-white/5" />
          <div className="w-full xl:w-80 p-4 space-y-3 border-t xl:border-t-0 xl:border-l border-[#262626]">
            <div className="h-4 w-32 bg-white/10 rounded" />
            <div className="h-10 w-full bg-white/5 rounded-xl" />
            <div className="h-10 w-full bg-white/5 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!currentBattle) {
    return (
      <div className="w-full rounded-3xl bg-[#141418] border border-white/10 p-12 text-center flex flex-col items-center justify-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-[#FE2C55]/15 border border-[#FE2C55]/30 flex items-center justify-center text-[#FE2C55]">
          <Swords className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-black text-white">No live battles active right now</h3>
        <p className="text-xs text-gray-400 max-w-md">
          Live two-creator GetStream PK battles appear here automatically once started.
        </p>
        <button
          onClick={() => navigate('/studio/battle')}
          className="mt-1 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FE2C55] to-rose-600 text-white text-xs font-black cursor-pointer shadow-lg"
        >
          Start a Battle
        </button>
      </div>
    );
  }

  const combinedContributors = [...topLeftGifters, ...topRightGifters]
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return (
    <div className="w-full space-y-8 select-none">
      {/* Main Live Battle Window */}
      <div className="relative rounded-3xl bg-[#121212] border border-[#262626] shadow-2xl overflow-hidden flex flex-col xl:flex-row min-h-[640px] max-h-[880px]">
        {/* Center Dual Stream Arena */}
        <div className="flex-1 flex flex-col min-w-0 bg-black relative">
          {/* Top Score Bar */}
          <div className="relative z-20 px-3 pt-3 pb-2 bg-gradient-to-b from-black/95 to-transparent">
            <div className="flex items-center justify-between mb-1.5 px-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedSide('left')}
                  className={`px-2 py-0.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    selectedSide === 'left'
                      ? 'bg-[#FE2C55] text-white'
                      : 'bg-white/10 text-[#FE2C55]'
                  }`}
                >
                  {currentBattle.creatorLeft.name}: {leftScore}
                </button>
              </div>

              <div className="px-3 py-0.5 rounded-full bg-black/80 border border-white/20 text-white text-xs font-mono font-bold flex items-center gap-1.5 shadow-md">
                <span className="text-amber-400">
                  {battleStatus === 'completed'
                    ? 'FINAL'
                    : `R${currentRound}/${currentBattle.maxRounds}`}
                </span>
                <span>•</span>
                <span>{formatTime(timeLeft)}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedSide('right')}
                  className={`px-2 py-0.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    selectedSide === 'right'
                      ? 'bg-[#00E5FF] text-black'
                      : 'bg-white/10 text-[#00E5FF]'
                  }`}
                >
                  {rightScore} :{currentBattle.creatorRight.name}
                </button>
              </div>
            </div>

            {/* Score Tug-of-war Bar */}
            <div className="relative h-2.5 rounded-full overflow-hidden bg-black/60 border border-white/20 p-0.5 shadow-inner">
              <div className="w-full h-full flex rounded-full overflow-hidden">
                <div
                  style={{ width: `${leftPercent}%` }}
                  className="h-full bg-gradient-to-r from-[#FE2C55] to-[#FF4B72] transition-all duration-300"
                />
                <div
                  style={{ width: `${100 - leftPercent}%` }}
                  className="h-full bg-gradient-to-l from-[#00E5FF] to-[#38BDF8] transition-all duration-300"
                />
              </div>
              <div
                style={{ left: `${leftPercent}%` }}
                className="absolute top-0 bottom-0 w-2 -translate-x-1/2 bg-white rounded-full transition-all duration-300"
              />
            </div>

            {battleStatus === 'completed' && (
              <div className="mt-2 py-1.5 px-3 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-black flex items-center justify-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>
                  {winnerSide === 'left'
                    ? `${currentBattle.creatorLeft.name} Wins!`
                    : winnerSide === 'right'
                    ? `${currentBattle.creatorRight.name} Wins!`
                    : 'Draw Match!'}
                </span>
              </div>
            )}
          </div>

          {/* Dual Creator Video Stage via GetStream */}
          <div className="flex-1 relative min-h-[360px] md:min-h-[440px]">
            <StreamLiveVideoPlayer
              mode="battle"
              battleId={currentBattle.id}
              callId={currentBattle.streamCallId}
              callType={currentBattle.streamCallType || 'livestream'}
              isDemo={isDemo}
              muted={isMuted}
              leftCreatorId={currentBattle.creatorLeft.id}
              rightCreatorId={currentBattle.creatorRight.id}
              leftCreatorName={currentBattle.creatorLeft.name}
              rightCreatorName={currentBattle.creatorRight.name}
              leftPoster={currentBattle.creatorLeft.poster}
              rightPoster={currentBattle.creatorRight.poster}
              leftFallbackVideo={currentBattle.creatorLeft.streamVideo}
              rightFallbackVideo={currentBattle.creatorRight.streamVideo}
              onStreamEnded={() => {
                if (!isDemo) {
                  void fetchServerBattleState(currentBattle.id).then(applyServerState).catch(() => {});
                }
              }}
              renderBattlePanels={({
                leftVideoNode,
                rightVideoNode,
                isCompetitorHost,
                toggleHostCam,
                toggleHostMic,
                isCamEnabled,
                isMicEnabled
              }) => (
                <div className="w-full h-full flex flex-row overflow-hidden bg-black relative">
                  {/* Left Creator */}
                  <div
                    onClick={() => setSelectedSide('left')}
                    className={`relative w-1/2 h-full border-r-2 border-black overflow-hidden cursor-pointer ${
                      selectedSide === 'left' ? 'ring-2 ring-inset ring-[#FE2C55]' : ''
                    }`}
                  >
                    {leftVideoNode}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />
                    <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2 px-3 py-1 rounded-full bg-black/75 border border-[#FE2C55]/40 text-white text-xs font-bold">
                      <img
                        src={currentBattle.creatorLeft.avatar}
                        alt={currentBattle.creatorLeft.name}
                        className="w-5 h-5 rounded-full object-cover"
                      />
                      <span className="truncate max-w-[100px]">{currentBattle.creatorLeft.name}</span>
                      <span className="text-[#FE2C55] font-mono">{leftScore}</span>
                    </div>
                  </div>

                  {/* Right Creator */}
                  <div
                    onClick={() => setSelectedSide('right')}
                    className={`relative w-1/2 h-full overflow-hidden cursor-pointer ${
                      selectedSide === 'right' ? 'ring-2 ring-inset ring-[#00E5FF]' : ''
                    }`}
                  >
                    {rightVideoNode}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />
                    <div className="absolute bottom-3 right-3 z-10 flex items-center gap-2 px-3 py-1 rounded-full bg-black/75 border border-[#00E5FF]/40 text-white text-xs font-bold">
                      <span className="text-[#00E5FF] font-mono">{rightScore}</span>
                      <span className="truncate max-w-[100px]">{currentBattle.creatorRight.name}</span>
                      <img
                        src={currentBattle.creatorRight.avatar}
                        alt={currentBattle.creatorRight.name}
                        className="w-5 h-5 rounded-full object-cover"
                      />
                    </div>
                  </div>

                  {/* Vertical Battle Switcher Arrows */}
                  {battles.length > 1 && (
                    <div className="absolute top-1/2 right-3 -translate-y-1/2 z-30 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePrevBattle();
                        }}
                        className="w-8 h-8 rounded-full bg-black/70 hover:bg-black/90 border border-white/20 text-white flex items-center justify-center cursor-pointer"
                      >
                        <ChevronUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNextBattle();
                        }}
                        className="w-8 h-8 rounded-full bg-black/70 hover:bg-black/90 border border-white/20 text-white flex items-center justify-center cursor-pointer"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Competitor Host Controls */}
                  {isCompetitorHost && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute bottom-14 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-black/85 px-3 py-1.5 rounded-full border border-white/15"
                    >
                      <button
                        type="button"
                        onClick={toggleHostCam}
                        className={`p-1.5 rounded-full ${isCamEnabled ? 'bg-white/15 text-white' : 'bg-red-600 text-white'}`}
                      >
                        {isCamEnabled ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={toggleHostMic}
                        className={`p-1.5 rounded-full ${isMicEnabled ? 'bg-white/15 text-white' : 'bg-red-600 text-white'}`}
                      >
                        {isMicEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  )}

                  {activeFlyingGift && (
                    <div
                      className={`absolute z-40 top-1/3 -translate-y-1/2 pointer-events-none animate-bounce flex flex-col items-center gap-1 ${
                        activeFlyingGift.target === 'left' ? 'left-1/4' : 'right-1/4'
                      }`}
                    >
                      <span className="text-5xl">{activeFlyingGift.icon}</span>
                      <span className="px-3 py-1 rounded-full bg-[#FE2C55] text-white font-black text-xs">
                        {activeFlyingGift.name}!
                      </span>
                    </div>
                  )}
                </div>
              )}
            />
          </div>

          {/* Bottom Controls Bar */}
          <div className="px-3 py-2 bg-black/90 border-t border-white/10 flex items-center justify-between text-gray-300 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-gray-400">
                Gifting:{' '}
                <strong className={selectedSide === 'left' ? 'text-[#FE2C55]' : 'text-[#00E5FF]'}>
                  {selectedSide === 'left'
                    ? currentBattle.creatorLeft.name
                    : currentBattle.creatorRight.name}
                </strong>
              </span>
              {isHostCompetitor && battleStatus !== 'completed' && (
                <div className="flex items-center gap-1.5 ml-2">
                  {currentRound < currentBattle.maxRounds && (
                    <button
                      type="button"
                      disabled={controlBusy}
                      onClick={() => handleHostControl('next_round')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold text-[10px] cursor-pointer"
                    >
                      <SkipForward className="w-3 h-3" /> Next Round
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={controlBusy}
                    onClick={() => handleHostControl('end_battle')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-600/25 text-red-300 font-bold text-[10px] cursor-pointer"
                  >
                    <Square className="w-3 h-3" /> End
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(window.location.href)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-gray-300 cursor-pointer"
                title="Share Battle"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsMuted(!isMuted)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-gray-300 cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (document.fullscreenElement) {
                    void document.exitFullscreen();
                  } else {
                    void document.documentElement.requestFullscreen().catch(() => {});
                  }
                }}
                className="p-1.5 rounded-lg hover:bg-white/10 text-gray-300 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {giftError && (
            <div className="px-3 py-1 bg-red-950/70 text-red-200 text-[11px] font-semibold">
              {giftError}
            </div>
          )}

          {/* Authoritative Gift Shelf */}
          <div className="px-3 py-2.5 bg-[#121212] border-t border-[#262626] flex items-center gap-2 overflow-x-auto no-scrollbar">
            {BATTLE_GIFTS.map((gift) => (
              <button
                key={gift.id}
                type="button"
                onClick={() => handleSendGift(gift)}
                className="flex flex-col items-center justify-center p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/5 hover:border-[#FE2C55]/60 transition-all shrink-0 min-w-[70px] cursor-pointer"
              >
                <span className="text-xl">{gift.icon}</span>
                <span className="text-[10px] font-bold text-white mt-1 truncate max-w-[65px]">
                  {gift.name}
                </span>
                <span className="text-[9px] font-mono text-amber-400">🪙 {gift.cost}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => setShowRechargeModal(true)}
              className="flex flex-col items-center justify-center p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white shrink-0 min-w-[55px] cursor-pointer"
            >
              <MoreHorizontal className="w-5 h-5 mb-1" />
              <span className="text-[10px] font-semibold">More</span>
            </button>

            <button
              type="button"
              onClick={() => setShowRechargeModal(true)}
              className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-black shrink-0 cursor-pointer"
            >
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>{userCoins.toLocaleString()} HP</span>
            </button>
          </div>
        </div>

        {/* Right Panel: Real Top Contributors + Real GetStream Battle Chat */}
        <div className="w-full xl:w-80 shrink-0 bg-[#161616] border-t xl:border-t-0 xl:border-l border-[#262626] flex flex-col h-[520px] xl:h-auto">
          <div className="p-3 border-b border-[#262626] space-y-2 bg-[#141414]">
            <div className="flex items-center justify-between text-xs font-bold text-gray-300">
              <div className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-gray-400" />
                <span>Viewers • {currentBattle.viewerCount}</span>
                <Info className="w-3 h-3 text-gray-500" />
              </div>
              <span className="text-[10px] text-gray-400 font-semibold">Top Gifters</span>
            </div>

            <div className="space-y-1">
              {combinedContributors.length === 0 ? (
                <p className="text-[11px] text-gray-500 py-1.5 text-center">No top contributors yet</p>
              ) : (
                combinedContributors.map((contrib, idx) => (
                  <div
                    key={`${contrib.id}-${idx}`}
                    className="flex items-center justify-between p-1 rounded-lg bg-white/5 text-[11px]"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`font-black w-3 text-center ${
                          idx === 0 ? 'text-amber-400' : idx === 1 ? 'text-slate-300' : 'text-amber-600'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <img
                        src={contrib.avatar}
                        alt={contrib.name}
                        className="w-5 h-5 rounded-full object-cover"
                      />
                      <span className="font-bold text-white truncate">{contrib.name}</span>
                    </div>
                    <span className="font-mono text-gray-300 font-bold">{contrib.score}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex-1 min-h-0">
            <StreamLiveChat
              callId={currentBattle.streamCallId}
              hostId={currentBattle.creatorLeft.id}
              isDemo={isDemo}
              initialMessages={isDemo ? DEMO_INITIAL_CHAT : []}
              theme="battle"
            />
          </div>
        </div>
      </div>

      {/* Watch Different Live Battles Showcase */}
      <div className="space-y-4 pt-4 border-t border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600/20 border border-red-500/30 text-red-400 text-xs font-black uppercase tracking-wider">
              <Swords className="w-3.5 h-3.5 text-red-500" />
              <span>Live Battle Arena Showcase</span>
            </div>
            <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
              Watch Different Live Battles
            </h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {['All', 'Gaming', 'Rap', 'Lifestyle', 'Performance'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedFilterCategory(cat)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  selectedFilterCategory === cat
                    ? 'bg-[#FE2C55] text-white shadow-md'
                    : 'bg-[#1e1e24] text-gray-400 hover:text-white hover:bg-[#282830]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredBattles.map((battle) => {
            const isCurrentlySelected = currentBattle?.id === battle.id;
            return (
              <div
                key={battle.id}
                onClick={() => {
                  const targetIdx = battles.findIndex((b) => b.id === battle.id);
                  if (targetIdx !== -1) setBattleIndex(targetIdx);
                  window.scrollTo({ top: 300, behavior: 'smooth' });
                }}
                className={`group rounded-2xl p-3 border transition-all cursor-pointer relative overflow-hidden shadow-xl ${
                  isCurrentlySelected
                    ? 'bg-[#1e1e24] border-[#FE2C55] ring-2 ring-[#FE2C55]/40'
                    : 'bg-[#18181b] border-white/10 hover:border-white/30 hover:bg-[#202025]'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
                  <span className="font-bold text-white flex items-center gap-1">
                    Round {battle.round}/{battle.maxRounds}
                  </span>
                  <span className="text-[11px] font-mono text-gray-400 flex items-center gap-1">
                    <Users className="w-3 h-3 text-[#FE2C55]" /> {battle.viewerCount}
                  </span>
                </div>

                <div className="relative aspect-video rounded-xl overflow-hidden mb-3 border border-white/5">
                  <div className="grid grid-cols-2 h-full">
                    <img
                      src={battle.creatorLeft.poster}
                      alt={battle.creatorLeft.name}
                      className="w-full h-full object-cover"
                    />
                    <img
                      src={battle.creatorRight.poster}
                      alt={battle.creatorRight.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/90 border border-amber-400 flex items-center justify-center font-black text-[10px] text-amber-300">
                    VS
                  </div>
                  <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[11px] font-bold text-white">
                    <span className="text-rose-400 truncate max-w-[40%]">{battle.creatorLeft.name}</span>
                    <span className="text-cyan-400 truncate max-w-[40%] text-right">{battle.creatorRight.name}</span>
                  </div>
                </div>

                <h4 className="text-xs sm:text-sm font-bold text-white truncate">
                  {battle.title}
                </h4>
                <p className="text-[11px] text-gray-400 mt-0.5">{battle.category}</p>
              </div>
            );
          })}
        </div>
      </div>

      <HypePointsModal
        isOpen={showRechargeModal}
        onClose={() => setShowRechargeModal(false)}
        isDark={true}
      />
    </div>
  );
};

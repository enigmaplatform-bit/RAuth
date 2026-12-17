import React, { useEffect, useState } from 'react';
import {
  Columns2,
  Crown,
  Flame,
  Mic,
  MicOff,
  Rows,
  SkipForward,
  Sparkles,
  Square,
  Swords,
  Timer,
  Trophy,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LiveBattle, LiveGiftEvent, ThemeConfig } from '../types';
import { VerifiedBadge } from './VerifiedBadge';
import { LiveGiftTray } from './LiveGiftTray';
import { HypePointsModal } from './HypePointsModal';
import { StreamLiveVideoPlayer } from './StreamLiveVideoPlayer';
import { useAuthStore } from '../stores/useAuthStore';
import { isDemoModeEnabled, isSupabaseConfigured, supabase } from '../lib/supabase';
import { controlServerBattle, fetchServerBattleState } from '../lib/streamClient';

interface LiveBattleViewProps {
  battle: LiveBattle;
  config: ThemeConfig;
  onClose: () => void;
}

export const LiveBattleView: React.FC<LiveBattleViewProps> = ({
  battle: initialBattle,
  onClose
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuthStore();
  const isDemo = isDemoModeEnabled && !isSupabaseConfigured;

  const [battle, setBattle] = useState<LiveBattle>(initialBattle);
  const [hypeBalance, setHypeBalance] = useState(initialBattle.hypeBalance ?? 50);
  const [timeLeft, setTimeLeft] = useState(initialBattle.roundTimeLeft ?? 0);
  const [currentRound, setCurrentRound] = useState(initialBattle.round ?? 1);
  const [leftScore, setLeftScore] = useState(initialBattle.creatorLeft.score ?? 0);
  const [rightScore, setRightScore] = useState(initialBattle.creatorRight.score ?? 0);
  const [mvpViewer, setMvpViewer] = useState(initialBattle.mvpViewer);

  const [isMuted, setIsMuted] = useState(false);
  const [selectedSide, setSelectedSide] = useState<'left' | 'right'>('left');
  const [isBuyPointsOpen, setIsBuyPointsOpen] = useState(false);
  const [lastGiftSent, setLastGiftSent] = useState<string | null>(null);
  const [layoutMode, setLayoutMode] = useState<'split' | 'stacked'>('split');
  const [controlBusy, setControlBusy] = useState(false);

  const isHostCompetitor = Boolean(
    user?.id &&
      (user.id === battle.creatorLeft.id || user.id === battle.creatorRight.id)
  );

  // Sync local mirror from authoritative battle payload
  const applyServerState = (srv: any) => {
    if (!srv) return;
    setBattle((prev) => ({
      ...prev,
      status: srv.status ?? prev.status,
      round: srv.round ?? prev.round,
      maxRounds: srv.maxRounds ?? prev.maxRounds,
      roundTimeLeft: srv.roundTimeLeft ?? prev.roundTimeLeft,
      roundEndsAt: srv.roundEndsAt ?? prev.roundEndsAt,
      winnerSide: srv.winnerSide ?? prev.winnerSide,
      hypeBalance: srv.hypeBalance ?? prev.hypeBalance,
      mvpViewer: srv.mvpViewer ?? prev.mvpViewer
    }));
    if (typeof srv.scoreLeft === 'number') setLeftScore(srv.scoreLeft);
    if (typeof srv.scoreRight === 'number') setRightScore(srv.scoreRight);
    if (typeof srv.hypeBalance === 'number') setHypeBalance(srv.hypeBalance);
    if (typeof srv.round === 'number') setCurrentRound(srv.round);
    if (typeof srv.roundTimeLeft === 'number') setTimeLeft(srv.roundTimeLeft);
    if (srv.mvpViewer) setMvpViewer(srv.mvpViewer);
  };

  // Subscribe to Supabase Realtime + reconcile periodically with /api/battles/:id/state
  useEffect(() => {
    if (isDemo || !initialBattle.id) return;
    let active = true;

    const syncNow = () => {
      void fetchServerBattleState(initialBattle.id)
        .then((srv) => {
          if (active) applyServerState(srv);
        })
        .catch(() => {});
    };

    syncNow();
    const poll = setInterval(syncNow, 10_000);

    const channel = isSupabaseConfigured
      ? supabase
          .channel(`battle_state_${initialBattle.id}`)
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'battles',
              filter: `id=eq.${initialBattle.id}`
            },
            (payload) => {
              const row = payload.new as any;
              if (!row) return;
              const sL = Number(row.score_left || 0);
              const sR = Number(row.score_right || 0);
              const total = sL + sR;
              const bal = total > 0 ? Math.max(5, Math.min(95, Math.round((sL / total) * 100))) : 50;
              const remaining =
                row.status === 'completed'
                  ? 0
                  : row.round_ends_at
                  ? Math.max(0, Math.ceil((Date.parse(String(row.round_ends_at)) - Date.now()) / 1000))
                  : timeLeft;

              setLeftScore(sL);
              setRightScore(sR);
              setHypeBalance(bal);
              setCurrentRound(Number(row.round || 1));
              setTimeLeft(remaining);
              setBattle((prev) => ({
                ...prev,
                status: row.status,
                winnerSide: row.winner_side || null,
                roundEndsAt: row.round_ends_at || null
              }));
            }
          )
          .subscribe()
      : null;

    return () => {
      active = false;
      clearInterval(poll);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [isDemo, initialBattle.id]);

  // Countdown tick based on server round_ends_at; auto-syncs with server on 0
  useEffect(() => {
    if (battle.status === 'completed') {
      setTimeLeft(0);
      return;
    }

    const interval = setInterval(() => {
      if (!isDemo && battle.roundEndsAt) {
        const secs = Math.max(0, Math.ceil((Date.parse(battle.roundEndsAt) - Date.now()) / 1000));
        setTimeLeft(secs);
        if (secs === 0 && initialBattle.id) {
          void fetchServerBattleState(initialBattle.id)
            .then(applyServerState)
            .catch(() => {});
        }
      } else {
        setTimeLeft((prev) => Math.max(0, prev - 1));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isDemo, battle.roundEndsAt, battle.status, initialBattle.id]);

  const handleGiftSent = (event: LiveGiftEvent) => {
    setLastGiftSent(`Sent ${event.amount}x ${event.gift.name} ${event.gift.icon}!`);
    if (isDemo) {
      const pts = event.gift.hypeScoreBoost * event.amount;
      if (selectedSide === 'left') {
        const nextL = leftScore + pts;
        setLeftScore(nextL);
        const tot = nextL + rightScore;
        setHypeBalance(tot > 0 ? Math.max(5, Math.min(95, Math.round((nextL / tot) * 100))) : 50);
      } else {
        const nextR = rightScore + pts;
        setRightScore(nextR);
        const tot = leftScore + nextR;
        setHypeBalance(tot > 0 ? Math.max(5, Math.min(95, Math.round((leftScore / tot) * 100))) : 50);
      }
    } else if (battle.id) {
      void fetchServerBattleState(battle.id)
        .then(applyServerState)
        .catch(() => {});
    }

    setTimeout(() => {
      setLastGiftSent(null);
    }, 3500);
  };

  const handleHostControl = async (action: 'next_round' | 'end_battle') => {
    if (isDemo || !battle.id || !isHostCompetitor) return;
    setControlBusy(true);
    try {
      const res = await controlServerBattle(battle.id, action);
      if (res?.battle) applyServerState(res.battle);
    } finally {
      setControlBusy(false);
    }
  };

  const formatMinutes = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center p-0 md:p-4">
      <div className="absolute inset-0 bg-black/90 backdrop-blur-lg" onClick={onClose} />

      <div className="relative w-full h-full md:max-w-[540px] md:h-[94vh] md:max-h-[920px] md:rounded-3xl overflow-hidden bg-[#0a0a0a] shadow-2xl border border-white/10 flex flex-col z-10 select-none">
        {/* Top Header */}
        <div className="relative z-30 px-3 py-2.5 bg-black/80 backdrop-blur-md border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full inline-block ${
                battle.status === 'completed' ? 'bg-gray-500' : 'bg-red-500 animate-ping'
              }`}
            />
            <span className="text-xs font-black uppercase tracking-wider text-red-500 flex items-center gap-1">
              <Swords className="w-3.5 h-3.5" />{' '}
              {battle.status === 'completed' ? 'FINAL RESULT' : 'LIVE BATTLE'}
            </span>
            <span className="text-[11px] text-gray-400 font-medium">
              Round {currentRound}/{battle.maxRounds}
            </span>
          </div>

          <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-[#1e1e1e] border border-white/15 text-white text-xs font-bold font-mono shadow-inner">
            <Timer className="w-3.5 h-3.5 text-amber-400" />
            <span>{formatMinutes(timeLeft)}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setLayoutMode(layoutMode === 'split' ? 'stacked' : 'split')}
              className="w-7 h-7 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer"
              title={layoutMode === 'split' ? 'Switch to Stacked View' : 'Side-by-Side Split'}
            >
              {layoutMode === 'split' ? (
                <Columns2 className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Rows className="w-3.5 h-3.5 text-gray-300" />
              )}
            </button>
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="w-7 h-7 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-red-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Authoritative Hype Gauge */}
        <div className="relative z-30 px-3 py-2 bg-gradient-to-b from-black/90 to-black/60">
          <div className="flex items-center justify-between text-[11px] font-bold mb-1 px-1">
            <span className="text-rose-400 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" /> {battle.creatorLeft.name} ({Math.round(hypeBalance)}%)
            </span>
            <span className="text-sky-400 flex items-center gap-1">
              ({100 - Math.round(hypeBalance)}%) {battle.creatorRight.name} <Flame className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="relative h-4 rounded-full overflow-hidden bg-gray-800 p-0.5 border border-white/20 shadow-inner">
            <div className="w-full h-full flex rounded-full overflow-hidden">
              <div
                style={{ width: `${hypeBalance}%` }}
                className="h-full bg-gradient-to-r from-red-600 to-rose-500 transition-all duration-300"
              />
              <div
                style={{ width: `${100 - hypeBalance}%` }}
                className="h-full bg-gradient-to-r from-sky-500 to-blue-600 transition-all duration-300"
              />
            </div>
            <div
              style={{ left: `${hypeBalance}%` }}
              className="absolute top-0 bottom-0 w-1.5 -ml-0.75 bg-amber-300 shadow-[0_0_8px_#ffd700] rounded-full transition-all duration-300 z-10"
            />
          </div>
        </div>

        {/* Completed Winner Banner */}
        {battle.status === 'completed' && (
          <div className="mx-3 mt-2 p-2.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-center text-xs font-black text-amber-200 flex items-center justify-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>
              {battle.winnerSide === 'left'
                ? `${battle.creatorLeft.name} Won the Battle!`
                : battle.winnerSide === 'right'
                ? `${battle.creatorRight.name} Won the Battle!`
                : 'Battle Ended in a Draw!'}
            </span>
          </div>
        )}

        {/* Dual Creator Video Stage via GetStream */}
        <div className="flex-1 relative z-10 overflow-hidden">
          <StreamLiveVideoPlayer
            mode="battle"
            battleId={battle.id}
            callId={battle.streamCallId}
            callType={battle.streamCallType || 'livestream'}
            isDemo={isDemo}
            muted={isMuted}
            leftCreatorId={battle.creatorLeft.id}
            rightCreatorId={battle.creatorRight.id}
            leftCreatorName={battle.creatorLeft.name}
            rightCreatorName={battle.creatorRight.name}
            leftPoster={battle.creatorLeft.poster}
            rightPoster={battle.creatorRight.poster}
            leftFallbackVideo={battle.creatorLeft.streamUrl}
            rightFallbackVideo={battle.creatorRight.streamUrl}
            onStreamEnded={() => {
              if (!isDemo && battle.id) {
                void fetchServerBattleState(battle.id).then(applyServerState).catch(() => {});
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
              <div
                className={`w-full h-full relative ${
                  layoutMode === 'split'
                    ? 'flex flex-row divide-x-2 divide-amber-400/30'
                    : 'flex flex-col divide-y divide-white/10'
                }`}
              >
                {/* Left Creator */}
                <div
                  onClick={() => setSelectedSide('left')}
                  className={`relative cursor-pointer group transition-all overflow-hidden ${
                    layoutMode === 'split' ? 'w-1/2 h-full' : 'flex-1 w-full'
                  } ${
                    selectedSide === 'left'
                      ? 'ring-2 ring-inset ring-rose-500 shadow-[inset_0_0_24px_rgba(244,63,94,0.35)]'
                      : ''
                  }`}
                >
                  {leftVideoNode}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none" />

                  <div className="absolute top-2 left-2 right-2 flex items-center gap-1.5 bg-black/70 backdrop-blur-md rounded-xl p-1.5 border border-rose-500/40 shadow-lg">
                    <img
                      src={battle.creatorLeft.avatar}
                      alt={battle.creatorLeft.name}
                      className="w-6 h-6 rounded-full object-cover border border-rose-500 shrink-0"
                    />
                    <div className="min-w-0 flex-1 text-left">
                      <div className="text-[11px] font-bold text-white flex items-center gap-1 truncate">
                        <span className="truncate">{battle.creatorLeft.name}</span>
                        {battle.creatorLeft.verified && <VerifiedBadge size={9} color="#3897F0" />}
                      </div>
                      <div className="text-[10px] text-rose-400 font-bold font-mono truncate">
                        {leftScore.toLocaleString()} pts
                      </div>
                    </div>
                  </div>

                  <div className="absolute bottom-2 left-2 text-[9px] text-rose-200 font-bold uppercase bg-black/60 px-2 py-0.5 rounded-full border border-rose-500/30">
                    {selectedSide === 'left' ? 'Supporting Left' : 'Select to Gift Left'}
                  </div>
                </div>

                {/* Right Creator */}
                <div
                  onClick={() => setSelectedSide('right')}
                  className={`relative cursor-pointer group transition-all overflow-hidden ${
                    layoutMode === 'split' ? 'w-1/2 h-full' : 'flex-1 w-full'
                  } ${
                    selectedSide === 'right'
                      ? 'ring-2 ring-inset ring-sky-500 shadow-[inset_0_0_24px_rgba(14,165,233,0.35)]'
                      : ''
                  }`}
                >
                  {rightVideoNode}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none" />

                  <div className="absolute top-2 left-2 right-2 flex items-center gap-1.5 bg-black/70 backdrop-blur-md rounded-xl p-1.5 border border-sky-500/40 shadow-lg">
                    <img
                      src={battle.creatorRight.avatar}
                      alt={battle.creatorRight.name}
                      className="w-6 h-6 rounded-full object-cover border border-sky-500 shrink-0"
                    />
                    <div className="min-w-0 flex-1 text-left">
                      <div className="text-[11px] font-bold text-white flex items-center gap-1 truncate">
                        <span className="truncate">{battle.creatorRight.name}</span>
                        {battle.creatorRight.verified && <VerifiedBadge size={9} color="#3897F0" />}
                      </div>
                      <div className="text-[10px] text-sky-400 font-bold font-mono truncate">
                        {rightScore.toLocaleString()} pts
                      </div>
                    </div>
                  </div>

                  <div className="absolute bottom-2 right-2 text-[9px] text-sky-200 font-bold uppercase bg-black/60 px-2 py-0.5 rounded-full border border-sky-500/30">
                    {selectedSide === 'right' ? 'Supporting Right' : 'Select to Gift Right'}
                  </div>
                </div>

                {/* Center VS Badge */}
                {layoutMode === 'split' && (
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none">
                    <div className="w-8 h-8 rounded-full bg-black/90 border-2 border-amber-400 flex items-center justify-center font-black text-[11px] text-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.6)]">
                      VS
                    </div>
                  </div>
                )}

                {/* Competitor Host Cam/Mic Controls */}
                {isCompetitorHost && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-black/85 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/15"
                  >
                    <button
                      type="button"
                      onClick={toggleHostCam}
                      className={`p-1.5 rounded-full ${isCamEnabled ? 'bg-white/15 text-white' : 'bg-red-600 text-white'}`}
                      title="Toggle Camera"
                    >
                      {isCamEnabled ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={toggleHostMic}
                      className={`p-1.5 rounded-full ${isMicEnabled ? 'bg-white/15 text-white' : 'bg-red-600 text-white'}`}
                      title="Toggle Mic"
                    >
                      {isMicEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                )}
              </div>
            )}
          />
        </div>

        {/* Bottom Support Bar: Backing Selector, Host Controls & Server-Authoritative Live Gifts */}
        <div className="relative z-30 p-3 bg-[#121212] border-t border-white/10 flex flex-col gap-2.5">
          {/* Backing Toggle */}
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedSide('left')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  selectedSide === 'left'
                    ? 'bg-rose-600 text-white'
                    : 'bg-white/5 text-gray-400 hover:text-white'
                }`}
              >
                Back {battle.creatorLeft.name}
              </button>
              <button
                type="button"
                onClick={() => setSelectedSide('right')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  selectedSide === 'right'
                    ? 'bg-sky-600 text-white'
                    : 'bg-white/5 text-gray-400 hover:text-white'
                }`}
              >
                Back {battle.creatorRight.name}
              </button>
            </div>

            {isHostCompetitor && battle.status !== 'completed' && (
              <div className="flex items-center gap-1.5">
                {currentRound < battle.maxRounds && (
                  <button
                    type="button"
                    disabled={controlBusy}
                    onClick={() => handleHostControl('next_round')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold cursor-pointer"
                  >
                    <SkipForward className="w-3 h-3" /> Next Round
                  </button>
                )}
                <button
                  type="button"
                  disabled={controlBusy}
                  onClick={() => handleHostControl('end_battle')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600/25 border border-red-500/40 text-red-300 font-bold cursor-pointer"
                >
                  <Square className="w-3 h-3" /> End
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            {mvpViewer ? (
              <div className="flex-1 flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[10px]">
                <span className="text-amber-300 font-semibold flex items-center gap-1 truncate">
                  <Crown className="w-3 h-3 text-amber-400 shrink-0" /> MVP: {mvpViewer.name}
                </span>
                <span className="text-gray-300 truncate">{mvpViewer.giftSent}</span>
              </div>
            ) : (
              <div className="flex-1 text-[11px] text-gray-400">
                Scores update live from real gifts sent to each creator.
              </div>
            )}

            {isAuthenticated || isDemo ? (
              <LiveGiftTray
                recipientId={selectedSide === 'left' ? battle.creatorLeft.id : battle.creatorRight.id}
                recipientName={selectedSide === 'left' ? battle.creatorLeft.name : battle.creatorRight.name}
                battleId={battle.id}
                side={selectedSide}
                onOpenBuyPoints={() => setIsBuyPointsOpen(true)}
                onGiftSent={handleGiftSent}
              />
            ) : (
              <button
                type="button"
                onClick={() =>
                  navigate('/login', { state: { from: `${location.pathname}${location.search}` } })
                }
                className="px-3 py-2 rounded-xl bg-[#FF6A39] text-white text-xs font-bold cursor-pointer"
              >
                Sign in to Gift
              </button>
            )}
          </div>
        </div>

        {lastGiftSent && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-black/90 border border-amber-400 text-amber-300 text-xs font-black shadow-2xl flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>{lastGiftSent}</span>
          </div>
        )}

        <HypePointsModal
          isOpen={isBuyPointsOpen}
          onClose={() => setIsBuyPointsOpen(false)}
        />
      </div>
    </div>
  );
};

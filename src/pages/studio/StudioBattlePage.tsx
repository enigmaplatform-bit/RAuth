import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Flame,
  Play,
  RefreshCw,
  ShieldAlert,
  Swords,
  Users
} from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { isDemoModeEnabled, isSupabaseConfigured } from '../../lib/supabase';
import { createServerBattle } from '../../lib/streamClient';
import { getLiveBattles } from '../../data/api';
import { LiveBattle } from '../../types';

export const StudioBattlePage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const isDemo = isDemoModeEnabled && !isSupabaseConfigured;

  const [opponentHandle, setOpponentHandle] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Gaming & Battles');
  const [maxRounds, setMaxRounds] = useState<number>(3);
  const [roundDurationSeconds, setRoundDurationSeconds] = useState<number>(180);

  const [isCreating, setIsCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeBattles, setActiveBattles] = useState<LiveBattle[]>([]);

  useEffect(() => {
    if (isDemo || !user?.id) return;
    getLiveBattles({ page: 1, pageSize: 20 })
      .then((list) => {
        const mine = list.filter(
          (b) => b.creatorLeft.id === user.id || b.creatorRight.id === user.id
        );
        setActiveBattles(mine);
      })
      .catch(() => {});
  }, [isDemo, user?.id]);

  const handleCreateBattle = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isDemo) {
      navigate('/battles');
      return;
    }

    const cleanHandle = opponentHandle.trim().replace(/^@/, '');
    if (!cleanHandle) {
      setErrorMsg('Enter an opponent creator @handle to challenge.');
      return;
    }

    setIsCreating(true);
    try {
      const res = await createServerBattle({
        opponentHandle: cleanHandle,
        title: title.trim() || `PK Battle: @${user?.handle || 'Host'} vs @${cleanHandle}`,
        category,
        maxRounds,
        roundDurationSeconds
      });

      if (res?.battle?.id) {
        navigate(`/battle/${res.battle.id}`);
      } else {
        setErrorMsg('Battle was created, but no room ID was returned.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to start live battle. Make sure GetStream is configured.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F0E] text-white p-6 sm:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <Link
          to="/studio"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-[#FF6A39] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Creator Studio
        </Link>

        <div className="bg-[#14201C] border border-[#24312C] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#24312C] text-[#FF6A39] flex items-center justify-center shrink-0">
              <Swords className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white">Launch Two-Creator PK Battle</h1>
              <p className="text-gray-400 text-xs sm:text-sm mt-1">
                Challenge another creator into a live two-host GetStream call with server-authoritative round timers and real gift scoring.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleCreateBattle} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-300">
                  Opponent Creator Handle
                </label>
                <input
                  type="text"
                  value={opponentHandle}
                  onChange={(e) => setOpponentHandle(e.target.value)}
                  placeholder="@opponent_handle"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-sm text-white focus:border-[#FF6A39] outline-none"
                  required={!isDemo}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-300">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-sm text-white focus:border-[#FF6A39] outline-none"
                >
                  <option value="Gaming & Battles">Gaming &amp; Battles</option>
                  <option value="Just Chatting & Banter">Just Chatting &amp; Banter</option>
                  <option value="Music & Cypher">Music &amp; Cypher</option>
                  <option value="Comedy & Trivia">Comedy &amp; Trivia</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-300">Battle Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="High-Stakes 3-Round PK Showdown"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-sm text-white focus:border-[#FF6A39] outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-[#FF6A39]" /> Rounds
                </label>
                <select
                  value={maxRounds}
                  onChange={(e) => setMaxRounds(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-sm text-white focus:border-[#FF6A39] outline-none"
                >
                  <option value={1}>1 Round</option>
                  <option value={3}>3 Rounds (Best of 3)</option>
                  <option value={5}>5 Rounds (Championship)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#FF6A39]" /> Round Timer
                </label>
                <select
                  value={roundDurationSeconds}
                  onChange={(e) => setRoundDurationSeconds(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-sm text-white focus:border-[#FF6A39] outline-none"
                >
                  <option value={60}>1 Minute (60s)</option>
                  <option value={120}>2 Minutes (120s)</option>
                  <option value={180}>3 Minutes (180s)</option>
                  <option value={300}>5 Minutes (300s)</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="submit"
                disabled={isCreating}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#FF6A39] to-[#FE2C55] hover:opacity-95 text-white font-black text-sm shadow-lg transition-all cursor-pointer disabled:opacity-50"
              >
                {isCreating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Creating GetStream Battle Call...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Start Live Battle</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Active Battles for this Creator */}
        {activeBattles.length > 0 && (
          <div className="bg-[#14201C] border border-[#24312C] rounded-2xl p-6 space-y-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#FF6A39]" /> Your Active Live Battles
            </h2>
            <div className="space-y-2">
              {activeBattles.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#0E1714] border border-[#24312C]"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{b.title}</p>
                    <p className="text-[11px] text-gray-400">
                      Round {b.round}/{b.maxRounds} • {b.creatorLeft.score} vs {b.creatorRight.score}
                    </p>
                  </div>
                  <Link
                    to={`/battle/${b.id}`}
                    className="px-3.5 py-1.5 rounded-lg bg-[#FF6A39] hover:bg-[#ff7e54] text-white text-xs font-bold shrink-0"
                  >
                    Enter Arena
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

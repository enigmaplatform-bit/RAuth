import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Coins,
  Pin,
  Clock,
  Send,
  X,
  Sparkles,
  ChevronDown
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { PinnedPaidChat } from '../types';
import { monetizationStore } from '../data/monetizationStore';
import { useAuthStore } from '../stores/useAuthStore';

const SUPER_CHAT_TIERS = [
  { hypeCost: 100, durationMin: 1, label: 'Bronze', color: 'bg-amber-800/80 border-amber-600 text-amber-100', dot: 'bg-amber-500' },
  { hypeCost: 300, durationMin: 3, label: 'Silver', color: 'bg-slate-700/90 border-slate-400 text-slate-100', dot: 'bg-slate-300' },
  { hypeCost: 600, durationMin: 5, label: 'Gold', color: 'bg-amber-600/90 border-amber-400 text-amber-50', dot: 'bg-yellow-400' },
  { hypeCost: 1500, durationMin: 10, label: 'Ruby', color: 'bg-rose-700/90 border-rose-400 text-rose-50', dot: 'bg-rose-400' },
  { hypeCost: 3000, durationMin: 30, label: 'Diamond', color: 'bg-cyan-700/90 border-cyan-300 text-cyan-50', dot: 'bg-cyan-300' }
];

interface PinnedSuperChatProps {
  broadcastId: string;
  recipientId?: string;
  onOpenBuyPoints: () => void;
}

export const PinnedSuperChat: React.FC<PinnedSuperChatProps> = ({
  broadcastId,
  recipientId,
  onOpenBuyPoints
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [pinnedList, setPinnedList] = useState<PinnedPaidChat[]>(
    monetizationStore.getPinnedChats(broadcastId)
  );
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState(SUPER_CHAT_TIERS[1]); // 300 HP default
  const [message, setMessage] = useState('');
  const [balance, setBalance] = useState(monetizationStore.getHypeBalance());
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    void monetizationStore.fetchPinnedChats(broadcastId);
    const unsub = monetizationStore.subscribe(() => {
      setPinnedList(monetizationStore.getPinnedChats(broadcastId));
      setBalance(monetizationStore.getHypeBalance());
    });

    const interval = setInterval(() => {
      setPinnedList(monetizationStore.getPinnedChats(broadcastId));
    }, 2000);

    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [broadcastId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }
    if (!message.trim() || isSending) return;

    setIsSending(true);
    const res = await monetizationStore.pinSuperChat({
      broadcastId,
      recipientId,
      message: message.trim(),
      hypeCost: selectedTier.hypeCost
    });
    setIsSending(false);

    if (res.success) {
      setMessage('');
      setIsComposerOpen(false);
    } else if (res.error) {
      setErrorMsg(res.error);
    }
  };

  return (
    <div className="w-full">
      {/* Active Pinned Super Chats Ticker Banner */}
      {pinnedList.length > 0 && (
        <div className="mb-2 space-y-1.5 animate-in slide-in-from-top-2 duration-200">
          {pinnedList.slice(0, 2).map((item) => {
            const timeLeftSec = Math.max(
              0,
              Math.round((new Date(item.expiresAt).getTime() - Date.now()) / 1000)
            );
            const mins = Math.floor(timeLeftSec / 60);
            const secs = timeLeftSec % 60;

            return (
              <div
                key={item.id}
                className="p-2.5 rounded-2xl bg-gradient-to-r from-[#FF6A39]/20 via-amber-500/20 to-[#14201C] border border-amber-500/40 text-white shadow-lg flex items-start justify-between gap-2"
              >
                <div className="flex items-start gap-2 min-w-0">
                  <img
                    src={item.senderAvatar}
                    alt={item.senderName}
                    className="w-6 h-6 rounded-full border border-amber-400 shrink-0 mt-0.5"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-amber-300 truncate">
                        {item.senderName}
                      </span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-amber-500/30 text-amber-200 font-mono font-bold">
                        {item.hypeCost} HP
                      </span>
                    </div>
                    <p className="text-xs text-white break-words mt-0.5 leading-snug">
                      {item.message}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 text-[10px] font-mono font-bold text-amber-300 shrink-0 bg-black/40 px-2 py-0.5 rounded-full border border-amber-500/20">
                  <Clock className="w-3 h-3 text-amber-400" />
                  <span>
                    {mins}:{secs.toString().padStart(2, '0')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Super Chat Trigger Button */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsComposerOpen(!isComposerOpen)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#14201C] hover:bg-[#1c2e28] border border-amber-500/30 text-amber-300 text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
        >
          <Pin className="w-3.5 h-3.5 text-amber-400" />
          <span>Super Chat</span>
        </button>
      </div>

      {/* Super Chat Composer Dropdown / Modal */}
      {isComposerOpen && (
        <div className="mt-2 p-3.5 rounded-2xl bg-[#0E1714] border border-[#24312C] text-white shadow-2xl animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#24312C]">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h5 className="text-xs font-bold text-white">Send Super Chat (Pin Message)</h5>
            </div>
            <button
              onClick={() => setIsComposerOpen(false)}
              className="p-1 rounded-full hover:bg-white/10 text-gray-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Tier Selection */}
          <div className="grid grid-cols-5 gap-1.5 mb-3">
            {SUPER_CHAT_TIERS.map((tier) => {
              const isSelected = selectedTier.hypeCost === tier.hypeCost;
              return (
                <button
                  key={tier.hypeCost}
                  type="button"
                  onClick={() => setSelectedTier(tier)}
                  className={`p-2 rounded-xl border text-center flex flex-col items-center justify-center transition-all cursor-pointer ${
                    isSelected
                      ? `${tier.color} ring-2 ring-amber-400 shadow-md scale-105`
                      : 'bg-[#14201C] border-[#24312C] text-gray-300 hover:border-gray-500'
                  }`}
                >
                  <span className="text-[10px] font-bold">{tier.durationMin}m</span>
                  <span className="text-[9px] font-black text-amber-300 font-mono mt-0.5">
                    {tier.hypeCost} HP
                  </span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-2">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={180}
              rows={2}
              placeholder="Highlight your message to the streamer..."
              className="w-full px-3 py-2 rounded-xl bg-[#14201C] border border-[#24312C] text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-400 resize-none"
            />

            {errorMsg && (
              <p className="text-[10px] text-rose-400 font-semibold">
                {errorMsg} —{' '}
                <button
                  type="button"
                  onClick={onOpenBuyPoints}
                  className="underline text-amber-400"
                >
                  Get HP
                </button>
              </p>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] text-gray-400 font-mono">
                Balance: <strong className="text-amber-400">{balance.toLocaleString()} HP</strong>
              </span>

              <button
                type="submit"
                disabled={isSending}
                className="py-1.5 px-4 rounded-xl bg-gradient-to-r from-[#FF6A39] to-amber-500 hover:from-[#ff7e54] hover:to-amber-400 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-[#FF6A39]/20 cursor-pointer active:scale-95 disabled:opacity-50"
              >
                <Send className="w-3 h-3" />
                <span>{isSending ? 'Pinning...' : `Pin for ${selectedTier.hypeCost} HP`}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

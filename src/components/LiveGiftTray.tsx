import React, { useState, useEffect } from 'react';
import {
  Gift,
  Coins,
  Sparkles,
  Zap,
  Flame,
  Crown,
  ChevronUp,
  X,
  Plus
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { GIFT_TIERS, monetizationStore } from '../data/monetizationStore';
import { GiftTierItem, LiveGiftEvent } from '../types';
import { useAuthStore } from '../stores/useAuthStore';

interface LiveGiftTrayProps {
  recipientId: string;
  recipientName: string;
  broadcastId?: string;
  battleId?: string;
  side?: 'left' | 'right';
  onOpenBuyPoints: () => void;
  onGiftSent?: (event: LiveGiftEvent) => void;
  isDark?: boolean;
}

export const LiveGiftTray: React.FC<LiveGiftTrayProps> = ({
  recipientId,
  recipientName,
  broadcastId,
  battleId,
  side = 'left',
  onOpenBuyPoints,
  onGiftSent,
  isDark = true
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [isOpen, setIsOpen] = useState(false);
  const [balance, setBalance] = useState(monetizationStore.getHypeBalance());
  const [selectedGift, setSelectedGift] = useState<GiftTierItem>(GIFT_TIERS[0]);
  const [multiplier, setMultiplier] = useState<number>(1);
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsub = monetizationStore.subscribe(() => {
      setBalance(monetizationStore.getHypeBalance());
    });
    return unsub;
  }, []);

  const totalCost = selectedGift.hypeCost * multiplier;
  const canAfford = balance >= totalCost;

  const requireAuth = () => {
    if (!isAuthenticated) {
      navigate('/login', {
        state: { from: `${location.pathname}${location.search}` }
      });
      return false;
    }
    return true;
  };

  const handleSend = async () => {
    if (!requireAuth()) return;
    setErrorMsg(null);
    if (!canAfford) {
      setErrorMsg('Insufficient HP');
      return;
    }

    setIsSending(true);
    const res = await monetizationStore.sendLiveGift({
      gift: selectedGift,
      count: multiplier,
      recipientId,
      recipientName,
      broadcastId,
      battleId,
      side: side as ('left' | 'right' | undefined)
    });

    setIsSending(false);
    if (res.success && res.event) {
      if (onGiftSent) onGiftSent(res.event);
      // Keep tray open for rapid gifting, briefly pulse selection
    } else if (res.error) {
      setErrorMsg(res.error);
    }
  };

  return (
    <div className="relative">
      {/* Gift Button Trigger */}
      <button
        id="btn-open-gift-tray"
        type="button"
        onClick={() => {
          if (!requireAuth()) return;
          setIsOpen(!isOpen);
        }}
        className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl font-bold text-xs shadow-lg transition-all active:scale-95 cursor-pointer ${
          isOpen
            ? 'bg-gradient-to-r from-pink-600 to-[#FF6A39] text-white ring-2 ring-pink-400'
            : 'bg-gradient-to-r from-pink-500/20 to-[#FF6A39]/20 hover:from-pink-500/30 hover:to-[#FF6A39]/30 text-pink-300 border border-pink-500/40'
        }`}
        title="Send Animated Live Gift"
      >
        <Gift className="w-4 h-4 text-pink-400 animate-bounce" />
        <span className="font-mono">Gift</span>
      </button>

      {/* Popover Gift Tray */}
      {isOpen && (
        <div
          className="absolute bottom-12 right-0 w-80 sm:w-96 rounded-3xl bg-[#0E1714]/95 backdrop-blur-md border border-[#24312C] text-white shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#24312C]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-pink-500 to-[#FF6A39] flex items-center justify-center">
                <Gift className="w-3.5 h-3.5 text-white" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Send Live Gift</h4>
                <p className="text-[10px] text-gray-400 truncate max-w-[140px]">
                  To: <strong className="text-pink-300">@{recipientName}</strong>
                </p>
              </div>
            </div>

            {/* Current Balance & Quick Top-up */}
            <div className="flex items-center gap-2">
              <div className="px-2.5 py-1 rounded-full bg-[#14201C] border border-amber-500/30 flex items-center gap-1.5">
                <Coins className="w-3 h-3 text-amber-400" />
                <span className="text-xs font-black text-amber-400 font-mono">
                  {balance.toLocaleString()}
                </span>
              </div>
              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenBuyPoints();
                }}
                className="w-6 h-6 rounded-full bg-[#FF6A39] hover:bg-[#ff7e54] text-white flex items-center justify-center text-xs font-bold shadow transition-transform active:scale-95"
                title="Get more Hype Points"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-full hover:bg-white/10 text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Gift Cards Grid */}
          <div className="grid grid-cols-3 gap-2 mb-3 max-h-56 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-[#24312C]">
            {GIFT_TIERS.map((g) => {
              const isSelected = selectedGift.id === g.id;
              return (
                <div
                  key={g.id}
                  onClick={() => setSelectedGift(g)}
                  className={`p-2.5 rounded-2xl border flex flex-col items-center justify-center text-center transition-all cursor-pointer select-none ${
                    isSelected
                      ? 'border-[#FF6A39] bg-gradient-to-b from-pink-500/20 to-[#14201C] shadow-md shadow-pink-500/20 scale-[1.02]'
                      : 'border-[#24312C] hover:border-[#3a4f47] bg-[#14201C]/70 hover:bg-[#14201C]'
                  }`}
                >
                  <span className="text-2xl mb-1 filter drop-shadow">{g.icon}</span>
                  <span className="text-[11px] font-bold text-white leading-tight truncate w-full">
                    {g.name}
                  </span>
                  <div className="flex items-center gap-1 mt-1 text-[10px] font-black text-amber-400 font-mono">
                    <Coins className="w-2.5 h-2.5" />
                    <span>{g.hypeCost}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Multiplier / Count & Send Action */}
          <div className="pt-2 border-t border-[#24312C] flex items-center justify-between gap-2">
            {/* Quick Multiplier Pills */}
            <div className="flex items-center gap-1 bg-[#14201C] p-1 rounded-xl border border-[#24312C]">
              {[1, 5, 10, 50].map((m) => (
                <button
                  key={m}
                  onClick={() => setMultiplier(m)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold font-mono transition-all ${
                    multiplier === m
                      ? 'bg-gradient-to-r from-pink-500 to-[#FF6A39] text-white shadow'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {m}x
                </button>
              ))}
            </div>

            {/* Send Button */}
            <button
              disabled={isSending}
              onClick={handleSend}
              className={`flex-1 py-2 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer ${
                canAfford
                  ? 'bg-gradient-to-r from-pink-500 to-[#FF6A39] hover:from-pink-400 hover:to-[#ff7e54] text-white shadow-pink-500/25'
                  : 'bg-[#24312C] text-gray-400 hover:text-white'
              }`}
            >
              {isSending ? (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Send</span>
                  <span className="font-mono text-amber-300">({totalCost} HP)</span>
                </>
              )}
            </button>
          </div>

          {errorMsg && (
            <div className="mt-2 text-[10px] text-rose-400 text-center font-semibold">
              {errorMsg} —{' '}
              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenBuyPoints();
                }}
                className="underline text-amber-400 hover:text-amber-300"
              >
                Top up now
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

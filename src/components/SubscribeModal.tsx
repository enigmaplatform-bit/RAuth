import React, { useState, useEffect } from 'react';
import {
  Crown,
  Check,
  Sparkles,
  Gift,
  X,
  ShieldCheck,
  Star,
  Users,
  CreditCard,
  CheckCircle2,
  Lock
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { monetizationStore } from '../data/monetizationStore';
import { SubscriptionTier, UserSubscription } from '../types';
import { useAuthStore } from '../stores/useAuthStore';

interface SubscribeModalProps {
  isOpen: boolean;
  onClose: () => void;
  creatorId: string;
  creatorName: string;
  creatorAvatar: string;
  creatorHandle: string;
  isDark?: boolean;
}

export const SubscribeModal: React.FC<SubscribeModalProps> = ({
  isOpen,
  onClose,
  creatorId,
  creatorName,
  creatorAvatar,
  creatorHandle,
  isDark = true
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [tiers, setTiers] = useState<SubscriptionTier[]>(
    monetizationStore.getSubscriptionTiers(creatorId)
  );
  const [selectedTier, setSelectedTier] = useState<SubscriptionTier>(tiers[0]);
  const [mode, setMode] = useState<'subscribe' | 'gift'>('subscribe');
  const [giftCount, setGiftCount] = useState<number>(5);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentSub, setCurrentSub] = useState<UserSubscription | undefined>(
    monetizationStore.getSubscriptionForCreator(creatorId)
  );

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setCurrentSub(monetizationStore.getSubscriptionForCreator(creatorId));
    void monetizationStore.fetchCreatorSubscriptionTiers(creatorId).then((loaded) => {
      if (loaded.length > 0) {
        setTiers(loaded);
        setSelectedTier(loaded[0]);
      }
    });
  }, [isOpen, creatorId, isSuccess]);

  if (!isOpen) return null;

  const handleSubscribe = async () => {
    setErrorMsg(null);
    if (!isAuthenticated) {
      onClose();
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }

    setIsProcessing(true);
    const res = await monetizationStore.subscribeToCreator({
      creatorId,
      creatorName,
      creatorAvatar,
      creatorHandle,
      tier: selectedTier,
      isGift: mode === 'gift',
      giftCount: mode === 'gift' ? giftCount : 1,
      returnPath: `${location.pathname}${location.search}`
    });

    if (!res.success) {
      setErrorMsg(res.error || 'Could not start Stripe subscription checkout.');
      setIsProcessing(false);
      return;
    }

    if (res.redirected) {
      return;
    }

    setIsProcessing(false);
    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
      onClose();
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className={`relative w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
          isDark ? 'bg-[#0E1714] border-[#24312C] text-white' : 'bg-white border-gray-200 text-gray-900'
        }`}
      >
        {/* Modal Header */}
        <div className="p-6 border-b border-[#24312C] flex items-center justify-between bg-gradient-to-r from-purple-900/20 via-pink-900/20 to-transparent">
          <div className="flex items-center gap-3">
            <img
              src={creatorAvatar}
              alt={creatorName}
              className="w-12 h-12 rounded-2xl object-cover border-2 border-purple-500 shadow-md"
            />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black tracking-tight">{creatorName}</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 font-bold uppercase tracking-wider">
                  Rauth Sub
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Unlock subscriber badge, custom emotes &amp; private Sub Space
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Selector */}
        <div className="flex border-b border-[#24312C] bg-[#14201C]/60 px-6">
          <button
            onClick={() => setMode('subscribe')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
              mode === 'subscribe'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>Join Membership</span>
          </button>
          <button
            onClick={() => setMode('gift')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
              mode === 'gift'
                ? 'border-pink-500 text-pink-400'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            <span>Gift to Community</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 scrollbar-thin scrollbar-thumb-[#24312C]">
          {isSuccess ? (
            <div className="p-8 text-center space-y-3 animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-lg font-black text-white">
                {mode === 'subscribe' ? 'Welcome to the Family!' : 'Subs Gifted Successfully!'}
              </h4>
              <p className="text-xs text-gray-300 max-w-sm mx-auto">
                {mode === 'subscribe'
                  ? `You are now a ${selectedTier.name} subscriber to @${creatorName}. Your VIP perks and loyalty badge are active!`
                  : `You gifted ${giftCount}x ${selectedTier.name} subs to random community viewers!`}
              </p>
            </div>
          ) : (
            <>
              {/* If Gift Mode, choose count */}
              {mode === 'gift' && (
                <div className="p-4 rounded-2xl bg-[#14201C] border border-[#24312C]">
                  <h4 className="text-xs font-bold text-gray-300 mb-2.5 flex items-center gap-2">
                    <Gift className="w-4 h-4 text-pink-400" />
                    <span>Select Number of Gift Subs</span>
                  </h4>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 5, 10, 20].map((num) => (
                      <button
                        key={num}
                        onClick={() => setGiftCount(num)}
                        className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                          giftCount === num
                            ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white border-pink-400 shadow-md'
                            : 'bg-[#0E1714] border-[#24312C] text-gray-300 hover:border-gray-500'
                        }`}
                      >
                        {num} {num === 1 ? 'Sub' : 'Subs'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Tiers Comparison Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {tiers.map((tier) => {
                  const isSelected = selectedTier.id === tier.id;
                  const isCurrent = currentSub?.tierId === tier.id;

                  return (
                    <div
                      key={tier.id}
                      onClick={() => setSelectedTier(tier)}
                      className={`relative p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'border-purple-500 bg-gradient-to-b from-purple-950/40 to-[#14201C] shadow-lg shadow-purple-950/30'
                          : 'border-[#24312C] bg-[#14201C]/80 hover:border-[#3d4f47]'
                      }`}
                    >
                      {tier.tierNumber === 2 && (
                        <span className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow">
                          Most Popular
                        </span>
                      )}

                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xl">{tier.badgeIcon}</span>
                          <div>
                            <h4 className="text-xs font-bold text-white leading-tight">
                              {tier.name}
                            </h4>
                            <span className="text-sm font-black text-purple-400 font-mono">
                              {tier.priceFormatted}
                            </span>
                          </div>
                        </div>

                        {/* Perks list */}
                        <ul className="mt-3 space-y-1.5 border-t border-[#24312C] pt-2.5">
                          {tier.perks.map((perk) => (
                            <li key={perk.id} className="flex items-start gap-1.5 text-[11px] text-gray-300">
                              <span className="text-xs shrink-0">{perk.icon}</span>
                              <span className="leading-tight">{perk.title}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-4 pt-2">
                        {isCurrent ? (
                          <div className="py-1 px-2 rounded-lg bg-emerald-950 border border-emerald-500/50 text-emerald-400 text-center text-[10px] font-bold">
                            Current Tier
                          </div>
                        ) : (
                          <div
                            className={`py-1.5 px-3 rounded-xl text-center text-xs font-bold transition-colors ${
                              isSelected
                                ? 'bg-purple-600 text-white'
                                : 'bg-[#24312C] text-gray-300'
                            }`}
                          >
                            {isSelected ? 'Selected' : 'Select'}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-300 font-semibold">
                  {errorMsg}
                </div>
              )}

              {/* Action Bar */}
              <div className="p-4 rounded-2xl bg-[#14201C] border border-[#24312C] flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-gray-400">Total Billed Monthly</span>
                  <div className="text-lg font-black text-purple-400 font-mono">
                    {mode === 'subscribe'
                      ? selectedTier.priceFormatted
                      : `$${((selectedTier.priceCents * giftCount) / 100).toFixed(2)}`}
                  </div>
                </div>

                <button
                  disabled={isProcessing}
                  onClick={handleSubscribe}
                  className="w-full sm:w-auto py-3 px-8 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  {isProcessing ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      <span>
                        {mode === 'subscribe'
                          ? `Subscribe with Stripe (${selectedTier.priceFormatted})`
                          : `Gift ${giftCount} Subs ($${((selectedTier.priceCents * giftCount) / 100).toFixed(2)})`}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import {
  X,
  Coins,
  Sparkles,
  Zap,
  ShieldCheck,
  CreditCard,
  History,
  Gift,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  Lock,
  Plus
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { HYPE_PACKS, monetizationStore } from '../data/monetizationStore';
import { HypePack, HypeTransaction } from '../types';
import { useAuthStore } from '../stores/useAuthStore';
import { isDemoModeEnabled, isSupabaseConfigured } from '../lib/supabase';

interface HypePointsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark?: boolean;
}

export const HypePointsModal: React.FC<HypePointsModalProps> = ({
  isOpen,
  onClose,
  isDark = true
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isDemo = isDemoModeEnabled && !isSupabaseConfigured;
  const [balance, setBalance] = useState(monetizationStore.getHypeBalance());
  const [selectedPack, setSelectedPack] = useState<HypePack>(HYPE_PACKS[2]); // 1200 HP default
  const [activeTab, setActiveTab] = useState<'buy' | 'history'>('buy');
  const [transactions, setTransactions] = useState<HypeTransaction[]>(monetizationStore.getTransactions());
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [lastPurchasedAmount, setLastPurchasedAmount] = useState(0);

  useEffect(() => {
    const unsub = monetizationStore.subscribe(() => {
      setBalance(monetizationStore.getHypeBalance());
      setTransactions(monetizationStore.getTransactions());
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (isOpen && isAuthenticated) {
      void monetizationStore.refreshFromServer();
    }
  }, [isOpen, isAuthenticated]);

  if (!isOpen) return null;

  const requireAuth = () => {
    if (!isAuthenticated) {
      onClose();
      navigate('/login', {
        state: { from: `${location.pathname}${location.search}` }
      });
      return false;
    }
    return true;
  };

  const handlePurchase = async () => {
    if (!requireAuth()) return;
    setErrorMsg(null);
    setIsProcessing(true);
    const res = await monetizationStore.purchaseHypePack(
      selectedPack,
      `${location.pathname}${location.search}`
    );
    if (!res.success) {
      setErrorMsg(res.error || 'Could not initiate Stripe payment.');
      setIsProcessing(false);
      return;
    }
    if (isDemo) {
      setLastPurchasedAmount(selectedPack.points);
      setIsProcessing(false);
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 4000);
    }
  };

  const handleQuickGrant = () => {
    if (!isDemo || !requireAuth()) return;
    monetizationStore.grantHypePoints(500, 'Creator Promotion Grant (+500 HP)');
    setShowSuccessToast(true);
    setLastPurchasedAmount(500);
    setTimeout(() => setShowSuccessToast(false), 4000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className={`relative w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
          isDark ? 'bg-[#0E1714] border-[#24312C] text-white' : 'bg-white border-gray-200 text-gray-900'
        }`}
      >
        {/* Top Header */}
        <div className="p-6 border-b border-[#24312C] flex items-center justify-between bg-gradient-to-r from-[#FF6A39]/10 via-amber-500/10 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FF6A39] to-amber-500 flex items-center justify-center shadow-lg shadow-[#FF6A39]/20">
              <Coins className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black tracking-tight">Hype Points</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FF6A39]/20 text-[#FF6A39] border border-[#FF6A39]/40 font-bold uppercase tracking-wider">
                  Currency
                </span>
              </div>
              <p className="text-xs text-gray-400">Power gifts, live battle boosts, super chats &amp; tips</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Balance Pill */}
            <div className="px-3.5 py-1.5 rounded-full bg-[#14201C] border border-amber-500/30 flex items-center gap-2 shadow-inner">
              <Coins className="w-4 h-4 text-amber-400 animate-pulse" />
              <span className="text-sm font-black text-amber-400 font-mono">
                {balance.toLocaleString()} HP
              </span>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#24312C] bg-[#14201C]/60 px-6">
          <button
            onClick={() => setActiveTab('buy')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'buy'
                ? 'border-[#FF6A39] text-[#FF6A39]'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Get Points</span>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'history'
                ? 'border-[#FF6A39] text-[#FF6A39]'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Transaction Ledger ({transactions.length})</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-[#24312C]">
          {showSuccessToast && (
            <div className="mb-4 p-3 rounded-2xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-medium flex items-center gap-2.5 animate-in fade-in slide-in-from-top-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong>Success!</strong> +{lastPurchasedAmount.toLocaleString()} Hype Points credited to your account.
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 p-3 rounded-2xl bg-rose-950/80 border border-rose-500/50 text-rose-300 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {activeTab === 'buy' ? (
            <div>
              {/* Pack Selection Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                {HYPE_PACKS.map((pack) => {
                  const isSelected = selectedPack.id === pack.id;
                  return (
                    <div
                      key={pack.id}
                      onClick={() => setSelectedPack(pack)}
                      className={`relative p-4 rounded-2xl border-2 transition-all cursor-pointer select-none flex flex-col justify-between ${
                        isSelected
                          ? 'border-[#FF6A39] bg-gradient-to-b from-[#FF6A39]/15 to-[#14201C] shadow-lg shadow-[#FF6A39]/10'
                          : 'border-[#24312C] hover:border-[#3a4f47] bg-[#14201C]/80'
                      }`}
                    >
                      {pack.badge && (
                        <div
                          className={`absolute -top-2.5 right-3 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shadow ${
                            pack.isBestValue
                              ? 'bg-gradient-to-r from-amber-500 to-[#FF6A39] text-black'
                              : pack.isPopular
                              ? 'bg-[#FF6A39] text-white'
                              : 'bg-emerald-500 text-black'
                          }`}
                        >
                          {pack.badge}
                        </div>
                      )}

                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0">
                          <Coins className="w-4 h-4 text-amber-400" />
                        </div>
                        <div>
                          <h4 className="text-base font-black font-mono text-white">
                            {pack.points.toLocaleString()}
                          </h4>
                          <span className="text-[10px] text-gray-400">Hype Points</span>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-[#24312C] flex items-center justify-between">
                        <span className="text-sm font-black text-[#FF6A39]">
                          ${pack.priceUsd.toFixed(2)}
                        </span>
                        <span className="text-[10px] text-gray-400 font-mono">
                          {(pack.priceUsd / (pack.points / 100)).toFixed(2)}¢/pt
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Checkout Action Box */}
              <div className="p-4 rounded-2xl bg-[#14201C] border border-[#24312C]">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <span className="text-xs text-gray-400">Selected Bundle</span>
                    <h4 className="text-sm font-bold text-white">
                      {selectedPack.points.toLocaleString()} Hype Points
                    </h4>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-gray-400">Total Price</span>
                    <h3 className="text-lg font-black text-[#FF6A39]">
                      ${selectedPack.priceUsd.toFixed(2)}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <button
                    disabled={isProcessing}
                    onClick={handlePurchase}
                    className="w-full sm:flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-[#FF6A39] to-amber-500 hover:from-[#ff7e54] hover:to-amber-400 text-white font-bold text-sm shadow-lg shadow-[#FF6A39]/25 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50"
                  >
                    {isProcessing ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4" />
                        <span>Pay ${selectedPack.priceUsd.toFixed(2)} with Stripe</span>
                      </>
                    )}
                  </button>

                  {isDemo && (
                    <button
                      type="button"
                      onClick={handleQuickGrant}
                      className="w-full sm:w-auto py-3 px-4 rounded-xl bg-[#24312C] hover:bg-[#31423c] text-amber-400 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer border border-amber-500/30"
                      title="Simulate Promo/Referral Grant for Testing"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Free Promo Grant (+500 HP)</span>
                    </button>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-center gap-4 text-[11px] text-gray-400">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    Encrypted Stripe Checkout
                  </span>
                  <span className="flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-blue-400" />
                    Instant Crediting
                  </span>
                  <span>Non-refundable once gifted</span>
                </div>
              </div>
            </div>
          ) : (
            /* Transaction Ledger View */
            <div className="space-y-2">
              {transactions.length === 0 ? (
                <div className="p-8 text-center text-gray-400 text-xs">
                  No transactions recorded yet.
                </div>
              ) : (
                transactions.map((tx) => {
                  const isCredit = tx.amount > 0;
                  return (
                    <div
                      key={tx.id}
                      className="p-3.5 rounded-xl bg-[#14201C] border border-[#24312C] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isCredit
                              ? 'bg-emerald-950 border border-emerald-700/50 text-emerald-400'
                              : 'bg-rose-950 border border-rose-700/50 text-rose-400'
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownLeft className="w-4 h-4" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">{tx.description}</p>
                          <span className="text-[10px] text-gray-400 font-mono">
                            {new Date(tx.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <div
                        className={`text-sm font-black font-mono shrink-0 ${
                          isCredit ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isCredit ? '+' : ''}
                        {tx.amount.toLocaleString()} HP
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

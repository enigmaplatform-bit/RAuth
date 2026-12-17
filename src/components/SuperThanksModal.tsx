import React, { useState, useEffect } from 'react';
import {
  Heart,
  Sparkles,
  CreditCard,
  Coins,
  X,
  CheckCircle2
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { monetizationStore } from '../data/monetizationStore';
import { useAuthStore } from '../stores/useAuthStore';

const TIP_PRESETS = [
  { amountCents: 200, label: '$2', color: 'bg-cyan-600 border-cyan-400' },
  { amountCents: 500, label: '$5', color: 'bg-emerald-600 border-emerald-400' },
  { amountCents: 1000, label: '$10', color: 'bg-amber-600 border-amber-400' },
  { amountCents: 2500, label: '$25', color: 'bg-pink-600 border-pink-400' },
  { amountCents: 5000, label: '$50', color: 'bg-rose-600 border-rose-400' }
];

interface SuperThanksModalProps {
  isOpen: boolean;
  onClose: () => void;
  creatorId: string;
  creatorName: string;
  videoId?: string;
  postId?: string;
  onTipSent?: () => void;
  isDark?: boolean;
}

export const SuperThanksModal: React.FC<SuperThanksModalProps> = ({
  isOpen,
  onClose,
  creatorId,
  creatorName,
  videoId,
  postId,
  onTipSent,
  isDark = true
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [selectedAmountCents, setSelectedAmountCents] = useState(500); // $5 default
  const [customAmount, setCustomAmount] = useState('');
  const [message, setMessage] = useState('Great video! Keep up the awesome content 🔥');
  const [paymentMethod, setPaymentMethod] = useState<'stripe_checkout' | 'hype_balance'>('stripe_checkout');
  const [hypeBalance, setHypeBalance] = useState(monetizationStore.getHypeBalance());
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsub = monetizationStore.subscribe(() => {
      setHypeBalance(monetizationStore.getHypeBalance());
    });
    return unsub;
  }, []);

  if (!isOpen) return null;

  const currentCents = customAmount
    ? Math.round(parseFloat(customAmount) * 100) || 0
    : selectedAmountCents;

  const handleSendTip = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isAuthenticated) {
      onClose();
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }

    if (currentCents < 100 || currentCents > 50000) {
      setErrorMsg('Tip amount must be between $1.00 and $500.00.');
      return;
    }

    setIsProcessing(true);
    const res = await monetizationStore.sendSuperThanksTip({
      creatorId,
      videoId,
      postId,
      amountCents: currentCents,
      message: message.trim() || 'Super Thanks tip!',
      paymentMethod,
      returnPath: `${location.pathname}${location.search}`
    });

    if (!res.success) {
      setErrorMsg(res.error || 'Unable to process tip.');
      setIsProcessing(false);
      return;
    }

    if (res.redirected) {
      return;
    }

    setIsProcessing(false);
    setIsSuccess(true);
    if (onTipSent) onTipSent();

    setTimeout(() => {
      setIsSuccess(false);
      onClose();
    }, 2200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className={`relative w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden p-6 ${
          isDark ? 'bg-[#0E1714] border-[#24312C] text-white' : 'bg-white border-gray-200 text-gray-900'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#24312C]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center shadow-lg shadow-pink-500/20">
              <Heart className="w-5 h-5 text-white fill-white" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Send Super Thanks (Tip)</h3>
              <p className="text-xs text-gray-400">Support @{creatorName} directly</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-gray-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSuccess ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500 text-emerald-400 mx-auto flex items-center justify-center animate-bounce">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-base font-bold text-white">Super Thanks Sent!</h4>
            <p className="text-xs text-gray-300">
              Your tip of <strong>${(currentCents / 100).toFixed(2)}</strong> has been sent and your message is pinned!
            </p>
          </div>
        ) : (
          <form onSubmit={handleSendTip} className="space-y-4">
            {/* Amount Selection */}
            <div>
              <label className="block text-xs font-bold text-gray-300 mb-2">
                Select Tip Amount
              </label>
              <div className="grid grid-cols-5 gap-2">
                {TIP_PRESETS.map((preset) => {
                  const isSelected = !customAmount && selectedAmountCents === preset.amountCents;
                  return (
                    <button
                      key={preset.amountCents}
                      type="button"
                      onClick={() => {
                        setSelectedAmountCents(preset.amountCents);
                        setCustomAmount('');
                      }}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        isSelected
                          ? `${preset.color} text-white shadow-lg scale-105`
                          : 'bg-[#14201C] border-[#24312C] text-gray-300 hover:border-gray-500'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Custom Amount Input */}
              <div className="mt-2.5 flex items-center gap-2">
                <span className="text-xs text-gray-400">or Custom $:</span>
                <input
                  type="number"
                  min="1"
                  max="500"
                  step="1"
                  placeholder="Custom USD"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-xl bg-[#14201C] border border-[#24312C] text-xs text-white placeholder-gray-500 focus:outline-none focus:border-pink-500 font-mono"
                />
              </div>
            </div>

            {/* Payment Method Toggle */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('stripe_checkout')}
                className={`py-2 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  paymentMethod === 'stripe_checkout'
                    ? 'border-pink-500 bg-pink-500/15 text-white'
                    : 'border-[#24312C] bg-[#14201C] text-gray-400 hover:text-white'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Stripe Card</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('hype_balance')}
                className={`py-2 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  paymentMethod === 'hype_balance'
                    ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                    : 'border-[#24312C] bg-[#14201C] text-gray-400 hover:text-white'
                }`}
              >
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                <span>Hype Points ({hypeBalance.toLocaleString()})</span>
              </button>
            </div>

            {/* Custom Comment Message */}
            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1.5">
                Your Pinned Message
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={200}
                rows={3}
                placeholder="Add a personalized message..."
                className="w-full px-3 py-2 rounded-xl bg-[#14201C] border border-[#24312C] text-xs text-white placeholder-gray-500 focus:outline-none focus:border-pink-500 resize-none"
              />
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-300 font-semibold">
                {errorMsg}
              </div>
            )}

            {/* Pinned preview banner */}
            <div className="p-3 rounded-xl bg-gradient-to-r from-pink-900/30 to-amber-900/30 border border-pink-500/30 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-pink-400 shrink-0 mt-0.5" />
              <div className="text-[11px] text-gray-300">
                <strong className="text-white">Highlighted Comment:</strong> Your comment will appear with a distinctive glowing badge and pin to the top of the video comments.
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isProcessing || currentCents <= 0}
              className="w-full py-3 px-6 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-bold text-xs shadow-lg shadow-pink-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {isProcessing ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  {paymentMethod === 'hype_balance' ? (
                    <Coins className="w-4 h-4 text-amber-300" />
                  ) : (
                    <CreditCard className="w-4 h-4" />
                  )}
                  <span>
                    {paymentMethod === 'hype_balance'
                      ? `Send ${currentCents.toLocaleString()} HP ($${(currentCents / 100).toFixed(2)})`
                      : `Send $${(currentCents / 100).toFixed(2)} with Stripe`}
                  </span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

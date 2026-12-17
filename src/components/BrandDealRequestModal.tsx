import React, { useState } from 'react';
import {
  Briefcase,
  DollarSign,
  Send,
  X,
  CheckCircle2,
  Building,
  Mail,
  FileText
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { monetizationStore } from '../data/monetizationStore';
import { useAuthStore } from '../stores/useAuthStore';

interface BrandDealRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  creatorId: string;
  creatorName: string;
  isDark?: boolean;
}

export const BrandDealRequestModal: React.FC<BrandDealRequestModalProps> = ({
  isOpen,
  onClose,
  creatorId,
  creatorName,
  isDark = true
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [brandName, setBrandName] = useState('');
  const [brandEmail, setBrandEmail] = useState('');
  const [dealType, setDealType] = useState<
    'dedicated_video' | 'short_integration' | 'stream_shoutout' | 'pinned_comment' | 'custom'
  >('short_integration');
  const [budgetUsd, setBudgetUsd] = useState('350');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isAuthenticated) {
      onClose();
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }

    if (!brandName || !brandEmail || !budgetUsd) return;

    setIsSubmitting(true);
    const res = await monetizationStore.submitBrandDealRequest({
      brandName,
      brandContactEmail: brandEmail,
      creatorId,
      dealType,
      budgetCents: Math.round(parseFloat(budgetUsd) * 100) || 10000,
      message
    });
    setIsSubmitting(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Could not submit brand deal request.');
      return;
    }

    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
      onClose();
    }, 2000);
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
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Briefcase className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Creator Marketplace Offer</h3>
              <p className="text-xs text-gray-400">Request brand partnership with @{creatorName}</p>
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
            <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500 text-emerald-400 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-base font-bold text-white">Offer Sent to Creator!</h4>
            <p className="text-xs text-gray-300">
              Your partnership brief was delivered to the creator&apos;s Marketplace inbox in Rauth Studio.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-300 mb-1">
                  Brand / Company Name
                </label>
                <div className="relative">
                  <Building className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                  <input
                    required
                    type="text"
                    placeholder="e.g. HyperX"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#14201C] border border-[#24312C] text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-300 mb-1">
                  Contact Email
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                  <input
                    required
                    type="email"
                    placeholder="partnerships@brand.com"
                    value={brandEmail}
                    onChange={(e) => setBrandEmail(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#14201C] border border-[#24312C] text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-300 mb-1">
                  Deliverable Type
                </label>
                <select
                  value={dealType}
                  onChange={(e: any) => setDealType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#14201C] border border-[#24312C] text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="dedicated_video">Dedicated Video Review</option>
                  <option value="short_integration">60s Video Integration</option>
                  <option value="stream_shoutout">Live Stream Shoutout</option>
                  <option value="pinned_comment">Pinned Link Comment</option>
                  <option value="custom">Custom Multi-Platform Campaign</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-300 mb-1">
                  Proposed Budget (USD)
                </label>
                <div className="relative">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-2.5" />
                  <input
                    required
                    type="number"
                    min="50"
                    placeholder="350"
                    value={budgetUsd}
                    onChange={(e) => setBudgetUsd(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#14201C] border border-[#24312C] text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-300 mb-1">
                Campaign Brief / Requirements
              </label>
              <textarea
                required
                rows={3}
                placeholder="Describe campaign deliverables, tracking link requirements, and timeline..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#14201C] border border-[#24312C] text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 resize-none"
              />
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-300 font-semibold">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Send Deal Request to Creator (${budgetUsd})</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

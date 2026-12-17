import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flag,
  X,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Ban,
  VolumeX
} from 'lucide-react';
import { useSafetyStore } from '../stores/useSafetyStore';
import { useAuthStore, setPostAuthRedirect } from '../stores/useAuthStore';
import type { ReportReason } from '../types';

const REPORT_REASONS: Array<{
  value: ReportReason;
  label: string;
  description: string;
}> = [
  {
    value: 'spam',
    label: 'Spam or misleading',
    description: 'Scams, mass promotion, repetitive links, or deceptive engagement.'
  },
  {
    value: 'harassment',
    label: 'Harassment or bullying',
    description: 'Targeted abuse, intimidation, doxxing, or malicious stalking.'
  },
  {
    value: 'hate',
    label: 'Hate speech or discrimination',
    description: 'Attacks or dehumanization based on protected characteristics.'
  },
  {
    value: 'sexual_content',
    label: 'Unmarked sexual or adult content',
    description: 'Explicit sexual material or non-consensual intimate imagery.'
  },
  {
    value: 'violence',
    label: 'Violence or graphic harm',
    description: 'Threats of violence, gore, or promotion of dangerous acts.'
  },
  {
    value: 'copyright',
    label: 'Copyright or DMCA infringement',
    description: 'Unauthorized use of copyrighted audio, video, or artwork.'
  },
  {
    value: 'self_harm',
    label: 'Suicide or self-harm',
    description: 'Encouragement or depiction of self-injury or eating disorders.'
  },
  {
    value: 'other',
    label: 'Other policy violation',
    description: 'Anything else violating Rauth Community Guidelines.'
  }
];

export const ReportModal: React.FC = () => {
  const navigate = useNavigate();
  const target = useSafetyStore((s) => s.reportModalTarget);
  const closeReportModal = useSafetyStore((s) => s.closeReportModal);
  const submitReport = useSafetyStore((s) => s.submitReport);
  const blockUser = useSafetyStore((s) => s.blockUser);
  const muteUser = useSafetyStore((s) => s.muteUser);
  const { isAuthenticated, user } = useAuthStore();

  const [reason, setReason] = useState<ReportReason>('spam');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  if (!target) return null;

  const canBlockOwner =
    Boolean(target.targetOwnerId) && target.targetOwnerId !== user?.id;

  const handleClose = () => {
    setError(null);
    setSubmittedId(null);
    setActionMsg(null);
    setDetails('');
    setReason('spam');
    closeReportModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setPostAuthRedirect(window.location.pathname + window.location.search);
      handleClose();
      navigate('/login');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await submitReport({
        targetType: target.targetType,
        targetId: target.targetId,
        targetOwnerId: target.targetOwnerId,
        reason,
        details
      });
      setSubmittedId(res.id);
    } catch (err: any) {
      setError(err?.message || 'Could not submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBlockOwner = async () => {
    if (!target.targetOwnerId || !isAuthenticated) return;
    try {
      await blockUser({
        id: target.targetOwnerId,
        displayName: target.targetAuthorName || 'Creator'
      });
      setActionMsg(`Blocked ${target.targetAuthorName || 'creator'}. Their content and messages are now hidden.`);
    } catch (err: any) {
      setError(err?.message || 'Unable to block user.');
    }
  };

  const handleMuteOwner = async () => {
    if (!target.targetOwnerId || !isAuthenticated) return;
    try {
      await muteUser({
        id: target.targetOwnerId,
        displayName: target.targetAuthorName || 'Creator'
      });
      setActionMsg(`Muted ${target.targetAuthorName || 'creator'}. Their posts will be hidden from your feeds.`);
    } catch (err: any) {
      setError(err?.message || 'Unable to mute user.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rauth-report-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#2A2A2D] bg-[#141416] text-[#F5F5F7] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#252529] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF6A39]/15 text-[#FF6A39]">
              <Flag size={16} />
            </span>
            <div>
              <h2 id="rauth-report-modal-title" className="text-base font-semibold">
                Report {target.targetType}
              </h2>
              {target.targetTitle && (
                <p className="max-w-xs truncate text-xs text-[#A1A1AA]">
                  {target.targetTitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-[#A1A1AA] hover:bg-[#242428] hover:text-white"
            aria-label="Close report dialog"
          >
            <X size={18} />
          </button>
        </div>

        {submittedId ? (
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4">
              <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-400" size={20} />
              <div className="text-sm">
                <p className="font-semibold text-emerald-200">Report received</p>
                <p className="mt-1 text-emerald-100/80">
                  Our Trust & Safety team will review this report against Rauth Community Guidelines.
                </p>
                <p className="mt-2 font-mono text-xs text-emerald-300/90">
                  Reference ID: {submittedId}
                </p>
              </div>
            </div>

            {canBlockOwner && isAuthenticated && (
              <div className="rounded-xl border border-[#26262A] bg-[#1B1B1E] p-4 space-y-3">
                <p className="text-xs font-medium text-[#D4D4D8]">
                  Additional safety actions for {target.targetAuthorName || 'this account'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleBlockOwner}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20"
                  >
                    <Ban size={14} /> Block User
                  </button>
                  <button
                    type="button"
                    onClick={handleMuteOwner}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#34343A] bg-[#242429] px-3 py-1.5 text-xs font-medium text-[#E4E4E7] hover:bg-[#2E2E34]"
                  >
                    <VolumeX size={14} /> Mute User
                  </button>
                </div>
                {actionMsg && <p className="text-xs text-emerald-400">{actionMsg}</p>}
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  navigate('/info/report-history');
                }}
                className="text-xs font-medium text-[#FF6A39] hover:underline"
              >
                View Report History
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl bg-[#FF6A39] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ff5822]"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
            {!isAuthenticated && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-400" />
                <span>
                  Please sign in to submit an official safety report. For copyright takedowns without an account, use our{' '}
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      navigate('/info/copyright');
                    }}
                    className="underline font-semibold"
                  >
                    DMCA Notice Form
                  </button>
                  .
                </span>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                Select a reason
              </label>
              <div className="grid grid-cols-1 gap-1.5">
                {REPORT_REASONS.map((item) => {
                  const selected = reason === item.value;
                  return (
                    <label
                      key={item.value}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                        selected
                          ? 'border-[#FF6A39] bg-[#FF6A39]/10'
                          : 'border-[#26262A] bg-[#1A1A1D] hover:border-[#3A3A42]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="report-reason"
                        value={item.value}
                        checked={selected}
                        onChange={() => setReason(item.value)}
                        className="mt-1 accent-[#FF6A39]"
                      />
                      <div>
                        <p className="text-sm font-medium text-[#F5F5F7]">{item.label}</p>
                        <p className="text-xs text-[#9CA3AF]">{item.description}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {reason === 'copyright' && (
              <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 text-xs text-blue-200">
                Copyright owners seeking formal takedown under 17 U.S.C. § 512 should submit our{' '}
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    navigate('/info/copyright');
                  }}
                  className="font-semibold underline"
                >
                  DMCA Takedown Notice
                </button>
                .
              </div>
            )}

            <div>
              <label
                htmlFor="report-details-input"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]"
              >
                Additional context (optional)
              </label>
              <textarea
                id="report-details-input"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                rows={3}
                maxLength={1500}
                placeholder="Include timestamps, specific comments, or context to help moderators review quickly..."
                className="w-full rounded-xl border border-[#2C2C32] bg-[#18181B] px-3.5 py-2.5 text-sm text-white placeholder-[#71717A] focus:border-[#FF6A39] focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#242428]">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl border border-[#2E2E34] px-4 py-2 text-sm font-medium text-[#D4D4D8] hover:bg-[#222227]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF6A39] px-5 py-2 text-sm font-semibold text-white hover:bg-[#ff5822] disabled:opacity-60"
              >
                {submitting && <Loader2 size={15} className="animate-spin" />}
                {isAuthenticated ? 'Submit Report' : 'Sign In to Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

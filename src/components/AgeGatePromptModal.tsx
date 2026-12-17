import React, { useState } from 'react';
import { ShieldAlert, Calendar, Loader2, LogOut } from 'lucide-react';
import { useAuthStore, validateDateOfBirth } from '../stores/useAuthStore';

export const AgeGatePromptModal: React.FC = () => {
  const { isAuthenticated, user, completeAgeGate, logout } = useAuthStore();
  const [dob, setDob] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!isAuthenticated || !user) return null;

  // 1. Account suspended or banned wall
  if (user.accountStatus === 'banned' || user.accountStatus === 'suspended') {
    const isBanned = user.accountStatus === 'banned';
    const suspendedText = user.suspendedUntil
      ? `until ${new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(Date.parse(user.suspendedUntil))}`
      : 'temporarily';

    return (
      <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
        <div className="w-full max-w-md rounded-2xl border border-red-500/35 bg-[#141416] p-6 text-[#F5F5F7] shadow-2xl space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
              <ShieldAlert size={20} />
            </span>
            <div>
              <h2 className="text-lg font-semibold">
                {isBanned ? 'Account Permanently Banned' : 'Account Suspended'}
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                {isBanned
                  ? 'Posting, commenting, streaming, and messaging are disabled.'
                  : `Your posting privileges are suspended ${suspendedText}.`}
              </p>
            </div>
          </div>

          {user.suspensionReason && (
            <div className="rounded-xl border border-[#2C2C32] bg-[#1B1B1F] p-3 text-xs text-[#D4D4D8]">
              <span className="font-semibold text-white">Moderation Note: </span>
              {user.suspensionReason}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#27272D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#32323A]"
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. OAuth Age Gate Prompt (when DOB not yet collected)
  if (!user.needsAgeGate) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = validateDateOfBirth(dob);
    if (!check.valid) {
      setError(check.error || 'You must be at least 13 years old to use Rauth.');
      return;
    }

    setSaving(true);
    try {
      await completeAgeGate(dob);
    } catch (err: any) {
      setError(err?.message || 'Could not verify date of birth.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="oauth-age-gate-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-[#2C2C32] bg-[#141416] p-6 text-[#F5F5F7] shadow-2xl space-y-4"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF6A39]/15 text-[#FF6A39]">
            <Calendar size={20} />
          </span>
          <div>
            <h2 id="oauth-age-gate-title" className="text-base font-semibold">
              Confirm Your Date of Birth
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Required to verify the 13+ minimum age rule and keep your Mature Content filter accurate.
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="oauth-dob-input" className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
            Date of Birth (stored privately)
          </label>
          <input
            id="oauth-dob-input"
            type="date"
            required
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            max={new Date().toISOString().split('T')[0]}
            className="w-full rounded-xl border border-[#2F2F36] bg-[#1A1A1F] px-3.5 py-2.5 text-sm text-white focus:border-[#FF6A39] focus:outline-none"
          />
          <p className="mt-1.5 text-[11px] text-[#9CA3AF]">
            Your birthday is never displayed publicly on your channel.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => void logout()}
            className="text-xs text-[#A1A1AA] hover:text-white"
          >
            Sign Out
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF6A39] px-5 py-2 text-sm font-semibold text-white hover:bg-[#ff5822] disabled:opacity-60"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            Continue to Rauth
          </button>
        </div>
      </form>
    </div>
  );
};

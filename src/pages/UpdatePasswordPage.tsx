import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  useAuthStore,
  validatePassword,
  isDemoModeEnabled
} from '../stores/useAuthStore';
import { isSupabaseConfigured } from '../lib/supabase';
import { RauthLogo } from '../components/RauthLogo';
import {
  Lock,
  Check,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  KeyRound
} from 'lucide-react';

export const UpdatePasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    updatePassword,
    isAuthenticated,
    isRecoveryMode,
    isLoading,
    error,
    clearError
  } = useAuthStore();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const pwRules = validatePassword(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;
  const canSubmit = pwRules.valid && passwordsMatch && !isLoading;

  useEffect(() => {
    clearError();
  }, [clearError]);

  const hasValidSession =
    isAuthenticated || isRecoveryMode || (isDemoModeEnabled && !isSupabaseConfigured);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    clearError();

    if (!pwRules.valid) {
      setFormError(pwRules.error || 'Password does not meet security requirements.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    try {
      await updatePassword(newPassword);
      setIsSuccess(true);
    } catch (err: any) {
      setFormError(err?.message || 'Unable to update password. Request a new reset link.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-12 bg-[#0f0f0f]">
      <div className="max-w-md w-full rounded-3xl bg-[#14201C] border border-[#24312C] p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-[#FF6A39]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />

        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center mb-3">
            <RauthLogo size={46} color="#FF6A39" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            Set New Password
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Choose a strong password to secure your Rauth account
          </p>
        </div>

        {isSuccess ? (
          <div className="text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-white">Password Updated</h2>
              <p className="text-xs text-gray-300 leading-relaxed">
                Your password has been updated successfully. You can continue using your account right away.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/', { replace: true })}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#FF6A39] to-rose-600 hover:from-[#ff7e54] hover:to-rose-500 text-white font-bold text-sm shadow-lg shadow-[#FF6A39]/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>Continue to Rauth</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : !hasValidSession ? (
          <div className="text-center space-y-4">
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs leading-relaxed">
              This password reset link is missing an active recovery session or has expired. Request a fresh password reset link from the sign-in page.
            </div>
            <Link
              to="/login"
              className="w-full py-3 px-4 rounded-xl bg-[#1f2e29] hover:bg-[#283b35] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors border border-[#2e423b]"
            >
              <KeyRound className="w-4 h-4 text-[#FF6A39]" />
              <span>Back to Sign In</span>
            </Link>
          </div>
        ) : (
          <>
            {(formError || error) && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="flex-1">{formError || error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-[#FF6A39] transition-colors"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-[#FF6A39] transition-colors"
                    required
                  />
                </div>
              </div>

              {/* Password Strength Checklist */}
              <div className="p-3 rounded-xl bg-[#0E1714]/80 border border-[#24312C] space-y-1.5 text-[11px]">
                <div className={`flex items-center gap-2 ${pwRules.minLength ? 'text-emerald-400' : 'text-gray-400'}`}>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>At least 8 characters</span>
                </div>
                <div className={`flex items-center gap-2 ${pwRules.hasLetter ? 'text-emerald-400' : 'text-gray-400'}`}>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>Contains at least one letter</span>
                </div>
                <div className={`flex items-center gap-2 ${pwRules.hasNumber ? 'text-emerald-400' : 'text-gray-400'}`}>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>Contains at least one number</span>
                </div>
                <div className={`flex items-center gap-2 ${passwordsMatch ? 'text-emerald-400' : 'text-gray-400'}`}>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>Passwords match</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={!canSubmit}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#FF6A39] to-rose-600 hover:from-[#ff7e54] hover:to-rose-500 text-white font-bold text-sm shadow-lg shadow-[#FF6A39]/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>Update Password</span>
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

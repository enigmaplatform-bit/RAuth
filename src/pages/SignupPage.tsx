import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  useAuthStore,
  validateHandle,
  validatePassword,
  validateDateOfBirth,
  sanitizeRedirectPath,
  consumePostAuthRedirect,
  isDemoModeEnabled
} from '../stores/useAuthStore';
import { isSupabaseConfigured } from '../lib/supabase';
import { RauthLogo } from '../components/RauthLogo';
import {
  Mail,
  Lock,
  User,
  AtSign,
  Calendar,
  UserPlus,
  AlertCircle,
  Check,
  CheckCircle2,
  Loader2,
  RefreshCw
} from 'lucide-react';

function resolveFromPath(location: ReturnType<typeof useLocation>): string {
  const stateFrom = (location.state as { from?: string | { pathname?: string; search?: string } } | null)?.from;
  if (typeof stateFrom === 'string') {
    return sanitizeRedirectPath(stateFrom);
  }
  if (stateFrom && typeof stateFrom.pathname === 'string') {
    return sanitizeRedirectPath(`${stateFrom.pathname}${stateFrom.search || ''}`);
  }
  const queryRedirect = new URLSearchParams(location.search).get('redirect');
  return sanitizeRedirectPath(queryRedirect);
}

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    register,
    loginWithGoogle,
    checkHandleAvailable,
    resendConfirmationEmail,
    isAuthenticated,
    isLoading,
    error,
    clearError
  } = useAuthStore();

  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [handleTouched, setHandleTouched] = useState(false);
  const [handleStatus, setHandleStatus] = useState<{
    checking: boolean;
    available?: boolean;
    error?: string;
  }>({ checking: false });

  const [email, setEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const from = resolveFromPath(location);
  const handleCheck = validateHandle(handle);
  const pwRules = validatePassword(password);
  const dobCheck = dateOfBirth ? validateDateOfBirth(dateOfBirth) : null;

  useEffect(() => {
    if (isAuthenticated) {
      const savedRedirect = consumePostAuthRedirect();
      const target = from !== '/' ? from : savedRedirect || '/';
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, from, navigate]);

  // Debounced handle availability check
  useEffect(() => {
    if (!handle) {
      setHandleStatus({ checking: false });
      return;
    }

    const validation = validateHandle(handle);
    if (!validation.valid) {
      setHandleStatus({
        checking: false,
        available: false,
        error: validation.error
      });
      return;
    }

    let cancelled = false;
    setHandleStatus({ checking: true });

    const timer = setTimeout(async () => {
      try {
        const res = await checkHandleAvailable(validation.normalized);
        if (!cancelled) {
          setHandleStatus({
            checking: false,
            available: res.available,
            error: res.error
          });
        }
      } catch {
        if (!cancelled) {
          setHandleStatus({ checking: false });
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [handle, checkHandleAvailable]);

  const handleDisplayNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDisplayName(val);
    if (!handleTouched) {
      setHandle(val.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20));
    }
  };

  const handleHandleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setHandleTouched(true);
    setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    clearError();

    if (!email.trim() || !password || !displayName.trim() || !handle.trim() || !dateOfBirth) {
      setFormError('Please fill out all required fields including your date of birth.');
      return;
    }

    const ageValidation = validateDateOfBirth(dateOfBirth);
    if (!ageValidation.valid) {
      setFormError(ageValidation.error || 'You must be at least 13 years old to join Rauth.');
      return;
    }

    if (!acceptedPolicies) {
      setFormError('Please review and accept the Terms of Service, Privacy Policy, and Community Guidelines.');
      return;
    }

    if (!handleCheck.valid) {
      setFormError(handleCheck.error || 'Handle must be 3-20 characters (letters, numbers, underscore).');
      return;
    }

    if (handleStatus.available === false && handleStatus.error) {
      setFormError(handleStatus.error);
      return;
    }

    if (!pwRules.valid) {
      setFormError(pwRules.error || 'Password does not meet security requirements.');
      return;
    }

    try {
      const result = await register(
        email,
        password,
        handleCheck.normalized,
        displayName,
        ageValidation.normalized
      );
      if (result.requiresEmailConfirmation) {
        setPendingConfirmationEmail(result.email);
      } else {
        const savedRedirect = consumePostAuthRedirect();
        navigate(from !== '/' ? from : savedRedirect || '/', { replace: true });
      }
    } catch (err: any) {
      setFormError(err?.message || 'Registration failed. Please try again.');
    }
  };

  const handleResend = async () => {
    if (!pendingConfirmationEmail || resending) return;
    setResending(true);
    setResendMessage(null);
    setFormError(null);
    try {
      await resendConfirmationEmail(pendingConfirmationEmail);
      setResendMessage(`Confirmation email resent to ${pendingConfirmationEmail}.`);
    } catch (err: any) {
      setFormError(err?.message || 'Could not resend confirmation email.');
    } finally {
      setResending(false);
    }
  };

  const handleGoogleSignUp = async () => {
    try {
      setFormError(null);
      clearError();
      await loginWithGoogle(from);
      if (isDemoModeEnabled && !isSupabaseConfigured) {
        navigate(from, { replace: true });
      }
    } catch (err: any) {
      setFormError(err?.message || 'Google signup failed.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-12 bg-[#0f0f0f]">
      <div className="max-w-md w-full rounded-3xl bg-[#14201C] border border-[#24312C] p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-[#FF6A39]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-rose-600/15 rounded-full blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center mb-3">
            <RauthLogo size={46} color="#FF6A39" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            {pendingConfirmationEmail ? 'Confirm your email' : 'Create your Rauth Account'}
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            {pendingConfirmationEmail
              ? 'One last step before your creator profile goes live'
              : 'Join creators, stream live battles, and connect with your audience'}
          </p>
        </div>

        {/* Email Confirmation Sent Screen */}
        {pendingConfirmationEmail ? (
          <div className="space-y-5 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-base font-bold text-white">Verification link sent</h2>
              <p className="text-xs text-gray-300 leading-relaxed">
                We sent a confirmation link to{' '}
                <span className="font-mono text-white font-semibold">{pendingConfirmationEmail}</span>.
                Click the link in your inbox to activate <span className="font-mono text-[#FF6A39]">@{handleCheck.normalized}</span> and sign in.
              </p>
            </div>

            {resendMessage && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                {resendMessage}
              </div>
            )}

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {formError}
              </div>
            )}

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={handleResend}
                disabled={resending}
                className="w-full py-2.5 px-4 rounded-xl bg-[#1f2e29] hover:bg-[#283b35] border border-[#2e423b] text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                <span>{resending ? 'Resending...' : 'Resend confirmation email'}</span>
              </button>

              <Link
                to="/login"
                state={{ from: location.state?.from }}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#FF6A39] to-rose-600 hover:from-[#ff7e54] hover:to-rose-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all"
              >
                <span>Go to Sign In</span>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Error Alert */}
            {(formError || error) && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="flex-1">{formError || error}</p>
              </div>
            )}

            {/* Google Sign Up Button */}
            <button
              type="button"
              onClick={handleGoogleSignUp}
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-gray-100 text-gray-900 font-bold text-sm shadow-md flex items-center justify-center gap-3 transition-all active:scale-[0.98] cursor-pointer mb-5 disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-[#24312C]" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                or sign up with email
              </span>
              <div className="flex-1 h-px bg-[#24312C]" />
            </div>

            {/* Registration Form */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Display Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={handleDisplayNameChange}
                    placeholder="Alex Rivera"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-[#FF6A39] transition-colors"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-gray-300">
                    Channel Handle
                  </label>
                  <span className="text-[10px] text-gray-400">3–20 chars: a-z, 0-9, _</span>
                </div>
                <div className="relative">
                  <AtSign className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={handle}
                    onChange={handleHandleChange}
                    placeholder="alex_rivera"
                    maxLength={20}
                    className={`w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#0E1714] border text-sm text-white placeholder:text-gray-500 focus:outline-none transition-colors font-mono ${
                      handleStatus.available === false
                        ? 'border-rose-500/60 focus:border-rose-500'
                        : handleStatus.available === true
                        ? 'border-emerald-500/60 focus:border-emerald-500'
                        : 'border-[#24312C] focus:border-[#FF6A39]'
                    }`}
                    required
                  />
                  <div className="absolute right-3 top-3">
                    {handleStatus.checking ? (
                      <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />
                    ) : handleStatus.available === true ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : handleStatus.available === false && handle ? (
                      <AlertCircle className="w-4 h-4 text-rose-400" />
                    ) : null}
                  </div>
                </div>
                {handle && handleStatus.error && (
                  <p className="text-[11px] text-rose-400 mt-1">{handleStatus.error}</p>
                )}
                {handle && handleStatus.available === true && !handleStatus.checking && (
                  <p className="text-[11px] text-emerald-400 mt-1">@{handleCheck.normalized} is available</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@rauth.tv"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-[#FF6A39] transition-colors"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="signup-dob" className="block text-xs font-semibold text-gray-300">
                    Date of Birth
                  </label>
                  <span className="text-[10px] text-gray-400">13+ required • Kept private</span>
                </div>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                  <input
                    id="signup-dob"
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    max={new Date().toISOString().split('T')[0]}
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0E1714] border text-sm text-white focus:outline-none transition-colors ${
                      dobCheck && !dobCheck.valid
                        ? 'border-rose-500/60 focus:border-rose-500'
                        : 'border-[#24312C] focus:border-[#FF6A39]'
                    }`}
                    required
                  />
                </div>
                {dobCheck && !dobCheck.valid && (
                  <p className="text-[11px] text-rose-400 mt-1">{dobCheck.error}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-[#FF6A39] transition-colors"
                    required
                    minLength={8}
                  />
                </div>
              </div>

              {/* Password rules checklist */}
              <div className="p-3 rounded-xl bg-[#182620]/60 border border-[#24312C] text-[11px] space-y-1">
                <div className={`flex items-center gap-2 ${pwRules.minLength ? 'text-emerald-400 font-semibold' : 'text-gray-400'}`}>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>At least 8 characters</span>
                </div>
                <div className={`flex items-center gap-2 ${pwRules.hasLetter && pwRules.hasNumber ? 'text-emerald-400 font-semibold' : 'text-gray-400'}`}>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>Includes at least one letter and one number</span>
                </div>
              </div>

              <label className="flex items-start gap-2.5 pt-1 text-[11px] text-gray-300 leading-relaxed cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedPolicies}
                  onChange={(e) => setAcceptedPolicies(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#FF6A39]"
                  required
                />
                <span>
                  I confirm I am at least 13 years old and agree to Rauth&apos;s{' '}
                  <Link to="/info/terms" className="text-[#FF6A39] hover:underline font-medium">
                    Terms of Service
                  </Link>
                  ,{' '}
                  <Link to="/info/privacy" className="text-[#FF6A39] hover:underline font-medium">
                    Privacy Policy
                  </Link>
                  ,{' '}
                  <Link to="/info/community-guidelines" className="text-[#FF6A39] hover:underline font-medium">
                    Community Guidelines
                  </Link>
                  , and{' '}
                  <Link to="/info/cookies" className="text-[#FF6A39] hover:underline font-medium">
                    Cookie Notice
                  </Link>
                  ,{' '}
                  <Link to="/info/refunds" className="text-[#FF6A39] hover:underline font-medium">
                    Refunds
                  </Link>
                  , and{' '}
                  <Link to="/info/creator-monetization-terms" className="text-[#FF6A39] hover:underline font-medium">
                    Creator Terms
                  </Link>
                  .
                </span>
              </label>

              <button
                type="submit"
                disabled={isLoading || handleStatus.checking}
                className="w-full py-3 px-4 mt-2 rounded-xl bg-gradient-to-r from-[#FF6A39] to-rose-600 hover:from-[#ff7e54] hover:to-rose-500 text-white font-bold text-sm shadow-lg shadow-[#FF6A39]/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-60"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Create Creator Account</span>
                  </>
                )}
              </button>
            </form>

            {/* Switch to Sign In */}
            <div className="mt-6 text-center text-xs text-gray-400">
              Already have an account?{' '}
              <Link
                to="/login"
                state={{ from: location.state?.from }}
                className="font-bold text-[#FF6A39] hover:underline"
              >
                Sign in
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

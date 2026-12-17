import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Cookie, X, SlidersHorizontal } from 'lucide-react';
import { useSafetyStore } from '../stores/useSafetyStore';

export const CookieConsentBanner: React.FC = () => {
  const cookiePrefs = useSafetyStore((s) => s.cookiePrefs);
  const cookieSettingsOpen = useSafetyStore((s) => s.cookieSettingsOpen);
  const closeCookieSettings = useSafetyStore((s) => s.closeCookieSettings);
  const acceptAllCookies = useSafetyStore((s) => s.acceptAllCookies);
  const acceptEssentialCookiesOnly = useSafetyStore((s) => s.acceptEssentialCookiesOnly);
  const saveCookiePreferences = useSafetyStore((s) => s.saveCookiePreferences);

  const [analytics, setAnalytics] = useState(cookiePrefs.analytics);
  const [personalization, setPersonalization] = useState(cookiePrefs.personalization);

  useEffect(() => {
    setAnalytics(cookiePrefs.analytics);
    setPersonalization(cookiePrefs.personalization);
  }, [cookiePrefs.analytics, cookiePrefs.personalization, cookieSettingsOpen]);

  const showBanner = !cookiePrefs.consentedAt;

  if (!showBanner && !cookieSettingsOpen) {
    return null;
  }

  return (
    <>
      {showBanner && !cookieSettingsOpen && (
        <div
          className="fixed bottom-3 left-3 right-3 z-[95] mx-auto max-w-4xl rounded-xl border border-[#2D2D33] bg-[#141417]/95 px-4 py-3 text-[#F5F5F7] shadow-2xl backdrop-blur-md"
          role="region"
          aria-label="Cookie consent notice"
        >
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-xs text-[#D4D4D8] leading-relaxed">
              <Cookie size={16} className="mt-0.5 shrink-0 text-[#FF6A39]" />
              <p>
                Rauth uses strictly necessary cookies for authentication, security, and payments, plus optional preferences cookies. See our{' '}
                <Link to="/info/cookies" className="font-semibold text-[#FF6A39] hover:underline">
                  Cookie Notice
                </Link>{' '}
                and{' '}
                <Link to="/info/privacy" className="font-semibold text-[#FF6A39] hover:underline">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => useSafetyStore.getState().openCookieSettings()}
                className="inline-flex items-center gap-1 rounded-lg border border-[#34343B] bg-[#1E1E23] px-3 py-1.5 text-xs font-medium text-[#E4E4E7] hover:bg-[#27272E]"
              >
                <SlidersHorizontal size={13} /> Preferences
              </button>
              <button
                type="button"
                onClick={acceptEssentialCookiesOnly}
                className="rounded-lg border border-[#34343B] px-3 py-1.5 text-xs font-medium text-[#E4E4E7] hover:bg-[#222228]"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={acceptAllCookies}
                className="rounded-lg bg-[#FF6A39] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#ff5822]"
              >
                Accept All
              </button>
            </div>
          </div>
        </div>
      )}

      {cookieSettingsOpen && (
        <div
          className="fixed inset-0 z-[125] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-settings-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#2B2B30] bg-[#141416] p-5 text-[#F5F5F7] shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#25252A] pb-3">
              <div className="flex items-center gap-2">
                <Cookie size={18} className="text-[#FF6A39]" />
                <h3 id="cookie-settings-title" className="text-base font-semibold">
                  Cookie Preferences
                </h3>
              </div>
              <button
                type="button"
                onClick={closeCookieSettings}
                className="rounded-lg p-1 text-[#A1A1AA] hover:bg-[#242429] hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-start justify-between gap-3 rounded-xl border border-[#26262C] bg-[#1A1A1E] p-3">
                <div>
                  <p className="font-semibold text-white">Strictly Necessary Cookies</p>
                  <p className="mt-0.5 text-[#A1A1AA]">
                    Required for sign-in sessions, CSRF protection, age-gate settings, and payment checkout.
                  </p>
                </div>
                <span className="shrink-0 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                  Always Active
                </span>
              </div>

              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#26262C] bg-[#1A1A1E] p-3">
                <div>
                  <p className="font-semibold text-white">Analytics & Diagnostics</p>
                  <p className="mt-0.5 text-[#A1A1AA]">
                    Helps measure video playback quality and stream buffering errors.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#FF6A39]"
                />
              </label>

              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#26262C] bg-[#1A1A1E] p-3">
                <div>
                  <p className="font-semibold text-white">Feed Personalization</p>
                  <p className="mt-0.5 text-[#A1A1AA]">
                    Remembers category filters, playback speed, and theme preferences.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={personalization}
                  onChange={(e) => setPersonalization(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#FF6A39]"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#25252A]">
              <button
                type="button"
                onClick={acceptEssentialCookiesOnly}
                className="rounded-xl border border-[#323239] px-3.5 py-2 text-xs font-medium text-[#E4E4E7] hover:bg-[#232328]"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={() => saveCookiePreferences({ analytics, personalization })}
                className="rounded-xl bg-[#FF6A39] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff5822]"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

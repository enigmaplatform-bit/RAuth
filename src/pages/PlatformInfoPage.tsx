import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Flag,
  CheckCircle2,
  Send,
  ArrowLeft,
  FlaskConical,
  ShieldCheck,
  Tv,
  Cookie,
  Scale,
  FileText,
  AlertTriangle,
  Loader2,
  Download
} from 'lucide-react';
import { ThemeConfig, ReportReason, ReportTargetType } from '../types';
import {
  PLATFORM_INFO_TOPICS,
  SIDEBAR_FOOTER_GROUP_1,
  SIDEBAR_FOOTER_GROUP_2,
  SIDEBAR_MORE_FROM_RAUTH,
  LEGAL_FOOTER_LINKS
} from '../data/platformInfo';
import { supabase, isSupabaseConfigured, isDemoModeEnabled } from '../lib/supabase';
import { useAuthStore } from '../stores/useAuthStore';
import { useSafetyStore } from '../stores/useSafetyStore';

interface PlatformInfoPageProps {
  config: ThemeConfig;
}

interface ReportRecord {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  details: string;
  createdAt: string;
  status: string;
  resolutionNote?: string | null;
}

const REPORTS_STORAGE_KEY = 'rauth_report_history';
const LABS_STORAGE_KEY = 'rauth_labs_experiments';

const LABS_FEATURES = [
  {
    id: 'multiview-grid',
    title: '4-Way Multi-View Stream & Sports Grid',
    description: 'Watch up to four concurrent streams in one synchronized canvas.'
  },
  {
    id: 'ai-chapter-highlights',
    title: 'Automatic Chapter & Concept Cards',
    description: 'Surface timestamped chapters and reference cards automatically during long-form videos.'
  },
  {
    id: 'low-latency-pk',
    title: 'Sub-250ms Live Battle Meter',
    description: 'Low-latency scoreboard sync for instant gift-combo momentum updates.'
  },
  {
    id: 'editorial-offline',
    title: 'Offline Article Reading Queue',
    description: 'Cache saved Rauth Articles locally for uninterrupted distraction-free reading.'
  }
];

const REASON_OPTIONS: Array<{ value: ReportReason; label: string }> = [
  { value: 'spam', label: 'Spam or misleading links' },
  { value: 'harassment', label: 'Harassment or bullying' },
  { value: 'hate', label: 'Hate speech or discrimination' },
  { value: 'sexual_content', label: 'Unmarked sexual / adult content' },
  { value: 'violence', label: 'Violence or graphic harm' },
  { value: 'copyright', label: 'Copyright infringement' },
  { value: 'self_harm', label: 'Suicide or self-harm' },
  { value: 'other', label: 'Other policy violation' }
];

const TARGET_TYPE_OPTIONS: Array<{ value: ReportTargetType; label: string }> = [
  { value: 'video', label: 'Video' },
  { value: 'short', label: 'Klip (Short)' },
  { value: 'post', label: 'Explore Post' },
  { value: 'broadcast', label: 'Live Stream' },
  { value: 'comment', label: 'Comment' },
  { value: 'profile', label: 'User / Channel Profile' }
];

export const PlatformInfoPage: React.FC<PlatformInfoPageProps> = ({ config }) => {
  const { topic } = useParams<{ topic?: string }>();
  const navigate = useNavigate();
  const isDark = config.themeMode === 'dark';
  const { isAuthenticated, user } = useAuthStore();
  const submitSafetyReport = useSafetyStore((s) => s.submitReport);
  const openCookieSettings = useSafetyStore((s) => s.openCookieSettings);

  const normalizedSlug = topic === 'dmca' ? 'copyright' : topic;
  const activeSlug =
    normalizedSlug && PLATFORM_INFO_TOPICS[normalizedSlug] ? normalizedSlug : 'about';
  const info = PLATFORM_INFO_TOPICS[activeSlug];

  // Report History state
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [reportTargetType, setReportTargetType] = useState<ReportTargetType>('video');
  const [reportTarget, setReportTarget] = useState('');
  const [reportReason, setReportReason] = useState<ReportReason>('harassment');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportSubmittedMsg, setReportSubmittedMsg] = useState<string | null>(null);

  // Contact / Support Ticket state
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactCategory, setContactCategory] = useState('general');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSuccessId, setContactSuccessId] = useState<string | null>(null);

  // DMCA Takedown state
  const [dmcaName, setDmcaName] = useState('');
  const [dmcaCompany, setDmcaCompany] = useState('');
  const [dmcaEmail, setDmcaEmail] = useState(user?.email || '');
  const [dmcaAddress, setDmcaAddress] = useState('');
  const [dmcaTargetType, setDmcaTargetType] = useState<'video' | 'short' | 'post' | 'broadcast' | 'profile' | 'other'>('video');
  const [dmcaTargetId, setDmcaTargetId] = useState('');
  const [dmcaTargetUrl, setDmcaTargetUrl] = useState('');
  const [dmcaOriginalUrl, setDmcaOriginalUrl] = useState('');
  const [dmcaDescription, setDmcaDescription] = useState('');
  const [dmcaGoodFaith, setDmcaGoodFaith] = useState(false);
  const [dmcaAccuracy, setDmcaAccuracy] = useState(false);
  const [dmcaSignature, setDmcaSignature] = useState('');
  const [dmcaSubmitting, setDmcaSubmitting] = useState(false);
  const [dmcaError, setDmcaError] = useState<string | null>(null);
  const [dmcaSuccessId, setDmcaSuccessId] = useState<string | null>(null);

  // DMCA Counter-Notice state
  const [counterNoticeId, setCounterNoticeId] = useState('');
  const [counterClaimantName, setCounterClaimantName] = useState('');
  const [counterText, setCounterText] = useState('');
  const [counterSubmitting, setCounterSubmitting] = useState(false);
  const [counterError, setCounterError] = useState<string | null>(null);
  const [counterSuccess, setCounterSuccess] = useState(false);

  // Test New Features state
  const [enabledExperiments, setEnabledExperiments] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(LABS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : { 'multiview-grid': true };
    } catch {
      return { 'multiview-grid': true };
    }
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeSlug]);

  useEffect(() => {
    if (user?.email) {
      setContactEmail((prev) => prev || user.email || '');
      setDmcaEmail((prev) => prev || user.email || '');
    }
  }, [user?.email]);

  useEffect(() => {
    localStorage.setItem(LABS_STORAGE_KEY, JSON.stringify(enabledExperiments));
  }, [enabledExperiments]);

  // Load real report history from server (or local demo store if configured for demo)
  const loadMyReports = async () => {
    if (isDemoModeEnabled && !isSupabaseConfigured) {
      try {
        const raw = localStorage.getItem(REPORTS_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        setReports(Array.isArray(parsed) ? parsed : []);
      } catch {
        setReports([]);
      }
      return;
    }

    if (!isSupabaseConfigured || !isAuthenticated) {
      setReports([]);
      return;
    }

    setReportsLoading(true);
    setReportsError(null);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        setReports([]);
        return;
      }
      const resp = await fetch('/api/reports/my', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await resp.json();
      if (!resp.ok) {
        throw new Error(json?.error || 'Could not load report history.');
      }
      const mapped: ReportRecord[] = (json.reports || []).map((r: any) => ({
        id: r.id,
        targetType: r.target_type,
        targetId: r.target_id,
        reason: r.reason,
        details: r.details || '',
        createdAt: r.created_at,
        status: r.status,
        resolutionNote: r.resolution_note || null
      }));
      setReports(mapped);
    } catch (err: any) {
      setReportsError(err?.message || 'Unable to load reports.');
    } finally {
      setReportsLoading(false);
    }
  };

  useEffect(() => {
    if (activeSlug === 'report-history') {
      void loadMyReports();
    }
  }, [activeSlug, isAuthenticated]);

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget.trim()) return;
    setReportsError(null);
    setReportSubmittedMsg(null);
    setReportSubmitting(true);

    try {
      const res = await submitSafetyReport({
        targetType: reportTargetType,
        targetId: reportTarget.trim(),
        reason: reportReason,
        details: reportDetails.trim()
      });
      setReportTarget('');
      setReportDetails('');
      setReportSubmittedMsg(`Report ${res.id} submitted for Trust & Safety review.`);
      await loadMyReports();
    } catch (err: any) {
      setReportsError(err?.message || 'Unable to submit report.');
    } finally {
      setReportSubmitting(false);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setContactSuccessId(null);
    if (!contactEmail.trim() || !contactSubject.trim() || !contactMsg.trim()) {
      setContactError('Please complete your email, subject, and message.');
      return;
    }

    setContactSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (isSupabaseConfigured) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.access_token) {
          headers.Authorization = `Bearer ${data.session.access_token}`;
        }
      }

      const resp = await fetch('/api/support', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          email: contactEmail.trim(),
          category: contactCategory,
          subject: contactSubject.trim(),
          message: contactMsg.trim()
        })
      });
      const json = await resp.json();
      if (!resp.ok) {
        throw new Error(json?.error || 'Could not submit support ticket.');
      }

      setContactSuccessId(json.ticket?.id || 'OPEN');
      setContactSubject('');
      setContactMsg('');
    } catch (err: any) {
      setContactError(err?.message || 'Failed to send support request.');
    } finally {
      setContactSubmitting(false);
    }
  };

  const handleDmcaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDmcaError(null);
    setDmcaSuccessId(null);

    if (!dmcaGoodFaith || !dmcaAccuracy) {
      setDmcaError('You must confirm both statutory statements under 17 U.S.C. § 512(c)(3).');
      return;
    }

    setDmcaSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (isSupabaseConfigured) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.access_token) {
          headers.Authorization = `Bearer ${data.session.access_token}`;
        }
      }

      const resp = await fetch('/api/dmca', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          claimantName: dmcaName.trim(),
          claimantCompany: dmcaCompany.trim(),
          claimantEmail: dmcaEmail.trim(),
          claimantAddress: dmcaAddress.trim(),
          targetType: dmcaTargetType,
          targetId: dmcaTargetId.trim(),
          targetUrl: dmcaTargetUrl.trim(),
          originalWorkUrl: dmcaOriginalUrl.trim(),
          copyrightedWorkDescription: dmcaDescription.trim(),
          goodFaithBelief: dmcaGoodFaith,
          accuracyStatement: dmcaAccuracy,
          signature: dmcaSignature.trim()
        })
      });
      const json = await resp.json();
      if (!resp.ok) {
        throw new Error(json?.error || 'Failed to file DMCA notice.');
      }

      setDmcaSuccessId(json.notice?.id || 'FILED');
      setDmcaTargetId('');
      setDmcaTargetUrl('');
      setDmcaOriginalUrl('');
      setDmcaDescription('');
      setDmcaGoodFaith(false);
      setDmcaAccuracy(false);
      setDmcaSignature('');
    } catch (err: any) {
      setDmcaError(err?.message || 'Failed to submit DMCA takedown notice.');
    } finally {
      setDmcaSubmitting(false);
    }
  };

  const handleCounterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCounterError(null);
    setCounterSuccess(false);

    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/info/copyright' } });
      return;
    }

    setCounterSubmitting(true);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        throw new Error('Sign in as the uploader of the removed content to file a counter-notice.');
      }

      const resp = await fetch(`/api/dmca/${encodeURIComponent(counterNoticeId.trim())}/counter`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          counterClaimantName: counterClaimantName.trim(),
          counterNoticeText: counterText.trim()
        })
      });
      const json = await resp.json();
      if (!resp.ok) {
        throw new Error(json?.error || 'Could not submit DMCA counter-notice.');
      }

      setCounterSuccess(true);
      setCounterNoticeId('');
      setCounterClaimantName('');
      setCounterText('');
    } catch (err: any) {
      setCounterError(err?.message || 'Counter-notice submission failed.');
    } finally {
      setCounterSubmitting(false);
    }
  };

  const toggleExperiment = (id: string) => {
    setEnabledExperiments((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allNavItems = [
    { label: 'Report history', slug: 'report-history', group: 'Utility' },
    ...SIDEBAR_FOOTER_GROUP_2.map((i) => ({ ...i, group: 'Policies & Legal' })),
    ...SIDEBAR_FOOTER_GROUP_1.map((i) => ({ ...i, group: 'Company & Support' })),
    ...SIDEBAR_MORE_FROM_RAUTH.filter((i) => i.slug !== 'test-new-features').map((i) => ({
      ...i,
      group: 'More from Rauth'
    })),
    { label: 'How Rauth works', slug: 'how-rauth-works', group: 'Policies & Features' },
    { label: 'Test new features', slug: 'test-new-features', group: 'Policies & Features' }
  ];

  const inputClass = `w-full px-3.5 py-2.5 rounded-xl border outline-none text-xs ${
    isDark
      ? 'bg-[#0f0f0f] border-[#2e2e2e] focus:border-[#FF6A39] text-white placeholder:text-gray-500'
      : 'bg-gray-50 border-gray-300 focus:border-[#FF6A39] text-gray-900'
  }`;

  const cardClass = `rounded-2xl border p-6 sm:p-8 space-y-4 ${
    isDark ? 'bg-[#141414] border-[#262626]' : 'bg-white border-gray-200'
  }`;

  return (
    <div
      className={`min-h-screen pb-24 transition-colors ${
        isDark ? 'bg-[#0f0f0f] text-white' : 'bg-[#f9f9f9] text-gray-900'
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        <button
          type="button"
          onClick={() => navigate('/')}
          className={`inline-flex items-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
            isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-black'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Topic Directory */}
          <aside
            className={`lg:col-span-3 rounded-2xl border p-4 space-y-4 ${
              isDark ? 'bg-[#141414] border-[#262626]' : 'bg-white border-gray-200'
            }`}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 px-2">
              Legal, Safety &amp; Info
            </p>
            <nav className="space-y-1">
              {allNavItems.map((item) => {
                const active = activeSlug === item.slug;
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => navigate(`/info/${item.slug}`)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FF6A39] text-white'
                        : isDark
                        ? 'text-gray-300 hover:bg-[#222] hover:text-white'
                        : 'text-gray-700 hover:bg-gray-100 hover:text-black'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Information Content */}
          <main className="lg:col-span-9 space-y-6">
            {/* Header Card */}
            <div className={cardClass}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-400">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#FF6A39] uppercase tracking-wider">
                    {info.group}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Updated {info.lastUpdated}</span>
                </div>
                {info.isLegalTemplate && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                    <Scale className="w-3 h-3" />
                    Legal Template — Counsel Review Required
                  </span>
                )}
              </div>

              <div className="flex items-start gap-3">
                {activeSlug === 'report-history' && (
                  <Flag className="w-7 h-7 text-[#FF6A39] shrink-0 mt-1" />
                )}
                {activeSlug === 'test-new-features' && (
                  <FlaskConical className="w-7 h-7 text-[#FF6A39] shrink-0 mt-1" />
                )}
                {activeSlug === 'nfl-sunday-ticket' && (
                  <Tv className="w-7 h-7 text-[#FF6A39] shrink-0 mt-1" />
                )}
                {(activeSlug === 'policy-and-safety' || activeSlug === 'community-guidelines') && (
                  <ShieldCheck className="w-7 h-7 text-[#FF6A39] shrink-0 mt-1" />
                )}
                {activeSlug === 'cookies' && (
                  <Cookie className="w-7 h-7 text-[#FF6A39] shrink-0 mt-1" />
                )}
                {(activeSlug === 'terms' ||
                  activeSlug === 'privacy' ||
                  activeSlug === 'refunds' ||
                  activeSlug === 'creator-monetization-terms' ||
                  activeSlug === 'copyright') && (
                  <FileText className="w-7 h-7 text-[#FF6A39] shrink-0 mt-1" />
                )}

                <div className="space-y-2">
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{info.title}</h1>
                  <p
                    className={`text-sm sm:text-base leading-relaxed ${
                      isDark ? 'text-gray-300' : 'text-gray-600'
                    }`}
                  >
                    {info.subtitle}
                  </p>
                </div>
              </div>

              {/* Key Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {info.highlights.map((item) => (
                  <div
                    key={item.label}
                    className={`p-3.5 rounded-xl border ${
                      isDark ? 'bg-[#1a1a1a] border-[#2c2c2c]' : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <p className="text-[11px] uppercase tracking-wider text-gray-400">
                      {item.label}
                    </p>
                    <p className="text-sm font-bold mt-0.5">{item.value}</p>
                  </div>
                ))}
              </div>

              {/* Quick Contextual Actions */}
              {activeSlug === 'cookies' && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={openCookieSettings}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6A39] hover:bg-[#ff7d54] text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Cookie className="w-4 h-4" />
                    <span>Open Cookie Preferences</span>
                  </button>
                </div>
              )}

              {activeSlug === 'privacy' && (
                <div className="pt-2 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigate('/settings')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6A39] hover:bg-[#ff7d54] text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export My Data or Delete Account</span>
                  </button>
                  <button
                    type="button"
                    onClick={openCookieSettings}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                      isDark
                        ? 'border-[#333] bg-[#1d1d21] text-gray-200 hover:bg-[#26262b]'
                        : 'border-gray-300 bg-gray-100 text-gray-800 hover:bg-gray-200'
                    }`}
                  >
                    <Cookie className="w-4 h-4" />
                    <span>Manage Cookie Consent</span>
                  </button>
                </div>
              )}
            </div>

            {/* Informational Sections */}
            {info.sections.map((section) => (
              <section key={section.heading} className={cardClass}>
                <h2 className="text-lg font-bold">{section.heading}</h2>
                <div className="space-y-3 text-sm leading-relaxed">
                  {section.body.map((paragraph, idx) => (
                    <p key={idx} className={isDark ? 'text-gray-300' : 'text-gray-700'}>
                      {paragraph}
                    </p>
                  ))}
                </div>
                {section.bullets && (
                  <ul className="space-y-2 pt-2 text-sm">
                    {section.bullets.map((bullet, idx) => (
                      <li
                        key={idx}
                        className={`flex items-start gap-2.5 ${
                          isDark ? 'text-gray-300' : 'text-gray-700'
                        }`}
                      >
                        <span className="text-[#FF6A39] font-bold">•</span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}

            {/* INTERACTIVE PANEL 1: REAL REPORT HISTORY */}
            {activeSlug === 'report-history' && (
              <div className="space-y-6">
                <section className={cardClass}>
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold">Your Submitted Reports</h2>
                    <span className="text-xs text-gray-400 font-mono tabular-nums">
                      {reports.length} records
                    </span>
                  </div>

                  {!isAuthenticated && isSupabaseConfigured ? (
                    <div className="rounded-xl border border-[#2a2a2f] bg-[#1a1a1d] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <span className="text-gray-300">
                        Sign in to view your submitted safety reports and moderation status updates.
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate('/login', { state: { from: '/info/report-history' } })}
                        className="px-4 py-2 rounded-lg bg-[#FF6A39] text-white font-semibold cursor-pointer"
                      >
                        Sign In
                      </button>
                    </div>
                  ) : reportsLoading ? (
                    <div className="py-8 flex items-center justify-center gap-2 text-xs text-gray-400">
                      <Loader2 className="w-4 h-4 animate-spin text-[#FF6A39]" />
                      <span>Loading your safety report log...</span>
                    </div>
                  ) : reports.length === 0 ? (
                    <p className="text-xs text-gray-400 py-4">
                      You have not submitted any safety reports yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr
                            className={`border-b ${
                              isDark ? 'border-[#2a2a2a] text-gray-400' : 'border-gray-200 text-gray-500'
                            }`}
                          >
                            <th className="py-2.5 pr-4">Report ID</th>
                            <th className="py-2.5 pr-4">Type · Target</th>
                            <th className="py-2.5 pr-4">Reason</th>
                            <th className="py-2.5 pr-4">Submitted</th>
                            <th className="py-2.5">Status</th>
                          </tr>
                        </thead>
                        <tbody
                          className={`divide-y ${
                            isDark ? 'divide-[#242424]' : 'divide-gray-200'
                          }`}
                        >
                          {reports.map((rep) => (
                            <tr key={rep.id}>
                              <td className="py-3 pr-4 font-mono font-semibold text-[#FF6A39] tabular-nums">
                                {rep.id.slice(0, 8)}
                              </td>
                              <td className="py-3 pr-4 font-medium">
                                <span className="uppercase text-[10px] text-gray-400 mr-1.5">
                                  {rep.targetType}
                                </span>
                                <span className="font-mono text-[11px]">{rep.targetId}</span>
                                {rep.resolutionNote && (
                                  <p className="text-[11px] text-gray-400 mt-0.5">
                                    Note: {rep.resolutionNote}
                                  </p>
                                )}
                              </td>
                              <td className="py-3 pr-4 text-gray-300 capitalize">
                                {rep.reason.replace('_', ' ')}
                              </td>
                              <td className="py-3 pr-4 text-gray-400 font-mono tabular-nums">
                                {new Date(rep.createdAt).toLocaleDateString()}
                              </td>
                              <td className="py-3 font-semibold capitalize">
                                <span
                                  className={
                                    rep.status.startsWith('resolved')
                                      ? 'text-emerald-400'
                                      : rep.status === 'dismissed'
                                      ? 'text-gray-400'
                                      : 'text-amber-400'
                                  }
                                >
                                  {rep.status.replace('_', ' ')}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className={cardClass}>
                  <h2 className="text-lg font-bold">Submit a Content or Safety Report</h2>
                  <form onSubmit={handleReportSubmit} className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block font-semibold text-gray-400 mb-1.5">
                          Target Type
                        </label>
                        <select
                          value={reportTargetType}
                          onChange={(e) => setReportTargetType(e.target.value as ReportTargetType)}
                          className={inputClass}
                        >
                          {TARGET_TYPE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-gray-400 mb-1.5">
                          Content ID, URL, or Handle *
                        </label>
                        <input
                          type="text"
                          required
                          value={reportTarget}
                          onChange={(e) => setReportTarget(e.target.value)}
                          placeholder="UUID, URL, or @handle"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-gray-400 mb-1.5">
                          Reason
                        </label>
                        <select
                          value={reportReason}
                          onChange={(e) => setReportReason(e.target.value as ReportReason)}
                          className={inputClass}
                        >
                          {REASON_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-400 mb-1.5">
                        Additional Context &amp; Timestamps
                      </label>
                      <textarea
                        rows={3}
                        value={reportDetails}
                        onChange={(e) => setReportDetails(e.target.value)}
                        placeholder="Describe what happened and include timestamps if applicable..."
                        className={`${inputClass} resize-none`}
                      />
                    </div>

                    {reportsError && (
                      <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-red-300 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{reportsError}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      {reportSubmittedMsg ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{reportSubmittedMsg}</span>
                        </span>
                      ) : (
                        <span className="text-gray-400">
                          Reports are confidential and reviewed by our moderation team.
                        </span>
                      )}

                      <button
                        type="submit"
                        disabled={reportSubmitting}
                        className="px-5 py-2.5 rounded-xl bg-[#FF6A39] hover:bg-[#ff7d54] text-white font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-60 inline-flex items-center gap-2"
                      >
                        {reportSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>Submit Report</span>
                      </button>
                    </div>
                  </form>
                </section>
              </div>
            )}

            {/* INTERACTIVE PANEL 2: REAL CONTACT & SUPPORT TICKETS */}
            {activeSlug === 'contact-us' && (
              <section className={cardClass}>
                <h2 className="text-lg font-bold">Submit a Support Ticket</h2>
                <form onSubmit={handleContactSubmit} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold text-gray-400 mb-1.5">Email *</label>
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="you@example.com"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-400 mb-1.5">Department</label>
                      <select
                        value={contactCategory}
                        onChange={(e) => setContactCategory(e.target.value)}
                        className={inputClass}
                      >
                        <option value="general">Creator &amp; Technical Support</option>
                        <option value="monetization">Monetization, Billing &amp; Payouts</option>
                        <option value="safety_appeal">Trust, Safety &amp; Policy Appeal</option>
                        <option value="privacy">Privacy &amp; Data Requests</option>
                        <option value="press_brands">Press &amp; Brand Partnerships</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-400 mb-1.5">Subject *</label>
                    <input
                      type="text"
                      required
                      maxLength={180}
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      placeholder="Brief summary of your inquiry"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-400 mb-1.5">Message *</label>
                    <textarea
                      rows={4}
                      required
                      maxLength={4000}
                      value={contactMsg}
                      onChange={(e) => setContactMsg(e.target.value)}
                      placeholder="Include relevant links, transaction IDs, or channel handles..."
                      className={`${inputClass} resize-none`}
                    />
                  </div>

                  {contactError && (
                    <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-red-300">
                      {contactError}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    {contactSuccessId ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          Ticket created (ID: <span className="font-mono">{contactSuccessId.slice(0, 8)}</span>). Our team will reply shortly.
                        </span>
                      </span>
                    ) : (
                      <span className="text-gray-400">
                        Tickets are logged directly for our support and moderation desk.
                      </span>
                    )}

                    <button
                      type="submit"
                      disabled={contactSubmitting}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF6A39] hover:bg-[#ff7d54] text-white font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-60"
                    >
                      {contactSubmitting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>Send Message</span>
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* INTERACTIVE PANEL 3: DMCA TAKEDOWN & COUNTER-NOTICE */}
            {activeSlug === 'copyright' && (
              <div className="space-y-6">
                <section className={cardClass}>
                  <h2 className="text-lg font-bold">
                    DMCA Copyright Takedown Notice (17 U.S.C. § 512(c)(3))
                  </h2>
                  <p className="text-xs text-gray-400">
                    Complete all fields below to notify Rauth&apos;s Designated Copyright Agent of alleged infringement.
                  </p>

                  <form onSubmit={handleDmcaSubmit} className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-semibold text-gray-400 mb-1.5">
                          Full Legal Name (Owner or Authorized Agent) *
                        </label>
                        <input
                          type="text"
                          required
                          value={dmcaName}
                          onChange={(e) => setDmcaName(e.target.value)}
                          placeholder="Jane Doe"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-400 mb-1.5">
                          Company / Rights Organization (optional)
                        </label>
                        <input
                          type="text"
                          value={dmcaCompany}
                          onChange={(e) => setDmcaCompany(e.target.value)}
                          placeholder="Studio or Label Name"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-400 mb-1.5">
                          Contact Email *
                        </label>
                        <input
                          type="email"
                          required
                          value={dmcaEmail}
                          onChange={(e) => setDmcaEmail(e.target.value)}
                          placeholder="legal@example.com"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-400 mb-1.5">
                          Mailing Address &amp; Phone *
                        </label>
                        <input
                          type="text"
                          required
                          value={dmcaAddress}
                          onChange={(e) => setDmcaAddress(e.target.value)}
                          placeholder="123 Main St, City, State, Country"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block font-semibold text-gray-400 mb-1.5">
                          Target Content Type
                        </label>
                        <select
                          value={dmcaTargetType}
                          onChange={(e) => setDmcaTargetType(e.target.value as any)}
                          className={inputClass}
                        >
                          <option value="video">Video</option>
                          <option value="short">Klip (Short)</option>
                          <option value="post">Explore Post</option>
                          <option value="broadcast">Live Broadcast</option>
                          <option value="profile">Profile / Channel</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-400 mb-1.5">
                          Content UUID (if known)
                        </label>
                        <input
                          type="text"
                          value={dmcaTargetId}
                          onChange={(e) => setDmcaTargetId(e.target.value)}
                          placeholder="Optional UUID from URL"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-400 mb-1.5">
                          Infringing Rauth URL *
                        </label>
                        <input
                          type="url"
                          required
                          value={dmcaTargetUrl}
                          onChange={(e) => setDmcaTargetUrl(e.target.value)}
                          placeholder="https://rauth.tv/watch/..."
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-400 mb-1.5">
                        Authorized Original Work URL (optional)
                      </label>
                      <input
                        type="url"
                        value={dmcaOriginalUrl}
                        onChange={(e) => setDmcaOriginalUrl(e.target.value)}
                        placeholder="https://example.com/original-work"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-400 mb-1.5">
                        Description of Copyrighted Work Claimed to Have Been Infringed *
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={dmcaDescription}
                        onChange={(e) => setDmcaDescription(e.target.value)}
                        placeholder="Describe the original copyrighted audio, video, or image and specify the timestamps or segment..."
                        className={`${inputClass} resize-none`}
                      />
                    </div>

                    <div className="space-y-2.5 rounded-xl border border-[#2a2a2f] bg-[#1a1a1d] p-4 text-gray-300">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={dmcaGoodFaith}
                          onChange={(e) => setDmcaGoodFaith(e.target.checked)}
                          className="mt-0.5 accent-[#FF6A39]"
                          required
                        />
                        <span>
                          I have a good-faith belief that use of the material in the manner complained of is not authorized by the copyright owner, its agent, or the law.
                        </span>
                      </label>
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={dmcaAccuracy}
                          onChange={(e) => setDmcaAccuracy(e.target.checked)}
                          className="mt-0.5 accent-[#FF6A39]"
                          required
                        />
                        <span>
                          The information in this notification is accurate, and under penalty of perjury, I am the owner or am authorized to act on behalf of the owner of an exclusive right that is allegedly infringed.
                        </span>
                      </label>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-400 mb-1.5">
                        Electronic Signature (Type Your Full Legal Name) *
                      </label>
                      <input
                        type="text"
                        required
                        value={dmcaSignature}
                        onChange={(e) => setDmcaSignature(e.target.value)}
                        placeholder="/s/ Jane Doe"
                        className={inputClass}
                      />
                    </div>

                    {dmcaError && (
                      <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-red-300">
                        {dmcaError}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      {dmcaSuccessId ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            DMCA Notice filed (Ref: <span className="font-mono">{dmcaSuccessId.slice(0, 8)}</span>).
                          </span>
                        </span>
                      ) : (
                        <span className="text-gray-400">
                          Reviewed promptly by Rauth Copyright Compliance.
                        </span>
                      )}

                      <button
                        type="submit"
                        disabled={dmcaSubmitting}
                        className="px-5 py-2.5 rounded-xl bg-[#FF6A39] hover:bg-[#ff7d54] text-white font-bold cursor-pointer disabled:opacity-60 inline-flex items-center gap-2"
                      >
                        {dmcaSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>Submit DMCA Takedown Notice</span>
                      </button>
                    </div>
                  </form>
                </section>

                <section className={cardClass}>
                  <h2 className="text-lg font-bold">
                    Creator Counter-Notification (17 U.S.C. § 512(g)(3))
                  </h2>
                  <p className="text-xs text-gray-400">
                    If your uploaded content was taken down due to mistake or misidentification, sign in with the uploader account and submit a counter-notice below.
                  </p>

                  <form onSubmit={handleCounterSubmit} className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-semibold text-gray-400 mb-1.5">
                          DMCA Notice UUID *
                        </label>
                        <input
                          type="text"
                          required
                          value={counterNoticeId}
                          onChange={(e) => setCounterNoticeId(e.target.value)}
                          placeholder="Notice UUID from takedown notification"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-400 mb-1.5">
                          Your Full Legal Signature Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={counterClaimantName}
                          onChange={(e) => setCounterClaimantName(e.target.value)}
                          placeholder="/s/ Alex Rivera"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-400 mb-1.5">
                        Counter-Notice Statement Under Penalty of Perjury *
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={counterText}
                        onChange={(e) => setCounterText(e.target.value)}
                        placeholder="State under penalty of perjury why the removal was a mistake or misidentification, and include consent to federal district court jurisdiction..."
                        className={`${inputClass} resize-none`}
                      />
                    </div>

                    {counterError && (
                      <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-red-300">
                        {counterError}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      {counterSuccess ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Counter-notice recorded and queued for compliance review.</span>
                        </span>
                      ) : (
                        <span className="text-gray-400">
                          Must be submitted by the original content uploader.
                        </span>
                      )}

                      <button
                        type="submit"
                        disabled={counterSubmitting}
                        className="px-5 py-2.5 rounded-xl border border-[#3a3a40] bg-[#1e1e23] hover:bg-[#2a2a31] text-white font-bold cursor-pointer disabled:opacity-60 inline-flex items-center gap-2"
                      >
                        {counterSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>Submit Counter-Notice</span>
                      </button>
                    </div>
                  </form>
                </section>
              </div>
            )}

            {/* INTERACTIVE PANEL 4: TEST NEW FEATURES */}
            {activeSlug === 'test-new-features' && (
              <section className={cardClass}>
                <h2 className="text-lg font-bold">Rauth Labs Experiments</h2>
                <div className="divide-y divide-[#262626]/60">
                  {LABS_FEATURES.map((exp) => {
                    const enabled = Boolean(enabledExperiments[exp.id]);
                    return (
                      <div
                        key={exp.id}
                        className="py-4 flex items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <h3 className="text-sm font-bold">{exp.title}</h3>
                          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            {exp.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleExperiment(exp.id)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                            enabled
                              ? 'bg-[#FF6A39] text-white'
                              : isDark
                              ? 'bg-[#222] text-gray-300 hover:bg-[#2d2d2d]'
                              : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                          }`}
                        >
                          {enabled ? 'Enabled' : 'Try it out'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Legal & Compliance Footer Links */}
            <footer
              className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-3 text-xs ${
                isDark ? 'bg-[#141414] border-[#262626] text-gray-400' : 'bg-white border-gray-200 text-gray-600'
              }`}
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                {LEGAL_FOOTER_LINKS.map((item) => (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => navigate(`/info/${item.slug}`)}
                    className={`hover:underline cursor-pointer ${
                      activeSlug === item.slug ? 'text-[#FF6A39] font-semibold' : ''
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={openCookieSettings}
                  className="hover:underline cursor-pointer text-[#FF6A39] font-medium"
                >
                  Cookie Settings
                </button>
              </div>
              <span className="text-[11px] text-gray-500">© 2026 Rauth</span>
            </footer>
          </main>
        </div>
      </div>
    </div>
  );
};

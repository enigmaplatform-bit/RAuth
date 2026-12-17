import React, { useState } from 'react';
import {
  X,
  ArrowLeft,
  User,
  Lock,
  Bell,
  Store,
  Megaphone,
  Hourglass,
  Video,
  Heart,
  Eye,
  ChevronRight,
  ChevronDown,
  KeyRound,
  Fingerprint,
  Download,
  ExternalLink,
  Check,
  Sliders,
  Palette,
  Moon,
  Sun,
  ShieldAlert,
  Info,
  Trash2,
  Clock,
  Sparkles,
  Ban,
  VolumeX,
  Cookie,
  Loader2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ThemeConfig } from '../types';
import { useAuthStore } from '../stores/useAuthStore';
import { useSafetyStore } from '../stores/useSafetyStore';
import { isDemoModeEnabled, isSupabaseConfigured, supabase } from '../lib/supabase';

interface ThemeCustomizerModalProps {
  config: ThemeConfig;
  isOpen: boolean;
  onClose: () => void;
  onUpdateConfig: (newConfig: Partial<ThemeConfig>) => void;
  onResetDefaults: () => void;
}

type SettingsTab =
  | 'account'
  | 'privacy'
  | 'notifications'
  | 'business'
  | 'ads'
  | 'screentime'
  | 'content'
  | 'family'
  | 'accessibility'
  | 'appearance';

const ACCENT_PRESETS = [
  { name: 'Rauth Ember', color: '#FF6A39' },
  { name: 'Rauth Red', color: '#FE2C55' },
  { name: 'Cyan Aqua', color: '#18ffff' },
  { name: 'Electric Blue', color: '#3ea6ff' },
  { name: 'Emerald Green', color: '#2ba640' },
  { name: 'Sunset Gold', color: '#f59e0b' },
  { name: 'Purple Neon', color: '#a855f7' }
];

export const ThemeCustomizerModal: React.FC<ThemeCustomizerModalProps> = ({
  config,
  isOpen,
  onClose,
  onUpdateConfig,
  onResetDefaults
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('privacy');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Settings State matching Screenshots
  const [hasPasskey, setHasPasskey] = useState(false);
  const [isPrivateAccount, setIsPrivateAccount] = useState(false);
  const [commentPrivacy, setCommentPrivacy] = useState<'Everyone' | 'Friends' | 'No one'>('Everyone');
  const [dmPrivacy, setDmPrivacy] = useState<'Everyone' | 'Friends'>('Everyone');
  const [desktopNotifications, setDesktopNotifications] = useState(false);
  const [interactionLikes, setInteractionLikes] = useState(true);
  const [interactionComments, setInteractionComments] = useState(true);
  const [interactionFollows, setInteractionFollows] = useState(true);
  const [isInteractionsExpanded, setIsInteractionsExpanded] = useState(false);
  const [isInAppExpanded, setIsInAppExpanded] = useState(false);
  const [businessVerified, setBusinessVerified] = useState(false);
  const [targetedAdsOutside, setTargetedAdsOutside] = useState(true);
  const [offRauthAdTargeting, setOffRauthAdTargeting] = useState(true);
  const [dailyScreenTime, setDailyScreenTime] = useState<'Off' | '40m' | '60m' | '90m' | '120m'>('Off');
  const [sleepHours, setSleepHours] = useState<'Off' | '11:00 PM - 7:00 AM'>('Off');
  const [weeklyScreenUpdates, setWeeklyScreenUpdates] = useState(false);
  const [isSummaryExpanded, setIsSummaryExpanded] = useState(false);
  const [filteredKeywords, setFilteredKeywords] = useState<string[]>(['crypto', 'spoilers']);
  const [newKeywordInput, setNewKeywordInput] = useState('');
  const [increaseContrast, setIncreaseContrast] = useState(false);

  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuthStore();
  const {
    relations,
    unblockOrUnmuteUser,
    hideMatureContent,
    isMinorLocked,
    setHideMatureContent,
    openCookieSettings
  } = useSafetyStore();

  // Real data export & account lifecycle controls
  const [exportFormat, setExportFormat] = useState<'json' | 'txt'>('json');
  const [exportLoading, setExportLoading] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [accountActionLoading, setAccountActionLoading] = useState(false);
  const [accountActionError, setAccountActionError] = useState<string | null>(null);

  // Sub-dialog modals
  const [activeSubModal, setActiveSubModal] = useState<
    | null
    | 'passkey'
    | 'deleteAccount'
    | 'dataDownload'
    | 'adTopics'
    | 'muteAdvertisers'
    | 'editGender'
    | 'filterKeywords'
    | 'familyPairing'
    | 'screenTimePicker'
    | 'commentPicker'
  >(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const getAuthHeaders = async (): Promise<Record<string, string>> => {
    if (!isSupabaseConfigured) return {};
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const handleExportData = async () => {
    setExportError(null);
    if (!isAuthenticated) {
      setExportError('Please sign in to export your account data.');
      return;
    }

    if (isDemoModeEnabled && !isSupabaseConfigured) {
      const payload = JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          demoMode: true,
          user,
          blockedOrMuted: relations,
          hideMatureContent
        },
        null,
        2
      );
      const blob = new Blob([payload], {
        type: exportFormat === 'txt' ? 'text/plain;charset=utf-8' : 'application/json;charset=utf-8'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rauth-data-export.${exportFormat}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setActiveSubModal(null);
      showToast(`Downloaded demo archive (.${exportFormat})`);
      return;
    }

    setExportLoading(true);
    try {
      const headers = await getAuthHeaders();
      const resp = await fetch(`/api/account/export?format=${exportFormat}`, {
        method: 'GET',
        headers
      });
      if (!resp.ok) {
        const errJson = await resp.json().catch(() => ({}));
        throw new Error(errJson?.error || 'Could not export account data.');
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rauth-data-export-${new Date().toISOString().slice(0, 10)}.${exportFormat}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setActiveSubModal(null);
      showToast('Your Rauth data archive has been downloaded.');
    } catch (err: any) {
      setExportError(err?.message || 'Failed to download account data.');
    } finally {
      setExportLoading(false);
    }
  };

  const handleDeactivateAccount = async () => {
    setAccountActionError(null);
    if (!isAuthenticated) {
      setAccountActionError('Sign in required to deactivate your account.');
      return;
    }
    if (isDemoModeEnabled && !isSupabaseConfigured) {
      await logout();
      setActiveSubModal(null);
      onClose();
      navigate('/');
      return;
    }

    setAccountActionLoading(true);
    try {
      const headers = await getAuthHeaders();
      const resp = await fetch('/api/account/deactivate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers
        },
        body: JSON.stringify({})
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(json?.error || 'Failed to deactivate account.');
      }
      await logout();
      setActiveSubModal(null);
      onClose();
      navigate('/');
    } catch (err: any) {
      setAccountActionError(err?.message || 'Could not deactivate account.');
    } finally {
      setAccountActionLoading(false);
    }
  };

  const handlePermanentDeleteAccount = async () => {
    setAccountActionError(null);
    if (!isAuthenticated) {
      setAccountActionError('Sign in required to delete your account.');
      return;
    }
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      setAccountActionError('Type DELETE in the confirmation box to permanently delete your account.');
      return;
    }
    if (isDemoModeEnabled && !isSupabaseConfigured) {
      await logout();
      setActiveSubModal(null);
      onClose();
      navigate('/');
      return;
    }

    setAccountActionLoading(true);
    try {
      const headers = await getAuthHeaders();
      const resp = await fetch('/api/account/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers
        },
        body: JSON.stringify({ confirmation: 'DELETE' })
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(json?.error || 'Failed to permanently delete account.');
      }
      await logout();
      setActiveSubModal(null);
      onClose();
      navigate('/');
    } catch (err: any) {
      setAccountActionError(err?.message || 'Failed to permanently delete account.');
    } finally {
      setAccountActionLoading(false);
    }
  };

  if (!isOpen) return null;

  const isDark = config.themeMode === 'dark';

  const navItems: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'account', label: 'Manage account', icon: <User className="w-5 h-5" /> },
    { id: 'privacy', label: 'Privacy', icon: <Lock className="w-5 h-5" /> },
    { id: 'notifications', label: 'Push notifications', icon: <Bell className="w-5 h-5" /> },
    { id: 'business', label: 'Business verification', icon: <Store className="w-5 h-5" /> },
    { id: 'ads', label: 'Ads', icon: <Megaphone className="w-5 h-5" /> },
    { id: 'screentime', label: 'Screen time', icon: <Hourglass className="w-5 h-5" /> },
    { id: 'content', label: 'Content preferences', icon: <Video className="w-5 h-5" /> },
    { id: 'family', label: 'Family Pairing', icon: <Heart className="w-5 h-5" /> },
    { id: 'accessibility', label: 'Accessibility', icon: <Eye className="w-5 h-5" /> },
    { id: 'appearance', label: 'Theme & Accent', icon: <Palette className="w-5 h-5" /> }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-0 md:p-6 animate-in fade-in duration-200">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-60 bg-[#161618] border border-[#FE2C55] text-white px-4 py-2 rounded-xl text-xs font-bold shadow-2xl flex items-center gap-2 animate-in slide-in-from-top-4">
          <Check className="w-4 h-4 text-[#FE2C55]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Settings Modal Window */}
      <div className="bg-[#121214] border border-[#27272e] w-full max-w-5xl h-full md:h-[88vh] md:max-h-[820px] md:rounded-2xl flex flex-col shadow-2xl overflow-hidden text-white">
        {/* Top Header */}
        <div className="px-5 py-3.5 border-b border-[#24242b] flex items-center justify-between bg-[#0e0e10]">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-gray-300 hover:text-white transition-colors cursor-pointer"
              title="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-base font-black tracking-tight text-white">
              Privacy and Settings
            </h2>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Column Split: Navigation Sidebar (Left) + Content Panel (Right) */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Navigation Bar (Screenshot 1) */}
          <div className="w-60 md:w-64 border-r border-[#24242b] p-3 space-y-1 overflow-y-auto no-scrollbar shrink-0 bg-[#0e0e10]">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer text-left ${
                    isActive
                      ? 'text-[#FE2C55] font-bold bg-[#FE2C55]/10'
                      : 'text-gray-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <span className={isActive ? 'text-[#FE2C55]' : 'text-gray-400'}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Right Content Panel (Screenshots 1-8) */}
          <div className="flex-1 overflow-y-auto p-5 md:p-8 space-y-8 bg-[#121214]">
            {/* 1. MANAGE ACCOUNT TAB */}
            {activeTab === 'account' && (
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h1 className="text-xl font-black text-white">Manage account</h1>
                  <h2 className="text-sm font-bold text-gray-300 mt-5">Account control</h2>
                </div>

                {/* Passkey */}
                <div className="pt-2 border-b border-[#24242b] pb-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-gray-400" />
                        <h3 className="text-sm font-bold text-white">Passkey</h3>
                        {hasPasskey && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-1 max-w-lg leading-relaxed">
                        Create a passkey to log in to Rauth with your face, fingerprint, PIN, or a security key. We recommend using passkeys over a password for extra security.
                      </p>
                    </div>

                    <button
                      onClick={() => setActiveSubModal('passkey')}
                      className="text-xs font-bold text-white hover:text-[#FE2C55] transition-colors whitespace-nowrap cursor-pointer shrink-0 pt-0.5"
                    >
                      {hasPasskey ? 'Manage passkey' : 'Create passkey'}
                    </button>
                  </div>
                </div>

                {/* Deactivate or delete account */}
                <div
                  onClick={() => setActiveSubModal('deleteAccount')}
                  className="flex items-center justify-between py-2 cursor-pointer group"
                >
                  <div className="text-sm font-medium text-white group-hover:text-[#FE2C55] transition-colors">
                    Deactivate or delete account
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
                </div>
              </div>
            )}

            {/* 2. PRIVACY TAB */}
            {activeTab === 'privacy' && (
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h1 className="text-xl font-black text-white">Privacy</h1>
                  <h2 className="text-sm font-bold text-gray-300 mt-5">Discoverability</h2>
                </div>

                {/* Private account toggle */}
                <div className="flex items-start justify-between gap-4 py-2 border-b border-[#24242b] pb-6">
                  <div>
                    <h3 className="text-sm font-bold text-white">Private account</h3>
                    <p className="text-xs text-gray-400 mt-1 max-w-md leading-relaxed">
                      With a private account, only users you approve can follow you and watch your videos. Your existing followers won't be affected.
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setIsPrivateAccount(!isPrivateAccount);
                      showToast(!isPrivateAccount ? 'Account set to Private' : 'Account set to Public');
                    }}
                    className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                      isPrivateAccount ? 'bg-[#FE2C55]' : 'bg-[#333338]'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${
                        isPrivateAccount ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Interactions Header */}
                <div className="space-y-4 pt-1 border-b border-[#24242b] pb-6">
                  <h2 className="text-sm font-bold text-gray-300">Interactions</h2>

                  {/* Comments */}
                  <div
                    onClick={() => setActiveSubModal('commentPicker')}
                    className="flex items-center justify-between py-1 cursor-pointer group"
                  >
                    <div>
                      <h3 className="text-sm font-medium text-white group-hover:text-[#FE2C55] transition-colors">
                        Comments
                      </h3>
                      <p className="text-xs text-gray-400 mt-0.5">Who can comment on your posts</p>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-gray-400 group-hover:text-white">
                      <span>{commentPrivacy}</span>
                      <ChevronRight className="w-4 h-4 text-gray-500" />
                    </div>
                  </div>

                  {/* Direct messages */}
                  <div
                    onClick={() => {
                      setDmPrivacy(dmPrivacy === 'Everyone' ? 'Friends' : 'Everyone');
                      showToast(`Direct messages set to ${dmPrivacy === 'Everyone' ? 'Friends' : 'Everyone'}`);
                    }}
                    className="flex items-center justify-between py-1 cursor-pointer group"
                  >
                    <div>
                      <h3 className="text-sm font-medium text-white group-hover:text-[#FE2C55] transition-colors">
                        Direct messages
                      </h3>
                      <p className="text-xs text-gray-400 mt-0.5">Who can send you messages</p>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-gray-400 group-hover:text-white">
                      <span>{dmPrivacy}</span>
                      <ChevronRight className="w-4 h-4 text-gray-500" />
                    </div>
                  </div>
                </div>

                {/* Blocked & Muted Accounts */}
                <div className="space-y-3 pt-1 border-b border-[#24242b] pb-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-gray-300">Blocked &amp; Muted Accounts</h2>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Blocked users cannot see your channel, comment on your content, or send you messages.
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-gray-400">{relations.length}</span>
                  </div>

                  {relations.length === 0 ? (
                    <p className="text-xs text-gray-500 py-2">
                      You have not blocked or muted any accounts.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {relations.map((rel) => (
                        <div
                          key={rel.targetUserId}
                          className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#161619] border border-[#24242b]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={rel.avatarUrl}
                              alt={rel.displayName}
                              className="w-8 h-8 rounded-full object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-white truncate">
                                  {rel.displayName}
                                </span>
                                <span
                                  className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${
                                    rel.kind === 'block'
                                      ? 'bg-rose-500/20 text-rose-300'
                                      : 'bg-amber-500/20 text-amber-300'
                                  }`}
                                >
                                  {rel.kind}
                                </span>
                              </div>
                              <p className="text-[11px] text-gray-400 truncate font-mono">{rel.handle}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await unblockOrUnmuteUser(rel.targetUserId);
                              showToast(
                                rel.kind === 'block'
                                  ? `Unblocked ${rel.handle}`
                                  : `Unmuted ${rel.handle}`
                              );
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#27272e] hover:bg-[#34343c] text-xs font-semibold text-white cursor-pointer shrink-0 flex items-center gap-1"
                          >
                            {rel.kind === 'block' ? (
                              <Ban className="w-3 h-3 text-rose-400" />
                            ) : (
                              <VolumeX className="w-3 h-3 text-amber-400" />
                            )}
                            <span>{rel.kind === 'block' ? 'Unblock' : 'Unmute'}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Data & Cookie Preferences */}
                <div className="space-y-3 pt-1">
                  <h2 className="text-sm font-bold text-gray-300">Data &amp; Cookies</h2>
                  <div
                    onClick={() => {
                      setExportError(null);
                      setActiveSubModal('dataDownload');
                    }}
                    className="flex items-center justify-between py-1 cursor-pointer group"
                  >
                    <div>
                      <h3 className="text-sm font-medium text-white group-hover:text-[#FE2C55] transition-colors">
                        Download your data
                      </h3>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Export your profile, uploads, comments, notifications, and report history
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
                  </div>

                  <div
                    onClick={openCookieSettings}
                    className="flex items-center justify-between py-1 cursor-pointer group"
                  >
                    <div>
                      <h3 className="text-sm font-medium text-white group-hover:text-[#FE2C55] transition-colors flex items-center gap-1.5">
                        <Cookie className="w-3.5 h-3.5 text-[#FF6A39]" />
                        <span>Cookie preferences</span>
                      </h3>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Manage analytics and personalization cookie consent
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
                  </div>
                </div>
              </div>
            )}

            {/* 3. PUSH NOTIFICATIONS TAB */}
            {activeTab === 'notifications' && (
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h1 className="text-xl font-black text-white">Push notifications</h1>
                  <h2 className="text-sm font-bold text-gray-300 mt-5">Desktop notifications</h2>
                </div>

                {/* Allow in browser */}
                <div className="flex items-start justify-between gap-4 py-2 border-b border-[#24242b] pb-6">
                  <div>
                    <h3 className="text-sm font-bold text-white">Allow in browser</h3>
                    <p className="text-xs text-gray-400 mt-1 max-w-md leading-relaxed">
                      Stay on top of notifications for likes, comments, the latest videos, and more on desktop. You can turn them off anytime.
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setDesktopNotifications(!desktopNotifications);
                      showToast(
                        !desktopNotifications
                          ? 'Browser desktop notifications enabled'
                          : 'Desktop notifications muted'
                      );
                    }}
                    className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                      desktopNotifications ? 'bg-[#FE2C55]' : 'bg-[#333338]'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${
                        desktopNotifications ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Your preferences */}
                <div className="space-y-4 pt-1">
                  <div>
                    <h2 className="text-sm font-bold text-gray-300">Your preferences</h2>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Your preferences will be synced automatically to the Rauth app.
                    </p>
                  </div>

                  {/* Interactions Accordion */}
                  <div className="border border-[#24242b] rounded-xl overflow-hidden bg-[#161619]">
                    <div
                      onClick={() => setIsInteractionsExpanded(!isInteractionsExpanded)}
                      className="p-3.5 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors"
                    >
                      <div>
                        <h4 className="text-sm font-bold text-white">Interactions</h4>
                        <p className="text-xs text-gray-400 mt-0.5">
                          Likes, comments, new followers, mentions and tags
                        </p>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-gray-400 transition-transform ${
                          isInteractionsExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </div>

                    {isInteractionsExpanded && (
                      <div className="px-4 pb-4 pt-1 border-t border-[#24242b] space-y-3">
                        <div className="flex items-center justify-between text-xs py-1">
                          <span className="text-gray-300">Likes</span>
                          <input
                            type="checkbox"
                            checked={interactionLikes}
                            onChange={(e) => setInteractionLikes(e.target.checked)}
                            className="accent-[#FE2C55] w-4 h-4 cursor-pointer"
                          />
                        </div>
                        <div className="flex items-center justify-between text-xs py-1">
                          <span className="text-gray-300">Comments</span>
                          <input
                            type="checkbox"
                            checked={interactionComments}
                            onChange={(e) => setInteractionComments(e.target.checked)}
                            className="accent-[#FE2C55] w-4 h-4 cursor-pointer"
                          />
                        </div>
                        <div className="flex items-center justify-between text-xs py-1">
                          <span className="text-gray-300">New followers</span>
                          <input
                            type="checkbox"
                            checked={interactionFollows}
                            onChange={(e) => setInteractionFollows(e.target.checked)}
                            className="accent-[#FE2C55] w-4 h-4 cursor-pointer"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* In-app notifications */}
                  <div className="border border-[#24242b] rounded-xl overflow-hidden bg-[#161619]">
                    <div
                      onClick={() => setIsInAppExpanded(!isInAppExpanded)}
                      className="p-3.5 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors"
                    >
                      <h4 className="text-sm font-bold text-white">In-app notifications</h4>
                      <ChevronDown
                        className={`w-4 h-4 text-gray-400 transition-transform ${
                          isInAppExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </div>
                    {isInAppExpanded && (
                      <div className="px-4 pb-3 pt-1 border-t border-[#24242b] text-xs text-gray-400">
                        In-app popups and banner toasts are active while you browse.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 4. BUSINESS VERIFICATION TAB */}
            {activeTab === 'business' && (
              <div className="space-y-6 max-w-2xl">
                <h1 className="text-xl font-black text-white">Business verification</h1>

                <div className="flex items-start justify-between gap-4 py-3 border-b border-[#24242b] pb-6">
                  <div>
                    <h3 className="text-sm font-bold text-white">Business verification</h3>
                    <p className="text-xs text-gray-400 mt-1 max-w-md leading-relaxed">
                      Verify your business to access marketing tools and exclusive features that better connect you with viewers.
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setBusinessVerified(!businessVerified);
                      showToast(
                        !businessVerified
                          ? 'Business verification submitted for review'
                          : 'Verification paused'
                      );
                    }}
                    className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                      businessVerified ? 'bg-[#FE2C55]' : 'bg-[#333338]'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${
                        businessVerified ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}

            {/* 5. ADS TAB (Screenshots 5 & 7 & 8) */}
            {activeTab === 'ads' && (
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h1 className="text-xl font-black text-white">Ads</h1>
                  <h2 className="text-sm font-bold text-gray-300 mt-5">Manage the ads you see</h2>
                </div>

                {/* Manage ad topics */}
                <div
                  onClick={() => setActiveSubModal('adTopics')}
                  className="flex items-center justify-between py-2 border-b border-[#24242b] cursor-pointer group"
                >
                  <div>
                    <h3 className="text-sm font-medium text-white group-hover:text-[#FE2C55] transition-colors">
                      Manage ad topics
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Change factors used to tailor the ads you see.
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
                </div>

                {/* Mute advertisers */}
                <div
                  onClick={() => setActiveSubModal('muteAdvertisers')}
                  className="flex items-center justify-between py-2 border-b border-[#24242b] cursor-pointer group"
                >
                  <div>
                    <h3 className="text-sm font-medium text-white group-hover:text-[#FE2C55] transition-colors">
                      Mute advertisers
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Mute ads from specific advertisers who showed you ads recently on Rauth.
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
                </div>

                {/* Edit personal details */}
                <div
                  onClick={() => setActiveSubModal('editGender')}
                  className="flex items-center justify-between py-2 border-b border-[#24242b] cursor-pointer group"
                >
                  <div>
                    <h3 className="text-sm font-medium text-white group-hover:text-[#FE2C55] transition-colors">
                      Edit personal details
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Select the gender which may be used to tailor the ads you see.
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
                </div>

                {/* Manage your off-Rauth data */}
                <div className="space-y-4 pt-3">
                  <h2 className="text-sm font-bold text-gray-300">Manage your off-Rauth data</h2>

                  {/* Targeted ads outside of Rauth */}
                  <div className="flex items-start justify-between gap-4 py-2 border-b border-[#24242b] pb-5">
                    <div>
                      <h3 className="text-sm font-bold text-white">Targeted ads outside of Rauth</h3>
                      <p className="text-xs text-gray-400 mt-1 max-w-md leading-relaxed">
                        With this setting, Rauth may show you ads on other websites and apps using information collected about you, both on and off Rauth. This setting controls the ads our advertising partners ask us to show you off Rauth. All your ad privacy choices on Rauth will continue to inform the ads we show you.
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        setTargetedAdsOutside(!targetedAdsOutside);
                        showToast(
                          !targetedAdsOutside
                            ? 'Targeted ads outside of Rauth enabled'
                            : 'Targeted ads outside of Rauth disabled'
                        );
                      }}
                      className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                        targetedAdsOutside ? 'bg-emerald-500' : 'bg-[#333338]'
                      }`}
                    >
                      <span
                        className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${
                          targetedAdsOutside ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Using Off-Rauth activity for ad targeting */}
                  <div className="flex items-start justify-between gap-4 py-2 border-b border-[#24242b] pb-5">
                    <div>
                      <h3 className="text-sm font-bold text-white">Using Off-Rauth activity for ad targeting</h3>
                      <p className="text-xs text-gray-400 mt-1 max-w-md leading-relaxed">
                        With this setting, the ads you see on Rauth can be more tailored to your interests based on data that advertising partners share with us about your activity on their apps and websites. You will always see ads on Rauth based on what you do on Rauth or other data described in our privacy policy.
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        setOffRauthAdTargeting(!offRauthAdTargeting);
                        showToast(
                          !offRauthAdTargeting
                            ? 'Off-Rauth ad activity enabled'
                            : 'Off-Rauth ad activity disabled'
                        );
                      }}
                      className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                        offRauthAdTargeting ? 'bg-emerald-500' : 'bg-[#333338]'
                      }`}
                    >
                      <span
                        className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${
                          offRauthAdTargeting ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Disconnect advertisers */}
                  <div
                    onClick={() => showToast('Advertiser data disconnected')}
                    className="flex items-center justify-between py-2 border-b border-[#24242b] cursor-pointer group"
                  >
                    <div>
                      <h3 className="text-sm font-medium text-white group-hover:text-[#FE2C55] transition-colors">
                        Disconnect advertisers
                      </h3>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Stop tailoring ads with your off-Rauth data from an advertiser.
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
                  </div>

                  {/* Clear off-Rauth data */}
                  <div
                    onClick={() => showToast('Off-Rauth cached data cleared')}
                    className="flex items-center justify-between py-2 cursor-pointer group"
                  >
                    <div>
                      <h3 className="text-sm font-medium text-white group-hover:text-[#FE2C55] transition-colors">
                        Clear off-Rauth data
                      </h3>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Clear the off-Rauth data that advertisers have shared about you.
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
                  </div>
                </div>
              </div>
            )}

            {/* 6. SCREEN TIME TAB (Screenshot 6) */}
            {activeTab === 'screentime' && (
              <div className="space-y-6 max-w-2xl">
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-black text-white">Screen time</h1>
                  <Info className="w-4 h-4 text-gray-400" />
                </div>

                {/* Daily screen time */}
                <div
                  onClick={() => setActiveSubModal('screenTimePicker')}
                  className="flex items-center justify-between py-2 border-b border-[#24242b] cursor-pointer group"
                >
                  <div>
                    <h3 className="text-sm font-medium text-white group-hover:text-[#FE2C55] transition-colors">
                      Daily screen time
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">Get notified if you reach your time on Rauth.</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-gray-400 group-hover:text-white">
                    <span>{dailyScreenTime}</span>
                    <ChevronRight className="w-4 h-4 text-gray-500" />
                  </div>
                </div>

                {/* Sleep hours */}
                <div
                  onClick={() => {
                    setSleepHours(sleepHours === 'Off' ? '11:00 PM - 7:00 AM' : 'Off');
                    showToast(sleepHours === 'Off' ? 'Sleep hours set: 11:00 PM - 7:00 AM' : 'Sleep hours turned Off');
                  }}
                  className="flex items-center justify-between py-2 border-b border-[#24242b] cursor-pointer group"
                >
                  <div>
                    <h3 className="text-sm font-medium text-white group-hover:text-[#FE2C55] transition-colors">
                      Sleep hours
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">Get reminded when you're in your sleep hours.</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-gray-400 group-hover:text-white">
                    <span>{sleepHours}</span>
                    <ChevronRight className="w-4 h-4 text-gray-500" />
                  </div>
                </div>

                {/* Weekly screen time updates */}
                <div className="flex items-start justify-between gap-4 py-2 border-b border-[#24242b] pb-5">
                  <div>
                    <h3 className="text-sm font-bold text-white">Weekly screen time updates</h3>
                    <p className="text-xs text-gray-400 mt-0.5">Stay updated on your time from your Inbox.</p>
                  </div>

                  <button
                    onClick={() => {
                      setWeeklyScreenUpdates(!weeklyScreenUpdates);
                      showToast(!weeklyScreenUpdates ? 'Weekly updates enabled' : 'Weekly updates muted');
                    }}
                    className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                      weeklyScreenUpdates ? 'bg-[#FE2C55]' : 'bg-[#333338]'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${
                        weeklyScreenUpdates ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Summary */}
                <div className="border border-[#24242b] rounded-xl overflow-hidden bg-[#161619]">
                  <div
                    onClick={() => setIsSummaryExpanded(!isSummaryExpanded)}
                    className="p-3.5 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors"
                  >
                    <div>
                      <h4 className="text-sm font-bold text-white">Summary</h4>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Your weekly metrics include your time on the app and on rauth.com.
                      </p>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-gray-400 transition-transform ${
                        isSummaryExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                  {isSummaryExpanded && (
                    <div className="px-4 pb-4 pt-1 border-t border-[#24242b] text-xs text-gray-300 space-y-2">
                      <div className="flex items-center justify-between">
                        <span>Daily average this week:</span>
                        <span className="font-bold text-white">1h 42m</span>
                      </div>
                      <div className="w-full bg-[#27272e] h-2 rounded-full overflow-hidden">
                        <div className="bg-[#FE2C55] h-full w-[65%]" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Help and resources */}
                <div className="pt-2">
                  <h3 className="text-sm font-bold text-gray-300 mb-2">Help and resources</h3>
                  <a
                    href="#wellbeing"
                    onClick={(e) => {
                      e.preventDefault();
                      showToast('Digital well-being guide opened');
                    }}
                    className="flex items-center justify-between py-1 text-xs text-gray-400 hover:text-white transition-colors"
                  >
                    <span>Digital well-being tips</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#FE2C55]" />
                  </a>
                </div>
              </div>
            )}

            {/* 7. CONTENT PREFERENCES TAB (Screenshot 4) */}
            {activeTab === 'content' && (
              <div className="space-y-6 max-w-2xl">
                <h1 className="text-xl font-black text-white">Content preferences</h1>

                {/* Mature Content 18+ Filter */}
                <div className="flex items-start justify-between gap-4 py-2 border-b border-[#24242b] pb-5">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white">Filter mature (18+) content</h3>
                      {isMinorLocked && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                          Locked for Under-18
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 mt-1 max-w-md leading-relaxed">
                      {isMinorLocked
                        ? 'Your account is under 18, so mature (18+) videos, streams, and posts are strictly hidden.'
                        : 'Hide videos, Klips, Explore posts, and live broadcasts flagged as 18+ from your feeds.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isMinorLocked}
                    onClick={async () => {
                      const next = !hideMatureContent;
                      await setHideMatureContent(next, user?.id);
                      showToast(
                        next
                          ? 'Mature (18+) content is now hidden'
                          : 'Mature (18+) content filter turned off'
                      );
                    }}
                    className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                      isMinorLocked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                    } ${hideMatureContent ? 'bg-[#FE2C55]' : 'bg-[#333338]'}`}
                  >
                    <span
                      className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${
                        hideMatureContent ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Filter keywords */}
                <div
                  onClick={() => setActiveSubModal('filterKeywords')}
                  className="flex items-center justify-between py-2 border-b border-[#24242b] cursor-pointer group"
                >
                  <div className="max-w-lg">
                    <h3 className="text-sm font-medium text-white group-hover:text-[#FE2C55] transition-colors">
                      Filter keywords
                    </h3>
                    <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                      When you filter a keyword, you won't see posts in your selected feeds that contain that word in any titles, descriptions, or stickers. Certain keywords can't be filtered.
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
                </div>
              </div>
            )}

            {/* 8. FAMILY PAIRING TAB (Screenshot 2) */}
            {activeTab === 'family' && (
              <div className="space-y-6 max-w-2xl">
                <h1 className="text-xl font-black text-white">Family Pairing</h1>

                <div
                  onClick={() => setActiveSubModal('familyPairing')}
                  className="flex items-center justify-between py-2 border-b border-[#24242b] cursor-pointer group"
                >
                  <div className="max-w-lg">
                    <h3 className="text-sm font-medium text-white group-hover:text-[#FE2C55] transition-colors">
                      Family Pairing
                    </h3>
                    <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                      Family Pairing allows you to customize your teen's Rauth settings for a safer experience.
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
                </div>
              </div>
            )}

            {/* 9. ACCESSIBILITY TAB (Screenshot 3) */}
            {activeTab === 'accessibility' && (
              <div className="space-y-6 max-w-2xl">
                <h1 className="text-xl font-black text-white">Accessibility</h1>

                {/* Increase color contrast */}
                <div className="flex items-start justify-between gap-4 py-3 border-b border-[#24242b] pb-6">
                  <div>
                    <h3 className="text-sm font-bold text-white">Increase color contrast</h3>
                    <p className="text-xs text-gray-400 mt-1 max-w-md leading-relaxed">
                      This will only increase color contrast when visiting rauth.com on your computer.
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setIncreaseContrast(!increaseContrast);
                      showToast(
                        !increaseContrast ? 'High contrast mode enabled' : 'Standard contrast mode restored'
                      );
                    }}
                    className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                      increaseContrast ? 'bg-[#FE2C55]' : 'bg-[#333338]'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${
                        increaseContrast ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}

            {/* 10. APPEARANCE & THEME TAB (Preserved platform customizer capability) */}
            {activeTab === 'appearance' && (
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h1 className="text-xl font-black text-white">Theme &amp; Accent</h1>
                  <p className="text-xs text-gray-400 mt-1">
                    Personalize your display mode and theme accents.
                  </p>
                </div>

                {/* Dark / Light Toggle */}
                <div className="flex items-center justify-between py-3 border-b border-[#24242b]">
                  <div>
                    <h3 className="text-sm font-bold text-white">Appearance</h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Switch between Dark Pitch Mode and Clean Light Mode
                    </p>
                  </div>

                  <div className="flex items-center bg-[#1c1c21] p-1 rounded-xl border border-white/10">
                    <button
                      onClick={() => onUpdateConfig({ themeMode: 'light' })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        !isDark ? 'bg-white text-black shadow' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" /> Light
                    </button>
                    <button
                      onClick={() => onUpdateConfig({ themeMode: 'dark' })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        isDark ? 'bg-[#FE2C55] text-white shadow' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5" /> Dark
                    </button>
                  </div>
                </div>

                {/* Accent Color Palette */}
                <div className="space-y-3 pt-2">
                  <h3 className="text-sm font-bold text-white">Accent Brand Color</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {ACCENT_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        onClick={() => {
                          onUpdateConfig({ accentColor: preset.color });
                          showToast(`Accent updated to ${preset.name}`);
                        }}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border transition-all cursor-pointer ${
                          config.accentColor === preset.color
                            ? 'border-white bg-white/10 text-white font-bold'
                            : 'border-white/5 bg-[#18181c] text-gray-400 hover:text-white'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0 shadow"
                          style={{ backgroundColor: preset.color }}
                        />
                        <span className="text-xs truncate">{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sub-modals for rich real interactive actions */}
        {activeSubModal === 'passkey' && (
          <div className="fixed inset-0 z-70 bg-black/80 flex items-center justify-center p-4">
            <div className="bg-[#18181b] border border-[#2d2d35] rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl text-center">
              <div className="w-14 h-14 rounded-full bg-[#FE2C55]/20 text-[#FE2C55] flex items-center justify-center mx-auto">
                <Fingerprint className="w-7 h-7 animate-pulse" />
              </div>
              <h3 className="text-base font-bold text-white">Set up your passkey</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Use your device's biometric authentication (fingerprint, Touch ID, or Face ID) to sign in securely to your account.
              </p>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setActiveSubModal(null)}
                  className="flex-1 py-2 rounded-xl bg-[#27272e] text-xs font-bold text-gray-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setHasPasskey(true);
                    setActiveSubModal(null);
                    showToast('Passkey saved and enabled');
                  }}
                  className="flex-1 py-2 rounded-xl bg-[#FE2C55] hover:bg-[#e0264b] text-xs font-bold text-white shadow"
                >
                  Confirm Passkey
                </button>
              </div>
            </div>
          </div>
        )}

        {activeSubModal === 'deleteAccount' && (
          <div className="fixed inset-0 z-70 bg-black/80 flex items-center justify-center p-4">
            <div className="bg-[#18181b] border border-red-500/30 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
              <div className="flex items-center gap-3 text-red-400">
                <ShieldAlert className="w-6 h-6" />
                <h3 className="text-base font-bold text-white">Deactivate or Delete Account</h3>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                Deactivating hides your profile and signs you out. Permanent deletion immediately erases your account credentials, profile, videos, comments, messages, and private records.
              </p>

              {accountActionError && (
                <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-300">
                  {accountActionError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-gray-300">
                  To delete permanently, type <span className="font-mono text-red-400">DELETE</span> below:
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="Type DELETE to confirm"
                  className="w-full px-3 py-2 rounded-xl bg-[#121214] border border-[#2d2d35] text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  disabled={accountActionLoading}
                  onClick={handleDeactivateAccount}
                  className="w-full py-2.5 rounded-xl bg-[#27272e] hover:bg-[#34343d] text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                >
                  {accountActionLoading ? 'Processing...' : 'Deactivate Account & Sign Out'}
                </button>
                <button
                  type="button"
                  disabled={accountActionLoading || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
                  onClick={handlePermanentDeleteAccount}
                  className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 text-xs font-bold text-white cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {accountActionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Permanently Delete Account</span>
                </button>
                <button
                  type="button"
                  disabled={accountActionLoading}
                  onClick={() => {
                    setAccountActionError(null);
                    setDeleteConfirmText('');
                    setActiveSubModal(null);
                  }}
                  className="w-full py-2 text-xs font-semibold text-gray-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {activeSubModal === 'dataDownload' && (
          <div className="fixed inset-0 z-70 bg-black/80 flex items-center justify-center p-4">
            <div className="bg-[#18181b] border border-[#2d2d35] rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
              <div className="flex items-center gap-2.5 text-white">
                <Download className="w-5 h-5 text-[#FE2C55]" />
                <h3 className="text-base font-bold">Export Your Rauth Data</h3>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                Download a copy of your profile, uploads, posts, comments, bookmarks, direct messages, notifications, Hype ledger, and reports.
              </p>

              {exportError && (
                <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-300">
                  {exportError}
                </div>
              )}

              <div className="space-y-2 text-xs">
                <label className="flex items-center gap-2 text-gray-300 cursor-pointer">
                  <input
                    type="radio"
                    name="format"
                    checked={exportFormat === 'json'}
                    onChange={() => setExportFormat('json')}
                    className="accent-[#FE2C55]"
                  />
                  <span>JSON (Machine-readable archive)</span>
                </label>
                <label className="flex items-center gap-2 text-gray-300 cursor-pointer">
                  <input
                    type="radio"
                    name="format"
                    checked={exportFormat === 'txt'}
                    onChange={() => setExportFormat('txt')}
                    className="accent-[#FE2C55]"
                  />
                  <span>TXT (Human-readable summary)</span>
                </label>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveSubModal(null)}
                  className="flex-1 py-2 rounded-xl bg-[#27272e] text-xs font-bold text-gray-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={exportLoading}
                  onClick={handleExportData}
                  className="flex-1 py-2 rounded-xl bg-[#FE2C55] hover:bg-[#e0264b] text-xs font-bold text-white shadow cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {exportLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Exporting...</span>
                    </>
                  ) : (
                    <span>Download Data</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeSubModal === 'filterKeywords' && (
          <div className="fixed inset-0 z-70 bg-black/80 flex items-center justify-center p-4">
            <div className="bg-[#18181b] border border-[#2d2d35] rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
              <h3 className="text-base font-bold text-white">Filtered Keywords</h3>
              <p className="text-xs text-gray-400">
                Add words or hashtags you want to hide from your feeds.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newKeywordInput}
                  onChange={(e) => setNewKeywordInput(e.target.value)}
                  placeholder="e.g. spoilers"
                  className="flex-1 bg-[#121214] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#FE2C55]"
                />
                <button
                  onClick={() => {
                    if (newKeywordInput.trim()) {
                      setFilteredKeywords([...filteredKeywords, newKeywordInput.trim().toLowerCase()]);
                      setNewKeywordInput('');
                      showToast('Keyword added to filter');
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#FE2C55] text-xs font-bold text-white"
                >
                  Add
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 max-h-36 overflow-y-auto">
                {filteredKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#27272e] text-white text-xs"
                  >
                    <span>{kw}</span>
                    <button
                      onClick={() => setFilteredKeywords(filteredKeywords.filter((k) => k !== kw))}
                      className="text-gray-400 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setActiveSubModal(null)}
                  className="w-full py-2 rounded-xl bg-[#27272e] text-xs font-bold text-white"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}

        {activeSubModal === 'screenTimePicker' && (
          <div className="fixed inset-0 z-70 bg-black/80 flex items-center justify-center p-4">
            <div className="bg-[#18181b] border border-[#2d2d35] rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
              <h3 className="text-base font-bold text-white">Daily Screen Time Limit</h3>
              <p className="text-xs text-gray-400">
                Choose a daily limit to get notified when you reach it.
              </p>
              <div className="space-y-2">
                {(['Off', '40m', '60m', '90m', '120m'] as const).map((limit) => (
                  <button
                    key={limit}
                    onClick={() => {
                      setDailyScreenTime(limit);
                      setActiveSubModal(null);
                      showToast(`Screen time limit set to ${limit}`);
                    }}
                    className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-between border cursor-pointer ${
                      dailyScreenTime === limit
                        ? 'bg-[#FE2C55]/20 border-[#FE2C55] text-white'
                        : 'bg-[#121214] border-white/5 text-gray-300 hover:text-white'
                    }`}
                  >
                    <span>{limit === 'Off' ? 'Turn Off' : `${limit} per day`}</span>
                    {dailyScreenTime === limit && <Check className="w-4 h-4 text-[#FE2C55]" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeSubModal === 'commentPicker' && (
          <div className="fixed inset-0 z-70 bg-black/80 flex items-center justify-center p-4">
            <div className="bg-[#18181b] border border-[#2d2d35] rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
              <h3 className="text-base font-bold text-white">Who Can Comment</h3>
              <p className="text-xs text-gray-400">
                Choose who is allowed to comment on your posts.
              </p>
              <div className="space-y-2">
                {(['Everyone', 'Friends', 'No one'] as const).map((opt) => (
                  <button
                    key={opt}
                    onClick={() => {
                      setCommentPrivacy(opt);
                      setActiveSubModal(null);
                      showToast(`Comments privacy set to ${opt}`);
                    }}
                    className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-between border cursor-pointer ${
                      commentPrivacy === opt
                        ? 'bg-[#FE2C55]/20 border-[#FE2C55] text-white'
                        : 'bg-[#121214] border-white/5 text-gray-300 hover:text-white'
                    }`}
                  >
                    <span>{opt}</span>
                    {commentPrivacy === opt && <Check className="w-4 h-4 text-[#FE2C55]" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

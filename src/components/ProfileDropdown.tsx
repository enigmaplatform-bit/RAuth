import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Shield,
  Users,
  LogOut,
  LayoutDashboard,
  CreditCard,
  Database,
  Moon,
  Sun,
  Globe,
  Lock,
  MapPin,
  Keyboard,
  Settings,
  HelpCircle,
  MessageSquare,
  ChevronRight,
  ChevronDown,
  Bookmark,
  Bell,
  ShieldAlert
} from 'lucide-react';
import { ThemeConfig } from '../types';
import { useAuthStore } from '../stores/useAuthStore';
import { useSafetyStore } from '../stores/useSafetyStore';

interface ProfileDropdownProps {
  config: ThemeConfig;
  isDark: boolean;
  onOpenCustomizer: () => void;
  onOpenAiModal: () => void;
  onOpenBuyPoints?: () => void;
}

export const ProfileDropdown: React.FC<ProfileDropdownProps> = ({
  config,
  isDark,
  onOpenCustomizer,
  onOpenAiModal,
  onOpenBuyPoints
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('English');
  const [selectedLocation, setSelectedLocation] = useState('United States');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const { user, logout } = useAuthStore();
  const { hideMatureContent, isMinorLocked, setHideMatureContent } = useSafetyStore();

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSignOut = async () => {
    setIsOpen(false);
    await logout();
    navigate('/login');
  };

  const displayName = user?.displayName || config.channelName || 'Rauth Creator';
  const channelHandle = user?.handle || (config.channelName ? config.channelName.toLowerCase().replace(/\s+/g, '') : 'rauthcreator');
  const channelInitials = displayName.substring(0, 2).toUpperCase();

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Target Avatar Trigger with Arrow */}
      <div
        id="btn-user-avatar"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`flex items-center gap-1.5 p-1 pr-2 rounded-full cursor-pointer transition-all shrink-0 select-none ${
          isOpen
            ? 'bg-[#24312C] ring-2 ring-[#FF6A39]/50'
            : isDark
            ? 'bg-[#14201C] hover:bg-[#1f2e29] border border-[#24312C]'
            : 'bg-white hover:bg-gray-100 border border-gray-200'
        }`}
        title="Account Profile & Settings"
      >
        {user?.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={displayName}
            className="w-7 h-7 rounded-full object-cover border border-[#24312C]"
          />
        ) : (
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#FF6A39] to-purple-600 flex items-center justify-center font-bold text-xs uppercase text-white shadow">
            {channelInitials}
          </div>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#FF6A39]' : ''
          }`}
        />
      </div>

      {/* Profile Dropdown Menu on Right Side */}
      {isOpen && (
        <div
          id="menu-profile-dropdown"
          role="menu"
          className="absolute right-0 mt-2 w-72 sm:w-80 max-h-[85vh] overflow-y-auto rounded-2xl bg-[#14201C] border border-[#24312C] text-gray-200 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150 scrollbar-thin scrollbar-thumb-[#24312C]"
        >
          {/* Header: User identity & View channel */}
          <div className="p-4 border-b border-[#24312C] flex items-start gap-3 bg-[#0E1714]/60">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={displayName}
                className="w-10 h-10 rounded-full object-cover border border-[#24312C] shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#FF6A39] to-purple-600 flex items-center justify-center font-bold text-sm text-white shrink-0 shadow">
                {channelInitials}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold text-white truncate">
                {displayName}
              </h4>
              <p className="text-xs text-gray-400 font-mono truncate">
                @{channelHandle}
              </p>
              <button
                id="menu-view-channel"
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate(`/channel/${channelHandle}`);
                }}
                className="mt-2 text-xs font-semibold text-[#FF6A39] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>View your channel</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Account & Navigation Section */}
          <div className="py-2 border-b border-[#24312C]">
            <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Creator &amp; Social
            </div>
            <button
              id="menu-rauth-studio"
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/studio');
              }}
              className="w-full flex items-center gap-3.5 px-4 py-2 text-xs text-gray-200 hover:bg-[#24312C] hover:text-[#FF6A39] transition-colors cursor-pointer group"
            >
              <LayoutDashboard className="w-4 h-4 text-[#FF6A39]" />
              <span className="flex-1 text-left font-bold text-white group-hover:text-[#FF6A39]">Creator Studio</span>
            </button>

            <button
              id="menu-bookmarks"
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/bookmarks');
              }}
              className="w-full flex items-center gap-3.5 px-4 py-2 text-xs text-gray-200 hover:bg-[#24312C] hover:text-white transition-colors cursor-pointer"
            >
              <Bookmark className="w-4 h-4 text-purple-400" />
              <span className="flex-1 text-left font-medium">Saved Collections</span>
            </button>

            <button
              id="menu-messages"
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/messages');
              }}
              className="w-full flex items-center gap-3.5 px-4 py-2 text-xs text-gray-200 hover:bg-[#24312C] hover:text-white transition-colors cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              <span className="flex-1 text-left font-medium">Direct Messages</span>
            </button>

            <button
              id="menu-purchases-memberships"
              type="button"
              onClick={() => {
                setIsOpen(false);
                if (onOpenBuyPoints) {
                  onOpenBuyPoints();
                } else {
                  navigate('/studio');
                }
              }}
              className="w-full flex items-center gap-3.5 px-4 py-2 text-xs text-gray-200 hover:bg-[#24312C] hover:text-white transition-colors cursor-pointer"
            >
              <CreditCard className="w-4 h-4 text-amber-400" />
              <span className="flex-1 text-left font-medium">Purchases &amp; Hype Points</span>
            </button>
          </div>

          {/* Account Management Section */}
          <div className="py-2 border-b border-[#24312C]">
            <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Account Management
            </div>
            {user?.isAdmin && (
              <button
                id="menu-admin-console"
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate('/admin');
                }}
                className="w-full flex items-center gap-3.5 px-4 py-2 text-xs text-gray-200 hover:bg-[#24312C] hover:text-white transition-colors cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                <span className="flex-1 text-left font-semibold text-rose-200">
                  Trust &amp; Safety Admin
                </span>
              </button>
            )}

            <button
              id="menu-rauth-account"
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenCustomizer();
              }}
              className="w-full flex items-center gap-3.5 px-4 py-2 text-xs text-gray-200 hover:bg-[#24312C] hover:text-white transition-colors cursor-pointer"
            >
              <Shield className="w-4 h-4 text-[#FF6A39]" />
              <span className="flex-1 text-left font-medium">Privacy, Safety &amp; Data</span>
            </button>

            <button
              id="menu-sign-out"
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-3.5 px-4 py-2 text-xs text-gray-200 hover:bg-[#24312C] hover:text-red-400 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-red-400" />
              <span className="flex-1 text-left font-medium text-red-300">Sign out</span>
            </button>
          </div>

          {/* Preferences & Region */}
          <div className="py-2 border-b border-[#24312C]">
            <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Preferences &amp; Region
            </div>
            {/* Appearance Theme */}
            <button
              id="menu-appearance"
              type="button"
              onClick={() => {
                onOpenCustomizer();
              }}
              className="w-full flex items-center justify-between px-4 py-2 text-xs text-gray-200 hover:bg-[#24312C] hover:text-white transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                {isDark ? (
                  <Moon className="w-4 h-4 text-gray-400" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-400" />
                )}
                <span className="font-medium">Appearance: Device theme</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-gray-500" />
            </button>

            {/* Display Language */}
            <button
              id="menu-display-language"
              type="button"
              onClick={() => {
                const nextLang = selectedLanguage === 'English' ? 'Spanish' : selectedLanguage === 'Spanish' ? 'French' : 'English';
                setSelectedLanguage(nextLang);
              }}
              className="w-full flex items-center justify-between px-4 py-2 text-xs text-gray-200 hover:bg-[#24312C] hover:text-white transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <Globe className="w-4 h-4 text-gray-400" />
                <span className="font-medium">Display language: <strong className="text-white">{selectedLanguage}</strong></span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-gray-500" />
            </button>

            {/* Mature Content Filter */}
            <button
              id="menu-restricted-mode"
              type="button"
              disabled={isMinorLocked}
              onClick={() => void setHideMatureContent(!hideMatureContent, user?.id)}
              title={isMinorLocked ? 'Mature content filtering is locked ON for accounts under 18' : 'Toggle mature (18+) content filter'}
              className="w-full flex items-center justify-between px-4 py-2 text-xs text-gray-200 hover:bg-[#24312C] hover:text-white transition-colors cursor-pointer disabled:opacity-75"
            >
              <div className="flex items-center gap-3.5">
                <Lock className="w-4 h-4 text-gray-400" />
                <span className="font-medium">
                  Hide 18+ Mature:{' '}
                  <strong className={hideMatureContent ? 'text-emerald-400' : 'text-amber-400'}>
                    {hideMatureContent ? 'On' : 'Off'}
                  </strong>
                </span>
              </div>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                  hideMatureContent ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {isMinorLocked ? '18+ LOCK' : hideMatureContent ? 'SAFE' : 'ALL'}
              </span>
            </button>
          </div>

          {/* System & Feedback */}
          <div className="py-2">
            <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
              System &amp; Feedback
            </div>
            <button
              id="menu-settings"
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenCustomizer();
              }}
              className="w-full flex items-center gap-3.5 px-4 py-2 text-xs text-gray-200 hover:bg-[#24312C] hover:text-white transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4 text-gray-400" />
              <span className="flex-1 text-left font-medium">Settings</span>
            </button>

            <button
              id="menu-help"
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenAiModal();
              }}
              className="w-full flex items-center gap-3.5 px-4 py-2 text-xs text-gray-200 hover:bg-[#24312C] hover:text-white transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-gray-400" />
              <span className="flex-1 text-left font-medium">Help (AI Assistant)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

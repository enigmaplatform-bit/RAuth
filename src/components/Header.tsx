import React, { useState, useEffect, useRef } from 'react';
import {
  Menu,
  Search,
  Mic,
  Plus,
  Bell,
  Sparkles,
  Radio,
  Swords,
  Video,
  LayoutDashboard,
  Coins,
  LogIn,
  Bookmark,
  MessageSquare,
  SquarePlay,
  SquarePen
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ThemeConfig } from '../types';
import { RauthLogo } from './RauthLogo';
import { ProfileDropdown } from './ProfileDropdown';
import { HypePointsModal } from './HypePointsModal';
import { NotificationDropdown } from './NotificationDropdown';
import { monetizationStore } from '../data/monetizationStore';
import { useAuthStore } from '../stores/useAuthStore';
import { useSocialStore } from '../stores/useSocialStore';

interface HeaderProps {
  config: ThemeConfig;
  onToggleSidebar: () => void;
  onOpenUploadModal: () => void;
  onOpenCreateModal: () => void;
  onOpenCustomizer: () => void;
  onOpenAiModal: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
}

export const Header: React.FC<HeaderProps> = ({
  config,
  onToggleSidebar,
  onOpenUploadModal,
  onOpenCreateModal,
  onOpenCustomizer,
  onOpenAiModal,
  searchQuery,
  onSearchChange,
  onSearchSubmit
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isDark = config.themeMode === 'dark';
  const { user, isAuthenticated } = useAuthStore();
  const { unreadCount } = useSocialStore();

  const [isHypeModalOpen, setIsHypeModalOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
  const [hypeBalance, setHypeBalance] = useState(monetizationStore.getHypeBalance());
  const createMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = monetizationStore.subscribe(() => {
      setHypeBalance(monetizationStore.getHypeBalance());
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    const params = new URLSearchParams(location.search);
    if (params.get('payment') === 'success' || params.get('connect') === 'complete') {
      void monetizationStore.refreshFromServer();
    }
  }, [location.search, isAuthenticated]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (createMenuRef.current && !createMenuRef.current.contains(event.target as Node)) {
        setIsCreateMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsCreateMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <header
      id="yt-main-header"
      className={`fixed top-0 left-0 right-0 h-14 z-50 flex items-center justify-between px-3 md:px-6 transition-colors border-b ${
        isDark ? 'bg-[#0f0f0f] border-[#2a2a2a] text-white' : 'bg-white border-gray-200 text-gray-900'
      }`}
    >
      {/* Left: Hamburger & Logo */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          id="btn-toggle-sidebar"
          onClick={onToggleSidebar}
          className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
            isDark ? 'hover:bg-[#272727] text-white' : 'hover:bg-gray-100 text-gray-800'
          }`}
          title="Toggle Navigation Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          id="btn-logo-home"
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 group cursor-pointer focus:outline-none"
        >
          <RauthLogo size={34} color={config.accentColor || '#FF6A39'} />
          <span className="font-black text-xl md:text-[22px] tracking-tight flex items-center">
            {config.appName || 'Rauth'}
          </span>
        </button>
      </div>

      {/* Center: Search Bar + Ask AI Pill + Voice */}
      <div className="flex-1 max-w-[620px] mx-2 md:mx-6 flex items-center justify-center gap-2">
        <form
          id="form-search"
          onSubmit={onSearchSubmit}
          className="flex-1 flex items-center max-w-[540px] h-10 relative"
        >
          <div
            className={`flex-1 flex items-center h-full pl-5 pr-2 rounded-l-full border border-r-0 transition-colors ${
              isDark
                ? 'bg-[#121212] border-[#333333] focus-within:border-[#FF6A39]'
                : 'bg-white border-gray-300 focus-within:border-[#FF6A39]'
            }`}
          >
            <input
              id="input-search-query"
              type="text"
              placeholder="Search streams, creators, hashtags, or arena battles..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className={`w-full bg-transparent border-none outline-none text-sm placeholder:text-gray-400 ${
                isDark ? 'text-white' : 'text-gray-900'
              }`}
            />

            {/* Ask AI Pill Button */}
            <button
              id="btn-ask-rauth-pill"
              type="button"
              onClick={onOpenAiModal}
              className={`hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold shrink-0 transition-all cursor-pointer ${
                isDark
                  ? 'bg-gradient-to-r from-[#FF6A39]/20 to-amber-500/20 hover:from-[#FF6A39]/30 hover:to-amber-500/30 text-amber-300 border border-amber-500/30 shadow-sm'
                  : 'bg-amber-100 hover:bg-amber-200 text-amber-800'
              }`}
              title="Ask Rauth AI (Gemini)"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" />
              <span>Ask Rauth</span>
            </button>
          </div>

          <button
            id="btn-submit-search"
            type="submit"
            className={`w-12 h-full flex items-center justify-center rounded-r-full border transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#222222] hover:bg-[#2e2e2e] border-[#333333] text-gray-300'
                : 'bg-gray-100 hover:bg-gray-200 border-gray-300 text-gray-600'
            }`}
            title="Search"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>

        <button
          id="btn-voice-search"
          type="button"
          onClick={() => {
            onSearchChange('Competitive Live Battles');
            navigate('/battles');
          }}
          className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center transition-colors cursor-pointer ${
            isDark ? 'bg-[#333333] hover:bg-[#3f3f3f] text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-800'
          }`}
          title="Search voice recommendation"
        >
          <Mic className="w-4 h-4" />
        </button>
      </div>

      {/* Right: Actions, Navigation & Tools */}
      <div className="flex items-center gap-2 md:gap-3 shrink-0">
        {/* Hype Points Coin Balance Button */}
        <button
          id="btn-hype-points-header"
          type="button"
          onClick={() => setIsHypeModalOpen(true)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-mono font-bold text-xs shadow-sm transition-all active:scale-95 cursor-pointer ${
            isDark
              ? 'bg-[#14201C] hover:bg-[#1f2e28] border-amber-500/40 text-amber-300'
              : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-800'
          }`}
          title="Get Hype Points / View Ledger"
        >
          <Coins className="w-4 h-4 text-amber-400 animate-pulse" />
          <span className="font-bold">{isAuthenticated ? hypeBalance.toLocaleString() : '0'}</span>
          <span className="hidden sm:inline text-[10px] text-amber-400/80 font-sans font-bold uppercase tracking-wider">
            HP
          </span>
        </button>

        {/* Create Menu Dropdown (Upload video / Go live / Create post) */}
        <div className="relative" ref={createMenuRef}>
          <button
            id="btn-create-post"
            type="button"
            onClick={() => setIsCreateMenuOpen((prev) => !prev)}
            aria-expanded={isCreateMenuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF6A39] to-rose-600 hover:from-[#ff7e54] hover:to-rose-500 text-white text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer"
            title="Create, Upload Video, or Go Live"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline-block">Create</span>
          </button>

          {isCreateMenuOpen && (
            <div
              role="menu"
              className={`absolute right-0 mt-2 w-48 rounded-2xl border shadow-2xl py-2 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150 ${
                isDark
                  ? 'bg-[#282828] border-[#3a3a3a] text-white'
                  : 'bg-white border-gray-200 text-gray-900'
              }`}
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsCreateMenuOpen(false);
                  onOpenUploadModal();
                }}
                className={`w-full px-4 py-2.5 flex items-center gap-3.5 text-sm font-medium transition-colors cursor-pointer ${
                  isDark ? 'hover:bg-[#3a3a3a] text-gray-100' : 'hover:bg-gray-100 text-gray-900'
                }`}
              >
                <SquarePlay className={`w-5 h-5 shrink-0 ${isDark ? 'text-gray-300' : 'text-gray-600'}`} />
                <span>Upload video</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsCreateMenuOpen(false);
                  if (!isAuthenticated) {
                    navigate('/login', { state: { from: '/studio/go-live' } });
                    return;
                  }
                  navigate('/studio/go-live');
                }}
                className={`w-full px-4 py-2.5 flex items-center gap-3.5 text-sm font-medium transition-colors cursor-pointer ${
                  isDark ? 'hover:bg-[#3a3a3a] text-gray-100' : 'hover:bg-gray-100 text-gray-900'
                }`}
              >
                <Radio className="w-5 h-5 text-[#FF6A39] shrink-0" />
                <span>Go live</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsCreateMenuOpen(false);
                  onOpenCreateModal();
                }}
                className={`w-full px-4 py-2.5 flex items-center gap-3.5 text-sm font-medium transition-colors cursor-pointer ${
                  isDark ? 'hover:bg-[#3a3a3a] text-gray-100' : 'hover:bg-gray-100 text-gray-900'
                }`}
              >
                <SquarePen className={`w-5 h-5 shrink-0 ${isDark ? 'text-gray-300' : 'text-gray-600'}`} />
                <span>Create post</span>
              </button>
            </div>
          )}
        </div>

        {/* Notifications Popover Button */}
        <div className="relative">
          <button
            id="btn-notifications"
            type="button"
            onClick={() => {
              if (!isAuthenticated) {
                navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
                return;
              }
              setIsNotificationOpen(!isNotificationOpen);
            }}
            className={`w-9 h-9 rounded-full flex items-center justify-center relative transition-colors cursor-pointer ${
              isNotificationOpen
                ? 'bg-[#FF6A39]/20 text-[#FF6A39]'
                : isDark
                ? 'bg-[#14201C] hover:bg-[#1f2e29] border border-[#24312C] text-white'
                : 'hover:bg-gray-100 text-gray-800 border border-gray-200'
            }`}
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {isAuthenticated && unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#FF6A39] animate-pulse" />
            )}
          </button>

          {isAuthenticated && (
            <NotificationDropdown
              isOpen={isNotificationOpen}
              onClose={() => setIsNotificationOpen(false)}
              isDark={isDark}
            />
          )}
        </div>

        {/* Direct Messages Quick Link */}
        <button
          id="btn-header-messages"
          type="button"
          onClick={() => {
            if (!isAuthenticated) {
              navigate('/login', { state: { from: '/messages' } });
              return;
            }
            navigate('/messages');
          }}
          className={`hidden sm:flex w-9 h-9 rounded-full items-center justify-center transition-colors cursor-pointer ${
            isDark
              ? 'bg-[#14201C] hover:bg-[#1f2e29] border border-[#24312C] text-white'
              : 'hover:bg-gray-100 text-gray-800 border border-gray-200'
          }`}
          title="Direct Messages"
        >
          <MessageSquare className="w-4 h-4" />
        </button>

        {/* User Profile Dropdown or Sign In */}
        {isAuthenticated ? (
          <ProfileDropdown
            config={config}
            isDark={isDark}
            onOpenCustomizer={onOpenCustomizer}
            onOpenAiModal={onOpenAiModal}
            onOpenBuyPoints={() => setIsHypeModalOpen(true)}
          />
        ) : (
          <button
            id="btn-header-signin"
            type="button"
            onClick={() =>
              navigate('/login', {
                state: { from: `${location.pathname}${location.search}` }
              })
            }
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FF6A39] hover:bg-[#ff7e54] text-white text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In</span>
          </button>
        )}
      </div>

      {/* Global Hype Points Modal */}
      <HypePointsModal
        isOpen={isHypeModalOpen}
        onClose={() => setIsHypeModalOpen(false)}
        isDark={isDark}
      />
    </header>
  );
};

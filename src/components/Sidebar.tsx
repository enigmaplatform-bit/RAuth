import React, { useState, useEffect, useCallback } from 'react';
import {
  Home,
  Compass,
  Tv,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  User,
  History,
  ListVideo,
  Clock,
  ThumbsUp,
  Radio,
  Flame,
  Swords,
  Video,
  Settings,
  Sparkles,
  LayoutDashboard,
  Coins,
  RotateCcw,
  BookOpen,
  Flag,
  Download,
  GraduationCap,
  Music2,
  Film,
  Gamepad2,
  Mic,
  Puzzle,
  Crown,
  Headphones,
  Smile,
  FlaskConical,
  Shield
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { SIDEBAR_FOOTER_GROUP_1, SIDEBAR_FOOTER_GROUP_2 } from '../data/platformInfo';
import { ThemeConfig, LandscapeStream } from '../types';
import { useAuthStore } from '../stores/useAuthStore';
import { useSafetyStore } from '../stores/useSafetyStore';
import { getSubscriptions, getLandscapeStreams, SubscriptionChannelItem } from '../data/api';
import { isDemoModeEnabled, isSupabaseConfigured } from '../lib/supabase';

const DEMO_SUBSCRIPTIONS: SubscriptionChannelItem[] = [
  {
    id: 'demo-sub-1',
    name: 'Code With Antonio',
    handle: '@codewithantonio',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
    verified: true,
    hasNew: true
  },
  {
    id: 'demo-sub-2',
    name: 'Mykro wave TV JM Politics',
    handle: '@mykrowavetvjmpolitics',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    verified: true,
    hasNew: true
  },
  {
    id: 'demo-sub-3',
    name: 'Mykro Wave TV JM Local',
    handle: '@mykrowavetvjmlocal',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    verified: true,
    hasNew: true
  },
  {
    id: 'demo-sub-4',
    name: 'Relentless',
    handle: '@relentless',
    avatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=100&auto=format&fit=crop&q=80',
    verified: true,
    hasNew: false
  }
];

const DEMO_SUGGESTED_LIVE = [
  { id: 'live-binkyana', name: 'binkyana', sub: 'bink', viewers: '193', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&auto=format&fit=crop&q=80' },
  { id: 'live-sdt882', name: 'sdt882', sub: 'sdt882', viewers: '104', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&auto=format&fit=crop&q=80' },
  { id: 'live-matthooman', name: 'matthooman', sub: 'matthooman', viewers: '295', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80' },
  { id: 'live-barrplays', name: 'barrplays', sub: 'BarrPlays', viewers: '90', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=80&auto=format&fit=crop&q=80' },
  { id: 'live-sanja', name: 'sanja_wore...', sub: 'Sanja', viewers: '108', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80&auto=format&fit=crop&q=80' },
  { id: 'live-riqueson', name: 'riqueson54', sub: 'riqueson54', viewers: '125', avatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=80&auto=format&fit=crop&q=80' }
];

interface SidebarProps {
  config: ThemeConfig;
  isOpen: boolean;
  onSelectCategory: (cat: string) => void;
  onOpenCustomizer?: () => void;
  onOpenAiModal?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  config,
  isOpen,
  onSelectCategory,
  onOpenCustomizer,
  onOpenAiModal
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isDark = config.themeMode === 'dark';
  const isDemo = isDemoModeEnabled && !isSupabaseConfigured;
  const { user, isAuthenticated } = useAuthStore();

  const [showAllYou, setShowAllYou] = useState(true);
  const [showAllExplore, setShowAllExplore] = useState(true);
  const [subscriptions, setSubscriptions] = useState<SubscriptionChannelItem[]>(
    isDemo ? DEMO_SUBSCRIPTIONS : []
  );
  const [liveCreators, setLiveCreators] = useState<LandscapeStream[]>([]);
  const [isRefreshingLive, setIsRefreshingLive] = useState(false);

  const loadLiveCreators = useCallback(async () => {
    setIsRefreshingLive(true);
    try {
      const streams = await getLandscapeStreams({ page: 1, pageSize: 8 });
      setLiveCreators(streams);
    } finally {
      setIsRefreshingLive(false);
    }
  }, []);

  useEffect(() => {
    void loadLiveCreators();
  }, [loadLiveCreators]);

  useEffect(() => {
    if (isDemo) {
      setSubscriptions(DEMO_SUBSCRIPTIONS);
      return;
    }
    if (!isAuthenticated || !user?.id) {
      setSubscriptions([]);
      return;
    }
    let active = true;
    void getSubscriptions(user.id, { page: 1, pageSize: 20 }).then((subs) => {
      if (active) setSubscriptions(subs);
    });
    return () => {
      active = false;
    };
  }, [isDemo, isAuthenticated, user?.id]);

  const isActive = (path: string) => location.pathname === path;
  const myChannelPath = user?.handle
    ? `/channel/@${user.handle.replace(/^@+/, '')}`
    : '/login';

  if (!isOpen) {
    // Mini sidebar for collapsed state
    return (
      <aside
        id="yt-mini-sidebar"
        className={`fixed top-14 left-0 bottom-0 w-18 z-40 hidden md:flex flex-col items-center py-3 border-r transition-colors ${
          isDark ? 'bg-[#0f0f0f] border-[#2a2a2a] text-white' : 'bg-white border-gray-200 text-gray-900'
        }`}
      >
        <button
          onClick={() => navigate('/')}
          className={`w-14 py-3 flex flex-col items-center gap-1 rounded-lg text-[10px] font-medium transition-colors ${
            isActive('/')
              ? isDark
                ? 'bg-[#272727] text-white font-semibold'
                : 'bg-gray-100 text-black font-semibold'
              : isDark
              ? 'hover:bg-[#272727] text-gray-400 hover:text-white'
              : 'hover:bg-gray-50 text-gray-600'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </button>

        <button
          onClick={() => navigate('/streams')}
          className={`w-14 py-3 flex flex-col items-center gap-1 rounded-lg text-[10px] font-medium transition-colors ${
            isActive('/streams')
              ? 'bg-[#FF6A39]/20 text-[#FF6A39] font-bold border border-[#FF6A39]/30'
              : isDark
              ? 'hover:bg-[#272727] text-gray-400 hover:text-white'
              : 'hover:bg-gray-50 text-gray-600'
          }`}
        >
          <Radio className="w-5 h-5 text-[#FF6A39]" />
          <span>Live</span>
        </button>

        <button
          onClick={() => navigate('/shorts')}
          className={`w-14 py-3 flex flex-col items-center gap-1 rounded-lg text-[10px] font-medium transition-colors ${
            isActive('/shorts')
              ? isDark
                ? 'bg-[#272727] text-white font-semibold'
                : 'bg-gray-100 text-black font-semibold'
              : isDark
              ? 'hover:bg-[#272727] text-gray-400 hover:text-white'
              : 'hover:bg-gray-50 text-gray-600'
          }`}
        >
          <Flame className="w-5 h-5 text-[#FF6A39]" />
          <span>Klips</span>
        </button>

        <button
          onClick={() => navigate('/explore')}
          className={`w-14 py-3 flex flex-col items-center gap-1 rounded-lg text-[10px] font-medium transition-colors ${
            isActive('/explore')
              ? isDark
                ? 'bg-[#272727] text-white font-semibold'
                : 'bg-gray-100 text-black font-semibold'
              : isDark
              ? 'hover:bg-[#272727] text-gray-400 hover:text-white'
              : 'hover:bg-gray-50 text-gray-600'
          }`}
        >
          <Compass className="w-5 h-5 text-rose-500" />
          <span>Explore</span>
        </button>

        <button
          onClick={() => navigate('/articles')}
          className={`w-14 py-3 flex flex-col items-center gap-1 rounded-lg text-[10px] font-medium transition-colors ${
            isActive('/articles') || location.pathname.startsWith('/articles/')
              ? isDark
                ? 'bg-[#272727] text-white font-semibold'
                : 'bg-gray-100 text-black font-semibold'
              : isDark
              ? 'hover:bg-[#272727] text-gray-400 hover:text-white'
              : 'hover:bg-gray-50 text-gray-600'
          }`}
        >
          <BookOpen className="w-5 h-5 text-sky-400" />
          <span>Articles</span>
        </button>
      </aside>
    );
  }

  return (
    <aside
      id="yt-full-sidebar"
      className={`fixed top-14 left-0 bottom-0 w-60 z-40 overflow-y-auto px-3 py-3 border-r transition-colors ${
        isDark
          ? 'bg-[#0f0f0f] border-[#2a2a2a] text-white'
          : 'bg-white border-gray-200 text-gray-900'
      }`}
    >
      {/* Primary Section */}
      <div className="pb-3 mb-3 border-b border-[#2a2a2a] flex flex-col gap-1">
        <button
          onClick={() => {
            navigate('/');
            onSelectCategory('All');
          }}
          className={`w-full flex items-center gap-5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
            isActive('/')
              ? isDark
                ? 'bg-[#272727] text-white font-medium'
                : 'bg-gray-100 text-black font-semibold'
              : isDark
              ? 'hover:bg-[#272727] text-gray-300 opacity-90'
              : 'hover:bg-gray-100 text-gray-800'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </button>

        {/* Pro Streams Feature */}
        <button
          onClick={() => navigate('/streams')}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
            isActive('/streams')
              ? isDark
                ? 'bg-[#272727] text-white font-semibold'
                : 'bg-gray-100 text-black font-semibold'
              : isDark
              ? 'hover:bg-[#272727] text-gray-300'
              : 'hover:bg-gray-100 text-gray-800'
          }`}
        >
          <div className="flex items-center gap-4">
            <Radio className="w-5 h-5 text-[#FF6A39]" />
            <span>Streams</span>
          </div>
          <span className="text-[10px] px-1.5 py-0.2 rounded bg-red-600 text-white font-bold uppercase tracking-wider">
            LIVE
          </span>
        </button>

        {/* Klips / For Me */}
        <button
          onClick={() => navigate('/shorts')}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
            isActive('/shorts')
              ? isDark
                ? 'bg-[#272727] text-white font-semibold'
                : 'bg-gray-100 text-black font-semibold'
              : isDark
              ? 'hover:bg-[#272727] text-gray-300 opacity-90'
              : 'hover:bg-gray-100 text-gray-800'
          }`}
        >
          <div className="flex items-center gap-4">
            <Flame className="w-5 h-5 text-[#FF6A39]" />
            <span>Klips</span>
          </div>
        </button>

        {/* Explore Photos */}
        <button
          onClick={() => navigate('/explore')}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
            isActive('/explore')
              ? isDark
                ? 'bg-[#272727] text-white font-semibold'
                : 'bg-gray-100 text-black font-semibold'
              : isDark
              ? 'hover:bg-[#272727] text-gray-300 opacity-90'
              : 'hover:bg-gray-100 text-gray-800'
          }`}
        >
          <div className="flex items-center gap-4">
            <Compass className="w-5 h-5 text-rose-500" />
            <span>Explore Photos</span>
          </div>
        </button>

        {/* Live Arena Battles */}
        <button
          onClick={() => navigate('/battles')}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
            isActive('/battles')
              ? isDark
                ? 'bg-[#272727] text-white font-semibold'
                : 'bg-gray-100 text-black font-semibold'
              : isDark
              ? 'hover:bg-[#272727] text-gray-300 opacity-90'
              : 'hover:bg-gray-100 text-gray-800'
          }`}
        >
          <div className="flex items-center gap-4">
            <Swords className="w-5 h-5 text-amber-400" />
            <span>Live Battles</span>
          </div>
          <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold font-mono">
            ARENA
          </span>
        </button>

        {/* Articles · Read */}
        <button
          onClick={() => navigate('/articles')}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
            isActive('/articles') || location.pathname.startsWith('/articles/')
              ? isDark
                ? 'bg-[#272727] text-white font-semibold'
                : 'bg-gray-100 text-black font-semibold'
              : isDark
              ? 'hover:bg-[#272727] text-gray-300 opacity-90'
              : 'hover:bg-gray-100 text-gray-800'
          }`}
        >
          <div className="flex items-center gap-4">
            <BookOpen className="w-5 h-5 text-sky-400" />
            <span>Articles</span>
          </div>
          <span className="text-[10px] px-1.5 py-0.2 rounded bg-sky-500/15 text-sky-400 font-bold uppercase tracking-wider">
            Read
          </span>
        </button>

        {/* Get Coins Pink/Red Button (Matching Screenshot 1) */}
        <div className="pt-2 px-1">
          <button
            onClick={() => navigate('/studio')}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#FE2C55] to-[#FF2B54] hover:opacity-90 active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#FE2C55]/25 transition-all cursor-pointer"
          >
            <Coins className="w-4 h-4 fill-white/20" />
            <span>Get Coins</span>
          </button>
        </div>
      </div>

      {/* Social & Library Section */}
      <div className="pb-3 mb-3 border-b border-[#2a2a2a] flex flex-col gap-1">
        <div className="px-3 mb-1 text-xs font-bold text-gray-400 uppercase tracking-wider">
          Social &amp; Studio
        </div>

        <button
          onClick={() => navigate('/messages')}
          className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
            isActive('/messages')
              ? isDark
                ? 'bg-[#272727] text-white font-semibold'
                : 'bg-gray-100 text-black font-semibold'
              : isDark
              ? 'hover:bg-[#272727] text-gray-300'
              : 'hover:bg-gray-100 text-gray-800'
          }`}
        >
          <History className="w-5 h-5 text-emerald-400" />
          <span>Direct Messages</span>
        </button>

        <button
          onClick={() => navigate('/bookmarks')}
          className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
            isActive('/bookmarks')
              ? isDark
                ? 'bg-[#272727] text-white font-semibold'
                : 'bg-gray-100 text-black font-semibold'
              : isDark
              ? 'hover:bg-[#272727] text-gray-300'
              : 'hover:bg-gray-100 text-gray-800'
          }`}
        >
          <ThumbsUp className="w-5 h-5 text-purple-400" />
          <span>Saved Collections</span>
        </button>

        <button
          onClick={() => navigate('/notifications')}
          className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
            isActive('/notifications')
              ? isDark
                ? 'bg-[#272727] text-white font-semibold'
                : 'bg-gray-100 text-black font-semibold'
              : isDark
              ? 'hover:bg-[#272727] text-gray-300'
              : 'hover:bg-gray-100 text-gray-800'
          }`}
        >
          <Clock className="w-5 h-5 text-[#FF6A39]" />
          <span>Activity Feed</span>
        </button>

        <button
          onClick={() => navigate('/studio')}
          className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
            isActive('/studio')
              ? isDark
                ? 'bg-[#272727] text-white font-semibold'
                : 'bg-gray-100 text-black font-semibold'
              : isDark
              ? 'hover:bg-[#272727] text-gray-300'
              : 'hover:bg-gray-100 text-gray-800'
          }`}
        >
          <LayoutDashboard className="w-5 h-5 text-rose-400" />
          <span>Creator Studio</span>
        </button>

        {user?.isAdmin && (
          <button
            onClick={() => navigate('/admin')}
            className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              isActive('/admin')
                ? isDark
                  ? 'bg-[#272727] text-white'
                  : 'bg-gray-100 text-black'
                : isDark
                ? 'hover:bg-[#272727] text-[#FF6A39]'
                : 'hover:bg-gray-100 text-[#FF6A39]'
            }`}
          >
            <Shield className="w-5 h-5 text-[#FF6A39]" />
            <span>Admin Console</span>
          </button>
        )}
      </div>

      {/* Suggested LIVE creators Section */}
      <div className="pb-3 mb-3 border-b border-[#2a2a2a]">
        <div className="flex items-center justify-between px-3 mb-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
          <span className="flex items-center gap-1.5">Suggested LIVE creators</span>
          <button
            type="button"
            onClick={() => void loadLiveCreators()}
            className="hover:text-white transition-colors cursor-pointer"
            title="Refresh live creators"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isRefreshingLive ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="space-y-1">
          {liveCreators.length > 0 ? (
            liveCreators.map((stream) => (
              <button
                key={stream.id}
                type="button"
                onClick={() => navigate(`/watch/${stream.id}`)}
                className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-sm transition-colors cursor-pointer group ${
                  isDark ? 'hover:bg-[#272727] text-gray-300' : 'hover:bg-gray-100 text-gray-800'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate min-w-0">
                  <div className="relative shrink-0">
                    <img
                      src={stream.streamerAvatar}
                      alt={stream.streamerName}
                      className="w-7 h-7 rounded-full object-cover p-[1px] ring-2 ring-[#FE2C55]"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 px-0.5 bg-[#FE2C55] text-white text-[7px] font-black rounded tracking-tighter">
                      LIVE
                    </span>
                  </div>
                  <div className="text-left truncate">
                    <p className="truncate text-xs font-bold text-white/90 group-hover:text-white leading-tight">
                      {stream.streamerName}
                    </p>
                    <p className="truncate text-[10px] text-gray-400 leading-tight">
                      {stream.category}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-gray-400 group-hover:text-white shrink-0 ml-2">
                  {stream.viewers.replace(' viewers', '')}
                </span>
              </button>
            ))
          ) : isDemo ? (
            DEMO_SUGGESTED_LIVE.map((creator) => (
              <button
                key={creator.id}
                type="button"
                onClick={() => navigate('/streams')}
                className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-sm transition-colors cursor-pointer group ${
                  isDark ? 'hover:bg-[#272727] text-gray-300' : 'hover:bg-gray-100 text-gray-800'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate min-w-0">
                  <div className="relative shrink-0">
                    <img
                      src={creator.avatar}
                      alt={creator.name}
                      className="w-7 h-7 rounded-full object-cover p-[1px] ring-2 ring-[#FE2C55]"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 px-0.5 bg-[#FE2C55] text-white text-[7px] font-black rounded tracking-tighter">
                      LIVE
                    </span>
                  </div>
                  <div className="text-left truncate">
                    <p className="truncate text-xs font-bold text-white/90 group-hover:text-white leading-tight">
                      {creator.name}
                    </p>
                    <p className="truncate text-[10px] text-gray-400 leading-tight">
                      {creator.sub}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-gray-400 group-hover:text-white shrink-0 ml-2">
                  {creator.viewers}
                </span>
              </button>
            ))
          ) : (
            <p className="px-3 py-2 text-xs text-gray-500">
              No live broadcasts right now.
            </p>
          )}
        </div>
      </div>

      {/* Subscriptions Section */}
      <div className="pb-3 mb-3 border-b border-[#2a2a2a]">
        <div className="flex items-center justify-between px-3 mb-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
          <span>Subscriptions</span>
        </div>

        <div className="flex flex-col gap-1">
          {subscriptions.length > 0 ? (
            subscriptions.map((channel) => {
              const targetPath = `/channel/${channel.handle.startsWith('@') ? channel.handle : `@${channel.handle}`}`;
              const active = isActive(targetPath);
              return (
                <button
                  key={channel.id}
                  type="button"
                  onClick={() => navigate(targetPath)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                    active
                      ? isDark
                        ? 'bg-[#272727] text-white font-semibold'
                        : 'bg-gray-100 text-black font-semibold'
                      : isDark
                      ? 'hover:bg-[#272727] text-gray-300'
                      : 'hover:bg-gray-100 text-gray-800'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={channel.avatar}
                      alt={channel.name}
                      className="w-6 h-6 rounded-full object-cover shrink-0"
                    />
                    <span className="truncate text-[13px] font-medium">{channel.name}</span>
                  </div>
                  {channel.hasNew && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#3ea6ff] shrink-0 ml-2" />
                  )}
                </button>
              );
            })
          ) : isAuthenticated || isDemo ? (
            <p className="px-3 py-2 text-xs text-gray-500">
              Follow creators to see them here.
            </p>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="mx-3 my-1 px-3 py-1.5 rounded-lg bg-[#1c1c1c] hover:bg-[#272727] text-xs font-semibold text-[#FF6A39] text-left cursor-pointer transition-colors"
            >
              Sign in to view subscriptions
            </button>
          )}
        </div>
      </div>

      {/* You Section */}
      <div className="pb-3 mb-3 border-b border-[#2a2a2a]">
        <button
          type="button"
          onClick={() => navigate(myChannelPath)}
          className={`w-full flex items-center gap-2 px-3 py-1.5 mb-1 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
            isDark ? 'text-white hover:bg-[#272727]' : 'text-gray-900 hover:bg-gray-100'
          }`}
        >
          <span>You</span>
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </button>

        <div className="flex flex-col gap-1">
          {[
            { label: 'Your channel', path: myChannelPath, icon: <User className="w-5 h-5" /> },
            { label: 'History', path: '/library/history', icon: <History className="w-5 h-5" /> },
            { label: 'Playlists', path: '/library/playlists', icon: <ListVideo className="w-5 h-5" /> },
            { label: 'Watch later', path: '/library/watch-later', icon: <Clock className="w-5 h-5" /> },
            { label: 'Liked videos', path: '/library/liked-videos', icon: <ThumbsUp className="w-5 h-5" /> },
            { label: 'Your videos', path: '/library/your-videos', icon: <Video className="w-5 h-5" /> },
            { label: 'Downloads', path: '/library/downloads', icon: <Download className="w-5 h-5" /> },
            { label: 'Courses', path: '/library/courses', icon: <GraduationCap className="w-5 h-5" /> }
          ]
            .slice(0, showAllYou ? 8 : 4)
            .map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                  isActive(item.path)
                    ? isDark
                      ? 'bg-[#272727] text-white font-semibold'
                      : 'bg-gray-100 text-black font-semibold'
                    : isDark
                    ? 'hover:bg-[#272727] text-gray-300 opacity-90'
                    : 'hover:bg-gray-100 text-gray-800'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}

          <button
            type="button"
            onClick={() => setShowAllYou((prev) => !prev)}
            className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
              isDark ? 'hover:bg-[#272727] text-gray-300 opacity-90' : 'hover:bg-gray-100 text-gray-800'
            }`}
          >
            {showAllYou ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            <span>{showAllYou ? 'Show less' : 'Show more'}</span>
          </button>
        </div>
      </div>

      {/* Explore Section */}
      <div className="pb-3 mb-3 border-b border-[#2a2a2a]">
        <div className="px-3 mb-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
          Explore
        </div>

        <div className="flex flex-col gap-1">
          {[
            {
              label: 'Music',
              activePath: '',
              onClick: () => {
                onSelectCategory('Music');
                navigate('/');
              },
              icon: <Music2 className="w-5 h-5" />
            },
            {
              label: 'Movies & TV',
              activePath: '/library/movies-tv',
              onClick: () => navigate('/library/movies-tv'),
              icon: <Film className="w-5 h-5" />
            },
            {
              label: 'Live',
              activePath: '/streams',
              onClick: () => navigate('/streams'),
              icon: <Radio className="w-5 h-5" />
            },
            {
              label: 'Gaming',
              activePath: '',
              onClick: () => {
                onSelectCategory('Gaming');
                navigate('/');
              },
              icon: <Gamepad2 className="w-5 h-5" />
            },
            {
              label: 'Podcasts',
              activePath: '',
              onClick: () => {
                onSelectCategory('Podcasts');
                navigate('/');
              },
              icon: <Mic className="w-5 h-5" />
            },
            {
              label: 'Playables',
              activePath: '/library/playables',
              onClick: () => navigate('/library/playables'),
              icon: <Puzzle className="w-5 h-5" />
            },
            {
              label: 'Memberships',
              activePath: '/library/memberships',
              onClick: () => navigate('/library/memberships'),
              icon: <Crown className="w-5 h-5" />
            }
          ]
            .slice(0, showAllExplore ? 7 : 4)
            .map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                  item.activePath && isActive(item.activePath)
                    ? isDark
                      ? 'bg-[#272727] text-white font-semibold'
                      : 'bg-gray-100 text-black font-semibold'
                    : isDark
                    ? 'hover:bg-[#272727] text-gray-300 opacity-90'
                    : 'hover:bg-gray-100 text-gray-800'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}

          <button
            type="button"
            onClick={() => setShowAllExplore((prev) => !prev)}
            className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
              isDark ? 'hover:bg-[#272727] text-gray-300 opacity-90' : 'hover:bg-gray-100 text-gray-800'
            }`}
          >
            {showAllExplore ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            <span>{showAllExplore ? 'Show less' : 'Show more'}</span>
          </button>
        </div>
      </div>

      {/* More from Rauth Section */}
      <div className="pb-3 mb-3 border-b border-[#2a2a2a]">
        <div className="px-3 mb-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
          More from Rauth
        </div>

        <div className="flex flex-col gap-1">
          {[
            { label: 'Rauth Premium', path: '/info/rauth-premium', icon: <Sparkles className="w-5 h-5 text-[#FF6A39]" /> },
            { label: 'Rauth TV', path: '/info/rauth-tv', icon: <Tv className="w-5 h-5 text-[#FF6A39]" /> },
            { label: 'Rauth Music', path: '/info/rauth-music', icon: <Headphones className="w-5 h-5 text-[#FF6A39]" /> },
            { label: 'Rauth Kids', path: '/info/rauth-kids', icon: <Smile className="w-5 h-5 text-[#FF6A39]" /> },
            { label: 'Rauth Labs', path: '/info/test-new-features', icon: <FlaskConical className="w-5 h-5 text-[#FF6A39]" /> }
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                isActive(item.path)
                  ? isDark
                    ? 'bg-[#272727] text-white font-semibold'
                    : 'bg-gray-100 text-black font-semibold'
                  : isDark
                  ? 'hover:bg-[#272727] text-gray-300 opacity-90'
                  : 'hover:bg-gray-100 text-gray-800'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Library Section */}
      <div className="pb-3 mb-3 border-b border-[#2a2a2a]">
        <div className="px-3 mb-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
          Library
        </div>

        <div className="flex flex-col gap-1">
          <button
            onClick={() => onOpenAiModal?.()}
            className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer text-amber-300 ${
              isDark ? 'hover:bg-[#272727]' : 'hover:bg-gray-100'
            }`}
          >
            <Sparkles className="w-5 h-5 text-amber-400" />
            <span>Rauth AI Assistant</span>
          </button>

          <button
            onClick={onOpenCustomizer}
            className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg text-sm font-normal transition-colors cursor-pointer ${
              isDark ? 'hover:bg-[#272727] text-gray-300 opacity-90' : 'hover:bg-gray-100 text-gray-800'
            }`}
          >
            <Settings className="w-5 h-5 text-gray-400" />
            <span>Settings</span>
          </button>

          <button
            onClick={() => navigate('/info/report-history')}
            className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg text-sm font-normal transition-colors cursor-pointer ${
              isActive('/info/report-history')
                ? isDark
                  ? 'bg-[#272727] text-white font-semibold'
                  : 'bg-gray-100 text-black font-semibold'
                : isDark
                ? 'hover:bg-[#272727] text-gray-300 opacity-90'
                : 'hover:bg-gray-100 text-gray-800'
            }`}
          >
            <Flag className="w-5 h-5 text-gray-400" />
            <span>Report history</span>
          </button>
        </div>
      </div>

      {/* Footer Information & Policy Links */}
      <div className="px-3 pt-1 pb-6 space-y-3 text-[12px] leading-snug">
        <div className="flex flex-wrap gap-x-2 gap-y-1">
          {SIDEBAR_FOOTER_GROUP_1.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => navigate(`/info/${item.slug}`)}
              className={`font-semibold transition-colors cursor-pointer text-left ${
                isActive(`/info/${item.slug}`)
                  ? 'text-[#FF6A39]'
                  : isDark
                  ? 'text-gray-400 hover:text-white'
                  : 'text-gray-600 hover:text-black'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-x-2 gap-y-1">
          {SIDEBAR_FOOTER_GROUP_2.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => navigate(`/info/${item.slug}`)}
              className={`font-semibold transition-colors cursor-pointer text-left ${
                isActive(`/info/${item.slug}`)
                  ? 'text-[#FF6A39]'
                  : isDark
                  ? 'text-gray-400 hover:text-white'
                  : 'text-gray-600 hover:text-black'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => useSafetyStore.getState().openCookieSettings()}
            className={`font-semibold transition-colors cursor-pointer text-left ${
              isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-black'
            }`}
          >
            Cookie Settings
          </button>
        </div>

        <p className="text-[11px] text-gray-500 pt-1">
          © 2026 Rauth
        </p>
      </div>
    </aside>
  );
};

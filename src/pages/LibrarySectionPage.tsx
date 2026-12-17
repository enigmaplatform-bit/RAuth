import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  History,
  ListVideo,
  Clock,
  ThumbsUp,
  Video,
  Download,
  GraduationCap,
  Film,
  Gamepad2,
  Crown,
  Play,
  ArrowLeft,
  CheckCircle2,
  Trash2,
  LogIn
} from 'lucide-react';
import { ThemeConfig, VideoPost, UserSubscription } from '../types';
import { getUserLibraryVideos } from '../data/api';
import { useAuthStore } from '../stores/useAuthStore';
import { monetizationStore } from '../data/monetizationStore';
import { isDemoModeEnabled, isSupabaseConfigured } from '../lib/supabase';

interface LibrarySectionPageProps {
  config: ThemeConfig;
}

interface SectionMeta {
  title: string;
  subtitle: string;
  emptyText: string;
  icon: React.ReactNode;
  requiresAuth?: boolean;
}

const SECTION_META: Record<string, SectionMeta> = {
  history: {
    title: 'Watch history',
    subtitle: 'Videos, streams, and replays you recently watched on Rauth.',
    emptyText: 'No watch history yet. Open any video to start building your history.',
    icon: <History className="w-6 h-6 text-[#FF6A39]" />,
    requiresAuth: true
  },
  playlists: {
    title: 'Playlists',
    subtitle: 'Curated collections and saved multi-video series.',
    emptyText: 'No saved playlists yet. Bookmark videos to build your collection.',
    icon: <ListVideo className="w-6 h-6 text-[#FF6A39]" />,
    requiresAuth: true
  },
  'watch-later': {
    title: 'Watch later',
    subtitle: 'Queued videos and deep dives saved for your next viewing session.',
    emptyText: 'Your Watch later queue is empty.',
    icon: <Clock className="w-6 h-6 text-[#FF6A39]" />,
    requiresAuth: true
  },
  'liked-videos': {
    title: 'Liked videos',
    subtitle: 'Videos and streams you have given a thumbs-up.',
    emptyText: 'You have not liked any videos yet.',
    icon: <ThumbsUp className="w-6 h-6 text-[#FF6A39]" />,
    requiresAuth: true
  },
  'your-videos': {
    title: 'Your videos',
    subtitle: 'Manage your channel uploads, drafts, and visibility in Creator Studio.',
    emptyText: 'No uploaded videos found.',
    icon: <Video className="w-6 h-6 text-[#FF6A39]" />,
    requiresAuth: true
  },
  downloads: {
    title: 'Downloads',
    subtitle: 'Offline-ready videos cached locally for uninterrupted viewing.',
    emptyText: 'No offline downloads yet.',
    icon: <Download className="w-6 h-6 text-[#FF6A39]" />,
    requiresAuth: true
  },
  courses: {
    title: 'Courses',
    subtitle: 'Structured multi-part tutorials, engineering series, and creator masterclasses.',
    emptyText: 'No courses available right now.',
    icon: <GraduationCap className="w-6 h-6 text-[#FF6A39]" />
  },
  'movies-tv': {
    title: 'Movies & TV',
    subtitle: 'Feature documentaries, original specials, and serialized shows on Rauth.',
    emptyText: 'No Movies & TV titles found.',
    icon: <Film className="w-6 h-6 text-[#FF6A39]" />
  },
  playables: {
    title: 'Playables',
    subtitle: 'Instant browser mini-games, interactive challenges, and arcade leaderboards.',
    emptyText: 'No Playables available right now.',
    icon: <Gamepad2 className="w-6 h-6 text-[#FF6A39]" />
  },
  memberships: {
    title: 'Memberships',
    subtitle: 'Active creator channel memberships, supporter badges, and exclusive perks.',
    emptyText: 'You have no active creator memberships yet.',
    icon: <Crown className="w-6 h-6 text-[#FF6A39]" />,
    requiresAuth: true
  }
};

const DEMO_PLAYABLES_CATALOG = [
  {
    id: 'play-stack',
    title: 'Neon Stack Blitz',
    genre: 'Arcade',
    players: '14.2K playing',
    thumb: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600&auto=format&fit=crop&q=80'
  },
  {
    id: 'play-trivia',
    title: 'Creator Trivia Arena',
    genre: 'Quiz',
    players: '8.7K playing',
    thumb: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=600&auto=format&fit=crop&q=80'
  },
  {
    id: 'play-drift',
    title: 'Apex Drift Sprint',
    genre: 'Racing',
    players: '19.4K playing',
    thumb: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80'
  }
];

export const LibrarySectionPage: React.FC<LibrarySectionPageProps> = ({ config }) => {
  const { section } = useParams<{ section?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const isDark = config.themeMode === 'dark';
  const isDemo = isDemoModeEnabled && !isSupabaseConfigured;
  const { user, isAuthenticated } = useAuthStore();

  const activeKey = section && SECTION_META[section] ? section : 'history';
  const meta = SECTION_META[activeKey];

  const [posts, setPosts] = useState<VideoPost[]>([]);
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [activePlayable, setActivePlayable] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userSubscriptions, setUserSubscriptions] = useState<UserSubscription[]>(() =>
    monetizationStore.getUserSubscriptions()
  );

  useEffect(() => {
    const unsub = monetizationStore.subscribe(() => {
      setUserSubscriptions(monetizationStore.getUserSubscriptions());
    });
    return unsub;
  }, []);

  useEffect(() => {
    let active = true;
    setRemovedIds([]);
    setActivePlayable(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (activeKey === 'playables') {
      setIsLoading(false);
      setPosts([]);
      return;
    }

    if (activeKey === 'memberships') {
      setPosts([]);
      if (isAuthenticated) {
        setIsLoading(true);
        void monetizationStore.refreshFromServer().finally(() => {
          if (active) {
            setUserSubscriptions(monetizationStore.getUserSubscriptions());
            setIsLoading(false);
          }
        });
      } else {
        setIsLoading(false);
      }
      return;
    }

    if (meta.requiresAuth && !isAuthenticated && !isDemo) {
      setPosts([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    getUserLibraryVideos(activeKey, user?.id)
      .then((res) => {
        if (active) setPosts(res);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeKey, user?.id, isAuthenticated, isDemo, meta.requiresAuth]);

  const items = posts.filter((p) => !p.isSponsored && !removedIds.includes(p.id));
  const needsAuthPrompt = Boolean(meta.requiresAuth && !isAuthenticated && !isDemo);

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

        <div
          className={`rounded-2xl border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            isDark ? 'bg-[#141414] border-[#262626]' : 'bg-white border-gray-200'
          }`}
        >
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#FF6A39]/15 flex items-center justify-center shrink-0">
              {meta.icon}
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight">{meta.title}</h1>
              <p className={`text-sm mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                {meta.subtitle}
              </p>
            </div>
          </div>

          {activeKey === 'your-videos' && (
            <button
              type="button"
              onClick={() => navigate('/studio')}
              className="px-4 py-2.5 rounded-xl bg-[#FF6A39] hover:bg-[#ff7d54] text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
            >
              Open Creator Studio
            </button>
          )}
        </div>

        {needsAuthPrompt ? (
          <div
            className={`rounded-2xl border p-12 text-center space-y-4 ${
              isDark ? 'bg-[#141414] border-[#262626]' : 'bg-white border-gray-200'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-[#FF6A39]/15 text-[#FF6A39] flex items-center justify-center mx-auto">
              <LogIn className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold">Sign in to view {meta.title.toLowerCase()}</h2>
              <p className={`text-xs max-w-md mx-auto ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Your personal library, saved collections, and channel memberships sync securely to your Rauth account.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                navigate('/login', { state: { from: `${location.pathname}${location.search}` } })
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF6A39] hover:bg-[#ff7d54] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className={`rounded-2xl border overflow-hidden animate-pulse ${
                  isDark ? 'bg-[#141414] border-[#262626]' : 'bg-white border-gray-200'
                }`}
              >
                <div className={`aspect-video ${isDark ? 'bg-[#202020]' : 'bg-gray-200'}`} />
                <div className="p-4 space-y-2.5">
                  <div className={`h-4 rounded w-4/5 ${isDark ? 'bg-[#222222]' : 'bg-gray-200'}`} />
                  <div className={`h-3 rounded w-1/2 ${isDark ? 'bg-[#222222]' : 'bg-gray-200'}`} />
                </div>
              </div>
            ))}
          </div>
        ) : activeKey === 'playables' ? (
          isDemo ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {DEMO_PLAYABLES_CATALOG.map((game) => {
                const isLaunched = activePlayable === game.id;
                return (
                  <div
                    key={game.id}
                    className={`rounded-2xl border overflow-hidden ${
                      isDark ? 'bg-[#141414] border-[#262626]' : 'bg-white border-gray-200'
                    }`}
                  >
                    <div className="relative aspect-video bg-black">
                      <img
                        src={game.thumb}
                        alt={game.title}
                        className="w-full h-full object-cover opacity-85"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold uppercase">
                        {game.genre}
                      </span>
                    </div>
                    <div className="p-4 space-y-3">
                      <div>
                        <h2 className="text-base font-bold">{game.title}</h2>
                        <p className="text-xs text-gray-400">{game.players}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActivePlayable(isLaunched ? null : game.id)}
                        className={`w-full py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          isLaunched
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#FF6A39] hover:bg-[#ff7d54] text-white'
                        }`}
                      >
                        {isLaunched ? 'Session Running · Exit' : 'Play Now'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              className={`rounded-2xl border p-12 text-center space-y-3 ${
                isDark ? 'bg-[#141414] border-[#262626] text-gray-400' : 'bg-white border-gray-200 text-gray-600'
              }`}
            >
              <Gamepad2 className="w-10 h-10 mx-auto opacity-60" />
              <p className="text-sm font-semibold">{meta.emptyText}</p>
            </div>
          )
        ) : activeKey === 'memberships' ? (
          userSubscriptions.length === 0 ? (
            <div
              className={`rounded-2xl border p-12 text-center space-y-4 ${
                isDark ? 'bg-[#141414] border-[#262626] text-gray-400' : 'bg-white border-gray-200 text-gray-600'
              }`}
            >
              <Crown className="w-10 h-10 mx-auto text-[#FF6A39] opacity-80" />
              <div className="space-y-1">
                <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {meta.emptyText}
                </p>
                <p className="text-xs">
                  Support your favorite creators with monthly memberships to unlock badges, emotes, and subscriber rooms.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/streams')}
                className="px-5 py-2.5 rounded-xl bg-[#FF6A39] hover:bg-[#ff7d54] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Discover Creators
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {userSubscriptions.map((sub) => (
                <div
                  key={sub.id}
                  className={`rounded-2xl border p-5 space-y-4 ${
                    isDark ? 'bg-[#141414] border-[#262626]' : 'bg-white border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={sub.creatorAvatar}
                      alt={sub.creatorName}
                      className="w-12 h-12 rounded-full object-cover ring-2 ring-[#FF6A39]"
                    />
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold truncate">{sub.creatorName}</h2>
                      <p className="text-xs font-semibold text-[#FF6A39]">
                        {sub.badgeIcon} {sub.tierName}
                      </p>
                    </div>
                  </div>
                  <div className={`text-xs flex items-center justify-between ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                    <span className="capitalize">Status: {sub.status.replace('_', ' ')}</span>
                    <span>Renews {new Date(sub.currentPeriodEnd).toLocaleDateString()}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/channel/${sub.creatorHandle.replace(/^@/, '')}`)}
                    className={`w-full py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      isDark
                        ? 'border-[#333] hover:bg-[#222] text-white'
                        : 'border-gray-300 hover:bg-gray-100 text-gray-900'
                    }`}
                  >
                    Visit Channel
                  </button>
                </div>
              ))}
            </div>
          )
        ) : items.length === 0 ? (
          <div
            className={`rounded-2xl border p-12 text-center space-y-4 ${
              isDark ? 'bg-[#141414] border-[#262626] text-gray-400' : 'bg-white border-gray-200 text-gray-600'
            }`}
          >
            <p className="text-sm font-semibold">{meta.emptyText}</p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2 rounded-xl bg-[#FF6A39] hover:bg-[#ff7d54] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Browse Home Feed
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((video) => (
              <div
                key={video.id}
                className={`rounded-2xl border overflow-hidden flex flex-col ${
                  isDark ? 'bg-[#141414] border-[#262626]' : 'bg-white border-gray-200'
                }`}
              >
                <div
                  onClick={() => navigate(`/watch/${video.id}`)}
                  className="relative aspect-video bg-black cursor-pointer group"
                >
                  <img
                    src={video.thumbnail}
                    alt={video.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-mono">
                    {video.duration}
                  </span>
                  {activeKey === 'downloads' && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3" /> Offline
                    </span>
                  )}
                  <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="w-11 h-11 rounded-full bg-[#FF6A39] text-white flex items-center justify-center shadow-lg">
                      <Play className="w-5 h-5 fill-white ml-0.5" />
                    </div>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3
                      onClick={() => navigate(`/watch/${video.id}`)}
                      className="text-sm font-bold line-clamp-2 cursor-pointer hover:text-[#FF6A39] transition-colors"
                    >
                      {video.title}
                    </h3>
                    <p className="text-xs text-gray-400 mt-1">
                      {video.author.name} · {video.views}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#262626]/50">
                    <span className="text-[11px] font-semibold text-gray-400">{video.category}</span>
                    <button
                      type="button"
                      onClick={() => setRemovedIds((prev) => [...prev, video.id])}
                      className="inline-flex items-center gap-1 text-[11px] text-gray-400 hover:text-rose-400 cursor-pointer"
                      title="Remove from list"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UploadCloud,
  Radio,
  Image as ImageIcon,
  Swords,
  Users,
  Video,
  Flame,
  RadioTower,
  Eye,
  Heart,
  Calendar,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Plus,
  DollarSign,
  Briefcase,
  LayoutDashboard
} from 'lucide-react';
import {
  supabase,
  isSupabaseConfigured,
  DbProfile,
  DbVideo
} from '../lib/supabase';
import { useAuthStore } from '../stores/useAuthStore';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { StudioMonetizationTab } from '../components/StudioMonetizationTab';

interface CreatorStats {
  followersCount: number;
  videosCount: number;
  postsCount: number;
  broadcastsCount: number;
  battlesCount: number;
}

export const StudioPage: React.FC = () => {
  const { user: storeUser, profile: storeProfile } = useAuthStore();
  const [activeMainTab, setActiveMainTab] = useState<'content' | 'monetization'>('overview' as any);
  const [loading, setLoading] = useState<boolean>(true);
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [profile, setProfile] = useState<DbProfile | null>(null);
  const [stats, setStats] = useState<CreatorStats>({
    followersCount: 0,
    videosCount: 0,
    postsCount: 0,
    broadcastsCount: 0,
    battlesCount: 0
  });
  const [recentVideos, setRecentVideos] = useState<DbVideo[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const handleDeleteVideo = async (video: DbVideo) => {
    if (!isSupabaseConfigured || !user?.id || user.id === 'open-studio') {
      setActionNotice('Please sign in with your creator account to delete videos.');
      return;
    }
    const { error } = await supabase
      .from('videos')
      .delete()
      .eq('id', video.id)
      .eq('author_id', user.id);

    if (error) {
      setActionNotice(`Could not delete "${video.title}": ${error.message}`);
      return;
    }

    setRecentVideos((prev) => prev.filter((v) => v.id !== video.id));
    setStats((prev) => ({ ...prev, videosCount: Math.max(0, prev.videosCount - 1) }));
    setConfirmDeleteId(null);
    setActionNotice(`Deleted "${video.title}".`);
  };

  useEffect(() => {
    async function fetchStudioData() {
      setLoading(true);
      try {
        let activeUserId: string | null = null;

        if (isSupabaseConfigured) {
          const {
            data: { user: authUser },
            error: authErr
          } = await supabase.auth.getUser();

          if (!authErr && authUser) {
            activeUserId = authUser.id;
            setUser({ id: authUser.id, email: authUser.email });

            const { data: profileData } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', authUser.id)
              .maybeSingle();

            setProfile(profileData || storeProfile || null);
          }
        }

        if (!activeUserId) {
          // Leave Creator Studio open even without authentication
          setUser(storeUser ? { id: storeUser.id, email: storeUser.email } : { id: 'open-studio', email: 'creator@rauth.tv' });
          setProfile(storeProfile || null);

          if (isSupabaseConfigured) {
            const [
              { count: followersCount },
              { count: videosCount },
              { count: postsCount },
              { count: broadcastsCount },
              { count: battlesCount },
              { data: videoList }
            ] = await Promise.all([
              supabase.from('follows').select('*', { count: 'exact', head: true }),
              supabase.from('videos').select('*', { count: 'exact', head: true }),
              supabase.from('posts').select('*', { count: 'exact', head: true }),
              supabase.from('broadcasts').select('*', { count: 'exact', head: true }),
              supabase.from('battles').select('*', { count: 'exact', head: true }),
              supabase.from('videos').select('*').order('created_at', { ascending: false }).limit(10)
            ]);

            setStats({
              followersCount: followersCount || 0,
              videosCount: videosCount || 0,
              postsCount: postsCount || 0,
              broadcastsCount: broadcastsCount || 0,
              battlesCount: battlesCount || 0
            });
            setRecentVideos(videoList || []);
          }
          return;
        }

        // Query overview stats live from database for authenticated creator
        const [
          { count: followersCount },
          { count: videosCount },
          { count: postsCount },
          { count: broadcastsCount },
          { count: battlesCount },
          { data: videoList }
        ] = await Promise.all([
          supabase
            .from('follows')
            .select('*', { count: 'exact', head: true })
            .eq('creator_id', activeUserId),
          supabase
            .from('videos')
            .select('*', { count: 'exact', head: true })
            .eq('author_id', activeUserId),
          supabase
            .from('posts')
            .select('*', { count: 'exact', head: true })
            .eq('author_id', activeUserId),
          supabase
            .from('broadcasts')
            .select('*', { count: 'exact', head: true })
            .eq('host_id', activeUserId),
          supabase
            .from('battles')
            .select('*', { count: 'exact', head: true })
            .or(`creator_left_id.eq.${activeUserId},creator_right_id.eq.${activeUserId}`),
          supabase
            .from('videos')
            .select('*')
            .eq('author_id', activeUserId)
            .order('created_at', { ascending: false })
            .limit(10)
        ]);

        setStats({
          followersCount: followersCount || 0,
          videosCount: videosCount || 0,
          postsCount: postsCount || 0,
          broadcastsCount: broadcastsCount || 0,
          battlesCount: battlesCount || 0
        });

        setRecentVideos(videoList || []);
      } catch (err) {
        console.error('Error fetching Creator Studio data from Supabase:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchStudioData();
  }, [storeUser, storeProfile]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0F0E] text-white flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 rounded-full border-2 border-[#FF6A39] border-t-transparent animate-spin mb-4" />
        <p className="text-sm text-gray-400 font-medium">Opening Creator Studio...</p>
      </div>
    );
  }

  const creatorName = profile?.display_name || storeUser?.displayName || user?.email?.split('@')[0] || 'Creator';
  const rawHandle = profile?.handle || storeUser?.handle || 'channel';
  const creatorHandle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;

  return (
    <div className="min-h-screen bg-[#0B0F0E] text-white p-4 sm:p-8 lg:p-10 space-y-10 pb-24">
      {/* 1. Header & Welcome Bar */}
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#24312C]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Welcome back, {creatorName}
            </h1>
            {profile?.verified && <VerifiedBadge size={22} />}
          </div>
          <p className="text-sm text-gray-400 font-mono mt-1">
            {creatorHandle} • Channel Dashboard
          </p>
        </div>

        {profile?.handle && (
          <Link
            to={`/channel/${profile.handle.replace(/^@/, '')}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#14201C] hover:bg-[#24312C] border border-[#24312C] text-xs font-bold text-gray-200 hover:text-white transition-all shadow"
          >
            <span>View Public Channel</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#FF6A39]" />
          </Link>
        )}
      </div>

      {/* Main Studio Navigation Tabs */}
      <div className="max-w-7xl mx-auto flex items-center gap-2 border-b border-[#24312C] pb-4">
        <button
          onClick={() => setActiveMainTab('content' as any)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
            activeMainTab !== 'monetization'
              ? 'bg-[#FF6A39] text-white shadow-lg shadow-[#FF6A39]/20'
              : 'bg-[#14201C] text-gray-400 hover:text-white hover:bg-[#1f2f28] border border-[#24312C]'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Dashboard &amp; Content</span>
        </button>

        <button
          onClick={() => setActiveMainTab('monetization')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
            activeMainTab === 'monetization'
              ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/20'
              : 'bg-[#14201C] text-emerald-400 hover:text-emerald-300 hover:bg-[#1f2f28] border border-emerald-500/30'
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>Monetization &amp; Marketplace</span>
          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-400/20 text-emerald-300 font-mono">
            70% Cut
          </span>
        </button>
      </div>

      <div className="max-w-7xl mx-auto space-y-10">
        {activeMainTab === 'monetization' ? (
          <StudioMonetizationTab />
        ) : (
          <>
            {/* 2. Quick Action Tiles */}
            <section className="space-y-4">
              <h2 className="text-xs font-black uppercase tracking-wider text-gray-400">
                Quick Actions
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Tile 1: Upload Video */}
                <Link
                  id="tile-studio-upload"
                  to="/studio/upload"
                  className="group p-5 rounded-2xl bg-[#14201C] border border-[#24312C] hover:border-[#FF6A39] transition-all duration-200 shadow-md flex items-center gap-4"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#24312C] text-[#FF6A39] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-[#FF6A39] transition-colors">
                      Upload Video
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">Publish long-form or short</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-[#FF6A39] transition-colors" />
                </Link>

                {/* Tile 2: Go Live */}
                <Link
                  id="tile-studio-golive"
                  to="/studio/go-live"
                  className="group p-5 rounded-2xl bg-[#14201C] border border-[#24312C] hover:border-[#FF6A39] transition-all duration-200 shadow-md flex items-center gap-4"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#24312C] text-[#FF6A39] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Radio className="w-6 h-6 animate-pulse" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-[#FF6A39] transition-colors">
                      Go Live
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">Start stream broadcast</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-[#FF6A39] transition-colors" />
                </Link>

                {/* Tile 3: Create Post */}
                <Link
                  id="tile-studio-post"
                  to="/studio/post"
                  className="group p-5 rounded-2xl bg-[#14201C] border border-[#24312C] hover:border-[#FF6A39] transition-all duration-200 shadow-md flex items-center gap-4"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#24312C] text-[#FF6A39] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-[#FF6A39] transition-colors">
                      Create Post
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">Share community update</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-[#FF6A39] transition-colors" />
                </Link>

                {/* Tile 4: Start Battle */}
                <Link
                  id="tile-studio-battle"
                  to="/studio/battle"
                  className="group p-5 rounded-2xl bg-[#14201C] border border-[#24312C] hover:border-[#FF6A39] transition-all duration-200 shadow-md flex items-center gap-4"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#24312C] text-[#FF6A39] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Swords className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-[#FF6A39] transition-colors">
                      Start Battle
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">Queue live clash duel</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-[#FF6A39] transition-colors" />
                </Link>
              </div>
            </section>

            {/* 3. Overview Stats Row */}
            <section className="space-y-4">
              <h2 className="text-xs font-black uppercase tracking-wider text-gray-400">
                Channel Overview Analytics
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {/* Stat: Followers */}
                <div className="p-5 rounded-2xl bg-[#14201C] border border-[#24312C] space-y-2">
                  <div className="flex items-center justify-between text-gray-400">
                    <span className="text-xs font-medium">Followers</span>
                    <Users className="w-4 h-4 text-[#FF6A39]" />
                  </div>
                  <div className="text-2xl font-black text-white">
                    {stats.followersCount.toLocaleString()}
                  </div>
                  <p className="text-[11px] text-gray-500">Live follower count</p>
                </div>

                {/* Stat: Videos */}
                <div className="p-5 rounded-2xl bg-[#14201C] border border-[#24312C] space-y-2">
                  <div className="flex items-center justify-between text-gray-400">
                    <span className="text-xs font-medium">Videos</span>
                    <Video className="w-4 h-4 text-[#FF6A39]" />
                  </div>
                  <div className="text-2xl font-black text-white">
                    {stats.videosCount.toLocaleString()}
                  </div>
                  <p className="text-[11px] text-gray-500">Long-form &amp; shorts</p>
                </div>

                {/* Stat: Posts */}
                <div className="p-5 rounded-2xl bg-[#14201C] border border-[#24312C] space-y-2">
                  <div className="flex items-center justify-between text-gray-400">
                    <span className="text-xs font-medium">Posts</span>
                    <ImageIcon className="w-4 h-4 text-[#FF6A39]" />
                  </div>
                  <div className="text-2xl font-black text-white">
                    {stats.postsCount.toLocaleString()}
                  </div>
                  <p className="text-[11px] text-gray-500">Community updates</p>
                </div>

                {/* Stat: Live/Streams */}
                <div className="p-5 rounded-2xl bg-[#14201C] border border-[#24312C] space-y-2">
                  <div className="flex items-center justify-between text-gray-400">
                    <span className="text-xs font-medium">Live / Streams</span>
                    <Radio className="w-4 h-4 text-[#FF6A39]" />
                  </div>
                  <div className="text-2xl font-black text-white">
                    {stats.broadcastsCount.toLocaleString()}
                  </div>
                  <p className="text-[11px] text-gray-500">Broadcast sessions</p>
                </div>

                {/* Stat: Battles */}
                <div className="p-5 rounded-2xl bg-[#14201C] border border-[#24312C] space-y-2">
                  <div className="flex items-center justify-between text-gray-400">
                    <span className="text-xs font-medium">Battles</span>
                    <Swords className="w-4 h-4 text-[#FF6A39]" />
                  </div>
                  <div className="text-2xl font-black text-white">
                    {stats.battlesCount.toLocaleString()}
                  </div>
                  <p className="text-[11px] text-gray-500">Arena duels entered</p>
                </div>
              </div>
            </section>

            {/* 4. Content Management Table */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-black uppercase tracking-wider text-gray-400">
                  Recent Video Uploads
                </h2>
                <Link
                  to="/studio/upload"
                  className="text-xs font-bold text-[#FF6A39] hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Upload</span>
                </Link>
              </div>

              <div className="bg-[#14201C] border border-[#24312C] rounded-2xl overflow-hidden shadow-xl">
                {recentVideos.length === 0 ? (
                  <div className="py-16 px-4 text-center space-y-3">
                    <Video className="w-12 h-12 text-gray-600 mx-auto" />
                    <h3 className="text-lg font-bold text-gray-200">No videos published yet</h3>
                    <p className="text-sm text-gray-400 max-w-sm mx-auto">
                      Upload your first standard video or vertical short to start building your audience and tracking performance.
                    </p>
                    <div className="pt-2">
                      <Link
                        to="/studio/upload"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF6A39] hover:bg-[#ff7d4f] text-white text-xs font-bold shadow-lg transition-all"
                      >
                        <UploadCloud className="w-4 h-4" />
                        <span>Upload Video Now</span>
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    {actionNotice && (
                      <div className="px-4 py-2.5 bg-[#FF6A39]/15 border-b border-[#FF6A39]/30 text-xs text-amber-200 flex items-center justify-between">
                        <span>{actionNotice}</span>
                        <button
                          type="button"
                          onClick={() => setActionNotice(null)}
                          className="text-amber-200 hover:text-white cursor-pointer font-bold"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#24312C] bg-[#1a2824] text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                          <th className="py-3.5 px-4 sm:px-6">Title</th>
                          <th className="py-3.5 px-4">Type</th>
                          <th className="py-3.5 px-4 text-right">Views</th>
                          <th className="py-3.5 px-4 text-right">Likes</th>
                          <th className="py-3.5 px-4">Published Date</th>
                          <th className="py-3.5 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#24312C] text-sm">
                        {recentVideos.map((video) => (
                          <tr
                            key={video.id}
                            className="hover:bg-[#1a2824]/50 transition-colors group"
                          >
                            {/* Title & Thumbnail */}
                            <td className="py-3.5 px-4 sm:px-6 max-w-md">
                              <div className="flex items-center gap-3">
                                <div className="w-14 h-9 rounded-lg bg-black overflow-hidden shrink-0 border border-[#24312C]">
                                  <img
                                    src={
                                      video.thumbnail_url ||
                                      'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=200&auto=format&fit=crop&q=80'
                                    }
                                    alt={video.title}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <Link
                                  to={`/watch/${video.id}`}
                                  className="font-semibold text-gray-200 group-hover:text-[#FF6A39] transition-colors truncate max-w-[240px] sm:max-w-xs block"
                                >
                                  {video.title}
                                </Link>
                              </div>
                            </td>

                            {/* Type */}
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                  video.is_short
                                    ? 'bg-orange-500/15 text-[#FF6A39] border border-orange-500/30'
                                    : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                }`}
                              >
                                {video.is_short ? (
                                  <>
                                    <Flame className="w-3 h-3" />
                                    <span>For Me</span>
                                  </>
                                ) : (
                                  <>
                                    <Video className="w-3 h-3" />
                                    <span>Video</span>
                                  </>
                                )}
                              </span>
                            </td>

                            {/* Views */}
                            <td className="py-3.5 px-4 text-right font-mono text-gray-300">
                              {(video.views || 0).toLocaleString()}
                            </td>

                            {/* Likes */}
                            <td className="py-3.5 px-4 text-right font-mono text-gray-300">
                              {(video.likes || 0).toLocaleString()}
                            </td>

                            {/* Published Date */}
                            <td className="py-3.5 px-4 text-xs text-gray-400 font-mono">
                              {video.created_at
                                ? new Date(video.created_at).toLocaleDateString(undefined, {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric'
                                  })
                                : '—'}
                            </td>

                            {/* Actions Column */}
                            <td className="py-3.5 px-4 text-right text-xs">
                              {confirmDeleteId === video.id ? (
                                <span className="inline-flex items-center gap-2 font-medium">
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteVideo(video)}
                                    className="text-red-400 hover:text-red-300 font-bold cursor-pointer"
                                  >
                                    Confirm Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="text-gray-400 hover:text-white cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <span className="text-gray-400 space-x-1.5 font-medium">
                                  <Link
                                    to={`/watch/${video.id}`}
                                    className="hover:text-[#FF6A39] transition-colors cursor-pointer"
                                  >
                                    View
                                  </Link>
                                  <span className="text-gray-600">·</span>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(video.id)}
                                    className="hover:text-red-400 transition-colors cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
};

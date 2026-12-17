import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { universalSearch, UniversalSearchResult } from '../data/discoveryService';
import { useSocialStore } from '../stores/useSocialStore';
import { useAuthStore } from '../stores/useAuthStore';
import {
  Search,
  Video,
  Users,
  Hash,
  Flame,
  Play,
  Bookmark,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { ThemeConfig } from '../types';

interface SearchPageProps {
  config: ThemeConfig;
}

export const SearchPage: React.FC<SearchPageProps> = ({ config }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const initialTab = searchParams.get('tab') || 'all';

  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [searchInput, setSearchInput] = useState(query);
  const [results, setResults] = useState<UniversalSearchResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { isBookmarked, toggleBookmark } = useSocialStore();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setSearchInput(query);
    if (query.trim()) {
      setIsLoading(true);
      universalSearch(query).then((res) => {
        setResults(res);
        setIsLoading(false);
      });
    } else {
      setResults(null);
      setIsLoading(false);
    }
  }, [query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    setSearchParams({ q: searchInput.trim(), tab: activeTab });
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSearchParams({ q: query || searchInput, tab });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Search Header Bar */}
      <div className="p-6 rounded-3xl bg-[#14201C] border border-[#24312C] shadow-xl">
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-3">
          <div className="flex-1 relative">
            <Search className="w-5 h-5 text-gray-400 absolute left-4 top-3.5" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search videos, creators, hashtags, or arena battles..."
              className="w-full pl-12 pr-4 py-3 rounded-2xl bg-[#0E1714] border border-[#24312C] text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-[#FF6A39] transition-colors"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#FF6A39] to-rose-600 hover:from-[#ff7e54] text-white text-sm font-bold shadow-md cursor-pointer transition-all active:scale-95"
          >
            Search
          </button>
        </form>

        {/* Tab Filters */}
        <div className="flex items-center gap-2 mt-4 overflow-x-auto pt-2 border-t border-[#24312C]">
          {[
            { id: 'all', label: 'All Results', icon: Sparkles },
            { id: 'videos', label: 'Videos', icon: Video },
            { id: 'creators', label: 'Creators & Channels', icon: Users },
            { id: 'hashtags', label: 'Hashtags', icon: Hash },
            { id: 'shorts', label: 'Klips', icon: Flame }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-[#FF6A39] text-white shadow-md'
                    : 'bg-[#0E1714] text-gray-400 hover:text-white border border-[#24312C]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {!query.trim() ? (
        <div className="p-14 text-center rounded-3xl bg-[#14201C] border border-[#24312C] space-y-3">
          <Search className="w-10 h-10 text-[#FF6A39] mx-auto" />
          <h2 className="text-lg font-bold text-white">Search Rauth</h2>
          <p className="text-xs text-gray-400 max-w-md mx-auto">
            Find videos, Klips, creators, and trending hashtags using full-text search across the platform.
          </p>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="rounded-2xl bg-[#14201C] border border-[#24312C] overflow-hidden">
              <div className="aspect-video bg-[#1b2924]" />
              <div className="p-4 space-y-2">
                <div className="h-4 w-4/5 rounded bg-[#1f302a]" />
                <div className="h-3 w-1/2 rounded bg-[#1f302a]" />
              </div>
            </div>
          ))}
        </div>
      ) : results ? (
        <div className="space-y-8">
          {/* Creators Section */}
          {(activeTab === 'all' || activeTab === 'creators') && results.creators.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-[#FF6A39]" />
                <span>Creators ({results.creators.length})</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {results.creators.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => navigate(`/channel/${c.handle.replace('@', '')}`)}
                    className="p-4 rounded-2xl bg-[#14201C] border border-[#24312C] hover:border-[#FF6A39]/50 flex items-center gap-3.5 cursor-pointer transition-all shadow-md group"
                  >
                    <img
                      src={c.avatar}
                      alt={c.name}
                      className="w-12 h-12 rounded-full object-cover border-2 border-[#24312C] group-hover:border-[#FF6A39]"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold text-white flex items-center gap-1">
                        <span className="truncate">{c.name}</span>
                        {c.verified && <ShieldCheck className="w-3.5 h-3.5 text-[#FF6A39]" />}
                      </h4>
                      <p className="text-[11px] text-gray-400 font-mono">{c.handle}</p>
                      <p className="text-[10px] text-emerald-400 font-semibold">{c.subscribers}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Hashtags Section */}
          {(activeTab === 'all' || activeTab === 'hashtags') && results.hashtags.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Hash className="w-4 h-4 text-[#FF6A39]" />
                <span>Hashtags ({results.hashtags.length})</span>
              </h2>

              <div className="flex flex-wrap gap-2.5">
                {results.hashtags.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => navigate(`/hashtag/${h.tag}`)}
                    className="px-4 py-2 rounded-2xl bg-[#14201C] hover:bg-[#1f2e29] border border-[#24312C] hover:border-[#FF6A39] text-left transition-all cursor-pointer shadow-sm"
                  >
                    <span className="text-xs font-black text-[#FF6A39]">#{h.tag}</span>
                    <span className="text-[10px] text-gray-400 block">{h.viewsCount || `${h.usageCount} videos`}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Videos Grid */}
          {(activeTab === 'all' || activeTab === 'videos') && results.videos.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Video className="w-4 h-4 text-[#FF6A39]" />
                <span>Videos ({results.videos.length})</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {results.videos.map((video) => {
                  const saved = isAuthenticated && isBookmarked(video.id);
                  return (
                    <div
                      key={video.id}
                      className="group rounded-2xl bg-[#14201C] border border-[#24312C] hover:border-[#FF6A39]/50 overflow-hidden shadow-lg transition-all flex flex-col"
                    >
                      <div
                        onClick={() => navigate(`/watch/${video.id}`)}
                        className="relative aspect-video bg-black cursor-pointer overflow-hidden"
                      >
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-white text-[10px] font-mono font-bold">
                          {video.duration}
                        </div>
                      </div>

                      <div className="p-3.5 flex-1 flex flex-col justify-between">
                        <div>
                          <h3
                            onClick={() => navigate(`/watch/${video.id}`)}
                            className="text-xs font-bold text-white line-clamp-2 hover:text-[#FF6A39] transition-colors cursor-pointer leading-snug"
                          >
                            {video.title}
                          </h3>
                          <p className="text-[11px] text-gray-400 mt-1 font-medium">
                            {video.author.name} • {video.views}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-3 mt-3 border-t border-[#24312C]">
                          <span className="text-[10px] text-gray-500">{video.publishedTime}</span>
                          <button
                            type="button"
                            onClick={() => {
                              if (!isAuthenticated) {
                                navigate('/login', {
                                  state: { from: `${location.pathname}${location.search}` }
                                });
                                return;
                              }
                              toggleBookmark({
                                id: video.id,
                                title: video.title,
                                thumbnail: video.thumbnail,
                                creatorName: video.author.name,
                                creatorAvatar: video.author.avatar,
                                itemType: 'video'
                              });
                            }}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              saved
                                ? 'text-[#FF6A39] bg-[#FF6A39]/15'
                                : 'text-gray-400 hover:text-white hover:bg-gray-800'
                            }`}
                            title="Save video"
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Klips / Shorts Section */}
          {(activeTab === 'all' || activeTab === 'shorts') && results.shorts.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-rose-500" />
                <span>Klips ({results.shorts.length})</span>
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {results.shorts.map((short) => (
                  <div
                    key={short.id}
                    onClick={() => navigate('/shorts')}
                    className="group relative aspect-[9/16] rounded-2xl bg-[#14201C] border border-[#24312C] hover:border-[#FF6A39] overflow-hidden cursor-pointer shadow-md flex flex-col justify-end p-2.5 transition-all"
                  >
                    <img
                      src={short.posterUrl}
                      alt={short.caption}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="relative z-10">
                      <p className="text-[11px] font-bold text-white line-clamp-2 leading-tight">
                        {short.caption}
                      </p>
                      <p className="text-[10px] text-gray-300 mt-1">
                        {short.creator.handle} • {short.likesFormatted} likes
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty Results for Active Tab */}
          {((activeTab === 'all' &&
            results.videos.length === 0 &&
            results.creators.length === 0 &&
            results.hashtags.length === 0 &&
            results.shorts.length === 0) ||
            (activeTab === 'videos' && results.videos.length === 0) ||
            (activeTab === 'creators' && results.creators.length === 0) ||
            (activeTab === 'hashtags' && results.hashtags.length === 0) ||
            (activeTab === 'shorts' && results.shorts.length === 0)) && (
            <div className="p-14 text-center rounded-3xl bg-[#14201C] border border-[#24312C] space-y-3">
              <Search className="w-10 h-10 text-gray-600 mx-auto" />
              <h3 className="text-base font-bold text-white">No results found for &ldquo;{query}&rdquo;</h3>
              <p className="text-xs text-gray-400">
                Try another keyword, creator handle, or switch back to All Results.
              </p>
              {activeTab !== 'all' && (
                <button
                  type="button"
                  onClick={() => handleTabChange('all')}
                  className="px-4 py-2 rounded-xl bg-[#FF6A39] hover:bg-[#ff7e54] text-white text-xs font-bold cursor-pointer"
                >
                  Show All Results
                </button>
              )}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};

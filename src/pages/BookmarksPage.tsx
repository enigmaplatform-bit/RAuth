import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocialStore } from '../stores/useSocialStore';
import { Bookmark, Play, Trash2, Search, Video, Flame, Sparkles } from 'lucide-react';

export const BookmarksPage: React.FC = () => {
  const { bookmarks, toggleBookmark, isLoading } = useSocialStore();
  const [filterType, setFilterType] = useState<'all' | 'video' | 'short'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const filtered = bookmarks.filter((bm) => {
    if (filterType !== 'all' && bm.itemType !== filterType) return false;
    if (searchQuery) {
      const matchTitle = bm.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCreator = bm.creatorName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchTitle || matchCreator;
    }
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#24312C] mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-purple-600 to-[#FF6A39] flex items-center justify-center shadow-lg">
            <Bookmark className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">
              Saved Collections &amp; Bookmarks
            </h1>
            <p className="text-xs text-gray-400">
              {bookmarks.length} videos and moments saved to your private collection
            </p>
          </div>
        </div>

        {/* Search within bookmarks */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search saved videos..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#14201C] border border-[#24312C] text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-[#FF6A39] transition-colors"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 mb-6">
        <button
          onClick={() => setFilterType('all')}
          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
            filterType === 'all'
              ? 'bg-[#FF6A39] text-white'
              : 'bg-[#14201C] border border-[#24312C] text-gray-400 hover:text-white'
          }`}
        >
          All Items ({bookmarks.length})
        </button>
        <button
          onClick={() => setFilterType('video')}
          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
            filterType === 'video'
              ? 'bg-[#FF6A39] text-white'
              : 'bg-[#14201C] border border-[#24312C] text-gray-400 hover:text-white'
          }`}
        >
          Videos ({bookmarks.filter((b) => b.itemType === 'video').length})
        </button>
        <button
          onClick={() => setFilterType('short')}
          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
            filterType === 'short'
              ? 'bg-[#FF6A39] text-white'
              : 'bg-[#14201C] border border-[#24312C] text-gray-400 hover:text-white'
          }`}
        >
          Klips ({bookmarks.filter((b) => b.itemType === 'short').length})
        </button>
      </div>

      {/* Bookmarks Grid */}
      {isLoading && bookmarks.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-pulse">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="rounded-2xl bg-[#14201C] border border-[#24312C] overflow-hidden">
              <div className="aspect-video bg-[#1b2924]" />
              <div className="p-3.5 space-y-2">
                <div className="h-3.5 w-4/5 rounded bg-[#1f302a]" />
                <div className="h-3 w-1/2 rounded bg-[#1f302a]" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-16 text-center rounded-3xl bg-[#14201C] border border-[#24312C] text-gray-400">
          <Bookmark className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white mb-1">No saved items found</h3>
          <p className="text-xs text-gray-400 mb-6">
            Click the bookmark icon on any video or short to save it to your private library.
          </p>
          <button
            onClick={() => navigate('/')}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF6A39] to-rose-600 hover:from-[#ff7e54] text-white font-bold text-xs shadow-md transition-all cursor-pointer"
          >
            Explore Home Feed
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="group relative rounded-2xl bg-[#14201C] border border-[#24312C] hover:border-[#FF6A39]/50 overflow-hidden shadow-lg transition-all flex flex-col"
            >
              {/* Thumbnail Container */}
              <div
                onClick={() => navigate(item.itemType === 'short' ? '/shorts' : `/watch/${item.videoId || item.id}`)}
                className="relative aspect-video bg-black cursor-pointer overflow-hidden"
              >
                <img
                  src={item.thumbnail}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="w-10 h-10 rounded-full bg-[#FF6A39] text-white flex items-center justify-center shadow-lg">
                    <Play className="w-5 h-5 fill-white ml-0.5" />
                  </div>
                </div>

                {item.itemType === 'short' && (
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                    <Flame className="w-3 h-3" />
                    Short
                  </span>
                )}
              </div>

              {/* Body Details */}
              <div className="p-3.5 flex-1 flex flex-col justify-between">
                <div>
                  <h3
                    onClick={() => navigate(item.itemType === 'short' ? '/shorts' : `/watch/${item.videoId || item.id}`)}
                    className="text-xs font-bold text-white line-clamp-2 hover:text-[#FF6A39] transition-colors cursor-pointer leading-snug"
                  >
                    {item.title}
                  </h3>

                  <div className="flex items-center gap-2 mt-2.5">
                    <img
                      src={item.creatorAvatar}
                      alt={item.creatorName}
                      className="w-5 h-5 rounded-full object-cover"
                    />
                    <span className="text-[11px] text-gray-400 font-medium truncate">
                      {item.creatorName}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 mt-3 border-t border-[#24312C]">
                  <span className="text-[10px] text-gray-500">
                    Saved {new Date(item.createdAt).toLocaleDateString()}
                  </span>

                  <button
                    type="button"
                    onClick={() => toggleBookmark(item)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    title="Remove from bookmarks"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import {
  MoreVertical,
  Play,
  Share2,
  CheckCircle2,
  Flag,
  Slash
} from 'lucide-react';
import { ShortPost, ThemeConfig } from '../types';
import { getShorts } from '../data/api';
import { RauthAppIcon, RauthMarkIcon } from './RauthLogo';

interface RauthKlipsSectionProps {
  config: ThemeConfig;
  onSelectShort: (short: ShortPost) => void;
  onNavigateToShortsTab?: () => void;
  title?: string;
  shelfId?: string;
  shortsList?: ShortPost[];
}

export const RauthKlipsSection: React.FC<RauthKlipsSectionProps> = ({
  config,
  onSelectShort,
  onNavigateToShortsTab,
  title = 'For Me',
  shelfId = 'rauth-klips-shelf',
  shortsList
}) => {
  const [fetchedShorts, setFetchedShorts] = useState<ShortPost[]>([]);
  const [isLoading, setIsLoading] = useState(!shortsList);
  const shorts = shortsList ?? fetchedShorts;
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [isHeaderMenuOpen, setIsHeaderMenuOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isDark = config.themeMode === 'dark';

  useEffect(() => {
    if (shortsList) {
      setIsLoading(false);
      return;
    }
    let active = true;
    setIsLoading(true);
    getShorts({ pageSize: 5 })
      .then((res) => {
        if (active) setFetchedShorts(res);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shortsList]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  if (!isLoading && shorts.length === 0) {
    return null;
  }

  if (isHidden) {
    return (
      <div className="my-6 px-3 md:px-6">
        <div
          className={`py-3 px-4 rounded-xl border flex items-center justify-between text-xs ${
            isDark ? 'bg-[#18181b] border-[#27272e] text-gray-400' : 'bg-gray-100 border-gray-200 text-gray-600'
          }`}
        >
          <span>Klips shelf hidden for this session</span>
          <button
            onClick={() => setIsHidden(false)}
            className="text-[#FF542E] hover:underline font-medium cursor-pointer"
          >
            Undo
          </button>
        </div>
      </div>
    );
  }

  return (
    <section id={shelfId} className="w-full my-8 select-none">
      {/* Shelf Header (Matching For Me Rauth Theme) */}
      <div className="flex items-center justify-between mb-4 px-1">
        <div
          onClick={onNavigateToShortsTab}
          className="flex items-center gap-2.5 cursor-pointer group"
          title="Open Klips Player"
        >
          {/* Rauth App Store Icon */}
          <RauthAppIcon size={32} className="group-hover:scale-105 transition-transform" />

          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <span className="group-hover:text-[#FF542E] transition-colors">{title}</span>
          </h2>
        </div>

        {/* Header Right Menu */}
        <div className="relative">
          <button
            onClick={() => setIsHeaderMenuOpen(!isHeaderMenuOpen)}
            aria-label="Klips options"
            className="p-1.5 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <MoreVertical className="w-5 h-5" />
          </button>

          {isHeaderMenuOpen && (
            <div
              className={`absolute right-0 top-8 z-50 w-52 py-1.5 rounded-xl shadow-2xl border ${
                isDark ? 'bg-[#212121] border-[#383838] text-white' : 'bg-white border-gray-200 text-gray-800'
              }`}
            >
              <button
                onClick={() => {
                  setIsHidden(true);
                  setIsHeaderMenuOpen(false);
                }}
                className="w-full px-4 py-2.5 text-xs text-left hover:bg-white/10 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Slash className="w-4 h-4 text-gray-400" />
                <span>Hide this shelf for now</span>
              </button>
              <button
                onClick={() => {
                  showToast('Feedback submitted. Thanks!');
                  setIsHeaderMenuOpen(false);
                }}
                className="w-full px-4 py-2.5 text-xs text-left hover:bg-white/10 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Flag className="w-4 h-4 text-gray-400" />
                <span>Send feedback</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Shorts 5-Column Grid / Carousel Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
        {isLoading
          ? Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex flex-col space-y-2 animate-pulse">
                <div className="w-full aspect-[9/16] rounded-xl sm:rounded-2xl bg-[#222]" />
                <div className="h-3 bg-[#272727] rounded w-4/5" />
                <div className="h-2.5 bg-[#222] rounded w-1/2" />
              </div>
            ))
          : shorts.slice(0, 5).map((short) => {
          const isMenuOpen = activeMenuId === short.id;

          return (
            <div
              key={short.id}
              className="flex flex-col group cursor-pointer"
            >
              {/* 9:16 Portrait Thumbnail Container */}
              <div
                onClick={() => onSelectShort(short)}
                className="relative w-full aspect-[9/16] rounded-xl sm:rounded-2xl overflow-hidden bg-[#18181b] border border-white/5 group-hover:border-white/20 transition-all duration-300 shadow-lg group-hover:shadow-2xl group-hover:-translate-y-1"
              >
                {/* Poster Image */}
                <img
                  src={short.posterUrl}
                  alt={short.caption}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />

                {/* Subtle Gradient Overlays */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none" />

                {/* In-Thumbnail Meme / Overlay Text (Matching Screenshot style: bold white text) */}
                {short.overlayText && (
                  <div className="absolute inset-x-2.5 top-6 z-10 text-center pointer-events-none">
                    <span className="inline-block px-2.5 py-1 bg-black/60 backdrop-blur-xs rounded-md text-white font-extrabold text-[11px] sm:text-xs leading-tight tracking-tight shadow-md border border-white/10">
                      {short.overlayText}
                    </span>
                  </div>
                )}

                {/* Center Hover Play Icon */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                  <div className="w-12 h-12 rounded-full bg-black/70 backdrop-blur-xs border border-white/20 flex items-center justify-center text-white shadow-xl scale-90 group-hover:scale-100 transition-transform">
                    <Play className="w-5 h-5 fill-white ml-0.5" />
                  </div>
                </div>

                {/* Top Right Shorts Tag */}
                <div className="absolute top-2.5 right-2.5 z-10 opacity-75 group-hover:opacity-100 transition-opacity">
                  <div className="w-5 h-5 rounded-full bg-black/60 backdrop-blur-xs flex items-center justify-center border border-white/10">
                    <RauthMarkIcon size={12} color="#FF542E" />
                  </div>
                </div>
              </div>

              {/* Card Metadata Below Thumbnail (Matching Screenshot) */}
              <div className="pt-2.5 px-0.5 flex items-start justify-between gap-1 relative">
                <div
                  onClick={() => onSelectShort(short)}
                  className="flex-1 min-w-0"
                >
                  {/* Title (2 lines max) */}
                  <h3 className="text-xs sm:text-sm font-semibold text-white group-hover:text-[#FF542E] transition-colors line-clamp-2 leading-snug">
                    {short.caption}
                  </h3>

                  {/* Likes count */}
                  <p className="text-[11px] sm:text-xs text-gray-400 font-medium mt-1">
                    {short.likesFormatted || '0'} likes
                  </p>
                </div>

                {/* 3-Dots Action Menu */}
                <div className="relative shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveMenuId(isMenuOpen ? null : short.id);
                    }}
                    aria-label="Short options"
                    className="p-1 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  {/* Popover Menu */}
                  {isMenuOpen && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute right-0 bottom-6 z-50 w-48 py-1.5 rounded-xl shadow-2xl border ${
                        isDark ? 'bg-[#212121] border-[#383838] text-white' : 'bg-white border-gray-200 text-gray-800'
                      }`}
                    >
                      <button
                        onClick={() => {
                          showToast('Not interested preference saved');
                          setActiveMenuId(null);
                        }}
                        className="w-full px-3.5 py-2 text-xs text-left hover:bg-white/10 flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Slash className="w-3.5 h-3.5 text-gray-400" />
                        <span>Not interested</span>
                      </button>

                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(window.location.href);
                          showToast('Short link copied to clipboard!');
                          setActiveMenuId(null);
                        }}
                        className="w-full px-3.5 py-2 text-xs text-left hover:bg-white/10 flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5 text-gray-400" />
                        <span>Share</span>
                      </button>

                      <button
                        onClick={() => {
                          showToast('Report submitted');
                          setActiveMenuId(null);
                        }}
                        className="w-full px-3.5 py-2 text-xs text-left hover:bg-white/10 flex items-center gap-2 text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5 text-red-400" />
                        <span>Report</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-black/90 border border-white/20 text-white text-xs font-semibold shadow-2xl flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </section>
  );
};

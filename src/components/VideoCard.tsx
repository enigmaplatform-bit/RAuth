import React, { useState } from 'react';
import {
  MoreVertical,
  Music,
  Clock,
  Share2,
  BookmarkPlus,
  ListPlus,
  ArrowUpRight,
  Sparkles,
  Flag
} from 'lucide-react';
import { VideoPost, ThemeConfig } from '../types';
import { VerifiedBadge } from './VerifiedBadge';
import { useSafetyStore } from '../stores/useSafetyStore';

interface VideoCardProps {
  post: VideoPost;
  config: ThemeConfig;
  onSelectPost: (post: VideoPost) => void;
}

export const VideoCard: React.FC<VideoCardProps> = ({
  post,
  config,
  onSelectPost
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const isDark = config.themeMode === 'dark';

  if (post.isSponsored) {
    // Sponsored card variant matching Elegant Dark
    return (
      <div
        id={`card-sponsored-${post.id}`}
        className="flex flex-col group cursor-pointer"
        onClick={() => onSelectPost(post)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          setIsMenuOpen(false);
        }}
      >
        {/* Thumbnail with sponsored badge */}
        <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#222] group">
          <img
            src={post.thumbnail}
            alt={post.title}
            className={`w-full h-full object-cover transition-transform duration-300 ${
              isHovered ? 'scale-105' : 'scale-100'
            }`}
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />

          {/* External Arrow Icon */}
          <div className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-black/80 flex items-center justify-center text-white">
            <ArrowUpRight className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Info & Sponsor Actions */}
        <div className="flex gap-3 mt-3">
          <div className="w-9 h-9 rounded-full overflow-hidden shrink-0 bg-orange-600 flex items-center justify-center text-white font-bold text-xs">
            {post.author.avatar ? (
              <img src={post.author.avatar} alt={post.author.name} className="w-full h-full object-cover" />
            ) : (
              post.author.name[0]
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-1">
              <h3
                className={`text-sm font-bold leading-tight line-clamp-2 ${
                  isDark ? 'text-white' : 'text-gray-900'
                }`}
              >
                {post.title}
              </h3>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMenuOpen(!isMenuOpen);
                }}
                className={`p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity ${
                  isDark ? 'hover:bg-[#272727] text-gray-400' : 'hover:bg-gray-200 text-gray-600'
                }`}
              >
                <MoreVertical className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-1">
              <span className="font-semibold text-gray-300">Sponsored</span>
              <span>•</span>
              <span>{post.sponsorName || post.author.name}</span>
            </div>

            {/* Sponsor CTAs */}
            <div className="flex items-center gap-2 mt-2.5" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => onSelectPost(post)}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-colors ${
                  isDark ? 'bg-[#272727] hover:bg-[#3f3f3f] text-white border border-[#333]' : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
                }`}
              >
                {post.sponsorCtaSecondary || 'Watch'}
              </button>
              <button
                onClick={() => onSelectPost(post)}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-colors ${
                  isDark ? 'bg-white text-black hover:bg-gray-200' : 'bg-black text-white hover:bg-gray-800'
                }`}
              >
                {post.sponsorCtaPrimary || 'Start now'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      id={`card-video-${post.id}`}
      className="flex flex-col group cursor-pointer relative"
      onClick={() => onSelectPost(post)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setIsMenuOpen(false);
      }}
    >
      {/* 16:9 Thumbnail */}
      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#222] shadow-sm">
        <img
          src={post.thumbnail}
          alt={post.title}
          className={`w-full h-full object-cover transition-transform duration-300 ${
            isHovered ? 'scale-105' : 'scale-100'
          }`}
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />

        {/* Mature 18+ Badge */}
        {(post.isMature || post.ageRestricted) && (
          <div className="absolute top-2 left-2 bg-rose-600/90 text-white text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">
            18+
          </div>
        )}

        {/* Duration timestamp / LIVE overlay */}
        {post.duration === 'LIVE' || post.durationIcon === 'live' ? (
          <div className="absolute bottom-2 right-2 bg-[#CC0000] text-white text-[11px] font-bold px-2 py-0.5 rounded flex items-center gap-1.5 shadow-md uppercase tracking-wider animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-white inline-block" />
            <span>LIVE</span>
          </div>
        ) : (
          <div className="absolute bottom-2 right-2 bg-black/80 text-white text-[11px] font-medium px-2 py-0.5 rounded flex items-center gap-1 shadow-sm">
            {post.durationIcon === 'music' && <Music className="w-3 h-3 text-cyan-400" />}
            <span>{post.duration}</span>
          </div>
        )}
      </div>

      {/* Video Details */}
      <div className="flex gap-3 mt-3">
        {/* Channel Avatar */}
        <img
          src={post.author.avatar}
          alt={post.author.name}
          className="w-9 h-9 rounded-full object-cover shrink-0 bg-zinc-800"
          loading="lazy"
        />

        <div className="flex-1 min-w-0">
          {/* Title & 3-dots */}
          <div className="flex items-start justify-between gap-1">
            <h3
              className={`text-sm font-bold leading-tight line-clamp-2 ${
                isDark ? 'text-white' : 'text-gray-900'
              }`}
              title={post.title}
            >
              {post.title}
            </h3>

            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMenuOpen(!isMenuOpen);
                }}
                className={`p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity ${
                  isDark ? 'hover:bg-[#272727] text-gray-400' : 'hover:bg-gray-200 text-gray-600'
                }`}
                title="Options"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {/* 3-Dot Dropdown Menu */}
              {isMenuOpen && (
                <div
                  className={`absolute right-0 top-6 w-48 py-1.5 rounded-lg shadow-2xl z-50 border text-xs font-medium ${
                    isDark ? 'bg-[#272727] border-[#333333] text-white' : 'bg-white border-gray-200 text-gray-800'
                  }`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => setIsMenuOpen(false)}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-[#3f3f3f]"
                  >
                    <ListPlus className="w-4 h-4" /> Add to queue
                  </button>
                  <button
                    onClick={() => setIsMenuOpen(false)}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-[#3f3f3f]"
                  >
                    <Clock className="w-4 h-4" /> Save to Watch later
                  </button>
                  <button
                    onClick={() => setIsMenuOpen(false)}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-[#3f3f3f]"
                  >
                    <BookmarkPlus className="w-4 h-4" /> Save to playlist
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(window.location.href);
                      setIsMenuOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-[#3f3f3f]"
                  >
                    <Share2 className="w-4 h-4" /> Share link
                  </button>
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      useSafetyStore.getState().openReportModal({
                        targetType: 'video',
                        targetId: post.id,
                        targetOwnerId: post.author.id,
                        targetTitle: post.title,
                        targetAuthorName: post.author.name
                      });
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-rose-400 hover:bg-[#3f3f3f]"
                  >
                    <Flag className="w-4 h-4" /> Report video
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Channel Name with Checkmark */}
          <div className="flex items-center gap-1 text-xs text-gray-400 mt-1 hover:text-gray-200 transition-colors">
            <span className="truncate">{post.author.name}</span>
            {post.author.verified && (
              <VerifiedBadge className="w-3.5 h-3.5" color="#3897F0" />
            )}
          </div>

          {/* Views & Timestamp */}
          <p className="text-xs text-gray-400">
            {post.views} • {post.publishedTime}
          </p>
        </div>
      </div>
    </div>
  );
};

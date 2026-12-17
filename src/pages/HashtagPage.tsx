import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { getPostsByHashtag, getHashtagDetails } from '../data/discoveryService';
import { useSocialStore } from '../stores/useSocialStore';
import { useAuthStore } from '../stores/useAuthStore';
import { VideoPost, ShortPost, HashtagItem } from '../types';
import {
  Video,
  Flame,
  Bookmark,
  Share2,
  TrendingUp,
  Check,
  Hash
} from 'lucide-react';

export const HashtagPage: React.FC = () => {
  const { tag } = useParams<{ tag: string }>();
  const cleanTag = (tag || 'rauth').replace('#', '').toLowerCase();

  const [details, setDetails] = useState<HashtagItem | null>(null);
  const [videos, setVideos] = useState<VideoPost[]>([]);
  const [shorts, setShorts] = useState<ShortPost[]>([]);
  const [totalViews, setTotalViews] = useState<string>('0 views');
  const [isLoading, setIsLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { isBookmarked, toggleBookmark } = useSocialStore();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    Promise.all([getHashtagDetails(cleanTag), getPostsByHashtag(cleanTag)])
      .then(([det, content]) => {
        if (!active) return;
        setDetails(det);
        setVideos(content.videos);
        setShorts(content.shorts);
        setTotalViews(content.totalViews);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [cleanTag]);

  const postCount = details?.usageCount ? details.usageCount : videos.length + shorts.length;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Hashtag Hero Header */}
      <div className="p-8 rounded-3xl bg-gradient-to-r from-[#14201C] via-[#1a2b25] to-[#14201C] border border-[#24312C] shadow-2xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FF6A39] to-rose-600 flex items-center justify-center shadow-lg text-white font-black text-2xl">
              #
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-3xl font-black text-white tracking-tight">#{cleanTag}</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-[#FF6A39]/20 border border-[#FF6A39]/40 text-[#FF6A39] text-xs font-bold flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  Topic
                </span>
              </div>
              <p className="text-xs text-gray-300 mt-1 max-w-xl">
                {details?.description || `Explore the top videos, streams, and creators tagged #${cleanTag}`}
              </p>
              <div className="flex items-center gap-4 mt-3 text-xs text-gray-400 font-semibold">
                <span>{totalViews}</span>
                <span>•</span>
                <span>{postCount} posts</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href).catch(() => {});
              setCopiedLink(true);
              setTimeout(() => setCopiedLink(false), 2000);
            }}
            className="px-4 py-2.5 rounded-xl bg-[#0E1714] hover:bg-[#182620] border border-[#24312C] text-xs font-bold text-gray-200 hover:text-white flex items-center gap-2 transition-all cursor-pointer shadow-sm shrink-0"
          >
            {copiedLink ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Share2 className="w-4 h-4 text-[#FF6A39]" />
            )}
            <span>{copiedLink ? 'Link copied!' : 'Share Hashtag'}</span>
          </button>
        </div>
      </div>

      {isLoading ? (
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
      ) : videos.length === 0 && shorts.length === 0 ? (
        <div className="p-14 text-center rounded-3xl bg-[#14201C] border border-[#24312C] space-y-3">
          <Hash className="w-10 h-10 text-gray-600 mx-auto" />
          <h2 className="text-lg font-bold text-white">No posts for #{cleanTag} yet</h2>
          <p className="text-xs text-gray-400">
            Be the first creator to publish a video or Klip with #{cleanTag}.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-4 py-2 rounded-xl bg-[#FF6A39] hover:bg-[#ff7e54] text-white text-xs font-bold cursor-pointer"
          >
            Back to Home
          </button>
        </div>
      ) : (
        <>
          {/* Shorts Section */}
          {shorts.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-rose-500" />
                <h2 className="text-lg font-bold text-white">Top Klips in #{cleanTag}</h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {shorts.map((short) => (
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
                      <p className="text-[9px] text-gray-300 mt-1">{short.likesFormatted} likes</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Videos Section */}
          {videos.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Video className="w-5 h-5 text-[#FF6A39]" />
                <h2 className="text-lg font-bold text-white">Full Videos &amp; Streams</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {videos.map((video) => {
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
        </>
      )}
    </div>
  );
};

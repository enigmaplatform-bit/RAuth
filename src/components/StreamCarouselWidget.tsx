import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Settings,
  Radio,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { ThemeConfig, LandscapeStream } from '../types';
import { getLandscapeStreams } from '../data/api';
import { isDemoModeEnabled, isSupabaseConfigured } from '../lib/supabase';

export interface FeaturedLiveStream {
  id: string;
  streamerName: string;
  streamerHandle: string;
  streamerAvatar: string;
  game: string;
  title: string;
  viewers: string;
  tags: string[];
  videoUrl?: string;
  posterUrl: string;
  verified?: boolean;
}

const DEMO_FEATURED_STREAMS: FeaturedLiveStream[] = [
  {
    id: 'stream-delta-force',
    streamerName: 'DeltaForceGameOfficial',
    streamerHandle: '@deltaforcegame',
    streamerAvatar: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
    game: 'Delta Force',
    title: 'Delta Force: Hawk Ops Global Warfare & Havoc Warfare Gameplay Showcase',
    viewers: '6.1K viewers',
    tags: ['English', 'DeltaForceGame', 'DropsEnabled'],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-game-animation-of-a-robot-in-a-futuristic-city-42626-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&auto=format&fit=crop&q=80',
    verified: true
  },
  {
    id: 'stream-apathy',
    streamerName: 'Apathy',
    streamerHandle: '@apathy',
    streamerAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    game: 'Call of Duty: Modern Warfare',
    title: 'High Kill Rebirth Island Resurgence Grind | 345/400 Sub Daily Goal',
    viewers: '1.9K viewers',
    tags: ['cod', 'DropsEnabled', 'English'],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-neon-lights-in-a-cyberpunk-city-at-night-42624-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1200&auto=format&fit=crop&q=80',
    verified: true
  },
  {
    id: 'stream-shroud',
    streamerName: 'Shroud_Official',
    streamerHandle: '@shroud',
    streamerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    game: 'Counter-Strike 2',
    title: '500+ Win Streak CS2 Premier with Pro Squad & Case Opening Marathon',
    viewers: '34.8K viewers',
    tags: ['FPS', 'ProPlayer', 'English', 'HighElo'],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-code-running-on-screen-in-dark-room-41566-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1200&auto=format&fit=crop&q=80',
    verified: true
  },
  {
    id: 'stream-dota2',
    streamerName: 'dota2ti',
    streamerHandle: '@dota2ti',
    streamerAvatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=150&auto=format&fit=crop&q=80',
    game: 'Dota 2',
    title: 'Grand Finals - Team Falcons vs. Team Liquid | The International Playoffs',
    viewers: '122K viewers',
    tags: ['Esports', 'Tournament', 'GrandFinals', 'DropsEnabled'],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-driving-down-a-quiet-country-road-41551-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=1200&auto=format&fit=crop&q=80',
    verified: true
  },
  {
    id: 'stream-jynxzi',
    streamerName: 'Jynxzi',
    streamerHandle: '@jynxzi',
    streamerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    game: 'Rainbow Six Siege',
    title: '🔴 DAY 2 PLAYING THE SCARIEST GAMES ON STEAM & 1V1 TOURNEY',
    viewers: '58.7K viewers',
    tags: ['English', '1v1', 'DropsEnabled'],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-card-games-in-a-casino-room-41555-large.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&auto=format&fit=crop&q=80',
    verified: true
  }
];

interface StreamCarouselWidgetProps {
  config: ThemeConfig;
}

function mapLandscapeToFeatured(s: LandscapeStream): FeaturedLiveStream {
  const handle = s.hostHandle || s.streamerName.toLowerCase().replace(/[^a-z0-9_]/g, '');
  return {
    id: s.id,
    streamerName: s.streamerName,
    streamerHandle: handle.startsWith('@') ? handle : `@${handle}`,
    streamerAvatar: s.streamerAvatar,
    game: s.game || s.category,
    title: s.title,
    viewers: s.viewers,
    tags: s.tags && s.tags.length > 0 ? s.tags : [s.category, 'LIVE'],
    videoUrl: s.videoUrl,
    posterUrl: s.bannerImage || s.thumbnail,
    verified: s.verified
  };
}

export const StreamCarouselWidget: React.FC<StreamCarouselWidgetProps> = ({ config }) => {
  const navigate = useNavigate();
  const isDemo = isDemoModeEnabled && !isSupabaseConfigured;
  const [streams, setStreams] = useState<FeaturedLiveStream[]>(isDemo ? DEMO_FEATURED_STREAMS : []);
  const [isLoading, setIsLoading] = useState(!isDemo);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedQuality, setSelectedQuality] = useState('1080p60 (Source)');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isDemo) {
      setStreams(DEMO_FEATURED_STREAMS);
      setIsLoading(false);
      return;
    }
    let mounted = true;
    setIsLoading(true);
    getLandscapeStreams({ page: 1, pageSize: 10 })
      .then((list) => {
        if (!mounted) return;
        setStreams(list.map(mapLandscapeToFeatured));
        setActiveIndex(0);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [isDemo]);

  const totalStreams = streams.length;
  const currentStream = totalStreams > 0 ? streams[activeIndex % totalStreams] : undefined;

  const handlePrev = useCallback(() => {
    if (totalStreams === 0) return;
    setActiveIndex((prev) => (prev === 0 ? totalStreams - 1 : prev - 1));
  }, [totalStreams]);

  const handleNext = useCallback(() => {
    if (totalStreams === 0) return;
    setActiveIndex((prev) => (prev + 1) % totalStreams);
  }, [totalStreams]);

  // Keyboard navigation when user is interacting with the carousel
  useEffect(() => {
    if (totalStreams <= 1) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') {
        return;
      }
      if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlePrev, handleNext, totalStreams]);

  // Restart/play video when active stream changes
  useEffect(() => {
    if (videoRef.current && currentStream?.videoUrl) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {
        // Autoplay policy fallback: mute and play
        if (videoRef.current) {
          videoRef.current.muted = true;
          setIsMuted(true);
          videoRef.current.play().catch(() => {});
        }
      });
      setIsPlaying(true);
    }
  }, [activeIndex, currentStream?.videoUrl]);

  const togglePlayPause = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const nextMuted = !isMuted;
    videoRef.current.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleFullscreen = () => {
    if (videoRef.current) {
      if (videoRef.current.requestFullscreen) {
        videoRef.current.requestFullscreen();
      }
    }
  };

  // Helper to calculate cyclic offset relative to activeIndex
  const getOffset = (index: number) => {
    let diff = index - activeIndex;
    if (diff > totalStreams / 2) diff -= totalStreams;
    if (diff < -totalStreams / 2) diff += totalStreams;
    return diff;
  };

  if (isLoading) {
    return (
      <div className="relative w-full max-w-[1400px] mx-auto py-2 mb-6 select-none overflow-hidden">
        <div className="w-full h-[280px] sm:h-[340px] md:h-[360px] flex items-center justify-center">
          <div className="w-[92%] sm:w-[86%] md:w-[78%] lg:w-[72%] max-w-[900px] h-[250px] sm:h-[300px] md:h-[320px] rounded-xl bg-[#18181b] border border-white/10 animate-pulse flex overflow-hidden">
            <div className="flex-1 bg-white/5" />
            <div className="w-[170px] sm:w-[220px] md:w-[260px] p-4 space-y-3 border-l border-white/5">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-white/10" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-24 bg-white/10 rounded" />
                  <div className="h-2.5 w-16 bg-white/10 rounded" />
                </div>
              </div>
              <div className="h-3 w-full bg-white/5 rounded" />
              <div className="h-3 w-4/5 bg-white/5 rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!currentStream) {
    return null;
  }

  return (
    <div
      id="home-stream-video-widget"
      ref={containerRef}
      className="relative w-full max-w-[1400px] mx-auto py-2 mb-6 select-none overflow-hidden"
    >
      {/* 3D Carousel Stage */}
      <div className="relative w-full h-[280px] sm:h-[340px] md:h-[360px] flex items-center justify-center">
        {/* Left Navigation Arrow */}
        <button
          onClick={handlePrev}
          aria-label="Previous stream"
          className="absolute left-2 md:left-4 z-40 w-10 h-10 md:w-11 md:h-11 rounded-full bg-black/75 hover:bg-black text-white flex items-center justify-center border border-white/10 hover:border-white/30 shadow-2xl transition-all duration-200 cursor-pointer active:scale-90 hover:scale-105"
        >
          <ChevronLeft className="w-6 h-6 stroke-[2.5]" />
        </button>

        {/* Right Navigation Arrow */}
        <button
          onClick={handleNext}
          aria-label="Next stream"
          className="absolute right-2 md:right-4 z-40 w-10 h-10 md:w-11 md:h-11 rounded-full bg-black/75 hover:bg-black text-white flex items-center justify-center border border-white/10 hover:border-white/30 shadow-2xl transition-all duration-200 cursor-pointer active:scale-90 hover:scale-105"
        >
          <ChevronRight className="w-6 h-6 stroke-[2.5]" />
        </button>

        {/* Stream Cards Layer (3D perspective / depth) */}
        <div className="relative w-full h-full flex items-center justify-center perspective-[1200px]">
          {streams.map((stream, idx) => {
            const offset = getOffset(idx);
            const isCenter = offset === 0;
            const isLeft1 = offset === -1;
            const isRight1 = offset === 1;
            const isLeft2 = offset === -2;
            const isRight2 = offset === 2;

            // Only show immediate neighbors for crisp 3D stacked coverflow look
            const isVisible = Math.abs(offset) <= 2;
            if (!isVisible) return null;

            let transformStyle = '';
            let zIndex = 10;
            let opacity = '1';
            let filter = 'none';

            if (isCenter) {
              transformStyle = 'translateX(0%) scale(1) translateZ(0px)';
              zIndex = 30;
              opacity = '1';
            } else if (isLeft1) {
              transformStyle = 'translateX(-58%) scale(0.85) rotateY(16deg) translateZ(-80px)';
              zIndex = 20;
              opacity = '0.75';
              filter = 'brightness(0.65)';
            } else if (isRight1) {
              transformStyle = 'translateX(58%) scale(0.85) rotateY(-16deg) translateZ(-80px)';
              zIndex = 20;
              opacity = '0.75';
              filter = 'brightness(0.65)';
            } else if (isLeft2) {
              transformStyle = 'translateX(-98%) scale(0.72) rotateY(24deg) translateZ(-160px)';
              zIndex = 10;
              opacity = '0.4';
              filter = 'brightness(0.4)';
            } else if (isRight2) {
              transformStyle = 'translateX(98%) scale(0.72) rotateY(-24deg) translateZ(-160px)';
              zIndex = 10;
              opacity = '0.4';
              filter = 'brightness(0.4)';
            }

            return (
              <div
                key={stream.id}
                onClick={() => {
                  if (!isCenter) {
                    setActiveIndex(idx);
                  }
                }}
                style={{
                  transform: transformStyle,
                  zIndex,
                  filter
                }}
                className={`absolute transition-all duration-500 ease-out flex ${
                  isCenter
                    ? 'cursor-default shadow-[0_15px_45px_rgba(0,0,0,0.9)] w-[92%] sm:w-[86%] md:w-[78%] lg:w-[72%] max-w-[900px] h-[250px] sm:h-[300px] md:h-[320px]'
                    : 'cursor-pointer hover:opacity-90 w-[75%] sm:w-[70%] md:w-[60%] lg:w-[55%] max-w-[680px] h-[210px] sm:h-[260px] md:h-[280px] shadow-2xl'
                } rounded-xl overflow-hidden bg-[#18181b] border border-white/10`}
              >
                {/* 1. Left Section: Video Player (Active) or Poster Thumbnail (Neighbors) */}
                <div className="relative flex-1 h-full bg-black overflow-hidden group/video">
                  {isCenter ? (
                    <>
                      {stream.videoUrl ? (
                        <video
                          ref={videoRef}
                          src={stream.videoUrl}
                          poster={stream.posterUrl}
                          autoPlay
                          loop
                          muted={isMuted}
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={stream.posterUrl}
                          alt={stream.title}
                          className="w-full h-full object-cover"
                        />
                      )}

                      {/* Top-Left LIVE Badge */}
                      <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#eb0400] text-white text-[11px] font-black uppercase tracking-wider shadow-md pointer-events-none">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        <span>LIVE</span>
                      </div>

                      {/* Video Player Hover Controls Bar */}
                      <div className="absolute inset-x-0 bottom-0 z-20 px-3 py-2 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex items-center justify-between opacity-95 transition-opacity">
                        <div className="flex items-center gap-2 sm:gap-3 text-white">
                          {/* Play/Pause */}
                          <button
                            onClick={togglePlayPause}
                            className="p-1 hover:text-[#a970ff] transition-colors cursor-pointer"
                            aria-label={isPlaying ? 'Pause' : 'Play'}
                          >
                            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                          </button>

                          {/* Sound Toggle */}
                          <button
                            onClick={toggleMute}
                            className="p-1 hover:text-[#a970ff] transition-colors cursor-pointer flex items-center gap-1"
                            aria-label={isMuted ? 'Unmute' : 'Mute'}
                            title={isMuted ? 'Click to unmute' : 'Mute'}
                          >
                            {isMuted ? (
                              <VolumeX className="w-4 h-4 text-red-400" />
                            ) : (
                              <Volume2 className="w-4 h-4 text-emerald-400" />
                            )}
                          </button>
                        </div>

                        <div className="flex items-center gap-2 text-white relative">
                          {/* Quality / Settings */}
                          <button
                            onClick={() => setShowSettings(!showSettings)}
                            className="p-1 hover:text-[#a970ff] transition-colors cursor-pointer"
                            aria-label="Settings"
                          >
                            <Settings className="w-4 h-4" />
                          </button>

                          {showSettings && (
                            <div className="absolute bottom-8 right-6 z-30 bg-[#1f1f23] border border-white/10 rounded-lg p-2 shadow-2xl text-xs w-44 space-y-1">
                              <p className="font-bold text-gray-400 px-2 py-1 text-[10px] uppercase">
                                Video Quality
                              </p>
                              {['1080p60 (Source)', '720p60', '480p', 'Auto'].map((q) => (
                                <button
                                  key={q}
                                  onClick={() => {
                                    setSelectedQuality(q);
                                    setShowSettings(false);
                                  }}
                                  className={`w-full text-left px-2 py-1.5 rounded transition-colors text-xs font-medium cursor-pointer ${
                                    selectedQuality === q
                                      ? 'bg-[#a970ff] text-white font-bold'
                                      : 'hover:bg-white/10 text-gray-200'
                                  }`}
                                >
                                  {q}
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Fullscreen */}
                          <button
                            onClick={handleFullscreen}
                            className="p-1 hover:text-[#a970ff] transition-colors cursor-pointer"
                            aria-label="Fullscreen"
                          >
                            <Maximize2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    // Neighbor Preview Thumbnail with dark overlay
                    <div className="relative w-full h-full">
                      <img
                        src={stream.posterUrl}
                        alt={stream.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 group-hover:bg-black/10 transition-colors" />
                      <div className="absolute top-2 left-2 flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#eb0400] text-white text-[10px] font-black uppercase tracking-wider">
                        <span>LIVE</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Right Section: Streamer Info & Details Sidebar (Matching Screenshot) */}
                <div
                  className={`w-[170px] sm:w-[220px] md:w-[260px] bg-[#18181b] p-3 sm:p-4 flex flex-col justify-between shrink-0 border-l border-white/5 ${
                    !isCenter ? 'hidden sm:flex' : 'flex'
                  }`}
                >
                  <div className="space-y-2">
                    {/* Streamer Avatar & Name */}
                    <div className="flex items-start gap-2.5">
                      <img
                        src={stream.streamerAvatar}
                        alt={stream.streamerName}
                        className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg object-cover border border-[#a970ff] shrink-0 bg-black/40"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <h4
                            onClick={() => navigate(`/channel/${stream.streamerHandle.replace(/^@/, '')}`)}
                            className="text-xs sm:text-sm font-bold text-[#a970ff] hover:underline cursor-pointer truncate"
                          >
                            {stream.streamerName}
                          </h4>
                          {stream.verified && (
                            <ShieldCheck className="w-3.5 h-3.5 text-[#a970ff] shrink-0" />
                          )}
                        </div>

                        {/* Category / Game */}
                        <p
                          onClick={() => navigate('/streams')}
                          className="text-xs text-[#bf94ff] hover:underline cursor-pointer font-medium truncate"
                        >
                          {stream.game}
                        </p>

                        {/* Viewer count */}
                        <p className="text-[11px] sm:text-xs text-gray-400 font-medium mt-0.5">
                          {stream.viewers}
                        </p>
                      </div>
                    </div>

                    {/* Tag Pills */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {stream.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-full bg-[#2f2f35] hover:bg-[#3f3f46] text-gray-200 text-[10px] sm:text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Stream Title (Center card only) */}
                    {isCenter && (
                      <p className="text-xs text-gray-300 line-clamp-2 pt-1 font-normal leading-snug">
                        {stream.title}
                      </p>
                    )}
                  </div>

                  {/* Bottom Action: Watch Live Stream */}
                  <div className="pt-2 flex items-center gap-1.5">
                    <button
                      onClick={() => navigate(`/stream/${encodeURIComponent(stream.id)}`)}
                      className="flex-1 py-1.5 px-2.5 rounded-lg text-xs font-black bg-[#FF6A39] hover:bg-[#ff551f] text-white flex items-center justify-center gap-1.5 shadow-[0_0_12px_rgba(255,106,57,0.45)] transition-all active:scale-95 cursor-pointer uppercase tracking-wider"
                    >
                      <Radio className="w-3.5 h-3.5 animate-pulse" />
                      <span>Watch now</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

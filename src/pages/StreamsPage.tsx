import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LandscapeStream, CasualLiveBroadcast, ThemeConfig } from '../types';
import {
  getLandscapeStreams,
  getLandscapeStreamById,
  getCasualLiveBroadcasts,
  getCasualLiveById
} from '../data/api';
import { TwitchStyleLiveSection } from '../components/TwitchStyleLiveSection';
import { TikTokLiveBattleSection } from '../components/TikTokLiveBattleSection';
import { StreamLandscapeView } from '../components/StreamLandscapeView';
import { LiveBroadcastView } from '../components/LiveBroadcastView';
import { Radio, Tv, Smartphone } from 'lucide-react';
import { VerifiedBadge } from '../components/VerifiedBadge';

interface StreamsPageProps {
  config: ThemeConfig;
}

export const StreamsPage: React.FC<StreamsPageProps> = ({ config }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [streams, setStreams] = useState<LandscapeStream[]>([]);
  const [casualLives, setCasualLives] = useState<CasualLiveBroadcast[]>([]);
  const [selectedStream, setSelectedStream] = useState<LandscapeStream | null>(null);
  const [selectedCasualLive, setSelectedCasualLive] = useState<CasualLiveBroadcast | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'landscape' | 'portrait'>('all');

  useEffect(() => {
    let mounted = true;
    setIsLoading(true);
    Promise.all([
      getLandscapeStreams({ page: 1, pageSize: 20 }),
      getCasualLiveBroadcasts({ page: 1, pageSize: 20 })
    ])
      .then(async ([landscapeList, casualList]) => {
        if (!mounted) return;
        setStreams(landscapeList);
        setCasualLives(casualList);

        if (id) {
          const foundLandscape = landscapeList.find((s) => s.id === id);
          if (foundLandscape) {
            setSelectedStream(foundLandscape);
          } else {
            const byId = await getLandscapeStreamById(id);
            if (!mounted) return;
            if (byId) {
              setSelectedStream(byId);
            } else {
              const foundCasual = casualList.find((c) => c.id === id) || (await getCasualLiveById(id));
              if (mounted && foundCasual) {
                setSelectedCasualLive(foundCasual);
              }
            }
          }
        } else {
          setSelectedStream(null);
        }
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [id]);

  if (selectedStream) {
    return (
      <StreamLandscapeView
        stream={selectedStream}
        config={config}
        onBack={() => {
          setSelectedStream(null);
          navigate('/streams');
        }}
      />
    );
  }

  return (
    <div className="p-3 md:p-6 pb-20 max-w-7xl mx-auto space-y-8 min-w-0">
      {/* Top Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#18181b] via-[#222228] to-[#18181b] border border-[#2d2d35] p-6 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/30 border border-red-500/30 text-red-400 text-xs font-black uppercase tracking-wider">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>Rauth Live Streaming Hub</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white">
            Professional Landscape &amp; Casual Mobile Streams
          </h1>
          <p className="text-xs md:text-sm text-gray-400 max-w-xl">
            Watch high-bitrate live gaming, music sets, and real-time chat with custom emotes, sound alerts, and channel point rewards.
          </p>
        </div>

        {/* Tab Filters */}
        <div className="flex items-center bg-[#121214] p-1.5 rounded-2xl border border-white/10 shrink-0">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'all' ? 'bg-[#FF6A39] text-white shadow' : 'text-gray-400 hover:text-white'
            }`}
          >
            All Streams
          </button>
          <button
            onClick={() => setActiveTab('landscape')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeTab === 'landscape' ? 'bg-[#FF6A39] text-white shadow' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Tv className="w-3.5 h-3.5" /> Landscape
          </button>
          <button
            onClick={() => setActiveTab('portrait')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeTab === 'portrait' ? 'bg-[#FF6A39] text-white shadow' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" /> Mobile Live
          </button>
        </div>
      </div>

      {/* Full Rauth LIVE Desktop Experience */}
      {(activeTab === 'all' || activeTab === 'landscape') && (
        <TwitchStyleLiveSection
          config={config}
          onSelectStream={(stream) => {
            const found = streams.find((s) => s.id === stream.id);
            if (found) {
              setSelectedStream(found);
            } else {
              setSelectedStream({
                id: stream.id,
                hostId: stream.hostId,
                hostHandle: stream.streamerHandle,
                streamerName: stream.streamerName,
                streamerAvatar: stream.streamerAvatar,
                verified: Boolean(stream.verified),
                game: stream.game,
                category: stream.game,
                title: stream.title,
                viewers: stream.viewers,
                thumbnail: stream.thumbnail,
                bannerImage: stream.thumbnail,
                videoUrl: stream.videoPreviewUrl,
                tags: stream.tags || ['LIVE', stream.game],
                isLive: true,
                streamCallId: stream.streamCallId,
                streamCallType: stream.streamCallType,
                streamChatCid: stream.streamChatCid,
                slowModeSeconds: stream.slowModeSeconds,
                bannedWords: stream.bannedWords,
                fps: 60,
                bitrate: '6500 kbps',
                uptime: 'LIVE'
              });
            }
          }}
        />
      )}

      {/* TikTok Style LIVE Battle Section & Watch Different Battles */}
      {activeTab === 'all' && (
        <div id="live-battle-section" className="space-y-4 pt-2">
          <TikTokLiveBattleSection
            config={config}
            onNavigateToFullBattles={() => navigate('/battles')}
          />
        </div>
      )}

      {/* Pro Landscape Streams Grid */}
      {(activeTab === 'all' || activeTab === 'landscape') && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Tv className="w-4 h-4 text-cyan-400" />
              <span>High-Definition Landscape Streams</span>
            </h2>
            <span className="text-xs text-gray-400">{streams.length} Channels Live</span>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="rounded-2xl bg-[#18181b] p-3 border border-white/5 animate-pulse space-y-3">
                  <div className="aspect-video rounded-xl bg-white/5" />
                  <div className="flex gap-3">
                    <div className="w-10 h-10 rounded-full bg-white/10 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-3/4 bg-white/10 rounded" />
                      <div className="h-3 w-1/2 bg-white/5 rounded" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : streams.length === 0 ? (
            <div className="rounded-2xl bg-[#18181b] border border-white/10 p-8 text-center space-y-2">
              <p className="text-sm font-bold text-white">No landscape streams live right now</p>
              <p className="text-xs text-gray-400">Start a stream from Creator Studio to broadcast to your community.</p>
              <button
                onClick={() => navigate('/studio/go-live')}
                className="mt-2 px-4 py-2 rounded-xl bg-[#FF6A39] hover:bg-[#ff7a4d] text-white text-xs font-bold cursor-pointer"
              >
                Go Live
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {streams.map((stream) => (
                <div
                  key={stream.id}
                  onClick={() => setSelectedStream(stream)}
                  className="group cursor-pointer space-y-2.5 rounded-2xl bg-[#18181b] p-3 border border-white/5 hover:border-white/20 transition-all shadow-md"
                >
                  {/* 16:9 Thumbnail */}
                  <div className="relative aspect-video rounded-xl overflow-hidden bg-black">
                    <img
                      src={stream.thumbnail}
                      alt={stream.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-2 left-2 flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-black uppercase tracking-wider animate-pulse">
                        LIVE
                      </span>
                      <span className="px-2 py-0.5 rounded bg-black/70 backdrop-blur-md text-white text-[10px] font-bold">
                        {stream.viewers}
                      </span>
                    </div>
                    <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/70 text-gray-300 text-[10px] font-mono">
                      {stream.game}
                    </div>
                  </div>

                  {/* Details */}
                  <div className="flex gap-3">
                    <img
                      src={stream.streamerAvatar}
                      alt={stream.streamerName}
                      className="w-10 h-10 rounded-full object-cover border border-[#FF6A39] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-bold text-white truncate group-hover:text-[#FF6A39] transition-colors">
                        {stream.title}
                      </h3>
                      <div className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                        <span>{stream.streamerName}</span>
                        {stream.verified && <VerifiedBadge size={12} color="#3897F0" />}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        {stream.tags.slice(0, 2).map((t) => (
                          <span
                            key={t}
                            className="text-[10px] px-2 py-0.5 rounded bg-[#27272e] text-gray-300 font-medium"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Casual Mobile Live Broadcasts Grid */}
      {(activeTab === 'all' || activeTab === 'portrait') && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#FF6A39]" />
              <span>Mobile &amp; Casual Live Streams</span>
            </h2>
            <span className="text-xs text-gray-400">{casualLives.length} Live</span>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="aspect-[9/14] rounded-2xl bg-[#18181b] border border-white/5 animate-pulse" />
              ))}
            </div>
          ) : casualLives.length === 0 ? (
            <div className="rounded-2xl bg-[#18181b] border border-white/10 p-8 text-center space-y-2">
              <p className="text-sm font-bold text-white">No mobile live streams active</p>
              <p className="text-xs text-gray-400">Casual mobile live rooms will appear here when creators start broadcasting.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {casualLives.map((live) => (
                <div
                  key={live.id}
                  onClick={() => setSelectedCasualLive(live)}
                  className="group cursor-pointer rounded-2xl overflow-hidden bg-[#18181b] border border-white/10 hover:border-[#FF6A39]/50 transition-all shadow-md"
                >
                  <div className="relative aspect-[9/14] bg-black">
                    <img
                      src={live.previewImage}
                      alt={live.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-black uppercase tracking-wider">
                        LIVE
                      </span>
                      <span className="px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold">
                        {live.viewerCount}
                      </span>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 space-y-1">
                      <p className="text-xs font-bold text-white line-clamp-2">{live.title}</p>
                      <div className="flex items-center gap-1.5">
                        <img
                          src={live.hostAvatar}
                          alt={live.hostName}
                          className="w-5 h-5 rounded-full object-cover border border-[#FF6A39]"
                        />
                        <span className="text-[11px] text-gray-200 font-semibold truncate">{live.hostName}</span>
                        {live.verified && <VerifiedBadge size={11} color="#3897F0" />}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Casual Live Modal Overlay */}
      {selectedCasualLive && (
        <LiveBroadcastView
          liveData={selectedCasualLive}
          config={config}
          onClose={() => {
            setSelectedCasualLive(null);
            if (id) navigate('/streams');
          }}
        />
      )}
    </div>
  );
};

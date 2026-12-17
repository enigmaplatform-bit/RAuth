import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Coins,
  Eye,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  Settings,
  Shield,
  ShieldAlert,
  Video,
  VideoOff,
  WifiOff
} from 'lucide-react';
import {
  Call,
  CallingState,
  ParticipantView,
  StreamCall,
  StreamVideo,
  StreamVideoClient,
  useCallStateHooks
} from '@stream-io/video-react-sdk';
import { useAuthStore } from '../../stores/useAuthStore';
import { isDemoModeEnabled, isSupabaseConfigured, supabase } from '../../lib/supabase';
import {
  createStreamCallSession,
  getConnectedStreamVideoClient,
  startStreamCallSession,
  stopStreamCallOnUnload,
  stopStreamCallSession,
  updateStreamModSettings
} from '../../lib/streamClient';
import { StreamLiveChat, LocalLiveChatMessage } from '../../components/StreamLiveChat';

const DEMO_CHAT_SEED: LocalLiveChatMessage[] = [
  { id: '1', user: 'TechSamurai', text: 'Ready for the stream! 🎮' },
  { id: '2', user: 'CyberValkyrie', text: 'Audio and video looking crisp! 🔥' }
];

const StudioActiveStage: React.FC<{
  isVideoOn: boolean;
  onRetryReconnect: () => void;
}> = ({ isVideoOn, onRetryReconnect }) => {
  const { useCallCallingState, useLocalParticipant } = useCallStateHooks();
  const callingState = useCallCallingState();
  const localParticipant = useLocalParticipant();

  return (
    <div className="relative w-full h-full bg-black flex items-center justify-center">
      {(callingState === CallingState.RECONNECTING ||
        callingState === CallingState.RECONNECTING_FAILED ||
        callingState === CallingState.OFFLINE) && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-30 px-3.5 py-2 rounded-xl bg-black/85 border border-amber-500/40 text-xs text-white flex items-center gap-2">
          {callingState === CallingState.RECONNECTING ? (
            <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-red-400" />
          )}
          <span>
            {callingState === CallingState.RECONNECTING
              ? 'Reconnecting GetStream broadcast...'
              : 'Broadcast connection interrupted'}
          </span>
          <button
            type="button"
            onClick={onRetryReconnect}
            className="px-2 py-0.5 rounded bg-[#FF6A39] text-white font-bold cursor-pointer"
          >
            Reconnect
          </button>
        </div>
      )}

      {!isVideoOn ? (
        <div className="flex flex-col items-center gap-3 text-gray-500">
          <div className="w-16 h-16 rounded-full bg-[#14201C] border border-[#24312C] flex items-center justify-center">
            <VideoOff className="w-8 h-8 text-gray-400" />
          </div>
          <p className="text-xs font-medium">Camera is turned off</p>
        </div>
      ) : localParticipant ? (
        <ParticipantView
          participant={localParticipant}
          ParticipantViewUI={null}
          muteAudio={true}
          className="w-full h-full [&_video]:w-full [&_video]:h-full [&_video]:object-cover"
        />
      ) : (
        <div className="flex flex-col items-center gap-2 text-gray-400">
          <RefreshCw className="w-6 h-6 animate-spin text-[#FF6A39]" />
          <span className="text-xs">Connecting local camera to GetStream...</span>
        </div>
      )}
    </div>
  );
};

export const StudioGoLivePage: React.FC = () => {
  const { user } = useAuthStore();
  const isDemo = isDemoModeEnabled && !isSupabaseConfigured;

  // Device & permission state
  const videoRef = useRef<HTMLVideoElement>(null);
  const previewStreamRef = useRef<MediaStream | null>(null);
  const [previewStream, setPreviewStream] = useState<MediaStream | null>(null);
  const [permissionState, setPermissionState] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [selectedMicId, setSelectedMicId] = useState<string>('');
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isAudioOn, setIsAudioOn] = useState(true);

  // Broadcast & moderation metadata
  const [title, setTitle] = useState('Friday Night Live Stream & Q&A');
  const [category, setCategory] = useState('Gaming & Battles');
  const [slowModeSeconds, setSlowModeSeconds] = useState<number>(0);
  const [bannedWordsText, setBannedWordsText] = useState<string>('');
  const [isMature, setIsMature] = useState<boolean>(false);
  const [modSaveStatus, setModSaveStatus] = useState<string | null>(null);

  // Live GetStream state
  const [isLive, setIsLive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [broadcastId, setBroadcastId] = useState<string | null>(null);
  const [callId, setCallId] = useState<string | null>(null);
  const [chatCid, setChatCid] = useState<string | null>(null);
  const [streamVideoClient, setStreamVideoClient] = useState<StreamVideoClient | null>(null);
  const [streamCall, setStreamCall] = useState<Call | null>(null);

  const broadcastIdRef = useRef<string | null>(null);
  const streamCallRef = useRef<Call | null>(null);
  const [streamDuration, setStreamDuration] = useState(0);
  const [viewerCount, setViewerCount] = useState(0);
  const [hypeEarned, setHypeEarned] = useState(0);

  const parsedBannedWords = bannedWordsText
    .split(',')
    .map((w) => w.trim().toLowerCase())
    .filter((w) => w.length >= 2);

  const stopPreviewMedia = useCallback(() => {
    if (previewStreamRef.current) {
      previewStreamRef.current.getTracks().forEach((t) => t.stop());
      previewStreamRef.current = null;
    }
    setPreviewStream(null);
  }, []);

  const requestMediaPermissions = useCallback(
    async (camId?: string, micId?: string) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setPermissionState('denied');
        setCameraError('Browser does not support camera/microphone capture (requires HTTPS or localhost).');
        return;
      }

      stopPreviewMedia();
      setCameraError(null);

      try {
        const media = await navigator.mediaDevices.getUserMedia({
          video: camId
            ? { deviceId: { exact: camId }, width: { ideal: 1280 }, height: { ideal: 720 } }
            : { width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: micId ? { deviceId: { exact: micId } } : true
        });

        previewStreamRef.current = media;
        setPreviewStream(media);
        setPermissionState('granted');
        if (videoRef.current) {
          videoRef.current.srcObject = media;
        }

        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = devices.filter((d) => d.kind === 'videoinput');
        const audioInputs = devices.filter((d) => d.kind === 'audioinput');
        setCameras(videoInputs);
        setMicrophones(audioInputs);

        if (!camId && videoInputs[0]?.deviceId) {
          setSelectedCameraId(videoInputs[0].deviceId);
        }
        if (!micId && audioInputs[0]?.deviceId) {
          setSelectedMicId(audioInputs[0].deviceId);
        }
      } catch (err: any) {
        setPermissionState('denied');
        setCameraError(
          err?.name === 'NotAllowedError'
            ? 'Camera/Microphone permission denied. Allow access in browser settings and click Retry.'
            : err?.message || 'Camera or microphone not available.'
        );
      }
    },
    [stopPreviewMedia]
  );

  // Initial media permission request
  useEffect(() => {
    void requestMediaPermissions();

    const handlePageHide = () => {
      if (broadcastIdRef.current) {
        stopStreamCallOnUnload(broadcastIdRef.current);
      }
    };

    window.addEventListener('beforeunload', handlePageHide);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      window.removeEventListener('beforeunload', handlePageHide);
      window.removeEventListener('pagehide', handlePageHide);
      stopPreviewMedia();
      if (streamCallRef.current) {
        void streamCallRef.current.leave().catch(() => {});
        streamCallRef.current = null;
      }
      if (broadcastIdRef.current) {
        if (isDemo) {
          // no server stop needed
        } else {
          stopStreamCallOnUnload(broadcastIdRef.current);
        }
        broadcastIdRef.current = null;
      }
    };
  }, [isDemo, requestMediaPermissions, stopPreviewMedia]);

  // Keep preview video attached if ref mounts later
  useEffect(() => {
    if (videoRef.current && previewStream && !streamCall) {
      videoRef.current.srcObject = previewStream;
    }
  }, [previewStream, streamCall]);

  // Live duration timer & demo simulation
  useEffect(() => {
    if (!isLive) return;
    const timer = setInterval(() => {
      setStreamDuration((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isLive]);

  // Subscribe to real viewer_count & gifts on broadcasts row while live
  useEffect(() => {
    if (isDemo || !isLive || !broadcastId || !isSupabaseConfigured) return;

    const channel = supabase
      .channel(`studio_broadcast_${broadcastId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'broadcasts',
          filter: `id=eq.${broadcastId}`
        },
        (payload) => {
          const row = payload.new as any;
          if (row && typeof row.viewer_count === 'number') {
            setViewerCount(row.viewer_count);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'live_gifts',
          filter: `broadcast_id=eq.${broadcastId}`
        },
        (payload) => {
          const row = payload.new as any;
          if (row && typeof row.hype_cost === 'number') {
            setHypeEarned((prev) => prev + Number(row.hype_cost || 0));
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [isDemo, isLive, broadcastId]);

  const toggleVideo = async () => {
    const next = !isVideoOn;
    setIsVideoOn(next);
    if (streamCallRef.current) {
      if (next) {
        await streamCallRef.current.camera.enable().catch(() => {});
      } else {
        await streamCallRef.current.camera.disable().catch(() => {});
      }
    } else if (previewStreamRef.current) {
      previewStreamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = next;
      });
    }
  };

  const toggleAudio = async () => {
    const next = !isAudioOn;
    setIsAudioOn(next);
    if (streamCallRef.current) {
      if (next) {
        await streamCallRef.current.microphone.enable().catch(() => {});
      } else {
        await streamCallRef.current.microphone.disable().catch(() => {});
      }
    } else if (previewStreamRef.current) {
      previewStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = next;
      });
    }
  };

  const handleCameraDeviceChange = async (deviceId: string) => {
    setSelectedCameraId(deviceId);
    if (streamCallRef.current) {
      await streamCallRef.current.camera.select(deviceId).catch(() => {});
    } else {
      await requestMediaPermissions(deviceId, selectedMicId || undefined);
    }
  };

  const handleMicDeviceChange = async (deviceId: string) => {
    setSelectedMicId(deviceId);
    if (streamCallRef.current) {
      await streamCallRef.current.microphone.select(deviceId).catch(() => {});
    } else {
      await requestMediaPermissions(selectedCameraId || undefined, deviceId);
    }
  };

  const handleStartBroadcast = async () => {
    setLiveError(null);

    if (isDemo) {
      setIsLive(true);
      setViewerCount(12);
      return;
    }

    setIsConnecting(true);
    try {
      const created = await createStreamCallSession({
        title: title.trim() || 'Live Broadcast',
        category,
        slowModeSeconds,
        bannedWords: parsedBannedWords,
        isMature,
        autoStart: false
      });

      const createdBroadcastId = created.broadcast.id as string;
      setBroadcastId(createdBroadcastId);
      broadcastIdRef.current = createdBroadcastId;
      setCallId(created.callId);
      setChatCid(created.chatCid);

      // Release raw preview stream so GetStream WebRTC owns the hardware camera/mic cleanly
      stopPreviewMedia();

      const client = await getConnectedStreamVideoClient();
      const call = client.call(created.callType || 'livestream', created.callId);

      await call.join({ create: true });

      if (selectedCameraId) {
        await call.camera.select(selectedCameraId).catch(() => {});
      }
      if (selectedMicId) {
        await call.microphone.select(selectedMicId).catch(() => {});
      }

      if (isVideoOn) {
        await call.camera.enable().catch(() => {});
      } else {
        await call.camera.disable().catch(() => {});
      }
      if (isAudioOn) {
        await call.microphone.enable().catch(() => {});
      } else {
        await call.microphone.disable().catch(() => {});
      }

      await startStreamCallSession(createdBroadcastId, {
        title: title.trim() || 'Live Broadcast',
        category,
        slowModeSeconds,
        bannedWords: parsedBannedWords
      });

      streamCallRef.current = call;
      setStreamVideoClient(client);
      setStreamCall(call);
      setStreamDuration(0);
      setViewerCount(1);
      setIsLive(true);
    } catch (err: any) {
      setLiveError(err?.message || 'Could not start GetStream live broadcast.');
      if (broadcastIdRef.current) {
        await stopStreamCallSession(broadcastIdRef.current).catch(() => {});
        broadcastIdRef.current = null;
        setBroadcastId(null);
      }
      await requestMediaPermissions(selectedCameraId || undefined, selectedMicId || undefined);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleStopBroadcast = async () => {
    setIsLive(false);

    if (streamCallRef.current) {
      await streamCallRef.current.stopLive().catch(() => {});
      await streamCallRef.current.leave().catch(() => {});
      streamCallRef.current = null;
      setStreamCall(null);
    }

    if (broadcastIdRef.current && !isDemo) {
      await stopStreamCallSession(broadcastIdRef.current).catch(() => {});
    }

    broadcastIdRef.current = null;
    setBroadcastId(null);
    setCallId(null);
    setChatCid(null);

    await requestMediaPermissions(selectedCameraId || undefined, selectedMicId || undefined);
  };

  const handleSaveLiveModSettings = async () => {
    if (!broadcastId || isDemo) return;
    setModSaveStatus(null);
    try {
      await updateStreamModSettings(broadcastId, {
        title: title.trim() || undefined,
        category,
        slowModeSeconds,
        bannedWords: parsedBannedWords
      });
      setModSaveStatus('Live stream settings updated.');
      setTimeout(() => setModSaveStatus(null), 2500);
    } catch (err: any) {
      setModSaveStatus(err?.message || 'Failed to update live settings.');
    }
  };

  const handleRetryReconnect = async () => {
    if (!streamCallRef.current) return;
    await streamCallRef.current.join({ create: false }).catch(() => {});
  };

  const formatTimer = (sec: number) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const secs = sec % 60;
    if (hrs > 0) {
      return `${hrs}:${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="min-h-screen bg-[#0A0E0D] text-white p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Bar Navigation & Live Status */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1E2C26]">
          <div className="flex items-center gap-3">
            <Link
              to="/studio"
              className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-[#FF6A39] transition-colors p-2 rounded-xl hover:bg-[#14201C]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Studio</span>
            </Link>
            <div className="h-4 w-px bg-[#24312C]" />
            <div className="flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full ${isLive ? 'bg-red-500 animate-ping' : 'bg-gray-600'}`} />
              <h1 className="text-lg font-black text-white flex items-center gap-2">
                Live Broadcast Studio
                {isLive && (
                  <span className="px-2 py-0.5 rounded-full bg-red-600/30 border border-red-500/50 text-red-300 text-xs font-bold font-mono">
                    ON AIR • {formatTimer(streamDuration)}
                  </span>
                )}
              </h1>
            </div>
          </div>

          {isLive && (
            <div className="flex items-center gap-4 bg-[#14201C] px-4 py-2 rounded-2xl border border-[#24312C] text-xs font-semibold">
              <div className="flex items-center gap-1.5 text-emerald-400">
                <Eye className="w-4 h-4" />
                <span>{viewerCount} Viewers</span>
              </div>
              <div className="h-3 w-px bg-[#24312C]" />
              <div className="flex items-center gap-1.5 text-amber-400">
                <Coins className="w-4 h-4" />
                <span>+{hypeEarned} HP Gifted</span>
              </div>
              {broadcastId && !isDemo && (
                <>
                  <div className="h-3 w-px bg-[#24312C]" />
                  <Link
                    to={`/stream/${broadcastId}`}
                    className="text-[#FF6A39] hover:underline font-bold"
                  >
                    Open Public Stream Page
                  </Link>
                </>
              )}
            </div>
          )}
        </div>

        {liveError && (
          <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
            <span>{liveError}</span>
          </div>
        )}

        {/* Main Studio Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Video Stage & Controls (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            <div className="relative aspect-video rounded-2xl overflow-hidden bg-black border border-[#24312C] shadow-2xl flex items-center justify-center">
              {isLive && !isDemo && streamVideoClient && streamCall ? (
                <StreamVideo client={streamVideoClient}>
                  <StreamCall call={streamCall}>
                    <StudioActiveStage
                      isVideoOn={isVideoOn}
                      onRetryReconnect={handleRetryReconnect}
                    />
                  </StreamCall>
                </StreamVideo>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${!isVideoOn || !previewStream ? 'hidden' : ''}`}
                  />

                  {!isVideoOn && previewStream && (
                    <div className="flex flex-col items-center gap-3 text-gray-500">
                      <div className="w-16 h-16 rounded-full bg-[#14201C] border border-[#24312C] flex items-center justify-center">
                        <VideoOff className="w-8 h-8 text-gray-400" />
                      </div>
                      <p className="text-xs font-medium">Camera is turned off</p>
                    </div>
                  )}

                  {!previewStream && (
                    <div className="absolute inset-0 bg-[#0E1714]/95 flex flex-col items-center justify-center p-6 text-center space-y-3">
                      <ShieldAlert className="w-10 h-10 text-amber-400" />
                      <h3 className="text-base font-bold text-white">
                        {permissionState === 'denied'
                          ? 'Camera & Microphone Access Needed'
                          : 'Initializing Camera & Microphone...'}
                      </h3>
                      <p className="text-xs text-gray-400 max-w-sm">
                        {cameraError || 'Grant camera and microphone permissions to preview and go live via GetStream.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => requestMediaPermissions(selectedCameraId || undefined, selectedMicId || undefined)}
                        className="px-4 py-2 rounded-xl bg-[#FF6A39] hover:bg-[#ff7e54] text-white text-xs font-bold cursor-pointer"
                      >
                        Request Permissions
                      </button>
                    </div>
                  )}
                </>
              )}

              {isLive && (
                <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/75 backdrop-blur-md px-3 py-1.5 rounded-xl border border-red-500/40 text-xs font-bold text-red-400">
                  <Radio className="w-3.5 h-3.5 animate-pulse text-red-500" />
                  <span>BROADCASTING LIVE</span>
                </div>
              )}

              {/* Bottom Media & Go Live Controls */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-black/80 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10 shadow-2xl">
                <button
                  type="button"
                  onClick={() => void toggleVideo()}
                  className={`p-2.5 rounded-xl transition-all cursor-pointer ${
                    isVideoOn ? 'bg-[#24312C] text-white hover:bg-[#2e3e38]' : 'bg-red-600 text-white'
                  }`}
                  title={isVideoOn ? 'Turn Off Camera' : 'Turn On Camera'}
                >
                  {isVideoOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => void toggleAudio()}
                  className={`p-2.5 rounded-xl transition-all cursor-pointer ${
                    isAudioOn ? 'bg-[#24312C] text-white hover:bg-[#2e3e38]' : 'bg-red-600 text-white'
                  }`}
                  title={isAudioOn ? 'Mute Microphone' : 'Unmute Microphone'}
                >
                  {isAudioOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </button>

                <div className="h-6 w-px bg-white/20" />

                {!isLive ? (
                  <button
                    type="button"
                    onClick={handleStartBroadcast}
                    disabled={isConnecting}
                    className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-[#FF6A39] to-red-600 hover:from-[#ff551f] hover:to-red-500 text-white font-bold text-xs shadow-lg transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isConnecting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Connecting Stream...</span>
                      </>
                    ) : (
                      <>
                        <Radio className="w-3.5 h-3.5" />
                        <span>Go Live</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStopBroadcast}
                    className="flex items-center gap-2 px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-lg transition-all cursor-pointer"
                  >
                    <Radio className="w-3.5 h-3.5" />
                    <span>End Stream</span>
                  </button>
                )}
              </div>
            </div>

            {/* Stream Details, Device Selection & Moderation Rules */}
            <div className="bg-[#14201C] border border-[#24312C] rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Settings className="w-4 h-4 text-[#FF6A39]" />
                  Broadcast Setup, Devices &amp; Moderation
                </h3>
                {isLive && !isDemo && (
                  <button
                    type="button"
                    onClick={handleSaveLiveModSettings}
                    className="px-3.5 py-1.5 rounded-xl bg-[#FF6A39] hover:bg-[#ff7e54] text-white text-xs font-bold cursor-pointer"
                  >
                    Save Live Rules
                  </button>
                )}
              </div>

              {modSaveStatus && (
                <p className="text-xs text-emerald-400 font-semibold">{modSaveStatus}</p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-300">Broadcast Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-sm text-white focus:border-[#FF6A39] outline-none"
                    placeholder="Enter broadcast title..."
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-300">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-sm text-white focus:border-[#FF6A39] outline-none"
                  >
                    <option value="Gaming & Battles">Gaming &amp; Battles</option>
                    <option value="Just Chatting">Just Chatting</option>
                    <option value="Music & Performance">Music &amp; Performance</option>
                    <option value="Tech & Code">Tech &amp; Code</option>
                    <option value="Fortnite">Fortnite</option>
                    <option value="VALORANT">VALORANT</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-300">Camera Device</label>
                  <select
                    value={selectedCameraId}
                    onChange={(e) => void handleCameraDeviceChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-xs text-white focus:border-[#FF6A39] outline-none"
                  >
                    {cameras.length === 0 ? (
                      <option value="">Default Camera</option>
                    ) : (
                      cameras.map((cam, idx) => (
                        <option key={cam.deviceId || idx} value={cam.deviceId}>
                          {cam.label || `Camera ${idx + 1}`}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-300">Microphone Device</label>
                  <select
                    value={selectedMicId}
                    onChange={(e) => void handleMicDeviceChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-xs text-white focus:border-[#FF6A39] outline-none"
                  >
                    {microphones.length === 0 ? (
                      <option value="">Default Microphone</option>
                    ) : (
                      microphones.map((mic, idx) => (
                        <option key={mic.deviceId || idx} value={mic.deviceId}>
                          {mic.label || `Microphone ${idx + 1}`}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#FF6A39]" /> Chat Slow Mode
                  </label>
                  <select
                    value={slowModeSeconds}
                    onChange={(e) => setSlowModeSeconds(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-xs text-white focus:border-[#FF6A39] outline-none"
                  >
                    <option value={0}>Off (0s)</option>
                    <option value={3}>3 seconds</option>
                    <option value={5}>5 seconds</option>
                    <option value={10}>10 seconds</option>
                    <option value={30}>30 seconds</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-[#FF6A39]" /> Banned Words (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={bannedWordsText}
                    onChange={(e) => setBannedWordsText(e.target.value)}
                    placeholder="spam, scam, blockedword"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1714] border border-[#24312C] text-xs text-white focus:border-[#FF6A39] outline-none"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#0E1714] border border-[#24312C] cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={isMature}
                  disabled={isLive}
                  onChange={(e) => setIsMature(e.target.checked)}
                  className="mt-0.5 accent-[#FF6A39] w-4 h-4 rounded disabled:opacity-60"
                />
                <div>
                  <span className="font-bold text-white block">
                    Mature Broadcast (18+)
                  </span>
                  <span className="text-[11px] text-gray-400">
                    Label this livestream as 18+. Viewers under 18 or with Mature Content filters active will not be admitted.
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* Right: Real GetStream Live Audience Chat (4 cols) */}
          <div className="lg:col-span-4 flex flex-col">
            <div className="border border-[#24312C] rounded-2xl overflow-hidden flex-1 min-h-[540px] shadow-xl">
              <StreamLiveChat
                broadcastId={broadcastId || undefined}
                chatCid={chatCid}
                callId={callId}
                hostId={user?.id}
                isDemo={isDemo}
                initialMessages={isDemo ? DEMO_CHAT_SEED : []}
                slowModeSeconds={slowModeSeconds}
                bannedWords={parsedBannedWords}
                theme="studio"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

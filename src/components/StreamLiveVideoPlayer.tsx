import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Call,
  CallingState,
  ParticipantView,
  StreamCall,
  StreamVideo,
  StreamVideoClient,
  useCallStateHooks
} from '@stream-io/video-react-sdk';
import { useLocation, useNavigate } from 'react-router-dom';
import { Mic, MicOff, Radio, RefreshCw, Video, VideoOff, WifiOff } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import {
  getConnectedStreamVideoClient,
  sendStreamViewerHeartbeat
} from '../lib/streamClient';

export interface StreamLiveVideoPlayerProps {
  broadcastId?: string;
  battleId?: string;
  callId?: string | null;
  callType?: string | null;
  hostId?: string;
  posterUrl?: string;
  fallbackVideoUrl?: string;
  title?: string;
  muted?: boolean;
  isDemo?: boolean;
  mode?: 'broadcast' | 'battle';
  layoutMode?: 'split' | 'stacked';
  leftCreatorId?: string;
  rightCreatorId?: string;
  leftCreatorName?: string;
  rightCreatorName?: string;
  leftPoster?: string;
  rightPoster?: string;
  leftFallbackVideo?: string;
  rightFallbackVideo?: string;
  onViewerCountChange?: (count: number) => void;
  onStreamEnded?: () => void;
  className?: string;
  renderBattlePanels?: (ctx: {
    leftVideoNode: React.ReactNode;
    rightVideoNode: React.ReactNode;
    isLeftPublishing: boolean;
    isRightPublishing: boolean;
    callingState: string;
    isCompetitorHost: boolean;
    toggleHostCam: () => void;
    toggleHostMic: () => void;
    isCamEnabled: boolean;
    isMicEnabled: boolean;
  }) => React.ReactNode;
}

const ReconnectBanner: React.FC<{
  callingState: CallingState;
  errorMsg: string | null;
  onRetry: () => void;
}> = ({ callingState, errorMsg, onRetry }) => {
  if (
    !errorMsg &&
    callingState !== CallingState.RECONNECTING &&
    callingState !== CallingState.RECONNECTING_FAILED &&
    callingState !== CallingState.OFFLINE
  ) {
    return null;
  }

  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 px-3.5 py-2 rounded-xl bg-black/85 backdrop-blur-md border border-amber-500/40 text-xs text-white flex items-center gap-2.5 shadow-2xl max-w-[90%]">
      {callingState === CallingState.RECONNECTING ? (
        <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />
      ) : (
        <WifiOff className="w-3.5 h-3.5 text-red-400 shrink-0" />
      )}
      <span className="truncate font-semibold">
        {errorMsg ||
          (callingState === CallingState.RECONNECTING
            ? 'Reconnecting live stream...'
            : 'Stream connection lost')}
      </span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRetry();
        }}
        className="px-2.5 py-1 rounded-lg bg-[#FF6A39] hover:bg-[#ff7e54] text-white text-[11px] font-bold shrink-0 cursor-pointer"
      >
        Retry
      </button>
    </div>
  );
};

const BroadcastCallStage: React.FC<{
  hostId?: string;
  posterUrl?: string;
  title?: string;
  muted?: boolean;
  errorMsg: string | null;
  onRetry: () => void;
  onViewerCountChange?: (count: number) => void;
}> = ({ hostId, posterUrl, title, muted, errorMsg, onRetry, onViewerCountChange }) => {
  const { useCallCallingState, useParticipants, useParticipantCount } = useCallStateHooks();
  const callingState = useCallCallingState();
  const participants = useParticipants();
  const participantCount = useParticipantCount();

  useEffect(() => {
    if (onViewerCountChange && participantCount > 0) {
      onViewerCountChange(participantCount);
    }
  }, [participantCount, onViewerCountChange]);

  const publisher = useMemo(() => {
    if (!participants.length) return undefined;
    if (hostId) {
      const exactHost = participants.find((p) => p.userId === hostId);
      if (exactHost) return exactHost;
    }
    return (
      participants.find((p) => p.publishedTracks.length > 0) ||
      participants[0]
    );
  }, [participants, hostId]);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      <ReconnectBanner callingState={callingState} errorMsg={errorMsg} onRetry={onRetry} />
      {publisher ? (
        <ParticipantView
          participant={publisher}
          ParticipantViewUI={null}
          muteAudio={muted}
          className="w-full h-full [&_video]:w-full [&_video]:h-full [&_video]:object-cover"
          VideoPlaceholder={() =>
            posterUrl ? (
              <img src={posterUrl} alt={title || 'Live broadcast'} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#0c0c0e] text-gray-400 gap-2">
                <Radio className="w-8 h-8 text-[#FF6A39] animate-pulse" />
                <span className="text-xs font-semibold">Host camera paused</span>
              </div>
            )
          }
        />
      ) : (
        <div className="relative w-full h-full">
          {posterUrl && (
            <img src={posterUrl} alt={title || 'Connecting'} className="w-full h-full object-cover opacity-55" />
          )}
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 text-white gap-2">
            <RefreshCw className="w-6 h-6 animate-spin text-[#FF6A39]" />
            <span className="text-xs font-semibold text-gray-200">
              {callingState === CallingState.JOINED
                ? 'Waiting for broadcaster video feed...'
                : 'Connecting to live stream...'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

const BattleCallStage: React.FC<{
  userId?: string;
  leftCreatorId?: string;
  rightCreatorId?: string;
  leftCreatorName?: string;
  rightCreatorName?: string;
  leftPoster?: string;
  rightPoster?: string;
  muted?: boolean;
  errorMsg: string | null;
  onRetry: () => void;
  renderBattlePanels: NonNullable<StreamLiveVideoPlayerProps['renderBattlePanels']>;
}> = ({
  userId,
  leftCreatorId,
  rightCreatorId,
  leftCreatorName,
  rightCreatorName,
  leftPoster,
  rightPoster,
  muted,
  errorMsg,
  onRetry,
  renderBattlePanels
}) => {
  const { useCallCallingState, useParticipants, useCameraState, useMicrophoneState } =
    useCallStateHooks();
  const callingState = useCallCallingState();
  const participants = useParticipants();
  const { camera, isMute: isCamMuted } = useCameraState();
  const { microphone, isMute: isMicMuted } = useMicrophoneState();

  const isCompetitorHost = Boolean(
    userId && (userId === leftCreatorId || userId === rightCreatorId)
  );

  // If this signed-in user is one of the battle hosts, publish camera/mic on join
  useEffect(() => {
    if (!isCompetitorHost || callingState !== CallingState.JOINED) return;
    void camera.enable().catch(() => {});
    void microphone.enable().catch(() => {});
  }, [isCompetitorHost, callingState, camera, microphone]);

  const leftParticipant = useMemo(
    () => participants.find((p) => leftCreatorId && p.userId === leftCreatorId),
    [participants, leftCreatorId]
  );

  const rightParticipant = useMemo(
    () => participants.find((p) => rightCreatorId && p.userId === rightCreatorId),
    [participants, rightCreatorId]
  );

  const renderPanel = (
    participant: typeof leftParticipant,
    poster: string | undefined,
    name: string | undefined
  ) => {
    if (participant) {
      return (
        <ParticipantView
          participant={participant}
          ParticipantViewUI={null}
          muteAudio={muted}
          className="w-full h-full [&_video]:w-full [&_video]:h-full [&_video]:object-cover"
          VideoPlaceholder={() =>
            poster ? (
              <img src={poster} alt={name || 'Creator'} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-[#101014] flex flex-col items-center justify-center text-gray-400 text-xs">
                <VideoOff className="w-6 h-6 mb-1.5 text-gray-500" />
                <span>{name || 'Creator'}</span>
              </div>
            )
          }
        />
      );
    }

    return (
      <div className="relative w-full h-full bg-[#0c0c0e]">
        {poster && (
          <img src={poster} alt={name || 'Creator'} className="w-full h-full object-cover opacity-75" />
        )}
        <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
          <span className="px-2.5 py-1 rounded-full bg-black/70 border border-white/15 text-[10px] font-semibold text-gray-200">
            Waiting for {name || 'creator'} cam...
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="relative w-full h-full">
      <ReconnectBanner callingState={callingState} errorMsg={errorMsg} onRetry={onRetry} />
      {renderBattlePanels({
        leftVideoNode: renderPanel(leftParticipant, leftPoster, leftCreatorName),
        rightVideoNode: renderPanel(rightParticipant, rightPoster, rightCreatorName),
        isLeftPublishing: Boolean(leftParticipant && leftParticipant.publishedTracks.length > 0),
        isRightPublishing: Boolean(rightParticipant && rightParticipant.publishedTracks.length > 0),
        callingState,
        isCompetitorHost,
        toggleHostCam: () => {
          void camera.toggle().catch(() => {});
        },
        toggleHostMic: () => {
          void microphone.toggle().catch(() => {});
        },
        isCamEnabled: !isCamMuted,
        isMicEnabled: !isMicMuted
      })}
    </div>
  );
};

export const StreamLiveVideoPlayer: React.FC<StreamLiveVideoPlayerProps> = ({
  broadcastId,
  callId,
  callType = 'livestream',
  hostId,
  posterUrl,
  fallbackVideoUrl,
  title,
  muted = false,
  isDemo = false,
  mode = 'broadcast',
  leftCreatorId,
  rightCreatorId,
  leftCreatorName,
  rightCreatorName,
  leftPoster,
  rightPoster,
  leftFallbackVideo,
  rightFallbackVideo,
  onViewerCountChange,
  onStreamEnded,
  className = 'w-full h-full',
  renderBattlePanels
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuthStore();

  const [videoClient, setVideoClient] = useState<StreamVideoClient | null>(null);
  const [call, setCall] = useState<Call | null>(null);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const viewerKeyRef = useRef<string>(
    user?.id || `anon_${Math.random().toString(36).slice(2, 10)}`
  );

  // Viewer heartbeat presence tracking (production broadcasts)
  useEffect(() => {
    if (isDemo || !broadcastId) return;
    const key = viewerKeyRef.current;

    void sendStreamViewerHeartbeat(broadcastId, key, 'join').then((cnt) => {
      if (cnt !== null && onViewerCountChange) onViewerCountChange(cnt);
    });

    const interval = setInterval(() => {
      void sendStreamViewerHeartbeat(broadcastId, key, 'heartbeat').then((cnt) => {
        if (cnt !== null && onViewerCountChange) onViewerCountChange(cnt);
      });
    }, 20_000);

    const handleLeave = () => {
      void sendStreamViewerHeartbeat(broadcastId, key, 'leave');
    };
    window.addEventListener('pagehide', handleLeave);

    return () => {
      clearInterval(interval);
      window.removeEventListener('pagehide', handleLeave);
      void sendStreamViewerHeartbeat(broadcastId, key, 'leave');
    };
  }, [broadcastId, isDemo, onViewerCountChange]);

  // Connect & Join GetStream Call when signed in and callId exists
  useEffect(() => {
    if (isDemo || !callId || !isAuthenticated) {
      setCall(null);
      setVideoClient(null);
      return;
    }

    let cancelled = false;
    let activeCall: Call | null = null;

    async function connectAndJoin() {
      setConnectError(null);
      try {
        const client = await getConnectedStreamVideoClient();
        if (cancelled) return;

        const targetCall = client.call(callType || 'livestream', callId!);
        activeCall = targetCall;

        await targetCall.join({ create: false });
        if (cancelled) {
          await targetCall.leave().catch(() => {});
          return;
        }

        const unsubEnded = targetCall.on('call.ended', () => {
          if (onStreamEnded) onStreamEnded();
        });

        setVideoClient(client);
        setCall(targetCall);

        return () => {
          unsubEnded();
        };
      } catch (err: any) {
        if (!cancelled) {
          setConnectError(err?.message || 'Unable to connect to GetStream video call.');
        }
      }
      return undefined;
    }

    const cleanupPromise = connectAndJoin();

    return () => {
      cancelled = true;
      void cleanupPromise.then((unsub) => {
        if (typeof unsub === 'function') unsub();
      });
      if (activeCall) {
        void activeCall.leave().catch(() => {});
      }
      setCall(null);
    };
  }, [isDemo, callId, callType, isAuthenticated, retryNonce, onStreamEnded]);

  // Real GetStream Call Rendering
  if (!isDemo && isAuthenticated && callId && videoClient && call) {
    return (
      <div className={`relative ${className}`}>
        <StreamVideo client={videoClient}>
          <StreamCall call={call}>
            {mode === 'battle' && renderBattlePanels ? (
              <BattleCallStage
                userId={user?.id}
                leftCreatorId={leftCreatorId}
                rightCreatorId={rightCreatorId}
                leftCreatorName={leftCreatorName}
                rightCreatorName={rightCreatorName}
                leftPoster={leftPoster}
                rightPoster={rightPoster}
                muted={muted}
                errorMsg={connectError}
                onRetry={() => setRetryNonce((n) => n + 1)}
                renderBattlePanels={renderBattlePanels}
              />
            ) : (
              <BroadcastCallStage
                hostId={hostId}
                posterUrl={posterUrl}
                title={title}
                muted={muted}
                errorMsg={connectError}
                onRetry={() => setRetryNonce((n) => n + 1)}
                onViewerCountChange={onViewerCountChange}
              />
            )}
          </StreamCall>
        </StreamVideo>
      </div>
    );
  }

  // Fallback for Battle Mode (Demo mode or Logged-out preview or Connecting)
  if (mode === 'battle' && renderBattlePanels) {
    const leftFallback = (
      <div className="relative w-full h-full bg-black">
        {leftFallbackVideo ? (
          <video
            src={leftFallbackVideo}
            poster={leftPoster}
            autoPlay
            loop
            muted={muted}
            playsInline
            className="w-full h-full object-cover"
          />
        ) : leftPoster ? (
          <img src={leftPoster} alt={leftCreatorName || 'Left Creator'} className="w-full h-full object-cover" />
        ) : null}
      </div>
    );

    const rightFallback = (
      <div className="relative w-full h-full bg-black">
        {rightFallbackVideo ? (
          <video
            src={rightFallbackVideo}
            poster={rightPoster}
            autoPlay
            loop
            muted={muted}
            playsInline
            className="w-full h-full object-cover"
          />
        ) : rightPoster ? (
          <img src={rightPoster} alt={rightCreatorName || 'Right Creator'} className="w-full h-full object-cover" />
        ) : null}
      </div>
    );

    return (
      <div className={`relative ${className}`}>
        {renderBattlePanels({
          leftVideoNode: leftFallback,
          rightVideoNode: rightFallback,
          isLeftPublishing: false,
          isRightPublishing: false,
          callingState: connectError ? 'error' : 'idle',
          isCompetitorHost: false,
          toggleHostCam: () => {},
          toggleHostMic: () => {},
          isCamEnabled: false,
          isMicEnabled: false
        })}

        {!isDemo && callId && !isAuthenticated && (
          <div className="absolute inset-0 z-30 bg-black/55 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center gap-2.5">
            <span className="px-2.5 py-1 rounded-full bg-red-600 text-white text-[10px] font-black uppercase tracking-wider">
              Live WebRTC Battle
            </span>
            <p className="text-xs sm:text-sm font-bold text-white max-w-xs">
              Sign in to watch live creator feeds and cheer in chat
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
              }}
              className="px-4 py-2 rounded-xl bg-[#FF6A39] hover:bg-[#ff7e54] text-white text-xs font-black shadow-lg cursor-pointer"
            >
              Sign in to Watch Live
            </button>
          </div>
        )}
      </div>
    );
  }

  // Fallback for Broadcast Mode (Demo / Legacy URL / Logged-out)
  return (
    <div className={`relative bg-black overflow-hidden ${className}`}>
      {fallbackVideoUrl ? (
        <video
          src={fallbackVideoUrl}
          poster={posterUrl}
          autoPlay
          loop
          muted={muted}
          playsInline
          className="w-full h-full object-cover"
        />
      ) : posterUrl ? (
        <img src={posterUrl} alt={title || 'Broadcast'} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-[#0c0c0e] text-gray-500">
          <Video className="w-10 h-10" />
        </div>
      )}

      {!isDemo && callId && !isAuthenticated && (
        <div className="absolute inset-0 z-30 bg-black/55 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center gap-2.5">
          <span className="px-2.5 py-1 rounded-full bg-red-600 text-white text-[10px] font-black uppercase tracking-wider">
            Live Stream
          </span>
          <p className="text-xs sm:text-sm font-bold text-white max-w-xs">
            Sign in to connect to this live GetStream broadcast &amp; chat
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
            }}
            className="px-4 py-2 rounded-xl bg-[#FF6A39] hover:bg-[#ff7e54] text-white text-xs font-black shadow-lg cursor-pointer"
          >
            Sign in to Watch Live
          </button>
        </div>
      )}

      {connectError && !isDemo && isAuthenticated && (
        <ReconnectBanner
          callingState={CallingState.OFFLINE}
          errorMsg={connectError}
          onRetry={() => setRetryNonce((n) => n + 1)}
        />
      )}
    </div>
  );
};

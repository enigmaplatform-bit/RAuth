import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Channel as StreamChatChannel, StreamChat } from 'stream-chat';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Ban,
  Clock,
  MessageSquare,
  Send,
  Settings2,
  Shield,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserX,
  WifiOff,
  X
} from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import {
  getConnectedStreamChatClient,
  moderateBroadcastUser,
  updateStreamModSettings
} from '../lib/streamClient';

export interface LocalLiveChatMessage {
  id: string;
  userId?: string;
  user: string;
  avatar?: string;
  text: string;
  badge?: string;
  color?: string;
  isGift?: boolean;
}

interface StreamLiveChatProps {
  broadcastId?: string;
  chatCid?: string | null;
  callId?: string | null;
  hostId?: string;
  isDemo?: boolean;
  initialMessages?: LocalLiveChatMessage[];
  slowModeSeconds?: number;
  bannedWords?: string[];
  theme?: 'twitch' | 'tiktok' | 'studio' | 'battle';
  className?: string;
  headerExtra?: React.ReactNode;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function maskBannedWords(text: string, bannedWords: string[]): string {
  if (!bannedWords.length) return text;
  let masked = text;
  for (const word of bannedWords) {
    const clean = word.trim();
    if (!clean) continue;
    const re = new RegExp(escapeRegex(clean), 'gi');
    masked = masked.replace(re, (m) => '*'.repeat(m.length));
  }
  return masked;
}

function findMatchedBannedWord(text: string, bannedWords: string[]): string | null {
  const lower = text.toLowerCase();
  for (const word of bannedWords) {
    const clean = word.trim().toLowerCase();
    if (clean && lower.includes(clean)) {
      return word.trim();
    }
  }
  return null;
}

export const StreamLiveChat: React.FC<StreamLiveChatProps> = ({
  broadcastId,
  chatCid,
  callId,
  hostId,
  isDemo = false,
  initialMessages = [],
  slowModeSeconds: initialSlowMode = 0,
  bannedWords: initialBannedWords = [],
  theme = 'twitch',
  className = '',
  headerExtra
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuthStore();

  const resolvedChannelId = useMemo(() => {
    if (chatCid && chatCid.includes(':')) {
      return chatCid.split(':')[1];
    }
    return chatCid || callId || null;
  }, [chatCid, callId]);

  const [messages, setMessages] = useState<LocalLiveChatMessage[]>(initialMessages);
  const [inputText, setInputText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);

  const [slowModeSec, setSlowModeSec] = useState<number>(initialSlowMode);
  const [slowModeCooldownLeft, setSlowModeCooldownLeft] = useState<number>(0);
  const [bannedWords, setBannedWords] = useState<string[]>(initialBannedWords);
  const [bannedWordsDraft, setBannedWordsDraft] = useState(initialBannedWords.join(', '));
  const [showModSettings, setShowModSettings] = useState(false);
  const [isSavingModSettings, setIsSavingModSettings] = useState(false);
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('rauth_blocked_chat_users');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [activeActionMsgId, setActiveActionMsgId] = useState<string | null>(null);
  const [isModMember, setIsModMember] = useState(false);

  const channelRef = useRef<StreamChatChannel | null>(null);
  const clientRef = useRef<StreamChat | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const isHost = Boolean(user?.id && hostId && user.id === hostId);
  const canModerate = isHost || isModMember;

  useEffect(() => {
    setSlowModeSec(initialSlowMode);
  }, [initialSlowMode]);

  useEffect(() => {
    setBannedWords(initialBannedWords);
    setBannedWordsDraft(initialBannedWords.join(', '));
  }, [initialBannedWords]);

  useEffect(() => {
    if (isDemo && initialMessages.length > 0) {
      setMessages(initialMessages);
    }
  }, [isDemo, initialMessages]);

  // Auto-scroll chat
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Slow mode countdown timer
  useEffect(() => {
    if (slowModeCooldownLeft <= 0) return;
    const t = setInterval(() => {
      setSlowModeCooldownLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [slowModeCooldownLeft]);

  // Connect StreamChat when signed in and resolvedChannelId is available
  useEffect(() => {
    if (isDemo || !resolvedChannelId || !isAuthenticated) {
      channelRef.current = null;
      return;
    }

    let cancelled = false;
    let activeChannel: StreamChatChannel | null = null;
    let activeClient: StreamChat | null = null;

    async function setupChat() {
      setIsConnecting(true);
      setErrorMsg(null);
      try {
        const { client } = await getConnectedStreamChatClient();
        if (cancelled) return;

        activeClient = client;
        clientRef.current = client;

        const channel = client.channel('livestream', resolvedChannelId!);
        activeChannel = channel;
        channelRef.current = channel;

        const state = await channel.watch();
        if (cancelled) return;

        const cooldownVal = Number((channel.data as any)?.cooldown || 0);
        if (!Number.isNaN(cooldownVal)) {
          setSlowModeSec(cooldownVal);
        }

        const stateAny = state as any;
        const channelStateAny = channel.state as any;
        const role = stateAny?.membership?.channel_role || channelStateAny?.membership?.channel_role;
        if (role === 'channel_moderator' || role === 'owner') {
          setIsModMember(true);
        }

        const initial = (stateAny?.messages || channelStateAny?.messages || [])
          .filter((m: any) => !m.deleted_at)
          .map((m: any): LocalLiveChatMessage => ({
            id: m.id,
            userId: m.user?.id,
            user: m.user?.name || m.user?.id || 'Viewer',
            avatar: m.user?.image,
            text: m.text || '',
            badge: m.isGift ? 'GIFT' : m.user?.id === hostId ? 'HOST' : undefined,
            isGift: Boolean(m.isGift)
          }));
        setMessages(initial.slice(-60));

        const handleNewMessage = (event: any) => {
          const m = event.message;
          if (!m || m.deleted_at) return;
          setMessages((prev) => {
            if (prev.some((x) => x.id === m.id)) return prev;
            return [
              ...prev.slice(-60),
              {
                id: m.id,
                userId: m.user?.id,
                user: m.user?.name || m.user?.id || 'Viewer',
                avatar: m.user?.image,
                text: m.text || '',
                badge: m.isGift ? 'GIFT' : m.user?.id === hostId ? 'HOST' : undefined,
                isGift: Boolean(m.isGift)
              }
            ];
          });
        };

        const handleDeleted = (event: any) => {
          const deletedId = event.message?.id;
          if (deletedId) {
            setMessages((prev) => prev.filter((m) => m.id !== deletedId));
          }
        };

        const handleChannelUpdated = (event: any) => {
          const nextCooldown = Number(event?.channel?.cooldown ?? 0);
          if (!Number.isNaN(nextCooldown)) {
            setSlowModeSec(nextCooldown);
          }
        };

        const handleConnectionChanged = (event: any) => {
          if (typeof event.online === 'boolean') {
            setIsOnline(event.online);
          }
        };

        channel.on('message.new', handleNewMessage);
        channel.on('message.deleted', handleDeleted);
        channel.on('channel.updated', handleChannelUpdated);
        client.on('connection.changed' as any, handleConnectionChanged);

        return () => {
          channel.off('message.new', handleNewMessage);
          channel.off('message.deleted', handleDeleted);
          channel.off('channel.updated', handleChannelUpdated);
          client.off('connection.changed' as any, handleConnectionChanged);
        };
      } catch (err: any) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Unable to connect live chat.');
        }
      } finally {
        if (!cancelled) setIsConnecting(false);
      }
      return undefined;
    }

    const cleanupPromise = setupChat();

    return () => {
      cancelled = true;
      void cleanupPromise.then((unsub) => {
        if (typeof unsub === 'function') unsub();
      });
      if (activeChannel) {
        void activeChannel.stopWatching().catch(() => {});
      }
      channelRef.current = null;
    };
  }, [isDemo, resolvedChannelId, isAuthenticated, hostId]);

  const togglePersonalBlockUser = (targetUserId?: string) => {
    if (!targetUserId || targetUserId === user?.id) return;
    setBlockedUserIds((prev) => {
      const next = prev.includes(targetUserId)
        ? prev.filter((id) => id !== targetUserId)
        : [...prev, targetUserId];
      try {
        localStorage.setItem('rauth_blocked_chat_users', JSON.stringify(next));
      } catch {}
      return next;
    });
    setActiveActionMsgId(null);
  };

  const handleModerate = async (
    action: 'delete_message' | 'timeout' | 'ban' | 'add_mod',
    msg: LocalLiveChatMessage
  ) => {
    if (!broadcastId) return;
    setErrorMsg(null);
    try {
      await moderateBroadcastUser(broadcastId, {
        action,
        messageId: msg.id,
        targetUserId: msg.userId,
        timeoutMinutes: action === 'timeout' ? 5 : undefined
      });
      if (action === 'delete_message') {
        setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      } else if (action === 'ban' || action === 'timeout') {
        setMessages((prev) => prev.filter((m) => m.userId !== msg.userId));
      }
      setActiveActionMsgId(null);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Moderation action failed.');
    }
  };

  const handleSaveModSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastId || !canModerate) return;
    setIsSavingModSettings(true);
    setErrorMsg(null);
    const parsedWords = bannedWordsDraft
      .split(',')
      .map((w) => w.trim().toLowerCase())
      .filter((w) => w.length >= 2);

    try {
      await updateStreamModSettings(broadcastId, {
        slowModeSeconds: slowModeSec,
        bannedWords: parsedWords
      });
      setBannedWords(parsedWords);
      setShowModSettings(false);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save chat moderation settings.');
    } finally {
      setIsSavingModSettings(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isAuthenticated && !isDemo) {
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }

    const trimmed = inputText.trim();
    if (!trimmed) return;

    if (!canModerate && slowModeCooldownLeft > 0) {
      setErrorMsg(`Slow mode active — wait ${slowModeCooldownLeft}s.`);
      return;
    }

    const matchedWord = findMatchedBannedWord(trimmed, bannedWords);
    if (matchedWord) {
      setErrorMsg(`Message blocked: contains filtered term "${matchedWord}".`);
      return;
    }

    if (!isDemo && channelRef.current) {
      try {
        await channelRef.current.sendMessage({ text: trimmed });
        setInputText('');
        if (!canModerate && slowModeSec > 0) {
          setSlowModeCooldownLeft(slowModeSec);
        }
      } catch (err: any) {
        setErrorMsg(err?.message || 'Could not send message.');
      }
      return;
    }

    // Demo fallback
    setMessages((prev) => [
      ...prev.slice(-60),
      {
        id: `local-${Date.now()}`,
        userId: user?.id || 'local',
        user: user?.displayName || 'You',
        avatar: user?.avatarUrl,
        text: trimmed,
        badge: isHost ? 'HOST' : 'VIP'
      }
    ]);
    setInputText('');
    if (!canModerate && slowModeSec > 0) {
      setSlowModeCooldownLeft(slowModeSec);
    }
  };

  const visibleMessages = messages.filter(
    (m) => !m.userId || !blockedUserIds.includes(m.userId)
  );

  const accentText =
    theme === 'twitch'
      ? 'text-[#53FC18]'
      : theme === 'battle'
      ? 'text-[#FE2C55]'
      : 'text-[#FF6A39]';

  return (
    <div className={`flex flex-col h-full bg-[#121216] text-white ${className}`}>
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 bg-[#16161b]">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className={`w-4 h-4 shrink-0 ${accentText}`} />
          <span className="text-xs font-bold text-white truncate">Live Chat</span>
          {slowModeSec > 0 && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-semibold">
              <Clock className="w-2.5 h-2.5" />
              {slowModeSec}s
            </span>
          )}
          {!isOnline && (
            <span className="inline-flex items-center gap-1 text-[10px] text-red-400 font-semibold">
              <WifiOff className="w-3 h-3" /> Offline
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {headerExtra}
          {canModerate && broadcastId && (
            <button
              type="button"
              onClick={() => setShowModSettings((v) => !v)}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-gray-300 hover:text-white transition-colors cursor-pointer"
              title="Slow mode & Banned words settings"
            >
              <Settings2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Host/Moderator Settings Drawer */}
      {showModSettings && canModerate && broadcastId && (
        <form
          onSubmit={handleSaveModSettings}
          className="p-3 bg-[#1a1a22] border-b border-white/10 space-y-2.5 text-xs"
        >
          <div className="flex items-center justify-between">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#FF6A39]" /> Moderation Controls
            </span>
            <button
              type="button"
              onClick={() => setShowModSettings(false)}
              className="text-gray-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-gray-400 font-semibold">Slow Mode Interval</label>
            <select
              value={slowModeSec}
              onChange={(e) => setSlowModeSec(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#0e0e12] border border-white/15 text-xs text-white outline-none"
            >
              <option value={0}>Off (No cooldown)</option>
              <option value={3}>3 seconds</option>
              <option value={5}>5 seconds</option>
              <option value={10}>10 seconds</option>
              <option value={30}>30 seconds</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-gray-400 font-semibold">
              Banned Words (comma-separated)
            </label>
            <input
              type="text"
              value={bannedWordsDraft}
              onChange={(e) => setBannedWordsDraft(e.target.value)}
              placeholder="spam, scam, slur..."
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#0e0e12] border border-white/15 text-xs text-white outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSavingModSettings}
            className="w-full py-1.5 rounded-lg bg-[#FF6A39] hover:bg-[#ff7e54] text-white font-bold text-xs cursor-pointer"
          >
            {isSavingModSettings ? 'Saving...' : 'Apply Chat Rules'}
          </button>
        </form>
      )}

      {/* Blocked users indicator */}
      {blockedUserIds.length > 0 && (
        <div className="px-3 py-1 bg-white/5 border-b border-white/5 flex items-center justify-between text-[10px] text-gray-400">
          <span>{blockedUserIds.length} user(s) blocked locally</span>
          <button
            type="button"
            onClick={() => {
              setBlockedUserIds([]);
              try {
                localStorage.removeItem('rauth_blocked_chat_users');
              } catch {}
            }}
            className="text-[#FF6A39] hover:underline cursor-pointer"
          >
            Reset
          </button>
        </div>
      )}

      {/* Message Feed */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-3 space-y-2 text-xs scrollbar-thin scrollbar-thumb-white/10"
      >
        {isConnecting ? (
          <div className="h-full flex items-center justify-center text-gray-400 text-xs py-8">
            Connecting to live chat...
          </div>
        ) : visibleMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4 text-gray-400">
            <MessageSquare className="w-6 h-6 text-gray-600 mb-2" />
            <p className="text-xs font-semibold text-gray-300">Chat is quiet</p>
            <p className="text-[11px] text-gray-500 mt-1">
              {isAuthenticated || isDemo
                ? 'Be the first to send a live message.'
                : 'Sign in to join the live chat.'}
            </p>
          </div>
        ) : (
          visibleMessages.map((msg) => {
            const displayText = maskBannedWords(msg.text, bannedWords);
            const canActOnUser = Boolean(msg.userId && msg.userId !== user?.id);
            const isMenuOpen = activeActionMsgId === msg.id;

            return (
              <div
                key={msg.id}
                className={`group relative p-2 rounded-xl leading-snug break-words transition-colors ${
                  msg.isGift
                    ? 'bg-amber-500/15 border border-amber-500/35 text-amber-200'
                    : 'bg-white/[0.03] hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <div className="min-w-0 flex-1">
                    {msg.badge && (
                      <span
                        className={`inline-block mr-1.5 px-1.5 py-0.2 rounded text-[9px] font-black uppercase ${
                          msg.badge === 'HOST'
                            ? 'bg-red-600 text-white'
                            : msg.badge === 'GIFT'
                            ? 'bg-amber-500 text-black'
                            : 'bg-white/15 text-cyan-300'
                        }`}
                      >
                        {msg.badge}
                      </span>
                    )}
                    <span
                      className="font-bold mr-1.5"
                      style={{ color: msg.color || '#e5e7eb' }}
                    >
                      {msg.user}:
                    </span>
                    <span className="text-gray-100">{displayText}</span>
                  </div>

                  {canActOnUser && (
                    <button
                      type="button"
                      onClick={() => setActiveActionMsgId(isMenuOpen ? null : msg.id)}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white shrink-0 transition-opacity cursor-pointer"
                      title="User & Moderation options"
                    >
                      <ShieldAlert className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {isMenuOpen && canActOnUser && (
                  <div className="mt-2 pt-2 border-t border-white/10 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => togglePersonalBlockUser(msg.userId)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-gray-200 cursor-pointer"
                    >
                      <UserX className="w-3 h-3" /> Block User
                    </button>
                    {canModerate && broadcastId && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleModerate('delete_message', msg)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-amber-500/20 text-[10px] font-semibold text-amber-300 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModerate('timeout', msg)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-amber-500/20 text-[10px] font-semibold text-amber-300 cursor-pointer"
                        >
                          <Clock className="w-3 h-3" /> 5m Timeout
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModerate('ban', msg)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-red-600/25 hover:bg-red-600/40 text-[10px] font-semibold text-red-300 cursor-pointer"
                        >
                          <Ban className="w-3 h-3" /> Ban
                        </button>
                        {isHost && (
                          <button
                            type="button"
                            onClick={() => handleModerate('add_mod', msg)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600/25 hover:bg-emerald-600/40 text-[10px] font-semibold text-emerald-300 cursor-pointer"
                          >
                            <UserCheck className="w-3 h-3" /> Mod
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Inline Validation / Slow mode / Connection Errors */}
      {errorMsg && (
        <div className="px-3 py-1.5 bg-red-950/70 border-t border-red-500/30 text-[11px] text-red-200 flex items-center justify-between gap-2">
          <span className="truncate">{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="shrink-0">
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Input Bar */}
      {!isAuthenticated && !isDemo ? (
        <div className="p-2.5 border-t border-white/10 bg-[#16161b]">
          <button
            type="button"
            onClick={() =>
              navigate('/login', { state: { from: `${location.pathname}${location.search}` } })
            }
            className="w-full py-2 px-3 rounded-xl bg-[#FF6A39] hover:bg-[#ff7e54] text-white text-xs font-bold cursor-pointer"
          >
            Sign in to join live chat
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSend}
          className="p-2.5 border-t border-white/10 bg-[#16161b] flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={!canModerate && slowModeCooldownLeft > 0}
            placeholder={
              !canModerate && slowModeCooldownLeft > 0
                ? `Slow mode (${slowModeCooldownLeft}s)...`
                : 'Send a live message...'
            }
            className="flex-1 bg-[#0c0c10] border border-white/10 focus:border-[#FF6A39] rounded-xl px-3 py-2 text-xs text-white placeholder:text-gray-500 outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || (!canModerate && slowModeCooldownLeft > 0)}
            className="p-2 rounded-xl bg-[#FF6A39] hover:bg-[#ff7e54] disabled:opacity-40 text-white transition-colors cursor-pointer shrink-0"
            aria-label="Send chat message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      )}
    </div>
  );
};

import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useSocialStore } from '../stores/useSocialStore';
import { useAuthStore } from '../stores/useAuthStore';
import { isDemoModeEnabled, isSupabaseConfigured } from '../lib/supabase';
import {
  MessageSquare,
  Send,
  Search,
  CheckCheck,
  ShieldCheck,
  Phone,
  Video,
  X,
  Ban,
  Flag,
  ShieldAlert
} from 'lucide-react';
import { useSafetyStore } from '../stores/useSafetyStore';

export const MessagesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const withHandle = searchParams.get('with');
  const navigate = useNavigate();

  const {
    conversations,
    messagesByConversation,
    activeConversationId,
    setActiveConversationId,
    sendMessage,
    markConversationRead,
    openOrStartDmConversation,
    isLoading,
    isLoadingMessages
  } = useSocialStore();

  const { user } = useAuthStore();
  const {
    openReportModal,
    blockUser,
    unblockOrUnmuteUser,
    isUserBlocked
  } = useSafetyStore();
  const isDemo = isDemoModeEnabled && !isSupabaseConfigured;

  const [messageInput, setMessageInput] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [callBanner, setCallBanner] = useState<string | null>(null);
  const [dmError, setDmError] = useState<string | null>(null);
  const [blockActionPending, setBlockActionPending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Handle ?with=<handle> deep linking using real Supabase profile lookup + DM RPC
  useEffect(() => {
    if (!withHandle) return;
    let active = true;
    const cleanWith = withHandle.startsWith('@') ? withHandle : `@${withHandle}`;
    const cleanWithout = withHandle.replace(/^@+/, '').toLowerCase();

    const existing = conversations.find(
      (c) =>
        c.participantHandle.toLowerCase() === cleanWith.toLowerCase() ||
        c.participantHandle.replace(/^@+/, '').toLowerCase() === cleanWithout
    );

    if (existing) {
      setActiveConversationId(existing.id);
      setDmError(null);
      return;
    }

    setDmError(null);
    void openOrStartDmConversation({ handle: cleanWith }).then((convId) => {
      if (!active) return;
      if (!convId) {
        setDmError(`Could not open a conversation with ${cleanWith}. Make sure the creator exists and is not your own account.`);
      }
    });

    return () => {
      active = false;
    };
  }, [withHandle, conversations.length]);

  const activeConv =
    conversations.find((c) => c.id === activeConversationId) || conversations[0];

  useEffect(() => {
    if (activeConv) {
      markConversationRead(activeConv.id);
    }
  }, [activeConv?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messagesByConversation[activeConv?.id || '']?.length]);

  const activeMessages = activeConv
    ? messagesByConversation[activeConv.id] || []
    : [];

  const filteredConversations = conversations.filter((c) => {
    if (!searchFilter) return true;
    const q = searchFilter.toLowerCase();
    return (
      c.participantName.toLowerCase().includes(q) ||
      c.participantHandle.toLowerCase().includes(q) ||
      c.lastMessage?.toLowerCase().includes(q)
    );
  });

  const isActiveBlocked = Boolean(activeConv && isUserBlocked(activeConv.participantId));

  const handleToggleBlockActive = async () => {
    if (!activeConv || blockActionPending) return;
    setBlockActionPending(true);
    setDmError(null);
    try {
      if (isActiveBlocked) {
        await unblockOrUnmuteUser(activeConv.participantId);
      } else {
        await blockUser({
          id: activeConv.participantId,
          handle: activeConv.participantHandle,
          displayName: activeConv.participantName,
          avatarUrl: activeConv.participantAvatar
        });
      }
    } catch (err: any) {
      setDmError(err?.message || 'Unable to update block setting.');
    } finally {
      setBlockActionPending(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeConv) return;
    if (isActiveBlocked) {
      setDmError('Unblock this user before sending messages.');
      return;
    }
    sendMessage(activeConv.id, messageInput.trim());
    setMessageInput('');
  };

  const triggerCallBanner = (mode: 'Voice' | 'Video', name: string) => {
    setCallBanner(`${mode} call invite sent to ${name}. WebRTC room setup is waiting for them to join.`);
    setTimeout(() => {
      setCallBanner((prev) => (prev?.includes(name) ? null : prev));
    }, 4500);
  };

  const quickResponses = [
    'Let’s battle this weekend! ⚔️',
    'Just sent you 500 Hype Points! 👑',
    'Stream quality looks crisp today 🔥',
    'What deck cards are you using?'
  ];

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 py-4 md:py-6 h-[calc(100vh-4.5rem)] flex flex-col">
      {dmError && (
        <div className="mb-3 px-4 py-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-xs text-amber-200 flex items-center justify-between">
          <span>{dmError}</span>
          <button
            type="button"
            onClick={() => setDmError(null)}
            className="text-amber-200 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="flex-1 rounded-3xl bg-[#14201C] border border-[#24312C] shadow-2xl overflow-hidden flex flex-col md:flex-row">
        {/* Left: Conversations Sidebar */}
        <div className="w-full md:w-80 lg:w-96 border-b md:border-b-0 md:border-r border-[#24312C] flex flex-col bg-[#0E1714]/70">
          {/* Header */}
          <div className="p-4 border-b border-[#24312C] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#FF6A39] to-purple-600 flex items-center justify-center text-white">
                <MessageSquare className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-white tracking-tight">Direct Messages</h2>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-bold">
              Realtime
            </span>
          </div>

          {/* Search Box */}
          <div className="p-3 border-b border-[#24312C]">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#14201C] border border-[#24312C] text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-[#FF6A39] transition-colors"
              />
            </div>
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#24312C]/50">
            {isLoading && conversations.length === 0 ? (
              <div className="p-4 space-y-3 animate-pulse">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#1b2924]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-28 rounded bg-[#1b2924]" />
                      <div className="h-2.5 w-40 rounded bg-[#1b2924]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-400 space-y-2">
                <MessageSquare className="w-8 h-8 text-gray-600 mx-auto" />
                <p className="font-semibold text-white">No conversations yet</p>
                <p>Visit a creator channel and click Message to start a chat.</p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = activeConv?.id === conv.id;
                return (
                  <div
                    key={conv.id}
                    onClick={() => {
                      setActiveConversationId(conv.id);
                      markConversationRead(conv.id);
                    }}
                    className={`p-3.5 px-4 flex items-start gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#1e2f29] border-l-4 border-[#FF6A39]'
                        : 'hover:bg-[#16231e]'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <img
                        src={conv.participantAvatar}
                        alt={conv.participantName}
                        className="w-10 h-10 rounded-full object-cover border border-[#24312C]"
                      />
                      {conv.isOnline && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#14201C]" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <h4 className="text-xs font-bold text-white truncate flex items-center gap-1">
                          <span>{conv.participantName}</span>
                          {conv.participantVerified && (
                            <ShieldCheck className="w-3 h-3 text-[#FF6A39]" />
                          )}
                        </h4>
                        <span className="text-[10px] text-gray-500 shrink-0">
                          {conv.lastMessageTime}
                        </span>
                      </div>

                      <p className="text-xs text-gray-300 truncate font-normal">
                        {conv.lastMessage}
                      </p>
                    </div>

                    {conv.unreadCount > 0 && (
                      <span className="w-5 h-5 rounded-full bg-[#FF6A39] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Active Chat View */}
        {activeConv ? (
          <div className="flex-1 flex flex-col bg-[#14201C]">
            {/* Top Chat Header */}
            <div className="p-4 border-b border-[#24312C] flex items-center justify-between bg-[#0E1714]/40">
              <div
                onClick={() => navigate(`/channel/${activeConv.participantHandle.replace(/^@+/, '')}`)}
                className="flex items-center gap-3 cursor-pointer group"
              >
                <div className="relative">
                  <img
                    src={activeConv.participantAvatar}
                    alt={activeConv.participantName}
                    className="w-9 h-9 rounded-full object-cover border border-[#24312C]"
                  />
                  {activeConv.isOnline && (
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-[#14201C]" />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1.5 group-hover:text-[#FF6A39] transition-colors">
                    <span>{activeConv.participantName}</span>
                    {activeConv.participantVerified && (
                      <ShieldCheck className="w-3.5 h-3.5 text-[#FF6A39]" />
                    )}
                  </h3>
                  <p className="text-[11px] text-gray-400 font-mono">
                    {activeConv.participantHandle} •{' '}
                    <span className={activeConv.isOnline ? 'text-emerald-400' : 'text-gray-500'}>
                      {activeConv.isOnline ? 'Online now' : 'Direct thread'}
                    </span>
                  </p>
                </div>
              </div>

              {/* Chat Header Actions */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => triggerCallBanner('Voice', activeConv.participantName)}
                  className="w-8 h-8 rounded-full bg-[#1e2f29] hover:bg-[#283d35] text-gray-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                  title="Voice Call"
                >
                  <Phone className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerCallBanner('Video', activeConv.participantName)}
                  className="w-8 h-8 rounded-full bg-[#1e2f29] hover:bg-[#283d35] text-gray-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                  title="Video Call"
                >
                  <Video className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleBlockActive}
                  disabled={blockActionPending}
                  className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                    isActiveBlocked
                      ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
                      : 'bg-[#1e2f29] hover:bg-[#283d35] text-gray-300 hover:text-rose-400'
                  }`}
                  title={isActiveBlocked ? 'Unblock user' : 'Block user'}
                >
                  <Ban className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openReportModal({
                      targetType: 'profile',
                      targetId: activeConv.participantId,
                      targetOwnerId: activeConv.participantId,
                      targetTitle: activeConv.participantName,
                      targetAuthorName: activeConv.participantHandle
                    })
                  }
                  className="w-8 h-8 rounded-full bg-[#1e2f29] hover:bg-[#283d35] text-gray-300 hover:text-rose-400 flex items-center justify-center cursor-pointer transition-colors"
                  title="Report user"
                >
                  <Flag className="w-4 h-4" />
                </button>
              </div>
            </div>

            {isActiveBlocked && (
              <div className="px-4 py-2.5 bg-rose-500/15 border-b border-rose-500/30 text-xs text-rose-200 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                  Messaging is disabled while {activeConv.participantHandle} is blocked.
                </span>
                <button
                  type="button"
                  onClick={handleToggleBlockActive}
                  disabled={blockActionPending}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer shrink-0"
                >
                  Unblock
                </button>
              </div>
            )}

            {callBanner && (
              <div className="px-4 py-2 bg-[#FF6A39]/15 border-b border-[#FF6A39]/30 text-xs text-amber-200 flex items-center justify-between">
                <span>{callBanner}</span>
                <button
                  type="button"
                  onClick={() => setCallBanner(null)}
                  className="text-amber-200 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#0E1714]/20">
              {isLoadingMessages && activeMessages.length === 0 ? (
                <div className="space-y-3 animate-pulse py-4">
                  <div className="h-10 w-56 rounded-2xl bg-[#1b2924]" />
                  <div className="h-10 w-64 rounded-2xl bg-[#1b2924] ml-auto" />
                  <div className="h-10 w-48 rounded-2xl bg-[#1b2924]" />
                </div>
              ) : activeMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-xs text-gray-400 py-10">
                  <MessageSquare className="w-8 h-8 text-gray-600 mb-2" />
                  <p className="font-semibold text-white">Say hello to {activeConv.participantName}</p>
                  <p className="mt-1">Messages appear live in real time.</p>
                </div>
              ) : (
                activeMessages.map((msg) => {
                  const isMine =
                    Boolean(user?.id && msg.senderId === user.id) ||
                    (isDemo && msg.senderId === 'usr-demo-creator-1');

                  return (
                    <div
                      key={msg.id}
                      className={`flex items-end gap-2 ${
                        isMine ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {!isMine && (
                        <img
                          src={msg.senderAvatar}
                          alt={msg.senderName}
                          className="w-6 h-6 rounded-full object-cover shrink-0 mb-1"
                        />
                      )}

                      <div
                        className={`max-w-[75%] sm:max-w-md p-3 rounded-2xl text-xs leading-relaxed ${
                          isMine
                            ? 'bg-gradient-to-br from-[#FF6A39] to-rose-600 text-white rounded-br-none shadow-md shadow-[#FF6A39]/10'
                            : 'bg-[#1c2c26] text-gray-100 border border-[#263d34] rounded-bl-none'
                        }`}
                      >
                        <p>{msg.body}</p>
                        <div
                          className={`flex items-center justify-end gap-1 mt-1 text-[9px] ${
                            isMine ? 'text-white/70' : 'text-gray-400'
                          }`}
                        >
                          <span>
                            {new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                          {isMine && <CheckCheck className="w-3 h-3 text-white/80" />}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Response Chips */}
            {!isActiveBlocked && (
              <div className="px-4 py-2 bg-[#0E1714]/50 border-t border-[#24312C] flex items-center gap-2 overflow-x-auto">
                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider shrink-0">
                  Quick:
                </span>
                {quickResponses.map((qr, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => sendMessage(activeConv.id, qr)}
                    className="px-2.5 py-1 rounded-full bg-[#182822] hover:bg-[#223830] border border-[#253d34] text-[11px] text-gray-300 hover:text-white shrink-0 cursor-pointer transition-colors"
                  >
                    {qr}
                  </button>
                ))}
              </div>
            )}

            {/* Message Input Box */}
            <form
              onSubmit={handleSend}
              className="p-3 px-4 border-t border-[#24312C] flex items-center gap-2 bg-[#0E1714]/80"
            >
              <input
                type="text"
                value={messageInput}
                disabled={isActiveBlocked}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder={
                  isActiveBlocked
                    ? `Unblock ${activeConv.participantName} to send messages`
                    : `Message ${activeConv.participantName}...`
                }
                className="flex-1 px-4 py-2.5 rounded-full bg-[#14201C] border border-[#24312C] text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-[#FF6A39] transition-colors disabled:opacity-50"
              />

              <button
                type="submit"
                disabled={isActiveBlocked || !messageInput.trim()}
                className="w-10 h-10 rounded-full bg-gradient-to-r from-[#FF6A39] to-rose-600 hover:from-[#ff7e54] text-white flex items-center justify-center shadow-md transition-all active:scale-95 disabled:opacity-40 cursor-pointer shrink-0"
                title="Send Message"
              >
                <Send className="w-4 h-4 ml-0.5" />
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-400 space-y-2">
            <MessageSquare className="w-10 h-10 text-gray-600" />
            <p className="text-sm font-semibold text-white">Select or start a conversation</p>
            <p className="text-xs max-w-sm">
              Choose an existing thread on the left or visit any creator&apos;s channel to send a direct message.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

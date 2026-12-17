import { create } from 'zustand';
import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  BookmarkItem,
  RepostItem,
  ThreadedCommentItem,
  NotificationItem,
  Conversation,
  DirectMessage
} from '../types';
import { useAuthStore } from './useAuthStore';
import { useSafetyStore } from './useSafetyStore';
import {
  supabase,
  isSupabaseConfigured,
  isDemoModeEnabled,
  DbProfile
} from '../lib/supabase';
import {
  UUID_REGEX,
  PAGE_SIZE,
  formatRelativeTime,
  fetchCommentsByTarget,
  toggleCommentLikeRpc,
  fetchUserBookmarks,
  fetchUserNotifications
} from '../data/api';

interface SocialState {
  isLoading: boolean;
  isLoadingComments: boolean;
  isLoadingMessages: boolean;

  // Bookmarks
  bookmarks: BookmarkItem[];
  toggleBookmark: (item: {
    id: string;
    title: string;
    thumbnail: string;
    creatorName: string;
    creatorAvatar: string;
    itemType?: 'video' | 'short' | 'photo';
  }) => boolean;
  isBookmarked: (id: string) => boolean;

  // Reposts
  reposts: RepostItem[];
  toggleRepost: (targetId: string, itemType: 'video' | 'short' | 'post', caption?: string) => boolean;
  isReposted: (targetId: string) => boolean;

  // Notifications
  notifications: NotificationItem[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  addNotification: (notif: Omit<NotificationItem, 'id' | 'createdAt' | 'isRead'>) => void;

  // Threaded Comments
  commentsByTarget: Record<string, ThreadedCommentItem[]>;
  getCommentsForTarget: (targetId: string) => ThreadedCommentItem[];
  fetchCommentsForTarget: (targetId: string, page?: number) => Promise<ThreadedCommentItem[]>;
  addComment: (targetId: string, body: string, parentCommentId?: string) => ThreadedCommentItem;
  toggleLikeComment: (targetId: string, commentId: string) => void;

  // Conversations & DMs
  conversations: Conversation[];
  messagesByConversation: Record<string, DirectMessage[]>;
  activeConversationId: string | null;
  setActiveConversationId: (id: string | null) => void;
  loadMessagesForConversation: (conversationId: string, page?: number) => Promise<void>;
  sendMessage: (conversationId: string, body: string) => DirectMessage;
  startConversationWithUser: (user: {
    id: string;
    name: string;
    handle: string;
    avatar: string;
    verified?: boolean;
  }) => string;
  openOrStartDmConversation: (target: {
    id?: string;
    handle?: string;
    name?: string;
    avatar?: string;
    verified?: boolean;
  }) => Promise<string | null>;
  markConversationRead: (conversationId: string) => void;

  initializeForUser: (userId?: string | null) => Promise<void>;
  ensureAuthenticatedSeed: () => void;
  resetUserState: () => void;
}

const STORAGE_KEYS = {
  BOOKMARKS: 'rauth_bookmarks',
  REPOSTS: 'rauth_reposts',
  NOTIFICATIONS: 'rauth_notifications',
  COMMENTS: 'rauth_threaded_comments',
  CONVERSATIONS: 'rauth_conversations',
  MESSAGES: 'rauth_messages'
};

// Demo-only initial data (ONLY loaded when VITE_DEMO_MODE=true and Supabase is not configured)
const DEMO_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    recipientId: 'usr-demo-creator-1',
    actorId: 'creator-speed',
    actorName: 'IShowSpeed',
    actorHandle: '@ishowspeed',
    actorAvatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&auto=format&fit=crop&q=80',
    type: 'gift',
    targetId: 'battle-apex-showdown',
    targetTitle: 'Apex Showdown Live Arena',
    message: 'sent a 🐉 Dragon Blaze (2,500 Hype Points) in your Live Battle!',
    isRead: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString()
  },
  {
    id: 'notif-2',
    recipientId: 'usr-demo-creator-1',
    actorId: 'creator-kai',
    actorName: 'Kai Cenat',
    actorHandle: '@kaicenat',
    actorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    type: 'follow',
    message: 'started following your channel',
    isRead: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString()
  }
];

const DEMO_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-kai',
    participantId: 'creator-kai',
    participantName: 'Kai Cenat',
    participantHandle: '@kaicenat',
    participantAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    participantVerified: true,
    isOnline: true,
    lastMessage: 'Yo! Are we locking in that 2v2 Live Battle rematch this Friday night? 🔥',
    lastMessageTime: '10m ago',
    unreadCount: 1,
    updatedAt: new Date(Date.now() - 1000 * 60 * 10).toISOString()
  }
];

const DEMO_MESSAGES: Record<string, DirectMessage[]> = {
  'conv-kai': [
    {
      id: 'msg-k1',
      conversationId: 'conv-kai',
      senderId: 'usr-demo-creator-1',
      senderName: 'Code With Antonio',
      senderAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
      body: 'Big stream yesterday man, hype levels were insane!',
      createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
      status: 'read'
    },
    {
      id: 'msg-k2',
      conversationId: 'conv-kai',
      senderId: 'creator-kai',
      senderName: 'Kai Cenat',
      senderAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
      body: 'Yo! Are we locking in that 2v2 Live Battle rematch this Friday night? 🔥',
      createdAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
      status: 'sent'
    }
  ]
};

let notificationsChannel: RealtimeChannel | null = null;
let messagesChannel: RealtimeChannel | null = null;
let initializedUserId: string | null = null;

function teardownRealtimeChannels() {
  if (notificationsChannel) {
    supabase.removeChannel(notificationsChannel);
    notificationsChannel = null;
  }
  if (messagesChannel) {
    supabase.removeChannel(messagesChannel);
    messagesChannel = null;
  }
  initializedUserId = null;
}

async function fetchUserConversationsFromDb(userId: string): Promise<Conversation[]> {
  if (!isSupabaseConfigured || !UUID_REGEX.test(userId)) return [];

  const { data: myMemberships, error } = await supabase
    .from('conversation_participants')
    .select('conversation_id, unread_count, conversations!inner(id, updated_at)')
    .eq('user_id', userId);

  if (error || !myMemberships || myMemberships.length === 0) return [];

  const convIds = myMemberships.map((m: { conversation_id: string }) => m.conversation_id);
  const unreadMap = new Map<string, number>();
  const updatedMap = new Map<string, string>();

  myMemberships.forEach(
    (m: {
      conversation_id: string;
      unread_count: number;
      conversations: { id: string; updated_at: string } | Array<{ id: string; updated_at: string }>;
    }) => {
      unreadMap.set(m.conversation_id, Number(m.unread_count || 0));
      const cObj = Array.isArray(m.conversations) ? m.conversations[0] : m.conversations;
      if (cObj?.updated_at) updatedMap.set(m.conversation_id, cObj.updated_at);
    }
  );

  const [othersRes, latestMsgsRes] = await Promise.all([
    supabase
      .from('conversation_participants')
      .select('conversation_id, user_id, profile:profiles!conversation_participants_user_id_fkey(*)')
      .in('conversation_id', convIds)
      .neq('user_id', userId),
    supabase
      .from('messages')
      .select('conversation_id, body, created_at')
      .in('conversation_id', convIds)
      .order('created_at', { ascending: false })
      .limit(100)
  ]);

  const otherProfileMap = new Map<string, DbProfile>();
  (othersRes.data || []).forEach(
    (row: { conversation_id: string; profile?: DbProfile | DbProfile[] | null }) => {
      const prof = Array.isArray(row.profile) ? row.profile[0] : row.profile;
      if (prof && !otherProfileMap.has(row.conversation_id)) {
        otherProfileMap.set(row.conversation_id, prof);
      }
    }
  );

  const latestMsgMap = new Map<string, { body: string; created_at: string }>();
  (latestMsgsRes.data || []).forEach((m: { conversation_id: string; body: string; created_at: string }) => {
    if (!latestMsgMap.has(m.conversation_id)) {
      latestMsgMap.set(m.conversation_id, { body: m.body, created_at: m.created_at });
    }
  });

  const convs: Conversation[] = convIds.map((cid) => {
    const other = otherProfileMap.get(cid);
    const latest = latestMsgMap.get(cid);
    const handleRaw = other?.handle || 'creator';
    const updatedAt = latest?.created_at || updatedMap.get(cid) || new Date().toISOString();

    return {
      id: cid,
      participantId: other?.id || cid,
      participantName: other?.display_name || handleRaw,
      participantHandle: handleRaw.startsWith('@') ? handleRaw : `@${handleRaw}`,
      participantAvatar:
        other?.avatar_url ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(handleRaw)}`,
      participantVerified: Boolean(other?.verified),
      isOnline: false,
      lastMessage: latest?.body || 'Conversation started',
      lastMessageTime: formatRelativeTime(updatedAt),
      unreadCount: unreadMap.get(cid) || 0,
      updatedAt
    };
  });

  return convs.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export const useSocialStore = create<SocialState>((set, get) => {
  const loadDemoLocal = <T>(key: string, fallback: T): T => {
    if (!isDemoModeEnabled) return fallback;
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : fallback;
    } catch {
      return fallback;
    }
  };

  const persistDemoLocal = (key: string, value: unknown) => {
    if (!isDemoModeEnabled || isSupabaseConfigured) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage errors
    }
  };

  const initialBookmarks: BookmarkItem[] = loadDemoLocal(STORAGE_KEYS.BOOKMARKS, []);
  const initialReposts: RepostItem[] = loadDemoLocal(STORAGE_KEYS.REPOSTS, []);
  const initialNotifications: NotificationItem[] = loadDemoLocal(STORAGE_KEYS.NOTIFICATIONS, []);
  const initialComments: Record<string, ThreadedCommentItem[]> = loadDemoLocal(STORAGE_KEYS.COMMENTS, {});
  const initialConversations: Conversation[] = loadDemoLocal(STORAGE_KEYS.CONVERSATIONS, []);
  const initialMessages: Record<string, DirectMessage[]> = loadDemoLocal(STORAGE_KEYS.MESSAGES, {});

  return {
    isLoading: false,
    isLoadingComments: false,
    isLoadingMessages: false,

    bookmarks: initialBookmarks,
    reposts: initialReposts,
    notifications: initialNotifications,
    unreadCount: initialNotifications.filter((n) => !n.isRead).length,
    commentsByTarget: initialComments,
    conversations: initialConversations,
    messagesByConversation: initialMessages,
    activeConversationId: null,

    setActiveConversationId: (id) => {
      set({ activeConversationId: id });
      if (id && isSupabaseConfigured && UUID_REGEX.test(id)) {
        void get().loadMessagesForConversation(id);
      }
    },

    initializeForUser: async (explicitUserId) => {
      const userId = explicitUserId || useAuthStore.getState().user?.id || null;

      if (isDemoModeEnabled && !isSupabaseConfigured) {
        const state = get();
        if (state.notifications.length === 0) {
          set({
            notifications: DEMO_NOTIFICATIONS,
            unreadCount: DEMO_NOTIFICATIONS.filter((n) => !n.isRead).length
          });
        }
        if (state.conversations.length === 0) {
          set({
            conversations: DEMO_CONVERSATIONS,
            messagesByConversation: DEMO_MESSAGES
          });
        }
        return;
      }

      if (!isSupabaseConfigured || !userId || !UUID_REGEX.test(userId)) {
        return;
      }

      if (initializedUserId === userId && notificationsChannel && messagesChannel) {
        return;
      }

      teardownRealtimeChannels();
      initializedUserId = userId;
      set({ isLoading: true });

      try {
        const [bookmarks, notifications, conversations, repostRows] = await Promise.all([
          fetchUserBookmarks(userId, 1, PAGE_SIZE),
          fetchUserNotifications(userId, 1, PAGE_SIZE),
          fetchUserConversationsFromDb(userId),
          supabase
            .from('reposts')
            .select('video_id, caption, created_at')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(PAGE_SIZE)
        ]);

        const currentUser = useAuthStore.getState().user;
        const reposts: RepostItem[] = (repostRows.data || []).map(
          (r: { video_id: string; caption?: string | null; created_at: string }) => ({
            id: `rp-${r.video_id}`,
            userId,
            userName: currentUser?.displayName || 'Creator',
            userAvatar: currentUser?.avatarUrl || '',
            targetId: r.video_id,
            itemType: 'video',
            caption: r.caption || undefined,
            createdAt: r.created_at
          })
        );

        set({
          bookmarks,
          reposts,
          notifications,
          unreadCount: notifications.filter((n) => !n.isRead).length,
          conversations
        });
      } catch (err) {
        console.error('Error hydrating social store from Supabase:', err);
      } finally {
        set({ isLoading: false });
      }

      // Subscribe to Realtime Notifications for this user
      notificationsChannel = supabase
        .channel(`realtime-notifications-${userId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `recipient_id=eq.${userId}`
          },
          async (payload) => {
            const row = payload.new as {
              id: string;
              recipient_id: string;
              actor_id: string;
              type: NotificationItem['type'];
              target_video_id?: string | null;
              message?: string | null;
              is_read: boolean;
              created_at: string;
            };

            const { data: actor } = await supabase
              .from('profiles')
              .select('handle, display_name, avatar_url')
              .eq('id', row.actor_id)
              .maybeSingle();

            const handle = actor?.handle || 'creator';
            const newNotif: NotificationItem = {
              id: row.id,
              recipientId: row.recipient_id,
              actorId: row.actor_id,
              actorName: actor?.display_name || handle,
              actorHandle: handle.startsWith('@') ? handle : `@${handle}`,
              actorAvatar:
                actor?.avatar_url ||
                `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(handle)}`,
              type: row.type,
              targetId: row.target_video_id || undefined,
              message: row.message || undefined,
              isRead: Boolean(row.is_read),
              createdAt: row.created_at
            };

            set((prev) => {
              if (prev.notifications.some((n) => n.id === newNotif.id)) return prev;
              const updated = [newNotif, ...prev.notifications];
              return {
                notifications: updated,
                unreadCount: updated.filter((n) => !n.isRead).length
              };
            });
          }
        )
        .subscribe();

      // Subscribe to Realtime Direct Messages
      messagesChannel = supabase
        .channel(`realtime-messages-${userId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages'
          },
          async (payload) => {
            const row = payload.new as {
              id: string;
              conversation_id: string;
              sender_id: string;
              body: string;
              created_at: string;
            };

            const state = get();
            let targetConv = state.conversations.find((c) => c.id === row.conversation_id);

            if (!targetConv) {
              // Refresh conversations in case a new conversation was started by another user
              const refreshed = await fetchUserConversationsFromDb(userId);
              targetConv = refreshed.find((c) => c.id === row.conversation_id);
              if (!targetConv) return;
              set({ conversations: refreshed });
            }

            const existingMsgs = state.messagesByConversation[row.conversation_id] || [];
            if (existingMsgs.some((m) => m.id === row.id)) return;

            const currentAuthUser = useAuthStore.getState().user;
            const isFromMe = row.sender_id === userId;
            const msgItem: DirectMessage = {
              id: row.id,
              conversationId: row.conversation_id,
              senderId: row.sender_id,
              senderName: isFromMe
                ? currentAuthUser?.displayName || 'You'
                : targetConv.participantName,
              senderAvatar: isFromMe
                ? currentAuthUser?.avatarUrl || ''
                : targetConv.participantAvatar,
              body: row.body,
              createdAt: row.created_at,
              status: 'sent'
            };

            // Replace optimistic message from me with same body sent within 10s if present
            const filteredMsgs = existingMsgs.filter(
              (m) => !(m.status === 'sending' && m.senderId === row.sender_id && m.body === row.body)
            );

            const isActiveConv = get().activeConversationId === row.conversation_id;

            set((prev) => ({
              messagesByConversation: {
                ...prev.messagesByConversation,
                [row.conversation_id]: [...filteredMsgs, msgItem]
              },
              conversations: prev.conversations
                .map((c) =>
                  c.id === row.conversation_id
                    ? {
                        ...c,
                        lastMessage: row.body,
                        lastMessageTime: 'Just now',
                        unreadCount: isActiveConv || isFromMe ? 0 : c.unreadCount + 1,
                        updatedAt: row.created_at
                      }
                    : c
                )
                .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
            }));
          }
        )
        .subscribe();
    },

    ensureAuthenticatedSeed: () => {
      const uid = useAuthStore.getState().user?.id;
      void get().initializeForUser(uid);
    },

    resetUserState: () => {
      teardownRealtimeChannels();
      try {
        Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
        localStorage.removeItem('rauth_demo_follows');
        localStorage.removeItem('rauth_auth_user');
      } catch {
        // ignore storage errors
      }
      set({
        isLoading: false,
        isLoadingComments: false,
        isLoadingMessages: false,
        bookmarks: [],
        reposts: [],
        notifications: [],
        unreadCount: 0,
        commentsByTarget: {},
        conversations: [],
        messagesByConversation: {},
        activeConversationId: null
      });
    },

    // ------------------------------------------------------------------------
    // Bookmarks
    // ------------------------------------------------------------------------
    toggleBookmark: (item) => {
      const user = useAuthStore.getState().user;
      const userId = user?.id || 'guest';
      const existingIdx = get().bookmarks.findIndex(
        (b) => (b.videoId === item.id || b.id === item.id) && b.userId === userId
      );

      let updated: BookmarkItem[];
      let isSavedNow = false;

      if (existingIdx >= 0) {
        updated = get().bookmarks.filter((_, idx) => idx !== existingIdx);
        isSavedNow = false;
      } else {
        const newBm: BookmarkItem = {
          id: `bm-${Date.now()}`,
          userId,
          videoId: item.id,
          itemType: item.itemType || 'video',
          title: item.title,
          thumbnail: item.thumbnail,
          creatorName: item.creatorName,
          creatorAvatar: item.creatorAvatar,
          createdAt: new Date().toISOString()
        };
        updated = [newBm, ...get().bookmarks];
        isSavedNow = true;
      }

      set({ bookmarks: updated });
      persistDemoLocal(STORAGE_KEYS.BOOKMARKS, updated);

      if (isSupabaseConfigured && user?.id && UUID_REGEX.test(user.id) && UUID_REGEX.test(item.id)) {
        if (isSavedNow) {
          supabase
            .from('bookmarks')
            .upsert({ user_id: user.id, video_id: item.id }, { onConflict: 'user_id,video_id' })
            .then(({ error }) => {
              if (error) console.warn('Bookmark insert failed:', error.message);
            });
        } else {
          supabase
            .from('bookmarks')
            .delete()
            .match({ user_id: user.id, video_id: item.id })
            .then(({ error }) => {
              if (error) console.warn('Bookmark delete failed:', error.message);
            });
        }
      }

      return isSavedNow;
    },

    isBookmarked: (id: string) => {
      const user = useAuthStore.getState().user;
      const userId = user?.id || 'guest';
      return get().bookmarks.some((b) => (b.videoId === id || b.id === id) && b.userId === userId);
    },

    // ------------------------------------------------------------------------
    // Reposts
    // ------------------------------------------------------------------------
    toggleRepost: (targetId, itemType, caption) => {
      const user = useAuthStore.getState().user;
      const userId = user?.id || 'guest';
      const userName = user?.displayName || 'Creator';
      const userAvatar = user?.avatarUrl || '';

      const existingIdx = get().reposts.findIndex((r) => r.targetId === targetId && r.userId === userId);
      let updated: RepostItem[];
      let isRepostedNow = false;

      if (existingIdx >= 0) {
        updated = get().reposts.filter((_, idx) => idx !== existingIdx);
        isRepostedNow = false;
      } else {
        const newRp: RepostItem = {
          id: `rp-${Date.now()}`,
          userId,
          userName,
          userAvatar,
          targetId,
          itemType,
          caption,
          createdAt: new Date().toISOString()
        };
        updated = [newRp, ...get().reposts];
        isRepostedNow = true;
      }

      set({ reposts: updated });
      persistDemoLocal(STORAGE_KEYS.REPOSTS, updated);

      if (isSupabaseConfigured && user?.id && UUID_REGEX.test(user.id) && UUID_REGEX.test(targetId)) {
        if (isRepostedNow) {
          supabase
            .from('reposts')
            .upsert(
              { user_id: user.id, video_id: targetId, caption: caption || null },
              { onConflict: 'user_id,video_id' }
            )
            .then(({ error }) => {
              if (error) console.warn('Repost insert failed:', error.message);
            });
        } else {
          supabase
            .from('reposts')
            .delete()
            .match({ user_id: user.id, video_id: targetId })
            .then(({ error }) => {
              if (error) console.warn('Repost delete failed:', error.message);
            });
        }
      }

      return isRepostedNow;
    },

    isReposted: (targetId: string) => {
      const user = useAuthStore.getState().user;
      const userId = user?.id || 'guest';
      return get().reposts.some((r) => r.targetId === targetId && r.userId === userId);
    },

    // ------------------------------------------------------------------------
    // Notifications
    // ------------------------------------------------------------------------
    markAsRead: (id) => {
      const updated = get().notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n));
      set({
        notifications: updated,
        unreadCount: updated.filter((n) => !n.isRead).length
      });
      persistDemoLocal(STORAGE_KEYS.NOTIFICATIONS, updated);

      if (isSupabaseConfigured && UUID_REGEX.test(id)) {
        supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('id', id)
          .then(({ error }) => {
            if (error) console.warn('markAsRead failed:', error.message);
          });
      }
    },

    markAllAsRead: () => {
      const updated = get().notifications.map((n) => ({ ...n, isRead: true }));
      set({
        notifications: updated,
        unreadCount: 0
      });
      persistDemoLocal(STORAGE_KEYS.NOTIFICATIONS, updated);

      const userId = useAuthStore.getState().user?.id;
      if (isSupabaseConfigured && userId && UUID_REGEX.test(userId)) {
        supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('recipient_id', userId)
          .eq('is_read', false)
          .then(({ error }) => {
            if (error) console.warn('markAllAsRead failed:', error.message);
          });
      }
    },

    addNotification: (notif) => {
      const item: NotificationItem = {
        ...notif,
        id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        isRead: false,
        createdAt: new Date().toISOString()
      };
      const updated = [item, ...get().notifications];
      set({
        notifications: updated,
        unreadCount: updated.filter((n) => !n.isRead).length
      });
      persistDemoLocal(STORAGE_KEYS.NOTIFICATIONS, updated);
    },

    // ------------------------------------------------------------------------
    // Threaded Comments
    // ------------------------------------------------------------------------
    getCommentsForTarget: (targetId: string) => {
      const safety = useSafetyStore.getState();
      const raw = get().commentsByTarget[targetId] || [];
      return raw
        .filter((c) => !safety.isUserHidden(c.authorId))
        .map((c) => ({
          ...c,
          replies: (c.replies || []).filter((r) => !safety.isUserHidden(r.authorId))
        }));
    },

    fetchCommentsForTarget: async (targetId: string, page = 1) => {
      if (!isSupabaseConfigured) {
        return get().commentsByTarget[targetId] || [];
      }
      set({ isLoadingComments: true });
      try {
        const list = await fetchCommentsByTarget(targetId, page, PAGE_SIZE);
        set((prev) => ({
          commentsByTarget: {
            ...prev.commentsByTarget,
            [targetId]: page === 1 ? list : [...(prev.commentsByTarget[targetId] || []), ...list]
          }
        }));
        return list;
      } finally {
        set({ isLoadingComments: false });
      }
    },

    addComment: (targetId, body, parentCommentId) => {
      const user = useAuthStore.getState().user;
      const authorId = user?.id || `usr-${Date.now()}`;
      const authorName = user?.displayName || 'Creator';
      const authorHandle = user?.handle ? (user.handle.startsWith('@') ? user.handle : `@${user.handle}`) : '@user';
      const authorAvatar =
        user?.avatarUrl ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(authorName)}`;

      const tempId = `comm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const newComment: ThreadedCommentItem = {
        id: tempId,
        authorId,
        authorName,
        authorAvatar,
        authorHandle,
        authorVerified: user?.verified || false,
        videoId: targetId,
        parentCommentId: parentCommentId || null,
        body,
        likes: 0,
        isLiked: false,
        timeAgo: 'Just now',
        createdAt: new Date().toISOString(),
        replies: []
      };

      const existingForTarget = get().commentsByTarget[targetId] || [];
      let updatedComments: ThreadedCommentItem[];

      if (parentCommentId) {
        updatedComments = existingForTarget.map((c) => {
          if (c.id === parentCommentId) {
            return {
              ...c,
              replies: [...(c.replies || []), newComment]
            };
          }
          return c;
        });
      } else {
        updatedComments = [newComment, ...existingForTarget];
      }

      const updatedMap = {
        ...get().commentsByTarget,
        [targetId]: updatedComments
      };

      set({ commentsByTarget: updatedMap });
      persistDemoLocal(STORAGE_KEYS.COMMENTS, updatedMap);

      if (isSupabaseConfigured && user?.id && UUID_REGEX.test(user.id)) {
        const payload: {
          author_id: string;
          video_id?: string | null;
          post_id?: string | null;
          parent_comment_id?: string | null;
          body: string;
        } = {
          author_id: user.id,
          parent_comment_id: parentCommentId && UUID_REGEX.test(parentCommentId) ? parentCommentId : null,
          body
        };

        if (UUID_REGEX.test(targetId)) {
          payload.video_id = targetId;
        } else {
          payload.post_id = targetId;
        }

        supabase
          .from('comments')
          .insert(payload)
          .select('id, created_at')
          .single()
          .then(({ data: saved, error }) => {
            if (error || !saved) {
              console.warn('Comment insert failed:', error?.message);
              // Roll back optimistic comment on RLS block or rate limit
              const removeTemp = (list: ThreadedCommentItem[]): ThreadedCommentItem[] =>
                list
                  .filter((c) => c.id !== tempId)
                  .map((c) => ({
                    ...c,
                    replies: c.replies ? removeTemp(c.replies) : []
                  }));
              set((prev) => ({
                commentsByTarget: {
                  ...prev.commentsByTarget,
                  [targetId]: removeTemp(prev.commentsByTarget[targetId] || [])
                }
              }));
              return;
            }
            // Replace temporary optimistic ID with database UUID so replies/likes work immediately
            const replaceId = (list: ThreadedCommentItem[]): ThreadedCommentItem[] =>
              list.map((c) => ({
                ...c,
                id: c.id === tempId ? saved.id : c.id,
                createdAt: c.id === tempId ? saved.created_at : c.createdAt,
                replies: c.replies ? replaceId(c.replies) : []
              }));
            set((prev) => ({
              commentsByTarget: {
                ...prev.commentsByTarget,
                [targetId]: replaceId(prev.commentsByTarget[targetId] || [])
              }
            }));
          });
      }

      return newComment;
    },

    toggleLikeComment: (targetId, commentId) => {
      const existing = get().commentsByTarget[targetId] || [];

      const toggleInList = (list: ThreadedCommentItem[]): ThreadedCommentItem[] => {
        return list.map((c) => {
          if (c.id === commentId) {
            const isLiked = !c.isLiked;
            return {
              ...c,
              isLiked,
              likes: isLiked ? c.likes + 1 : Math.max(0, c.likes - 1)
            };
          }
          if (c.replies && c.replies.length > 0) {
            return {
              ...c,
              replies: toggleInList(c.replies)
            };
          }
          return c;
        });
      };

      const updated = toggleInList(existing);
      const updatedMap = { ...get().commentsByTarget, [targetId]: updated };
      set({ commentsByTarget: updatedMap });
      persistDemoLocal(STORAGE_KEYS.COMMENTS, updatedMap);

      if (isSupabaseConfigured && UUID_REGEX.test(commentId)) {
        toggleCommentLikeRpc(commentId).catch((err) => {
          console.warn('toggleCommentLikeRpc failed:', err?.message);
        });
      }
    },

    // ------------------------------------------------------------------------
    // Direct Messages (DMs) with Supabase Realtime
    // ------------------------------------------------------------------------
    loadMessagesForConversation: async (conversationId: string, page = 1) => {
      if (!isSupabaseConfigured || !UUID_REGEX.test(conversationId)) return;
      set({ isLoadingMessages: true });
      try {
        const offset = (page - 1) * PAGE_SIZE;
        const { data, error } = await supabase
          .from('messages')
          .select('id, conversation_id, sender_id, body, created_at, sender:profiles!messages_sender_id_fkey(id, handle, display_name, avatar_url)')
          .eq('conversation_id', conversationId)
          .order('created_at', { ascending: false })
          .range(offset, offset + PAGE_SIZE - 1);

        if (error || !data) return;

        const mapped: DirectMessage[] = [...data]
          .reverse()
          .map(
            (row: {
              id: string;
              conversation_id: string;
              sender_id: string;
              body: string;
              created_at: string;
              sender?: { handle?: string; display_name?: string; avatar_url?: string | null } | Array<{ handle?: string; display_name?: string; avatar_url?: string | null }> | null;
            }) => {
              const s = Array.isArray(row.sender) ? row.sender[0] : row.sender;
              const name = s?.display_name || s?.handle || 'Creator';
              return {
                id: row.id,
                conversationId: row.conversation_id,
                senderId: row.sender_id,
                senderName: name,
                senderAvatar:
                  s?.avatar_url ||
                  `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
                body: row.body,
                createdAt: row.created_at,
                status: 'read'
              };
            }
          );

        set((prev) => ({
          messagesByConversation: {
            ...prev.messagesByConversation,
            [conversationId]:
              page === 1
                ? mapped
                : [...mapped, ...(prev.messagesByConversation[conversationId] || [])]
          }
        }));
      } finally {
        set({ isLoadingMessages: false });
      }
    },

    sendMessage: (conversationId, body) => {
      const user = useAuthStore.getState().user;
      const senderId = user?.id || 'usr-demo-creator-1';
      const senderName = user?.displayName || 'Creator';
      const senderAvatar =
        user?.avatarUrl ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(senderName)}`;

      const tempId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const isRealtimeInsert = isSupabaseConfigured && UUID_REGEX.test(conversationId) && UUID_REGEX.test(senderId);

      const newMsg: DirectMessage = {
        id: tempId,
        conversationId,
        senderId,
        senderName,
        senderAvatar,
        body,
        createdAt: new Date().toISOString(),
        status: isRealtimeInsert ? 'sending' : 'sent'
      };

      const existingMsgs = get().messagesByConversation[conversationId] || [];
      const updatedMsgs = {
        ...get().messagesByConversation,
        [conversationId]: [...existingMsgs, newMsg]
      };

      const updatedConvs = get().conversations.map((c) => {
        if (c.id === conversationId) {
          return {
            ...c,
            lastMessage: body,
            lastMessageTime: 'Just now',
            updatedAt: new Date().toISOString()
          };
        }
        return c;
      });

      set({
        messagesByConversation: updatedMsgs,
        conversations: updatedConvs
      });
      persistDemoLocal(STORAGE_KEYS.MESSAGES, updatedMsgs);
      persistDemoLocal(STORAGE_KEYS.CONVERSATIONS, updatedConvs);

      if (isRealtimeInsert) {
        supabase
          .from('messages')
          .insert({
            conversation_id: conversationId,
            sender_id: senderId,
            body
          })
          .select('id, created_at')
          .single()
          .then(({ data: saved, error }) => {
            if (error || !saved) {
              console.warn('Direct message insert failed:', error?.message);
              // Roll back failed message (blocked or rate limited)
              set((prev) => ({
                messagesByConversation: {
                  ...prev.messagesByConversation,
                  [conversationId]: (prev.messagesByConversation[conversationId] || []).filter(
                    (m) => m.id !== tempId
                  )
                }
              }));
              return;
            }
            set((prev) => ({
              messagesByConversation: {
                ...prev.messagesByConversation,
                [conversationId]: (prev.messagesByConversation[conversationId] || []).map((m) =>
                  m.id === tempId ? { ...m, id: saved.id, createdAt: saved.created_at, status: 'sent' } : m
                )
              }
            }));
          });
      }

      return newMsg;
    },

    startConversationWithUser: (targetUser) => {
      const existing = get().conversations.find(
        (c) => c.participantId === targetUser.id || c.participantHandle === targetUser.handle
      );
      if (existing) {
        set({ activeConversationId: existing.id });
        return existing.id;
      }

      const convId = `conv-${Date.now()}`;
      const newConv: Conversation = {
        id: convId,
        participantId: targetUser.id,
        participantName: targetUser.name,
        participantHandle: targetUser.handle,
        participantAvatar: targetUser.avatar,
        participantVerified: targetUser.verified,
        isOnline: false,
        lastMessage: 'Conversation started',
        lastMessageTime: 'Just now',
        unreadCount: 0,
        updatedAt: new Date().toISOString()
      };

      const updatedConvs = [newConv, ...get().conversations];
      set({
        conversations: updatedConvs,
        activeConversationId: convId
      });
      persistDemoLocal(STORAGE_KEYS.CONVERSATIONS, updatedConvs);

      if (isSupabaseConfigured && UUID_REGEX.test(targetUser.id)) {
        void get().openOrStartDmConversation({
          id: targetUser.id,
          handle: targetUser.handle,
          name: targetUser.name,
          avatar: targetUser.avatar,
          verified: targetUser.verified
        });
      }

      return convId;
    },

    openOrStartDmConversation: async (target) => {
      const me = useAuthStore.getState().user;
      if (!me) return null;

      if (!isSupabaseConfigured) {
        if (!isDemoModeEnabled) return null;
        const cleanHandle = (target.handle || target.name || 'creator').replace(/^@+/, '');
        return get().startConversationWithUser({
          id: target.id || `creator-${cleanHandle}`,
          name: target.name || cleanHandle,
          handle: `@${cleanHandle}`,
          avatar:
            target.avatar ||
            `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(cleanHandle)}`,
          verified: target.verified
        });
      }

      let profile: DbProfile | null = null;
      if (target.id && UUID_REGEX.test(target.id)) {
        const { data } = await supabase.from('profiles').select('*').eq('id', target.id).maybeSingle();
        profile = data as DbProfile | null;
      } else if (target.handle) {
        const clean = target.handle.trim().replace(/^@+/, '').toLowerCase();
        const { data } = await supabase.from('profiles').select('*').ilike('handle', clean).maybeSingle();
        profile = data as DbProfile | null;
      }

      if (!profile || profile.id === me.id) return null;

      if (useSafetyStore.getState().isUserBlocked(profile.id)) {
        return null;
      }

      const { data: convId, error } = await supabase.rpc('create_or_get_dm_conversation', {
        p_other_user_id: profile.id
      });

      if (error || !convId) {
        console.warn('create_or_get_dm_conversation error:', error?.message);
        return null;
      }

      const existing = get().conversations.find((c) => c.id === convId);
      if (!existing) {
        const newConv: Conversation = {
          id: convId,
          participantId: profile.id,
          participantName: profile.display_name || profile.handle,
          participantHandle: profile.handle.startsWith('@') ? profile.handle : `@${profile.handle}`,
          participantAvatar:
            profile.avatar_url ||
            `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(profile.handle)}`,
          participantVerified: Boolean(profile.verified),
          isOnline: false,
          lastMessage: 'Conversation started',
          lastMessageTime: 'Just now',
          unreadCount: 0,
          updatedAt: new Date().toISOString()
        };
        set((prev) => ({
          conversations: [newConv, ...prev.conversations],
          activeConversationId: convId
        }));
      } else {
        set({ activeConversationId: convId });
      }

      await get().loadMessagesForConversation(convId);
      return convId;
    },

    markConversationRead: (conversationId) => {
      const updated = get().conversations.map((c) =>
        c.id === conversationId ? { ...c, unreadCount: 0 } : c
      );
      set({ conversations: updated });
      persistDemoLocal(STORAGE_KEYS.CONVERSATIONS, updated);

      const userId = useAuthStore.getState().user?.id;
      if (isSupabaseConfigured && userId && UUID_REGEX.test(conversationId) && UUID_REGEX.test(userId)) {
        supabase
          .from('conversation_participants')
          .update({ unread_count: 0, last_seen_at: new Date().toISOString() })
          .eq('conversation_id', conversationId)
          .eq('user_id', userId)
          .then(({ error }) => {
            if (error) console.warn('markConversationRead failed:', error.message);
          });
      }
    }
  };
});

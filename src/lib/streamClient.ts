import { StreamVideoClient } from '@stream-io/video-react-sdk';
import { StreamChat } from 'stream-chat';
import { supabase, isSupabaseConfigured } from './supabase';

export interface StreamTokenPayload {
  token: string;
  apiKey: string;
  user: {
    id: string;
    name: string;
    image?: string;
    handle: string;
    verified: boolean;
  };
  expiresAt: string;
}

async function getAccessToken(): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token || null;
}

async function authedFetch<T = any>(url: string, options: RequestInit = {}): Promise<T> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Authentication required. Please sign in.');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
    ...((options.headers as Record<string, string>) || {})
  };

  const res = await fetch(url, {
    ...options,
    headers
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body?.error || `Request failed (${res.status})`);
  }
  return body as T;
}

export async function fetchStreamToken(): Promise<StreamTokenPayload> {
  return authedFetch<StreamTokenPayload>('/api/stream-token', {
    method: 'POST',
    body: JSON.stringify({})
  });
}

// ---------------------------------------------------------------------------
// Singleton Client Management (Video + Chat) with Clean Reconnect & Teardown
// ---------------------------------------------------------------------------

let activeVideoClient: StreamVideoClient | null = null;
let activeVideoUserId: string | null = null;
let videoConnectPromise: Promise<StreamVideoClient> | null = null;

let activeChatClient: StreamChat | null = null;
let activeChatUserId: string | null = null;
let chatConnectPromise: Promise<StreamChat> | null = null;

export async function getConnectedStreamVideoClient(): Promise<StreamVideoClient> {
  if (activeVideoClient && activeVideoUserId) {
    return activeVideoClient;
  }
  if (videoConnectPromise) return videoConnectPromise;

  videoConnectPromise = (async () => {
    const authPayload = await fetchStreamToken();
    if (activeVideoClient && activeVideoUserId !== authPayload.user.id) {
      await activeVideoClient.disconnectUser().catch(() => {});
      activeVideoClient = null;
    }

    const client = StreamVideoClient.getOrCreateInstance({
      apiKey: authPayload.apiKey,
      user: {
        id: authPayload.user.id,
        name: authPayload.user.name,
        image: authPayload.user.image
      },
      token: authPayload.token,
      tokenProvider: async () => {
        const refreshed = await fetchStreamToken();
        return refreshed.token;
      }
    });

    activeVideoClient = client;
    activeVideoUserId = authPayload.user.id;
    return client;
  })();

  try {
    return await videoConnectPromise;
  } finally {
    videoConnectPromise = null;
  }
}

export async function getConnectedStreamChatClient(): Promise<{
  client: StreamChat;
  user: StreamTokenPayload['user'];
  apiKey: string;
}> {
  if (activeChatClient && activeChatUserId && activeChatClient.userID === activeChatUserId) {
    const tokenPayload = await fetchStreamToken();
    return {
      client: activeChatClient,
      user: tokenPayload.user,
      apiKey: tokenPayload.apiKey
    };
  }
  if (chatConnectPromise) {
    const client = await chatConnectPromise;
    const tokenPayload = await fetchStreamToken();
    return {
      client,
      user: tokenPayload.user,
      apiKey: tokenPayload.apiKey
    };
  }

  let latestPayload: StreamTokenPayload | null = null;
  chatConnectPromise = (async () => {
    const authPayload = await fetchStreamToken();
    latestPayload = authPayload;
    const chat = StreamChat.getInstance(authPayload.apiKey);

    if (chat.userID && chat.userID !== authPayload.user.id) {
      await chat.disconnectUser().catch(() => {});
    }

    if (chat.userID !== authPayload.user.id) {
      await chat.connectUser(
        {
          id: authPayload.user.id,
          name: authPayload.user.name,
          image: authPayload.user.image
        },
        async () => {
          const refreshed = await fetchStreamToken();
          return refreshed.token;
        }
      );
    }

    activeChatClient = chat;
    activeChatUserId = authPayload.user.id;
    return chat;
  })();

  try {
    const client = await chatConnectPromise;
    const payload = latestPayload || (await fetchStreamToken());
    return {
      client,
      user: payload.user,
      apiKey: payload.apiKey
    };
  } finally {
    chatConnectPromise = null;
  }
}

export async function disconnectAllStreamClients(): Promise<void> {
  const tasks: Array<Promise<unknown>> = [];
  if (activeVideoClient) {
    const c = activeVideoClient;
    activeVideoClient = null;
    activeVideoUserId = null;
    tasks.push(c.disconnectUser().catch(() => {}));
  }
  if (activeChatClient) {
    const c = activeChatClient;
    activeChatClient = null;
    activeChatUserId = null;
    tasks.push(c.disconnectUser().catch(() => {}));
  }
  await Promise.all(tasks);
}

// ---------------------------------------------------------------------------
// Broadcast & Moderation Server API Calls
// ---------------------------------------------------------------------------

export async function createStreamCallSession(input: {
  title: string;
  category: string;
  previewImage?: string;
  tags?: string[];
  slowModeSeconds?: number;
  bannedWords?: string[];
  isMature?: boolean;
  autoStart?: boolean;
}) {
  return authedFetch<{
    broadcast: any;
    callId: string;
    callType: string;
    chatCid: string;
  }>('/api/streams/calls', {
    method: 'POST',
    body: JSON.stringify(input)
  });
}

export async function startStreamCallSession(
  broadcastId: string,
  updates?: {
    title?: string;
    category?: string;
    slowModeSeconds?: number;
    bannedWords?: string[];
  }
) {
  return authedFetch<{ broadcast: any }>(`/api/streams/${broadcastId}/start`, {
    method: 'POST',
    body: JSON.stringify(updates || {})
  });
}

export async function stopStreamCallSession(broadcastId: string) {
  return authedFetch<{ success: boolean; broadcast: any }>(`/api/streams/${broadcastId}/stop`, {
    method: 'POST',
    body: JSON.stringify({})
  });
}

/**
 * Reliable unload / tab-close cleanup using fetch keepalive + auth token.
 */
export function stopStreamCallOnUnload(broadcastId: string) {
  if (!broadcastId || !isSupabaseConfigured) return;
  void supabase.auth.getSession().then(({ data }) => {
    const token = data.session?.access_token;
    if (!token) return;
    try {
      void fetch(`/api/streams/${broadcastId}/stop`, {
        method: 'POST',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ accessToken: token })
      });
    } catch {
      // ignore unload network errors
    }
  });
}

export async function updateStreamModSettings(
  broadcastId: string,
  settings: {
    slowModeSeconds?: number;
    bannedWords?: string[];
    title?: string;
    category?: string;
  }
) {
  return authedFetch<{ broadcast: any }>(`/api/streams/${broadcastId}/settings`, {
    method: 'POST',
    body: JSON.stringify(settings)
  });
}

export async function moderateBroadcastUser(
  broadcastId: string,
  payload: {
    action: 'delete_message' | 'timeout' | 'ban' | 'unban' | 'add_mod' | 'remove_mod';
    targetUserId?: string;
    messageId?: string;
    timeoutMinutes?: number;
    reason?: string;
  }
) {
  return authedFetch<{ success: boolean }>(`/api/streams/${broadcastId}/moderate`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function sendStreamViewerHeartbeat(
  broadcastId: string,
  viewerKey: string,
  action: 'join' | 'heartbeat' | 'leave' = 'heartbeat'
): Promise<number | null> {
  try {
    const res = await fetch(`/api/streams/${broadcastId}/heartbeat`, {
      method: 'POST',
      keepalive: action === 'leave',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ viewerKey, action })
    });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data.viewerCount === 'number' ? data.viewerCount : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Server-Authoritative Live Battle API Calls
// ---------------------------------------------------------------------------

export async function createServerBattle(input: {
  opponentHandle?: string;
  opponentId?: string;
  title: string;
  category: string;
  maxRounds?: number;
  roundDurationSeconds?: number;
}) {
  return authedFetch<{ battle: any }>('/api/battles/create', {
    method: 'POST',
    body: JSON.stringify(input)
  });
}

export async function fetchServerBattleState(battleId: string) {
  const res = await fetch(`/api/battles/${battleId}/state`);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body?.error || 'Failed to load battle state');
  }
  return body.battle;
}

export async function controlServerBattle(
  battleId: string,
  action: 'start_round' | 'next_round' | 'end_battle'
) {
  return authedFetch<{ battle: any }>(`/api/battles/${battleId}/control`, {
    method: 'POST',
    body: JSON.stringify({ action })
  });
}

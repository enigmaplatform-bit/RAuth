import express, { Request, Response } from 'express';
import { StreamClient } from '@stream-io/node-sdk';
import { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin, requireAuthUser, UUID_REGEX } from './supabaseAdmin';

let cachedStreamClient: StreamClient | null = null;
let cachedStreamKey = '';
let cachedStreamSecret = '';

export function getStreamCredentials(): { apiKey: string; apiSecret: string } | null {
  const apiKey = (process.env.STREAM_API_KEY || '').trim();
  const apiSecret = (process.env.STREAM_SECRET || process.env.STREAM_API_SECRET || '').trim();
  if (!apiKey || !apiSecret) return null;
  return { apiKey, apiSecret };
}

export function getStreamServerClient(): StreamClient | null {
  const creds = getStreamCredentials();
  if (!creds) return null;

  if (!cachedStreamClient || cachedStreamKey !== creds.apiKey || cachedStreamSecret !== creds.apiSecret) {
    cachedStreamClient = new StreamClient(creds.apiKey, creds.apiSecret);
    cachedStreamKey = creds.apiKey;
    cachedStreamSecret = creds.apiSecret;
  }
  return cachedStreamClient;
}

// Active viewer TTL registry for real viewer count tracking across broadcasts
const broadcastViewersMap = new Map<string, Map<string, number>>();
const lastCountWriteMap = new Map<string, number>();
const VIEWER_TTL_MS = 45_000;

function recordViewerPresence(broadcastId: string, viewerKey: string, action: 'join' | 'heartbeat' | 'leave'): number {
  const now = Date.now();
  let map = broadcastViewersMap.get(broadcastId);
  if (!map) {
    map = new Map<string, number>();
    broadcastViewersMap.set(broadcastId, map);
  }

  if (action === 'leave') {
    map.delete(viewerKey);
  } else {
    map.set(viewerKey, now + VIEWER_TTL_MS);
  }

  // Prune expired sessions
  for (const [key, expiresAt] of map.entries()) {
    if (expiresAt <= now) {
      map.delete(key);
    }
  }

  return Math.max(1, map.size);
}

async function syncStreamUserProfile(
  streamClient: StreamClient,
  supabaseAdmin: SupabaseClient,
  userId: string
): Promise<{ id: string; name: string; image?: string; handle: string; verified: boolean }> {
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('id, handle, display_name, avatar_url, verified')
    .eq('id', userId)
    .maybeSingle();

  const handle = profile?.handle || `user_${userId.slice(0, 6)}`;
  const name = profile?.display_name || handle;
  const image = profile?.avatar_url || undefined;
  const verified = Boolean(profile?.verified);

  try {
    await streamClient.upsertUsers([
      {
        id: userId,
        name,
        image,
        role: 'user',
        custom: { handle, verified }
      }
    ]);
  } catch (err) {
    console.warn('Stream upsertUsers warning (non-fatal):', err);
  }

  return { id: userId, name, image, handle, verified };
}

function sanitizeBannedWords(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .map((w) => (typeof w === 'string' ? w.trim().toLowerCase() : ''))
        .filter((w) => w.length >= 2 && w.length <= 40)
    )
  ).slice(0, 50);
}

async function isBroadcastHostOrModerator(
  supabaseAdmin: SupabaseClient,
  broadcastId: string,
  userId: string
): Promise<{ broadcast: any; isHost: boolean; isModerator: boolean }> {
  const { data: broadcast } = await supabaseAdmin
    .from('broadcasts')
    .select('*')
    .eq('id', broadcastId)
    .maybeSingle();

  if (!broadcast) {
    return { broadcast: null, isHost: false, isModerator: false };
  }

  const isHost = broadcast.host_id === userId;
  if (isHost) {
    return { broadcast, isHost: true, isModerator: true };
  }

  const { data: modRow } = await supabaseAdmin
    .from('broadcast_moderators')
    .select('user_id')
    .eq('broadcast_id', broadcastId)
    .eq('user_id', userId)
    .maybeSingle();

  return { broadcast, isHost: false, isModerator: Boolean(modRow) };
}

function computeHypeBalance(scoreLeft: number, scoreRight: number): number {
  const total = scoreLeft + scoreRight;
  if (total <= 0) return 50;
  return Math.max(5, Math.min(95, Math.round((scoreLeft / total) * 100)));
}

async function resolveAndSyncBattleState(supabaseAdmin: SupabaseClient, battleId: string) {
  const { data: battle, error } = await supabaseAdmin
    .from('battles')
    .select(
      '*, creator_left:profiles!battles_creator_left_id_fkey(*), creator_right:profiles!battles_creator_right_id_fkey(*)'
    )
    .eq('id', battleId)
    .maybeSingle();

  if (error || !battle) return null;

  let current = battle as any;
  const now = Date.now();
  const endsAtMs = current.round_ends_at ? new Date(current.round_ends_at).getTime() : 0;
  const durationSec = Math.max(30, Number(current.round_duration_seconds || 180));

  // Server-authoritative timer advancement: if current round timer expired while battle is live, settle round
  if ((current.status === 'live' || current.status === 'active') && endsAtMs > 0 && now >= endsAtMs) {
    const currentRound = Number(current.round || 1);
    const maxRounds = Number(current.max_rounds || 3);

    if (currentRound < maxRounds) {
      const nextRoundStart = new Date(now);
      const nextRoundEnd = new Date(now + durationSec * 1000);
      const { data: updated } = await supabaseAdmin
        .from('battles')
        .update({
          round: currentRound + 1,
          round_started_at: nextRoundStart.toISOString(),
          round_ends_at: nextRoundEnd.toISOString()
        })
        .eq('id', battleId)
        .select(
          '*, creator_left:profiles!battles_creator_left_id_fkey(*), creator_right:profiles!battles_creator_right_id_fkey(*)'
        )
        .single();
      if (updated) current = updated;
    } else {
      const leftScore = Number(current.score_left || 0);
      const rightScore = Number(current.score_right || 0);
      const winnerSide = leftScore > rightScore ? 'left' : rightScore > leftScore ? 'right' : 'draw';
      const { data: completed } = await supabaseAdmin
        .from('battles')
        .update({
          status: 'completed',
          winner_side: winnerSide
        })
        .eq('id', battleId)
        .select(
          '*, creator_left:profiles!battles_creator_left_id_fkey(*), creator_right:profiles!battles_creator_right_id_fkey(*)'
        )
        .single();
      if (completed) current = completed;
    }
  }

  const finalEndsMs = current.round_ends_at ? new Date(current.round_ends_at).getTime() : now;
  const roundTimeLeft =
    current.status === 'completed' ? 0 : Math.max(0, Math.ceil((finalEndsMs - Date.now()) / 1000));

  const scoreLeft = Number(current.score_left || 0);
  const scoreRight = Number(current.score_right || 0);

  // Aggregate real top contributors from live_gifts
  const { data: giftRows } = await supabaseAdmin
    .from('live_gifts')
    .select(
      'sender_id, recipient_id, hype_cost, gift_name, gift_icon, sender:profiles!live_gifts_sender_id_fkey(id, display_name, handle, avatar_url)'
    )
    .eq('battle_id', battleId)
    .order('created_at', { ascending: false })
    .limit(100);

  const leftTotals = new Map<string, { id: string; name: string; avatar: string; score: number }>();
  const rightTotals = new Map<string, { id: string; name: string; avatar: string; score: number }>();
  let mvpViewer: { name: string; avatar: string; giftSent: string; score: number } | undefined;

  for (const row of (giftRows || []) as any[]) {
    const senderName = row.sender?.display_name || row.sender?.handle || 'Supporter';
    const senderAvatar =
      row.sender?.avatar_url ||
      `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(senderName)}`;
    const targetMap = row.recipient_id === current.creator_right_id ? rightTotals : leftTotals;
    const prev = targetMap.get(row.sender_id) || {
      id: row.sender_id,
      name: senderName,
      avatar: senderAvatar,
      score: 0
    };
    prev.score += Number(row.hype_cost || 0);
    targetMap.set(row.sender_id, prev);

    if (!mvpViewer || Number(row.hype_cost || 0) > mvpViewer.score) {
      mvpViewer = {
        name: senderName,
        avatar: senderAvatar,
        giftSent: `${row.gift_name} ${row.gift_icon || ''}`.trim(),
        score: Number(row.hype_cost || 0)
      };
    }
  }

  return {
    id: current.id,
    title: current.title,
    category: current.category,
    status: current.status,
    round: Number(current.round || 1),
    maxRounds: Number(current.max_rounds || 3),
    roundDurationSeconds: Number(current.round_duration_seconds || 180),
    roundStartedAt: current.round_started_at,
    roundEndsAt: current.round_ends_at,
    roundTimeLeft,
    scoreLeft,
    scoreRight,
    winnerSide: current.winner_side || null,
    hypeBalance: computeHypeBalance(scoreLeft, scoreRight),
    streamCallId: current.stream_call_id || null,
    streamCallType: current.stream_call_type || 'livestream',
    viewerCount: String(current.viewer_count || 0),
    serverNow: new Date().toISOString(),
    creatorLeft: current.creator_left
      ? {
          id: current.creator_left.id,
          name: current.creator_left.display_name || current.creator_left.handle,
          handle: `@${current.creator_left.handle}`,
          avatar: current.creator_left.avatar_url || '',
          verified: Boolean(current.creator_left.verified),
          score: scoreLeft,
          poster: current.creator_left.banner_url || current.creator_left.avatar_url || '',
          topContributors: Array.from(leftTotals.values()).sort((a, b) => b.score - a.score).slice(0, 3)
        }
      : null,
    creatorRight: current.creator_right
      ? {
          id: current.creator_right.id,
          name: current.creator_right.display_name || current.creator_right.handle,
          handle: `@${current.creator_right.handle}`,
          avatar: current.creator_right.avatar_url || '',
          verified: Boolean(current.creator_right.verified),
          score: scoreRight,
          poster: current.creator_right.banner_url || current.creator_right.avatar_url || '',
          topContributors: Array.from(rightTotals.values()).sort((a, b) => b.score - a.score).slice(0, 3)
        }
      : null,
    mvpViewer: mvpViewer
      ? { name: mvpViewer.name, avatar: mvpViewer.avatar, giftSent: mvpViewer.giftSent }
      : undefined
  };
}

export function createStreamRouter() {
  const router = express.Router();

  // --------------------------------------------------------------------------
  // 1. POST /api/stream-token (Strict Supabase JWT Auth — Ignores Client userId)
  // --------------------------------------------------------------------------
  router.post('/stream-token', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;

    const creds = getStreamCredentials();
    const streamClient = getStreamServerClient();
    if (!creds || !streamClient) {
      res.status(503).json({
        error: 'Live streaming is not configured on the server. Set STREAM_API_KEY and STREAM_SECRET.'
      });
      return;
    }

    try {
      const syncedUser = await syncStreamUserProfile(streamClient, auth.supabaseAdmin, auth.user.id);
      const validityInSeconds = 4 * 60 * 60; // 4 hours
      const token = streamClient.generateUserToken({
        user_id: auth.user.id,
        validity_in_seconds: validityInSeconds
      });

      res.json({
        token,
        apiKey: creds.apiKey,
        user: syncedUser,
        expiresAt: new Date(Date.now() + validityInSeconds * 1000).toISOString()
      });
    } catch (err: any) {
      console.error('Stream token generation error:', err);
      res.status(500).json({ error: err?.message || 'Failed to generate GetStream token.' });
    }
  });

  // --------------------------------------------------------------------------
  // 2. POST /api/streams/calls (Create Broadcast Row + Stream Call + Chat Room)
  // --------------------------------------------------------------------------
  router.post('/streams/calls', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;

    const streamClient = getStreamServerClient();
    if (!streamClient) {
      res.status(503).json({
        error: 'Live streaming is not configured on the server. Set STREAM_API_KEY and STREAM_SECRET.'
      });
      return;
    }

    try {
      const {
        title,
        category,
        previewImage,
        tags,
        slowModeSeconds,
        bannedWords,
        isMature,
        autoStart
      } = req.body || {};

      const cleanTitle =
        typeof title === 'string' && title.trim() ? title.trim().slice(0, 140) : 'Live on Rauth';
      const cleanCategory =
        typeof category === 'string' && category.trim() ? category.trim().slice(0, 60) : 'Just Chatting';
      const cleanSlowMode = Math.max(0, Math.min(300, Math.round(Number(slowModeSeconds || 0))));
      const cleanBannedWords = sanitizeBannedWords(bannedWords);
      const cleanTags = Array.isArray(tags)
        ? tags.filter((t) => typeof t === 'string' && t.trim()).map((t) => t.trim().slice(0, 30)).slice(0, 8)
        : [cleanCategory];

      await syncStreamUserProfile(streamClient, auth.supabaseAdmin, auth.user.id);

      const callType = 'livestream';
      const generatedId = crypto.randomUUID();
      const streamCallId = `live_${generatedId.replace(/-/g, '').slice(0, 20)}`;
      const chatCid = `livestream:${streamCallId}`;

      // Create Stream Video Call
      const call = streamClient.video.call(callType, streamCallId);
      await call.getOrCreate({
        data: {
          created_by_id: auth.user.id,
          members: [{ user_id: auth.user.id, role: 'host' }],
          custom: {
            broadcastId: generatedId,
            title: cleanTitle,
            category: cleanCategory
          }
        }
      });

      // Create paired Stream Chat Channel for real-time audience chat
      const channel = streamClient.chat.channel('livestream', streamCallId);
      await channel.getOrCreate({
        data: {
          created_by_id: auth.user.id,
          members: [{ user_id: auth.user.id, channel_role: 'channel_moderator' }],
          custom: {
            name: cleanTitle,
            broadcastId: generatedId
          }
        }
      });

      if (cleanSlowMode > 0) {
        try {
          await channel.updateChannelPartial({
            user_id: auth.user.id,
            set: { cooldown: cleanSlowMode }
          });
        } catch (err) {
          console.warn('Slow mode apply warning:', err);
        }
      }

      if (autoStart) {
        await call.goLive({ start_hls: false }).catch((err) => {
          console.warn('call.goLive warning:', err);
        });
      }

      const nowIso = new Date().toISOString();
      const { data: broadcastRow, error: insertError } = await auth.supabaseAdmin
        .from('broadcasts')
        .insert({
          id: generatedId,
          host_id: auth.user.id,
          title: cleanTitle,
          category: cleanCategory,
          preview_image: typeof previewImage === 'string' && previewImage.trim() ? previewImage.trim() : null,
          tags: cleanTags,
          stream_call_id: streamCallId,
          stream_call_type: callType,
          stream_chat_cid: chatCid,
          slow_mode_seconds: cleanSlowMode,
          banned_words: cleanBannedWords,
          is_mature: Boolean(isMature),
          is_live: Boolean(autoStart),
          viewer_count: autoStart ? 1 : 0,
          started_at: autoStart ? nowIso : null
        })
        .select('*')
        .single();

      if (insertError || !broadcastRow) {
        throw insertError || new Error('Failed to create broadcast record');
      }

      if (autoStart) {
        recordViewerPresence(broadcastRow.id, auth.user.id, 'join');
      }

      res.json({
        broadcast: broadcastRow,
        callId: streamCallId,
        callType,
        chatCid
      });
    } catch (err: any) {
      console.error('Create stream call error:', err);
      res.status(500).json({ error: err?.message || 'Failed to initialize livestream call.' });
    }
  });

  // --------------------------------------------------------------------------
  // 3. POST /api/streams/:id/start
  // --------------------------------------------------------------------------
  router.post('/streams/:id/start', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;

    const broadcastId = req.params.id;
    if (!UUID_REGEX.test(broadcastId)) {
      res.status(400).json({ error: 'Invalid broadcast ID.' });
      return;
    }

    const streamClient = getStreamServerClient();
    if (!streamClient) {
      res.status(503).json({ error: 'GetStream credentials are not configured on the server.' });
      return;
    }

    try {
      const { data: broadcast } = await auth.supabaseAdmin
        .from('broadcasts')
        .select('*')
        .eq('id', broadcastId)
        .maybeSingle();

      if (!broadcast) {
        res.status(404).json({ error: 'Broadcast not found.' });
        return;
      }
      if (broadcast.host_id !== auth.user.id) {
        res.status(403).json({ error: 'Only the broadcast host can start streaming.' });
        return;
      }

      const callType = broadcast.stream_call_type || 'livestream';
      const callId = broadcast.stream_call_id || `live_${broadcast.id.replace(/-/g, '').slice(0, 20)}`;

      const call = streamClient.video.call(callType, callId);
      await call.getOrCreate({
        data: {
          created_by_id: auth.user.id,
          members: [{ user_id: auth.user.id, role: 'host' }]
        }
      });

      await call.goLive({ start_hls: false }).catch((err) => {
        console.warn('call.goLive warning (may already be live):', err);
      });

      const updates: Record<string, any> = {
        is_live: true,
        stream_call_id: callId,
        stream_call_type: callType,
        stream_chat_cid: `livestream:${callId}`,
        started_at: broadcast.started_at || new Date().toISOString(),
        ended_at: null,
        viewer_count: Math.max(1, Number(broadcast.viewer_count || 0))
      };

      if (typeof req.body?.title === 'string' && req.body.title.trim()) {
        updates.title = req.body.title.trim().slice(0, 140);
      }
      if (typeof req.body?.category === 'string' && req.body.category.trim()) {
        updates.category = req.body.category.trim().slice(0, 60);
      }
      if (req.body?.slowModeSeconds !== undefined) {
        const sm = Math.max(0, Math.min(300, Math.round(Number(req.body.slowModeSeconds || 0))));
        updates.slow_mode_seconds = sm;
        await streamClient.chat
          .channel('livestream', callId)
          .updateChannelPartial({ user_id: auth.user.id, set: { cooldown: sm } })
          .catch(() => {});
      }
      if (req.body?.bannedWords !== undefined) {
        updates.banned_words = sanitizeBannedWords(req.body.bannedWords);
      }

      const { data: updated, error } = await auth.supabaseAdmin
        .from('broadcasts')
        .update(updates)
        .eq('id', broadcastId)
        .select('*')
        .single();

      if (error || !updated) throw error || new Error('Failed to update broadcast state');

      recordViewerPresence(broadcastId, auth.user.id, 'join');

      res.json({ broadcast: updated });
    } catch (err: any) {
      console.error('Start stream error:', err);
      res.status(500).json({ error: err?.message || 'Failed to start livestream.' });
    }
  });

  // --------------------------------------------------------------------------
  // 4. POST /api/streams/:id/stop (Supports Tab-Close Keepalive Cleanup)
  // --------------------------------------------------------------------------
  router.post('/streams/:id/stop', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;

    const broadcastId = req.params.id;
    if (!UUID_REGEX.test(broadcastId)) {
      res.status(400).json({ error: 'Invalid broadcast ID.' });
      return;
    }

    try {
      const { data: broadcast } = await auth.supabaseAdmin
        .from('broadcasts')
        .select('*')
        .eq('id', broadcastId)
        .maybeSingle();

      if (!broadcast) {
        res.status(404).json({ error: 'Broadcast not found.' });
        return;
      }
      if (broadcast.host_id !== auth.user.id) {
        res.status(403).json({ error: 'Only the broadcast host can stop streaming.' });
        return;
      }

      const streamClient = getStreamServerClient();
      if (streamClient && broadcast.stream_call_id) {
        const call = streamClient.video.call(
          broadcast.stream_call_type || 'livestream',
          broadcast.stream_call_id
        );
        await call.stopLive().catch(() => {});
        await call.end().catch(() => {});
      }

      broadcastViewersMap.delete(broadcastId);
      lastCountWriteMap.delete(broadcastId);

      const { data: updated, error } = await auth.supabaseAdmin
        .from('broadcasts')
        .update({
          is_live: false,
          viewer_count: 0,
          ended_at: new Date().toISOString()
        })
        .eq('id', broadcastId)
        .select('*')
        .single();

      if (error) throw error;

      res.json({ success: true, broadcast: updated });
    } catch (err: any) {
      console.error('Stop stream error:', err);
      res.status(500).json({ error: err?.message || 'Failed to stop livestream.' });
    }
  });

  // --------------------------------------------------------------------------
  // 5. POST /api/streams/:id/settings (Slow Mode & Banned Words)
  // --------------------------------------------------------------------------
  router.post('/streams/:id/settings', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;

    const broadcastId = req.params.id;
    if (!UUID_REGEX.test(broadcastId)) {
      res.status(400).json({ error: 'Invalid broadcast ID.' });
      return;
    }

    try {
      const { broadcast, isModerator } = await isBroadcastHostOrModerator(
        auth.supabaseAdmin,
        broadcastId,
        auth.user.id
      );
      if (!broadcast) {
        res.status(404).json({ error: 'Broadcast not found.' });
        return;
      }
      if (!isModerator) {
        res.status(403).json({ error: 'Host or moderator privileges required.' });
        return;
      }

      const updates: Record<string, any> = {};
      if (req.body?.slowModeSeconds !== undefined) {
        updates.slow_mode_seconds = Math.max(0, Math.min(300, Math.round(Number(req.body.slowModeSeconds || 0))));
      }
      if (req.body?.bannedWords !== undefined) {
        updates.banned_words = sanitizeBannedWords(req.body.bannedWords);
      }
      if (typeof req.body?.title === 'string' && req.body.title.trim()) {
        updates.title = req.body.title.trim().slice(0, 140);
      }
      if (typeof req.body?.category === 'string' && req.body.category.trim()) {
        updates.category = req.body.category.trim().slice(0, 60);
      }

      const streamClient = getStreamServerClient();
      if (streamClient && broadcast.stream_call_id && updates.slow_mode_seconds !== undefined) {
        await streamClient.chat
          .channel('livestream', broadcast.stream_call_id)
          .updateChannelPartial({
            user_id: auth.user.id,
            set: { cooldown: updates.slow_mode_seconds }
          })
          .catch((err) => console.warn('Stream cooldown update warning:', err));
      }

      const { data: updated, error } = await auth.supabaseAdmin
        .from('broadcasts')
        .update(updates)
        .eq('id', broadcastId)
        .select('*')
        .single();

      if (error) throw error;
      res.json({ broadcast: updated });
    } catch (err: any) {
      console.error('Update stream settings error:', err);
      res.status(500).json({ error: err?.message || 'Failed to update stream settings.' });
    }
  });

  // --------------------------------------------------------------------------
  // 6. POST /api/streams/:id/moderate (Delete Msg, Timeout, Ban, Unban, Mod)
  // --------------------------------------------------------------------------
  router.post('/streams/:id/moderate', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;

    const broadcastId = req.params.id;
    if (!UUID_REGEX.test(broadcastId)) {
      res.status(400).json({ error: 'Invalid broadcast ID.' });
      return;
    }

    try {
      const { broadcast, isHost, isModerator } = await isBroadcastHostOrModerator(
        auth.supabaseAdmin,
        broadcastId,
        auth.user.id
      );

      if (!broadcast) {
        res.status(404).json({ error: 'Broadcast not found.' });
        return;
      }
      if (!isModerator) {
        res.status(403).json({ error: 'Host or moderator privileges required.' });
        return;
      }

      const { action, targetUserId, messageId, timeoutMinutes, reason } = req.body || {};
      const streamClient = getStreamServerClient();
      const chatCid = broadcast.stream_chat_cid || (broadcast.stream_call_id ? `livestream:${broadcast.stream_call_id}` : null);

      if (action === 'delete_message') {
        if (!messageId || typeof messageId !== 'string') {
          res.status(400).json({ error: 'messageId is required.' });
          return;
        }
        if (streamClient) {
          await streamClient.chat.deleteMessage({
            id: messageId,
            deleted_by: auth.user.id
          });
        }
        res.json({ success: true, action });
        return;
      }

      if (!targetUserId || typeof targetUserId !== 'string' || !UUID_REGEX.test(targetUserId)) {
        res.status(400).json({ error: 'Valid targetUserId is required.' });
        return;
      }
      if (targetUserId === broadcast.host_id) {
        res.status(400).json({ error: 'Cannot moderate the stream host.' });
        return;
      }

      if (action === 'timeout' || action === 'ban') {
        const minutes =
          action === 'timeout' ? Math.max(1, Math.min(1440, Math.round(Number(timeoutMinutes || 5)))) : undefined;
        const expiresAt = minutes ? new Date(Date.now() + minutes * 60_000).toISOString() : null;

        await auth.supabaseAdmin.from('broadcast_bans').upsert(
          {
            broadcast_id: broadcastId,
            banned_user_id: targetUserId,
            banned_by: auth.user.id,
            reason: typeof reason === 'string' ? reason.slice(0, 200) : action === 'timeout' ? 'Timed out by moderator' : 'Banned by moderator',
            expires_at: expiresAt
          },
          { onConflict: 'broadcast_id,banned_user_id' }
        );

        if (streamClient) {
          if (chatCid) {
            await streamClient.moderation
              .ban({
                target_user_id: targetUserId,
                banned_by_id: auth.user.id,
                channel_cid: chatCid,
                timeout: minutes,
                reason: typeof reason === 'string' ? reason : undefined
              })
              .catch((err) => console.warn('Stream moderation.ban warning:', err));
          }
          if (broadcast.stream_call_id && action === 'ban') {
            await streamClient.video
              .call(broadcast.stream_call_type || 'livestream', broadcast.stream_call_id)
              .kickUser({
                user_id: targetUserId,
                kicked_by_id: auth.user.id,
                block: true
              })
              .catch(() => {});
          }
        }

        res.json({ success: true, action, targetUserId, expiresAt });
        return;
      }

      if (action === 'unban') {
        await auth.supabaseAdmin
          .from('broadcast_bans')
          .delete()
          .eq('broadcast_id', broadcastId)
          .eq('banned_user_id', targetUserId);

        if (streamClient && chatCid) {
          await streamClient.moderation
            .unban({
              target_user_id: targetUserId,
              channel_cid: chatCid
            })
            .catch(() => {});
        }
        res.json({ success: true, action, targetUserId });
        return;
      }

      if (action === 'add_mod' || action === 'remove_mod') {
        if (!isHost) {
          res.status(403).json({ error: 'Only the stream host can assign or remove moderators.' });
          return;
        }
        if (action === 'add_mod') {
          await auth.supabaseAdmin.from('broadcast_moderators').upsert(
            {
              broadcast_id: broadcastId,
              user_id: targetUserId,
              assigned_by: auth.user.id
            },
            { onConflict: 'broadcast_id,user_id' }
          );
          if (streamClient && broadcast.stream_call_id) {
            await streamClient.chat
              .channel('livestream', broadcast.stream_call_id)
              .update({
                add_moderators: [targetUserId]
              } as any)
              .catch(() => {});
          }
        } else {
          await auth.supabaseAdmin
            .from('broadcast_moderators')
            .delete()
            .eq('broadcast_id', broadcastId)
            .eq('user_id', targetUserId);
          if (streamClient && broadcast.stream_call_id) {
            await streamClient.chat
              .channel('livestream', broadcast.stream_call_id)
              .update({
                demote_moderators: [targetUserId]
              } as any)
              .catch(() => {});
          }
        }
        res.json({ success: true, action, targetUserId });
        return;
      }

      res.status(400).json({ error: 'Unknown moderation action.' });
    } catch (err: any) {
      console.error('Stream moderation error:', err);
      res.status(500).json({ error: err?.message || 'Failed to moderate stream.' });
    }
  });

  // --------------------------------------------------------------------------
  // 7. POST /api/streams/:id/heartbeat (Authoritative Viewer Presence Tracking)
  // --------------------------------------------------------------------------
  router.post('/streams/:id/heartbeat', async (req: Request, res: Response) => {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Database not configured.' });
      return;
    }

    const broadcastId = req.params.id;
    if (!UUID_REGEX.test(broadcastId)) {
      res.status(400).json({ error: 'Invalid broadcast ID.' });
      return;
    }

    try {
      const action = req.body?.action === 'leave' ? 'leave' : req.body?.action === 'join' ? 'join' : 'heartbeat';
      const sessionKey =
        typeof req.body?.viewerKey === 'string' && req.body.viewerKey.trim()
          ? req.body.viewerKey.trim().slice(0, 64)
          : req.ip || 'viewer';

      const count = recordViewerPresence(broadcastId, sessionKey, action);
      const now = Date.now();
      const lastWrite = lastCountWriteMap.get(broadcastId) || 0;

      if (action === 'join' || action === 'leave' || now - lastWrite >= 8000) {
        lastCountWriteMap.set(broadcastId, now);
        await supabaseAdmin
          .from('broadcasts')
          .update({ viewer_count: count })
          .eq('id', broadcastId)
          .eq('is_live', true);
      }

      res.json({ viewerCount: count });
    } catch (err: any) {
      console.error('Viewer heartbeat error:', err);
      res.status(500).json({ error: err?.message || 'Heartbeat failed.' });
    }
  });

  // --------------------------------------------------------------------------
  // 8. POST /api/battles/create (2-Host Live Battle Call + Server Round State)
  // --------------------------------------------------------------------------
  router.post('/battles/create', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;

    const streamClient = getStreamServerClient();
    if (!streamClient) {
      res.status(503).json({
        error: 'Live streaming is not configured on the server. Set STREAM_API_KEY and STREAM_SECRET.'
      });
      return;
    }

    try {
      const { opponentHandle, opponentId, title, category, maxRounds, roundDurationSeconds } = req.body || {};

      let resolvedOpponent: any = null;
      if (typeof opponentId === 'string' && UUID_REGEX.test(opponentId)) {
        const { data } = await auth.supabaseAdmin.from('profiles').select('*').eq('id', opponentId).maybeSingle();
        resolvedOpponent = data;
      } else if (typeof opponentHandle === 'string' && opponentHandle.trim()) {
        const cleanHandle = opponentHandle.trim().replace(/^@/, '').toLowerCase();
        const { data } = await auth.supabaseAdmin
          .from('profiles')
          .select('*')
          .ilike('handle', cleanHandle)
          .maybeSingle();
        resolvedOpponent = data;
      }

      if (!resolvedOpponent) {
        res.status(404).json({ error: 'Opponent creator not found. Check their handle and try again.' });
        return;
      }
      if (resolvedOpponent.id === auth.user.id) {
        res.status(400).json({ error: 'You cannot challenge yourself to a live battle.' });
        return;
      }

      const battleId = crypto.randomUUID();
      const callId = `battle_${battleId.replace(/-/g, '').slice(0, 20)}`;
      const cleanTitle =
        typeof title === 'string' && title.trim()
          ? title.trim().slice(0, 140)
          : `Live PK Battle vs @${resolvedOpponent.handle}`;
      const cleanCategory =
        typeof category === 'string' && category.trim() ? category.trim().slice(0, 60) : 'Gaming & Battles';
      const rounds = Math.max(1, Math.min(5, Math.round(Number(maxRounds || 3))));
      const durationSec = Math.max(60, Math.min(300, Math.round(Number(roundDurationSeconds || 180))));
      const now = Date.now();
      const roundStartedAt = new Date(now).toISOString();
      const roundEndsAt = new Date(now + durationSec * 1000).toISOString();

      await Promise.all([
        syncStreamUserProfile(streamClient, auth.supabaseAdmin, auth.user.id),
        syncStreamUserProfile(streamClient, auth.supabaseAdmin, resolvedOpponent.id)
      ]);

      const call = streamClient.video.call('livestream', callId);
      await call.getOrCreate({
        data: {
          created_by_id: auth.user.id,
          members: [
            { user_id: auth.user.id, role: 'host' },
            { user_id: resolvedOpponent.id, role: 'host' }
          ],
          custom: {
            battleId,
            title: cleanTitle,
            mode: 'pk_battle'
          }
        }
      });

      await call.goLive({ start_hls: false }).catch(() => {});

      const channel = streamClient.chat.channel('livestream', callId);
      await channel.getOrCreate({
        data: {
          created_by_id: auth.user.id,
          members: [
            { user_id: auth.user.id, channel_role: 'channel_moderator' },
            { user_id: resolvedOpponent.id, channel_role: 'channel_moderator' }
          ],
          custom: {
            name: cleanTitle,
            battleId
          }
        }
      });

      const { data: inserted, error: insertError } = await auth.supabaseAdmin
        .from('battles')
        .insert({
          id: battleId,
          creator_left_id: auth.user.id,
          creator_right_id: resolvedOpponent.id,
          title: cleanTitle,
          category: cleanCategory,
          round: 1,
          max_rounds: rounds,
          status: 'live',
          score_left: 0,
          score_right: 0,
          stream_call_id: callId,
          stream_call_type: 'livestream',
          round_duration_seconds: durationSec,
          round_started_at: roundStartedAt,
          round_ends_at: roundEndsAt,
          viewer_count: 1
        })
        .select('id')
        .single();

      if (insertError || !inserted) {
        throw insertError || new Error('Failed to create live battle');
      }

      const state = await resolveAndSyncBattleState(auth.supabaseAdmin, inserted.id);
      res.json({ battle: state });
    } catch (err: any) {
      console.error('Create battle error:', err);
      res.status(500).json({ error: err?.message || 'Failed to create live battle.' });
    }
  });

  // --------------------------------------------------------------------------
  // 9. GET /api/battles/:id/state (Server-Authoritative Battle Score & Timer)
  // --------------------------------------------------------------------------
  router.get('/battles/:id/state', async (req: Request, res: Response) => {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Database not configured.' });
      return;
    }

    const battleId = req.params.id;
    if (!UUID_REGEX.test(battleId)) {
      res.status(400).json({ error: 'Invalid battle ID.' });
      return;
    }

    try {
      const state = await resolveAndSyncBattleState(supabaseAdmin, battleId);
      if (!state) {
        res.status(404).json({ error: 'Battle not found.' });
        return;
      }
      res.json({ battle: state });
    } catch (err: any) {
      console.error('Get battle state error:', err);
      res.status(500).json({ error: err?.message || 'Failed to fetch battle state.' });
    }
  });

  // --------------------------------------------------------------------------
  // 10. POST /api/battles/:id/control (Host Round Control Only — Never Scores)
  // --------------------------------------------------------------------------
  router.post('/battles/:id/control', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;

    const battleId = req.params.id;
    if (!UUID_REGEX.test(battleId)) {
      res.status(400).json({ error: 'Invalid battle ID.' });
      return;
    }

    try {
      const { data: battle } = await auth.supabaseAdmin
        .from('battles')
        .select('*')
        .eq('id', battleId)
        .maybeSingle();

      if (!battle) {
        res.status(404).json({ error: 'Battle not found.' });
        return;
      }

      if (battle.creator_left_id !== auth.user.id && battle.creator_right_id !== auth.user.id) {
        res.status(403).json({ error: 'Only battle competitors can advance rounds or end the match.' });
        return;
      }

      const { action } = req.body || {};
      const durationSec = Math.max(30, Number(battle.round_duration_seconds || 180));
      const now = Date.now();

      if (action === 'next_round' || action === 'start_round') {
        const nextRound =
          action === 'next_round'
            ? Math.min(Number(battle.max_rounds || 3), Number(battle.round || 1) + 1)
            : Number(battle.round || 1);

        const { error } = await auth.supabaseAdmin
          .from('battles')
          .update({
            status: 'live',
            round: nextRound,
            round_started_at: new Date(now).toISOString(),
            round_ends_at: new Date(now + durationSec * 1000).toISOString()
          })
          .eq('id', battleId);
        if (error) throw error;
      } else if (action === 'end_battle') {
        const leftScore = Number(battle.score_left || 0);
        const rightScore = Number(battle.score_right || 0);
        const winnerSide = leftScore > rightScore ? 'left' : rightScore > leftScore ? 'right' : 'draw';

        const { error } = await auth.supabaseAdmin
          .from('battles')
          .update({
            status: 'completed',
            winner_side: winnerSide
          })
          .eq('id', battleId);
        if (error) throw error;

        const streamClient = getStreamServerClient();
        if (streamClient && battle.stream_call_id) {
          const call = streamClient.video.call(battle.stream_call_type || 'livestream', battle.stream_call_id);
          await call.stopLive().catch(() => {});
          await call.end().catch(() => {});
        }
      } else {
        res.status(400).json({ error: 'Invalid battle control action.' });
        return;
      }

      const state = await resolveAndSyncBattleState(auth.supabaseAdmin, battleId);
      res.json({ battle: state });
    } catch (err: any) {
      console.error('Battle control error:', err);
      res.status(500).json({ error: err?.message || 'Failed to update battle.' });
    }
  });

  return router;
}

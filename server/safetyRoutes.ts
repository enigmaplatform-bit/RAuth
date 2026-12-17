import express, { Request, Response, NextFunction } from 'express';
import { SupabaseClient, User } from '@supabase/supabase-js';
import { getSupabaseAdmin, requireAuthUser, UUID_REGEX } from './supabaseAdmin';

// ---------------------------------------------------------------------------
// In-Memory Sliding Window Rate Limiter (Defense-in-depth with DB triggers)
// ---------------------------------------------------------------------------
const rateLimitBuckets = new Map<string, number[]>();

function createRateLimiter(bucketName: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const authHeader = (req.headers.authorization || '').slice(-24);
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${bucketName}:${authHeader || ip}`;
    const now = Date.now();
    const timestamps = (rateLimitBuckets.get(key) || []).filter((ts) => now - ts < windowMs);

    if (timestamps.length >= maxRequests) {
      const oldest = timestamps[0] || now;
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: `Rate limit exceeded. Please wait ${retryAfterSec} seconds before trying again.`
      });
      return;
    }

    timestamps.push(now);
    rateLimitBuckets.set(key, timestamps);
    next();
  };
}

// ---------------------------------------------------------------------------
// Admin Verification & Audit Log Helpers
// ---------------------------------------------------------------------------
const ADMIN_ROLES = new Set(['moderator', 'admin', 'super_admin']);

async function requireAdminUser(
  req: Request,
  res: Response
): Promise<{ user: User; role: string; supabaseAdmin: SupabaseClient } | null> {
  const auth = await requireAuthUser(req, res);
  if (!auth) return null;

  const { user, supabaseAdmin } = auth;

  const [{ data: roleRow, error: roleErr }, { data: profileRow }] = await Promise.all([
    supabaseAdmin.from('user_roles').select('role').eq('user_id', user.id).maybeSingle(),
    supabaseAdmin.from('profiles').select('account_status').eq('id', user.id).maybeSingle()
  ]);

  if (roleErr) {
    res.status(500).json({ error: roleErr.message });
    return null;
  }

  if (!roleRow || !ADMIN_ROLES.has(roleRow.role)) {
    res.status(403).json({ error: 'Forbidden: administrator or moderator privileges required.' });
    return null;
  }

  if (profileRow?.account_status && profileRow.account_status !== 'active') {
    res.status(403).json({ error: 'Your account is currently restricted.' });
    return null;
  }

  return { user, role: roleRow.role, supabaseAdmin };
}

async function logAdminAudit(
  supabaseAdmin: SupabaseClient,
  adminId: string,
  action: string,
  targetType: string,
  targetId: string,
  details: Record<string, unknown> = {}
) {
  await supabaseAdmin.from('admin_audit_logs').insert({
    admin_id: adminId,
    action,
    target_type: targetType,
    target_id: targetId,
    details
  });
}

async function setContentRemovedState(
  supabaseAdmin: SupabaseClient,
  targetType: string,
  targetId: string,
  removed: boolean,
  reason: string | null,
  adminId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!UUID_REGEX.test(targetId)) {
    return { ok: false, error: 'Target ID must be a valid UUID.' };
  }

  const updateFields = removed
    ? {
        is_removed: true,
        removed_reason: reason || 'Removed by moderation team',
        removed_at: new Date().toISOString(),
        removed_by: adminId
      }
    : {
        is_removed: false,
        removed_reason: null,
        removed_at: null,
        removed_by: null
      };

  if (targetType === 'video' || targetType === 'short') {
    const { error } = await supabaseAdmin.from('videos').update(updateFields).eq('id', targetId);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  if (targetType === 'post') {
    const { error } = await supabaseAdmin.from('posts').update(updateFields).eq('id', targetId);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  if (targetType === 'comment') {
    const { error } = await supabaseAdmin.from('comments').update(updateFields).eq('id', targetId);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  if (targetType === 'broadcast') {
    const broadcastUpdate = removed ? { ...updateFields, is_live: false } : updateFields;
    const { error } = await supabaseAdmin.from('broadcasts').update(broadcastUpdate).eq('id', targetId);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  if (targetType === 'profile') {
    const profileUpdate = removed
      ? {
          account_status: 'suspended',
          suspended_until: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          suspension_reason: reason || 'Suspended following safety report review'
        }
      : {
          account_status: 'active',
          suspended_until: null,
          suspension_reason: null
        };
    const { error } = await supabaseAdmin.from('profiles').update(profileUpdate).eq('id', targetId);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }

  return { ok: false, error: `Unsupported moderation target type: ${targetType}` };
}

async function resolveOptionalUser(req: Request, supabaseAdmin: SupabaseClient): Promise<User | null> {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  if (!token) return null;
  const { data } = await supabaseAdmin.auth.getUser(token);
  return data.user || null;
}

const VALID_REPORT_REASONS = new Set([
  'spam',
  'harassment',
  'hate',
  'sexual_content',
  'violence',
  'copyright',
  'self_harm',
  'other'
]);

const VALID_TARGET_TYPES = new Set(['video', 'short', 'post', 'comment', 'profile', 'broadcast']);

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------
export function createSafetyRouter() {
  const router = express.Router();

  const reportLimiter = createRateLimiter('report', 10, 60 * 60 * 1000);
  const dmcaLimiter = createRateLimiter('dmca', 5, 60 * 60 * 1000);
  const supportLimiter = createRateLimiter('support', 6, 60 * 60 * 1000);
  const accountActionLimiter = createRateLimiter('account', 5, 15 * 60 * 1000);

  // -------------------------------------------------------------------------
  // 1. Submit & Read Reports
  // -------------------------------------------------------------------------
  router.post('/reports', reportLimiter, async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;
    const { user, supabaseAdmin } = auth;

    const targetType = String(req.body?.targetType || '').trim();
    const targetId = String(req.body?.targetId || '').trim();
    const reason = String(req.body?.reason || '').trim();
    const details = typeof req.body?.details === 'string' ? req.body.details.trim().slice(0, 1500) : '';
    let targetOwnerId =
      typeof req.body?.targetOwnerId === 'string' && UUID_REGEX.test(req.body.targetOwnerId)
        ? req.body.targetOwnerId
        : null;

    if (!VALID_TARGET_TYPES.has(targetType)) {
      res.status(400).json({ error: 'Invalid report target type.' });
      return;
    }
    if (!targetId) {
      res.status(400).json({ error: 'Target ID is required.' });
      return;
    }
    if (!VALID_REPORT_REASONS.has(reason)) {
      res.status(400).json({ error: 'Invalid report reason.' });
      return;
    }

    // Resolve owner server-side if omitted and targetId is UUID
    if (!targetOwnerId && UUID_REGEX.test(targetId)) {
      if (targetType === 'profile') {
        targetOwnerId = targetId;
      } else if (targetType === 'video' || targetType === 'short') {
        const { data } = await supabaseAdmin.from('videos').select('author_id').eq('id', targetId).maybeSingle();
        targetOwnerId = data?.author_id || null;
      } else if (targetType === 'post') {
        const { data } = await supabaseAdmin.from('posts').select('author_id').eq('id', targetId).maybeSingle();
        targetOwnerId = data?.author_id || null;
      } else if (targetType === 'comment') {
        const { data } = await supabaseAdmin.from('comments').select('author_id').eq('id', targetId).maybeSingle();
        targetOwnerId = data?.author_id || null;
      } else if (targetType === 'broadcast') {
        const { data } = await supabaseAdmin.from('broadcasts').select('host_id').eq('id', targetId).maybeSingle();
        targetOwnerId = data?.host_id || null;
      }
    }

    const { data, error } = await supabaseAdmin
      .from('reports')
      .insert({
        reporter_id: user.id,
        target_type: targetType,
        target_id: targetId,
        target_owner_id: targetOwnerId,
        reason,
        details: details || null,
        status: 'pending'
      })
      .select('id, target_type, target_id, reason, status, created_at')
      .single();

    if (error) {
      const status = error.message.toLowerCase().includes('rate limit') ? 429 : 400;
      res.status(status).json({ error: error.message });
      return;
    }

    res.status(201).json({ report: data });
  });

  router.get('/reports/my', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;
    const { user, supabaseAdmin } = auth;

    const { data, error } = await supabaseAdmin
      .from('reports')
      .select('id, target_type, target_id, reason, details, status, resolution_note, created_at, reviewed_at')
      .eq('reporter_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.json({ reports: data || [] });
  });

  // -------------------------------------------------------------------------
  // 2. DMCA Takedown & Counter-Notice
  // -------------------------------------------------------------------------
  router.post('/dmca', dmcaLimiter, async (req: Request, res: Response) => {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Database service not configured.' });
      return;
    }

    const user = await resolveOptionalUser(req, supabaseAdmin);
    const body = req.body || {};

    const claimantName = String(body.claimantName || '').trim();
    const claimantCompany = String(body.claimantCompany || '').trim();
    const claimantEmail = String(body.claimantEmail || '').trim();
    const claimantAddress = String(body.claimantAddress || '').trim();
    const targetType = String(body.targetType || 'video').trim();
    const targetId = String(body.targetId || '').trim();
    const targetUrl = String(body.targetUrl || '').trim();
    const copyrightedWorkDescription = String(body.copyrightedWorkDescription || '').trim();
    const originalWorkUrl = String(body.originalWorkUrl || '').trim();
    const goodFaithBelief = Boolean(body.goodFaithBelief);
    const accuracyStatement = Boolean(body.accuracyStatement);
    const signature = String(body.signature || '').trim();

    if (!claimantName || !claimantEmail || !claimantAddress || !targetUrl || !copyrightedWorkDescription || !signature) {
      res.status(400).json({ error: 'All required DMCA notice fields and electronic signature must be completed.' });
      return;
    }
    if (!goodFaithBelief || !accuracyStatement) {
      res.status(400).json({ error: 'Both statutory good-faith and accuracy affirmations are required under 17 U.S.C. § 512(c)(3).' });
      return;
    }

    const normalizedType = ['video', 'short', 'post', 'broadcast', 'profile', 'other'].includes(targetType)
      ? targetType
      : 'other';

    const { data, error } = await supabaseAdmin
      .from('dmca_notices')
      .insert({
        claimant_user_id: user?.id || null,
        claimant_name: claimantName,
        claimant_company: claimantCompany || null,
        claimant_email: claimantEmail,
        claimant_address: claimantAddress,
        target_type: normalizedType,
        target_id: targetId || null,
        target_url: targetUrl,
        copyrighted_work_description: copyrightedWorkDescription,
        original_work_url: originalWorkUrl || null,
        good_faith_belief: true,
        accuracy_statement: true,
        signature,
        status: 'pending'
      })
      .select('id, status, created_at')
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(201).json({ notice: data });
  });

  router.post('/dmca/:id/counter', dmcaLimiter, async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;
    const { user, supabaseAdmin } = auth;

    const noticeId = req.params.id;
    if (!UUID_REGEX.test(noticeId)) {
      res.status(400).json({ error: 'Invalid DMCA notice ID.' });
      return;
    }

    const counterNoticeText = String(req.body?.counterNoticeText || '').trim();
    const counterClaimantName = String(req.body?.counterClaimantName || '').trim();
    if (!counterNoticeText || !counterClaimantName) {
      res.status(400).json({ error: 'Counter-notice statement and full legal signature name are required.' });
      return;
    }

    const { data: notice, error: fetchErr } = await supabaseAdmin
      .from('dmca_notices')
      .select('*')
      .eq('id', noticeId)
      .maybeSingle();

    if (fetchErr || !notice) {
      res.status(404).json({ error: 'DMCA notice not found.' });
      return;
    }

    // Verify caller owns the targeted content
    let ownsTarget = false;
    if (notice.target_id && UUID_REGEX.test(notice.target_id)) {
      if (notice.target_type === 'video' || notice.target_type === 'short') {
        const { data } = await supabaseAdmin.from('videos').select('author_id').eq('id', notice.target_id).maybeSingle();
        ownsTarget = data?.author_id === user.id;
      } else if (notice.target_type === 'post') {
        const { data } = await supabaseAdmin.from('posts').select('author_id').eq('id', notice.target_id).maybeSingle();
        ownsTarget = data?.author_id === user.id;
      } else if (notice.target_type === 'broadcast') {
        const { data } = await supabaseAdmin.from('broadcasts').select('host_id').eq('id', notice.target_id).maybeSingle();
        ownsTarget = data?.host_id === user.id;
      }
    }

    if (!ownsTarget) {
      res.status(403).json({ error: 'Only the uploader of the removed content may submit a DMCA counter-notice.' });
      return;
    }

    const { error } = await supabaseAdmin
      .from('dmca_notices')
      .update({
        status: 'counter_notice_received',
        counter_notice_text: counterNoticeText,
        counter_claimant_name: counterClaimantName,
        counter_submitted_at: new Date().toISOString()
      })
      .eq('id', noticeId);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ ok: true, status: 'counter_notice_received' });
  });

  // -------------------------------------------------------------------------
  // 3. Contact & Support Tickets
  // -------------------------------------------------------------------------
  router.post('/support', supportLimiter, async (req: Request, res: Response) => {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Database service not configured.' });
      return;
    }

    const user = await resolveOptionalUser(req, supabaseAdmin);
    const email = String(req.body?.email || user?.email || '').trim();
    const category = String(req.body?.category || 'general').trim();
    const subject = String(req.body?.subject || '').trim().slice(0, 180);
    const message = String(req.body?.message || '').trim().slice(0, 4000);

    if (!email || !subject || !message) {
      res.status(400).json({ error: 'Email, subject, and message are required.' });
      return;
    }

    const { data, error } = await supabaseAdmin
      .from('support_tickets')
      .insert({
        user_id: user?.id || null,
        email,
        category,
        subject,
        message,
        status: 'open'
      })
      .select('id, status, created_at')
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(201).json({ ticket: data });
  });

  // -------------------------------------------------------------------------
  // 4. Account Data Export, Deactivation, and Permanent Deletion
  // -------------------------------------------------------------------------
  router.get('/account/export', accountActionLimiter, async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;
    const { user, supabaseAdmin } = auth;
    const format = req.query.format === 'txt' ? 'txt' : 'json';

    const [
      profileRes,
      privateRes,
      videosRes,
      postsRes,
      broadcastsRes,
      commentsRes,
      bookmarksRes,
      repostsRes,
      followingRes,
      followersRes,
      blocksRes,
      notificationsRes,
      transactionsRes,
      subscriptionsRes,
      payoutsRes,
      messagesRes,
      reportsRes,
      ticketsRes
    ] = await Promise.all([
      supabaseAdmin.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabaseAdmin.from('user_private_details').select('*').eq('user_id', user.id).maybeSingle(),
      supabaseAdmin.from('videos').select('*').eq('author_id', user.id).order('created_at', { ascending: false }),
      supabaseAdmin.from('posts').select('*').eq('author_id', user.id).order('created_at', { ascending: false }),
      supabaseAdmin.from('broadcasts').select('*').eq('host_id', user.id).order('created_at', { ascending: false }),
      supabaseAdmin.from('comments').select('*').eq('author_id', user.id).order('created_at', { ascending: false }),
      supabaseAdmin.from('bookmarks').select('*').eq('user_id', user.id),
      supabaseAdmin.from('reposts').select('*').eq('user_id', user.id),
      supabaseAdmin.from('follows').select('creator_id, created_at').eq('follower_id', user.id),
      supabaseAdmin.from('follows').select('follower_id, created_at').eq('creator_id', user.id),
      supabaseAdmin.from('user_blocks').select('blocked_id, kind, created_at').eq('blocker_id', user.id),
      supabaseAdmin.from('notifications').select('*').eq('recipient_id', user.id).order('created_at', { ascending: false }).limit(200),
      supabaseAdmin.from('hype_transactions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabaseAdmin.from('subscriptions').select('*').eq('subscriber_id', user.id),
      supabaseAdmin.from('payouts').select('*').eq('creator_id', user.id),
      supabaseAdmin.from('messages').select('id, conversation_id, body, created_at').eq('sender_id', user.id).order('created_at', { ascending: false }).limit(500),
      supabaseAdmin.from('reports').select('id, target_type, target_id, reason, status, created_at').eq('reporter_id', user.id),
      supabaseAdmin.from('support_tickets').select('id, category, subject, status, created_at').eq('user_id', user.id)
    ]);

    const exportBundle = {
      exportedAt: new Date().toISOString(),
      platform: 'Rauth',
      account: {
        id: user.id,
        email: user.email,
        createdAt: user.created_at,
        lastSignInAt: user.last_sign_in_at
      },
      profile: profileRes.data || null,
      privateDetails: privateRes.data || null,
      content: {
        videos: videosRes.data || [],
        posts: postsRes.data || [],
        broadcasts: broadcastsRes.data || [],
        comments: commentsRes.data || []
      },
      social: {
        bookmarks: bookmarksRes.data || [],
        reposts: repostsRes.data || [],
        following: followingRes.data || [],
        followers: followersRes.data || [],
        blocksAndMutes: blocksRes.data || []
      },
      directMessagesSent: messagesRes.data || [],
      notifications: notificationsRes.data || [],
      monetization: {
        hypeTransactions: transactionsRes.data || [],
        subscriptions: subscriptionsRes.data || [],
        payouts: payoutsRes.data || []
      },
      safetyAndSupport: {
        submittedReports: reportsRes.data || [],
        supportTickets: ticketsRes.data || []
      }
    };

    const handleSlug = profileRes.data?.handle || user.id.slice(0, 8);
    if (format === 'txt') {
      const textBody = [
        `RAUTH ACCOUNT DATA EXPORT`,
        `Exported At: ${exportBundle.exportedAt}`,
        `User ID: ${user.id}`,
        `Email: ${user.email || 'N/A'}`,
        `Handle: @${profileRes.data?.handle || 'unknown'}`,
        `Display Name: ${profileRes.data?.display_name || 'N/A'}`,
        `Videos/Klips: ${(videosRes.data || []).length}`,
        `Posts: ${(postsRes.data || []).length}`,
        `Comments: ${(commentsRes.data || []).length}`,
        `Following: ${(followingRes.data || []).length}`,
        `Followers: ${(followersRes.data || []).length}`,
        `Hype Balance: ${profileRes.data?.hype_balance ?? 0}`,
        '',
        '--- FULL STRUCTURED DATA (JSON) ---',
        JSON.stringify(exportBundle, null, 2)
      ].join('\n');

      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="rauth-data-export-${handleSlug}.txt"`);
      res.send(textBody);
      return;
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="rauth-data-export-${handleSlug}.json"`);
    res.send(JSON.stringify(exportBundle, null, 2));
  });

  router.post('/account/deactivate', accountActionLimiter, async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;
    const { user, supabaseAdmin } = auth;

    await supabaseAdmin.from('broadcasts').update({ is_live: false }).eq('host_id', user.id).eq('is_live', true);
    const { error } = await supabaseAdmin
      .from('profiles')
      .update({
        account_status: 'deactivated',
        suspension_reason: 'Temporarily deactivated by account owner'
      })
      .eq('id', user.id);

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.json({ ok: true, status: 'deactivated' });
  });

  router.post('/account/delete', accountActionLimiter, async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;
    const { user, supabaseAdmin } = auth;

    if (req.body?.confirmation !== 'DELETE') {
      res.status(400).json({ error: 'Type DELETE to confirm permanent account deletion.' });
      return;
    }

    // Stop live streams & remove subscriptions referencing tiers cleanly before auth delete
    await supabaseAdmin.from('broadcasts').update({ is_live: false }).eq('host_id', user.id);
    await supabaseAdmin.from('subscriptions').delete().or(`subscriber_id.eq.${user.id},creator_id.eq.${user.id}`);

    const { error: deleteAuthErr } = await supabaseAdmin.auth.admin.deleteUser(user.id);
    if (deleteAuthErr) {
      res.status(500).json({ error: `Failed to delete account: ${deleteAuthErr.message}` });
      return;
    }

    res.json({ ok: true, deleted: true });
  });

  // -------------------------------------------------------------------------
  // 5. Admin & Moderation Console APIs
  // -------------------------------------------------------------------------
  router.get('/admin/me', async (req: Request, res: Response) => {
    const auth = await requireAuthUser(req, res);
    if (!auth) return;
    const { user, supabaseAdmin } = auth;

    const { data: roleRow } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();

    res.json({
      isAdmin: Boolean(roleRow && ADMIN_ROLES.has(roleRow.role)),
      role: roleRow?.role || null
    });
  });

  router.get('/admin/overview', async (req: Request, res: Response) => {
    const admin = await requireAdminUser(req, res);
    if (!admin) return;
    const { supabaseAdmin } = admin;

    const [
      reportsRes,
      dmcaRes,
      usersRes,
      rolesRes,
      videosRes,
      postsRes,
      commentsRes,
      broadcastsRes,
      auditRes,
      ticketsRes
    ] = await Promise.all([
      supabaseAdmin
        .from('reports')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100),
      supabaseAdmin
        .from('dmca_notices')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50),
      supabaseAdmin
        .from('profiles')
        .select('id, handle, display_name, avatar_url, verified, account_status, suspended_until, suspension_reason, created_at')
        .order('created_at', { ascending: false })
        .limit(100),
      supabaseAdmin.from('user_roles').select('user_id, role'),
      supabaseAdmin
        .from('videos')
        .select('id, author_id, title, category, is_short, is_mature, is_removed, removed_reason, created_at, author:profiles!videos_author_id_fkey(handle, display_name)')
        .order('created_at', { ascending: false })
        .limit(50),
      supabaseAdmin
        .from('posts')
        .select('id, author_id, caption, category, is_mature, is_removed, removed_reason, created_at, author:profiles!posts_author_id_fkey(handle, display_name)')
        .order('created_at', { ascending: false })
        .limit(50),
      supabaseAdmin
        .from('comments')
        .select('id, author_id, body, is_removed, removed_reason, created_at, author:profiles!comments_author_id_fkey(handle, display_name)')
        .order('created_at', { ascending: false })
        .limit(50),
      supabaseAdmin
        .from('broadcasts')
        .select('id, host_id, title, category, is_live, is_mature, is_removed, removed_reason, created_at, host:profiles!broadcasts_host_id_fkey(handle, display_name)')
        .order('created_at', { ascending: false })
        .limit(30),
      supabaseAdmin
        .from('admin_audit_logs')
        .select('*, admin:profiles!admin_audit_logs_admin_id_fkey(handle, display_name)')
        .order('created_at', { ascending: false })
        .limit(100),
      supabaseAdmin
        .from('support_tickets')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50)
    ]);

    const users = usersRes.data || [];
    const roleMap = new Map((rolesRes.data || []).map((r: any) => [r.user_id, r.role]));
    const userMap = new Map(users.map((u: any) => [u.id, u]));

    const reports = (reportsRes.data || []).map((r: any) => ({
      ...r,
      reporter: r.reporter_id ? userMap.get(r.reporter_id) || null : null,
      targetOwner: r.target_owner_id ? userMap.get(r.target_owner_id) || null : null
    }));

    const enrichedUsers = users.map((u: any) => ({
      ...u,
      role: roleMap.get(u.id) || 'user'
    }));

    const unifiedContent = [
      ...(videosRes.data || []).map((v: any) => ({
        id: v.id,
        type: v.is_short ? 'short' : 'video',
        title: v.title,
        authorId: v.author_id,
        authorHandle: v.author?.handle || 'unknown',
        authorName: v.author?.display_name || 'Creator',
        isMature: Boolean(v.is_mature),
        isRemoved: Boolean(v.is_removed),
        removedReason: v.removed_reason,
        createdAt: v.created_at
      })),
      ...(postsRes.data || []).map((p: any) => ({
        id: p.id,
        type: 'post',
        title: p.caption || '(Photo post)',
        authorId: p.author_id,
        authorHandle: p.author?.handle || 'unknown',
        authorName: p.author?.display_name || 'Creator',
        isMature: Boolean(p.is_mature),
        isRemoved: Boolean(p.is_removed),
        removedReason: p.removed_reason,
        createdAt: p.created_at
      })),
      ...(broadcastsRes.data || []).map((b: any) => ({
        id: b.id,
        type: 'broadcast',
        title: b.title,
        authorId: b.host_id,
        authorHandle: b.host?.handle || 'unknown',
        authorName: b.host?.display_name || 'Host',
        isMature: Boolean(b.is_mature),
        isRemoved: Boolean(b.is_removed),
        removedReason: b.removed_reason,
        createdAt: b.created_at
      })),
      ...(commentsRes.data || []).map((c: any) => ({
        id: c.id,
        type: 'comment',
        title: c.body,
        authorId: c.author_id,
        authorHandle: c.author?.handle || 'unknown',
        authorName: c.author?.display_name || 'Commenter',
        isMature: false,
        isRemoved: Boolean(c.is_removed),
        removedReason: c.removed_reason,
        createdAt: c.created_at
      }))
    ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    res.json({
      stats: {
        pendingReports: reports.filter((r: any) => r.status === 'pending' || r.status === 'reviewing').length,
        pendingDmca: (dmcaRes.data || []).filter((d: any) => d.status === 'pending' || d.status === 'counter_notice_received').length,
        suspendedOrBannedUsers: enrichedUsers.filter((u: any) => u.account_status === 'suspended' || u.account_status === 'banned').length,
        removedContentCount: unifiedContent.filter((c) => c.isRemoved).length,
        openTickets: (ticketsRes.data || []).filter((t: any) => t.status === 'open').length
      },
      reports,
      dmcaNotices: dmcaRes.data || [],
      users: enrichedUsers,
      content: unifiedContent,
      auditLogs: auditRes.data || [],
      supportTickets: ticketsRes.data || []
    });
  });

  router.post('/admin/reports/:id/resolve', async (req: Request, res: Response) => {
    const admin = await requireAdminUser(req, res);
    if (!admin) return;
    const { user, supabaseAdmin } = admin;

    const reportId = req.params.id;
    if (!UUID_REGEX.test(reportId)) {
      res.status(400).json({ error: 'Invalid report ID.' });
      return;
    }

    const action = String(req.body?.action || '').trim();
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 800) : '';

    const { data: report, error: fetchErr } = await supabaseAdmin
      .from('reports')
      .select('*')
      .eq('id', reportId)
      .maybeSingle();

    if (fetchErr || !report) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }

    let nextStatus = 'dismissed';
    if (action === 'remove_content') {
      const modRes = await setContentRemovedState(
        supabaseAdmin,
        report.target_type,
        report.target_id,
        true,
        note || `Removed following ${report.reason} report`,
        user.id
      );
      if (!modRes.ok) {
        res.status(400).json({ error: modRes.error });
        return;
      }
      nextStatus = 'resolved_removed';
    } else if (action === 'warn') {
      nextStatus = 'resolved_warned';
    } else if (action === 'suspend_owner_7d' && report.target_owner_id) {
      await supabaseAdmin
        .from('profiles')
        .update({
          account_status: 'suspended',
          suspended_until: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          suspension_reason: note || `7-day suspension following ${report.reason} report`
        })
        .eq('id', report.target_owner_id);
      nextStatus = 'resolved_removed';
    } else if (action === 'ban_owner' && report.target_owner_id) {
      await supabaseAdmin
        .from('profiles')
        .update({
          account_status: 'banned',
          suspended_until: null,
          suspension_reason: note || `Permanent ban following ${report.reason} report`
        })
        .eq('id', report.target_owner_id);
      await supabaseAdmin.from('broadcasts').update({ is_live: false }).eq('host_id', report.target_owner_id);
      nextStatus = 'resolved_removed';
    } else if (action === 'dismiss') {
      nextStatus = 'dismissed';
    } else {
      res.status(400).json({ error: 'Unsupported report resolution action.' });
      return;
    }

    const { error: updateErr } = await supabaseAdmin
      .from('reports')
      .update({
        status: nextStatus,
        resolution_note: note || null,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', reportId);

    if (updateErr) {
      res.status(500).json({ error: updateErr.message });
      return;
    }

    await logAdminAudit(supabaseAdmin, user.id, `report_${action}`, report.target_type, report.target_id, {
      reportId,
      reason: report.reason,
      note
    });

    res.json({ ok: true, status: nextStatus });
  });

  router.post('/admin/content/moderation', async (req: Request, res: Response) => {
    const admin = await requireAdminUser(req, res);
    if (!admin) return;
    const { user, supabaseAdmin } = admin;

    const targetType = String(req.body?.targetType || '').trim();
    const targetId = String(req.body?.targetId || '').trim();
    const action = String(req.body?.action || '').trim();
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 500) : '';

    if (action !== 'remove' && action !== 'restore') {
      res.status(400).json({ error: 'Action must be remove or restore.' });
      return;
    }

    const modRes = await setContentRemovedState(
      supabaseAdmin,
      targetType,
      targetId,
      action === 'remove',
      reason || null,
      user.id
    );

    if (!modRes.ok) {
      res.status(400).json({ error: modRes.error });
      return;
    }

    await logAdminAudit(supabaseAdmin, user.id, `content_${action}`, targetType, targetId, { reason });
    res.json({ ok: true, removed: action === 'remove' });
  });

  router.post('/admin/users/:id/sanction', async (req: Request, res: Response) => {
    const admin = await requireAdminUser(req, res);
    if (!admin) return;
    const { user, role, supabaseAdmin } = admin;

    const targetUserId = req.params.id;
    if (!UUID_REGEX.test(targetUserId)) {
      res.status(400).json({ error: 'Invalid user ID.' });
      return;
    }

    if (targetUserId === user.id) {
      res.status(400).json({ error: 'Administrators cannot sanction their own account.' });
      return;
    }

    const { data: targetRole } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', targetUserId)
      .maybeSingle();

    if (targetRole?.role === 'super_admin' && role !== 'super_admin') {
      res.status(403).json({ error: 'Only a super admin can modify another super admin.' });
      return;
    }

    const action = String(req.body?.action || '').trim();
    const days = Math.max(1, Math.min(365, Number(req.body?.days || 7)));
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 500) : '';

    let updatePayload: Record<string, any>;
    if (action === 'suspend') {
      updatePayload = {
        account_status: 'suspended',
        suspended_until: new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString(),
        suspension_reason: reason || `Suspended for ${days} days by moderation`
      };
      await supabaseAdmin.from('broadcasts').update({ is_live: false }).eq('host_id', targetUserId);
    } else if (action === 'ban') {
      updatePayload = {
        account_status: 'banned',
        suspended_until: null,
        suspension_reason: reason || 'Permanently banned for Community Guidelines violations'
      };
      await supabaseAdmin.from('broadcasts').update({ is_live: false }).eq('host_id', targetUserId);
    } else if (action === 'reinstate') {
      updatePayload = {
        account_status: 'active',
        suspended_until: null,
        suspension_reason: null
      };
    } else {
      res.status(400).json({ error: 'Action must be suspend, ban, or reinstate.' });
      return;
    }

    const { error } = await supabaseAdmin.from('profiles').update(updatePayload).eq('id', targetUserId);
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    await logAdminAudit(supabaseAdmin, user.id, `user_${action}`, 'profile', targetUserId, {
      days: action === 'suspend' ? days : undefined,
      reason
    });

    res.json({ ok: true, accountStatus: updatePayload.account_status });
  });

  router.post('/admin/dmca/:id/resolve', async (req: Request, res: Response) => {
    const admin = await requireAdminUser(req, res);
    if (!admin) return;
    const { user, supabaseAdmin } = admin;

    const noticeId = req.params.id;
    if (!UUID_REGEX.test(noticeId)) {
      res.status(400).json({ error: 'Invalid DMCA notice ID.' });
      return;
    }

    const action = String(req.body?.action || '').trim();
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 600) : '';

    const { data: notice, error: fetchErr } = await supabaseAdmin
      .from('dmca_notices')
      .select('*')
      .eq('id', noticeId)
      .maybeSingle();

    if (fetchErr || !notice) {
      res.status(404).json({ error: 'DMCA notice not found.' });
      return;
    }

    let nextStatus = notice.status;
    if (action === 'execute_takedown') {
      if (notice.target_id && UUID_REGEX.test(notice.target_id) && notice.target_type !== 'other') {
        await setContentRemovedState(
          supabaseAdmin,
          notice.target_type,
          notice.target_id,
          true,
          `Removed pursuant to DMCA copyright notice #${notice.id.slice(0, 8)}`,
          user.id
        );
      }
      nextStatus = 'takedown_executed';
    } else if (action === 'restore') {
      if (notice.target_id && UUID_REGEX.test(notice.target_id) && notice.target_type !== 'other') {
        await setContentRemovedState(supabaseAdmin, notice.target_type, notice.target_id, false, null, user.id);
      }
      nextStatus = 'restored';
    } else if (action === 'reject') {
      nextStatus = 'rejected';
    } else {
      res.status(400).json({ error: 'Action must be execute_takedown, restore, or reject.' });
      return;
    }

    const { error } = await supabaseAdmin
      .from('dmca_notices')
      .update({
        status: nextStatus,
        reviewed_by: user.id,
        resolution_note: note || null
      })
      .eq('id', noticeId);

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    await logAdminAudit(supabaseAdmin, user.id, `dmca_${action}`, notice.target_type, notice.target_id || noticeId, {
      dmcaNoticeId: noticeId,
      note
    });

    res.json({ ok: true, status: nextStatus });
  });

  return router;
}

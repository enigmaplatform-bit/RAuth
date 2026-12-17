import { Request, Response } from 'express';
import { createClient, SupabaseClient, User } from '@supabase/supabase-js';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let supabaseAdminInstance: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey) return null;

  if (!supabaseAdminInstance) {
    supabaseAdminInstance = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
  }
  return supabaseAdminInstance;
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const headerToken = match?.[1]?.trim();
  if (headerToken) return headerToken;

  // Allow token in body ONLY for keepalive unload calls where headers may not be present
  const bodyToken = typeof req.body?.accessToken === 'string' ? req.body.accessToken.trim() : '';
  return bodyToken || null;
}

export async function requireAuthUser(
  req: Request,
  res: Response
): Promise<{ user: User; supabaseAdmin: SupabaseClient } | null> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({
      error: 'Server Supabase admin client is not configured. Set SUPABASE_SERVICE_ROLE_KEY and VITE_SUPABASE_URL.'
    });
    return null;
  }

  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
    return null;
  }

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) {
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
    return null;
  }

  return { user: data.user, supabaseAdmin };
}

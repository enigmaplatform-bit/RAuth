import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Validates and formats a Supabase URL, ensuring it is a valid HTTP or HTTPS URL.
 * Falls back to a safe placeholder URL if the provided URL is missing or invalid,
 * preventing createClient from throwing uncaught errors on startup.
 */
function getValidSupabaseUrl(): string {
  const envUrl =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) ||
    (typeof process !== 'undefined' ? process.env?.VITE_SUPABASE_URL : '') ||
    '';

  const trimmed = typeof envUrl === 'string' ? envUrl.trim() : '';

  if (trimmed) {
    let candidate = trimmed;
    if (!candidate.startsWith('http://') && !candidate.startsWith('https://')) {
      candidate = `https://${candidate}`;
    }

    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return candidate;
      }
    } catch {
      // Invalid URL format
    }
  }

  return 'https://xyzcompany.supabase.co';
}

function getValidSupabaseAnonKey(): string {
  const envKey =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) ||
    (typeof process !== 'undefined' ? process.env?.VITE_SUPABASE_ANON_KEY : '') ||
    '';

  const trimmed = typeof envKey === 'string' ? envKey.trim() : '';
  return trimmed || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy_anon_key';
}

const supabaseUrl = getValidSupabaseUrl();
const supabaseAnonKey = getValidSupabaseAnonKey();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    !supabaseUrl.includes('xyzcompany.supabase.co') &&
    !supabaseUrl.includes('your-project.supabase.co') &&
    !supabaseUrl.includes('placeholder') &&
    supabaseAnonKey &&
    supabaseAnonKey !== 'your-anon-key' &&
    !supabaseAnonKey.includes('dummy_anon_key')
);

export const isDemoModeEnabled =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_DEMO_MODE === 'true';

let client: SupabaseClient;
try {
  client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
} catch (err) {
  console.warn('Failed to initialize Supabase client with environment variables, using fallback dummy client:', err);
  client = createClient('https://xyzcompany.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy_anon_key');
}

export const supabase = client;

export interface DbProfile {
  id: string;
  handle: string;
  display_name: string;
  avatar_url?: string | null;
  banner_url?: string | null;
  verified?: boolean;
  bio?: string | null;
  hype_balance?: number;
  payable_balance_cents?: number;
  is_monetization_eligible?: boolean;
  stripe_connect_account_id?: string | null;
  total_hype_earned?: number;
  account_status?: 'active' | 'suspended' | 'banned' | 'deactivated' | 'deleted';
  suspended_until?: string | null;
  suspension_reason?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface DbFollow {
  follower_id: string;
  creator_id: string;
  created_at?: string;
}

export interface DbVideo {
  id: string;
  author_id: string;
  title: string;
  description?: string;
  category?: string;
  thumbnail_url?: string;
  video_url?: string;
  duration?: string;
  views?: number;
  likes?: number;
  is_short: boolean;
  is_mature?: boolean;
  is_removed?: boolean;
  created_at?: string;
}

export interface DbBroadcast {
  id: string;
  host_id: string;
  title: string;
  category?: string;
  preview_image?: string;
  video_url?: string | null;
  tags?: string[] | null;
  viewer_count?: number | string;
  is_live: boolean;
  is_mature?: boolean;
  is_removed?: boolean;
  stream_call_id?: string | null;
  stream_call_type?: string | null;
  stream_chat_cid?: string | null;
  slow_mode_seconds?: number;
  banned_words?: string[];
  started_at?: string | null;
  ended_at?: string | null;
  created_at?: string;
}

export interface DbPost {
  id: string;
  author_id: string;
  caption?: string;
  image_url: string;
  category?: string;
  video_url?: string | null;
  post_type?: 'photo' | 'carousel' | 'video';
  likes?: number;
  is_mature?: boolean;
  is_removed?: boolean;
  created_at?: string;
}

export interface DbBattle {
  id: string;
  creator_left_id: string;
  creator_right_id: string;
  title: string;
  category?: string;
  round?: number;
  max_rounds?: number;
  status?: string;
  score_left?: number;
  score_right?: number;
  stream_call_id?: string | null;
  stream_call_type?: string | null;
  round_duration_seconds?: number;
  round_started_at?: string | null;
  round_ends_at?: string | null;
  winner_side?: 'left' | 'right' | 'draw' | null;
  viewer_count?: number;
  created_at?: string;
  // Join references
  creator_left?: DbProfile;
  creator_right?: DbProfile;
}

export interface DbArticle {
  id: string;
  author_id?: string | null;
  slug: string;
  title: string;
  deck: string;
  category: string;
  source_type: string;
  publication: string;
  author_name: string;
  author_role: string;
  published_date: string;
  read_time: string;
  cover_image?: string | null;
  figure_caption?: string | null;
  pull_quote: string;
  key_takeaways: string[];
  paragraphs: string[];
  footnotes?: string[];
  featured_tier?: 'lead' | 'secondary' | 'archive';
  created_at?: string;
}


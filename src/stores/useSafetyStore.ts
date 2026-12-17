import { create } from 'zustand';
import { supabase, isSupabaseConfigured, isDemoModeEnabled } from '../lib/supabase';
import type { ReportReason, ReportTargetType } from '../types';

export interface BlockMuteRelation {
  targetUserId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  kind: 'block' | 'mute';
  createdAt: string;
}

export interface CookiePreferences {
  essential: true;
  analytics: boolean;
  personalization: boolean;
  consentedAt: string | null;
}

export interface ReportModalTarget {
  targetType: ReportTargetType;
  targetId: string;
  targetOwnerId?: string;
  targetTitle?: string;
  targetAuthorName?: string;
}

const COOKIE_STORAGE_KEY = 'rauth_cookie_consent_v1';
const MATURE_PREF_KEY = 'rauth_hide_mature_pref';
const DEMO_RELATIONS_KEY = 'rauth_demo_safety_relations';

function loadCookiePrefs(): CookiePreferences {
  try {
    const raw = localStorage.getItem(COOKIE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        essential: true,
        analytics: Boolean(parsed.analytics),
        personalization: Boolean(parsed.personalization),
        consentedAt: parsed.consentedAt || null
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    essential: true,
    analytics: false,
    personalization: false,
    consentedAt: null
  };
}

function loadMaturePref(): boolean {
  try {
    const raw = localStorage.getItem(MATURE_PREF_KEY);
    if (raw === 'false') return false;
  } catch {
    // ignore
  }
  return true; // Safe default: hide mature content unless adult opts out
}

interface SafetyState {
  // Block & Mute
  relations: BlockMuteRelation[];
  blockedByOwnerIds: string[];
  isLoadingRelations: boolean;

  // Mature Content Filter
  hideMatureContent: boolean;
  isMinorLocked: boolean;

  // Global Report Modal
  reportModalTarget: ReportModalTarget | null;
  openReportModal: (target: ReportModalTarget) => void;
  closeReportModal: () => void;

  // Cookie Consent
  cookiePrefs: CookiePreferences;
  cookieSettingsOpen: boolean;
  openCookieSettings: () => void;
  closeCookieSettings: () => void;
  acceptAllCookies: () => void;
  acceptEssentialCookiesOnly: () => void;
  saveCookiePreferences: (prefs: { analytics: boolean; personalization: boolean }) => void;

  // Actions
  syncFromAuth: (userId: string | null, isMinor: boolean, serverHideMature?: boolean) => Promise<void>;
  resetSafetyState: () => void;
  setHideMatureContent: (hide: boolean, userId?: string | null) => Promise<void>;
  blockUser: (target: {
    id: string;
    handle?: string;
    displayName?: string;
    avatarUrl?: string;
  }) => Promise<void>;
  unblockOrUnmuteUser: (targetUserId: string) => Promise<void>;
  muteUser: (target: {
    id: string;
    handle?: string;
    displayName?: string;
    avatarUrl?: string;
  }) => Promise<void>;
  isUserBlocked: (userId?: string | null) => boolean;
  isUserMuted: (userId?: string | null) => boolean;
  isUserHidden: (userId?: string | null) => boolean;
  isBlockedByUser: (ownerId?: string | null) => boolean;
  submitReport: (payload: {
    targetType: ReportTargetType;
    targetId: string;
    targetOwnerId?: string;
    reason: ReportReason;
    details: string;
  }) => Promise<{ id: string; status: string }>;
}

export const useSafetyStore = create<SafetyState>((set, get) => ({
  relations: [],
  blockedByOwnerIds: [],
  isLoadingRelations: false,
  hideMatureContent: loadMaturePref(),
  isMinorLocked: false,

  reportModalTarget: null,
  openReportModal: (target) => set({ reportModalTarget: target }),
  closeReportModal: () => set({ reportModalTarget: null }),

  cookiePrefs: loadCookiePrefs(),
  cookieSettingsOpen: false,
  openCookieSettings: () => set({ cookieSettingsOpen: true }),
  closeCookieSettings: () => set({ cookieSettingsOpen: false }),

  acceptAllCookies: () => {
    const next: CookiePreferences = {
      essential: true,
      analytics: true,
      personalization: true,
      consentedAt: new Date().toISOString()
    };
    try {
      localStorage.setItem(COOKIE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    set({ cookiePrefs: next, cookieSettingsOpen: false });
  },

  acceptEssentialCookiesOnly: () => {
    const next: CookiePreferences = {
      essential: true,
      analytics: false,
      personalization: false,
      consentedAt: new Date().toISOString()
    };
    try {
      localStorage.setItem(COOKIE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    set({ cookiePrefs: next, cookieSettingsOpen: false });
  },

  saveCookiePreferences: ({ analytics, personalization }) => {
    const next: CookiePreferences = {
      essential: true,
      analytics: Boolean(analytics),
      personalization: Boolean(personalization),
      consentedAt: new Date().toISOString()
    };
    try {
      localStorage.setItem(COOKIE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    set({ cookiePrefs: next, cookieSettingsOpen: false });
  },

  syncFromAuth: async (userId, isMinor, serverHideMature) => {
    const effectiveHide = isMinor ? true : typeof serverHideMature === 'boolean' ? serverHideMature : loadMaturePref();
    set({
      isMinorLocked: isMinor,
      hideMatureContent: effectiveHide
    });

    if (!userId) {
      set({ relations: [], blockedByOwnerIds: [] });
      return;
    }

    if (isDemoModeEnabled && !isSupabaseConfigured) {
      try {
        const raw = localStorage.getItem(DEMO_RELATIONS_KEY);
        const list = raw ? (JSON.parse(raw) as BlockMuteRelation[]) : [];
        set({ relations: list, blockedByOwnerIds: [] });
      } catch {
        set({ relations: [] });
      }
      return;
    }

    if (!isSupabaseConfigured) return;

    set({ isLoadingRelations: true });
    try {
      const { data: rows, error } = await supabase
        .from('user_blocks')
        .select('blocker_id, blocked_id, kind, created_at')
        .or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`);

      if (error || !rows) return;

      const outgoing = rows.filter((r) => r.blocker_id === userId);
      const incomingHardBlocks = rows
        .filter((r) => r.blocked_id === userId && r.kind === 'block')
        .map((r) => r.blocker_id);

      let profileMap = new Map<string, { handle: string; display_name: string; avatar_url?: string | null }>();
      if (outgoing.length > 0) {
        const targetIds = outgoing.map((r) => r.blocked_id);
        const { data: profs } = await supabase
          .from('profiles')
          .select('id, handle, display_name, avatar_url')
          .in('id', targetIds);
        (profs || []).forEach((p: any) => {
          profileMap.set(p.id, p);
        });
      }

      const relations: BlockMuteRelation[] = outgoing.map((r) => {
        const p = profileMap.get(r.blocked_id);
        const handle = p?.handle || 'user';
        return {
          targetUserId: r.blocked_id,
          handle: handle.startsWith('@') ? handle : `@${handle}`,
          displayName: p?.display_name || handle,
          avatarUrl:
            p?.avatar_url ||
            `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(handle)}`,
          kind: r.kind as 'block' | 'mute',
          createdAt: r.created_at
        };
      });

      set({
        relations,
        blockedByOwnerIds: incomingHardBlocks
      });
    } finally {
      set({ isLoadingRelations: false });
    }
  },

  resetSafetyState: () => {
    set({
      relations: [],
      blockedByOwnerIds: [],
      isMinorLocked: false,
      hideMatureContent: true,
      reportModalTarget: null
    });
  },

  setHideMatureContent: async (hide, userId) => {
    const next = get().isMinorLocked ? true : Boolean(hide);
    set({ hideMatureContent: next });
    try {
      localStorage.setItem(MATURE_PREF_KEY, String(next));
    } catch {
      // ignore
    }

    if (isSupabaseConfigured && userId) {
      await supabase
        .from('user_private_details')
        .upsert(
          {
            user_id: userId,
            hide_mature_content: next
          },
          { onConflict: 'user_id' }
        );
    }
  },

  blockUser: async (target) => {
    const { data: authData } = isSupabaseConfigured ? await supabase.auth.getUser() : { data: { user: null } };
    const meId = authData?.user?.id;
    const cleanHandle = (target.handle || target.displayName || 'user').replace(/^@+/, '');

    const nextRelation: BlockMuteRelation = {
      targetUserId: target.id,
      handle: `@${cleanHandle}`,
      displayName: target.displayName || cleanHandle,
      avatarUrl:
        target.avatarUrl ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(cleanHandle)}`,
      kind: 'block',
      createdAt: new Date().toISOString()
    };

    const nextList = [
      nextRelation,
      ...get().relations.filter((r) => r.targetUserId !== target.id)
    ];
    set({ relations: nextList });

    if (isDemoModeEnabled && !isSupabaseConfigured) {
      try {
        localStorage.setItem(DEMO_RELATIONS_KEY, JSON.stringify(nextList));
      } catch {
        // ignore
      }
      return;
    }

    if (isSupabaseConfigured && meId) {
      const { error } = await supabase.from('user_blocks').upsert(
        {
          blocker_id: meId,
          blocked_id: target.id,
          kind: 'block'
        },
        { onConflict: 'blocker_id,blocked_id' }
      );
      if (error) {
        throw new Error(error.message);
      }
    }
  },

  muteUser: async (target) => {
    const { data: authData } = isSupabaseConfigured ? await supabase.auth.getUser() : { data: { user: null } };
    const meId = authData?.user?.id;
    const cleanHandle = (target.handle || target.displayName || 'user').replace(/^@+/, '');

    const nextRelation: BlockMuteRelation = {
      targetUserId: target.id,
      handle: `@${cleanHandle}`,
      displayName: target.displayName || cleanHandle,
      avatarUrl:
        target.avatarUrl ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(cleanHandle)}`,
      kind: 'mute',
      createdAt: new Date().toISOString()
    };

    const nextList = [
      nextRelation,
      ...get().relations.filter((r) => r.targetUserId !== target.id)
    ];
    set({ relations: nextList });

    if (isDemoModeEnabled && !isSupabaseConfigured) {
      try {
        localStorage.setItem(DEMO_RELATIONS_KEY, JSON.stringify(nextList));
      } catch {
        // ignore
      }
      return;
    }

    if (isSupabaseConfigured && meId) {
      const { error } = await supabase.from('user_blocks').upsert(
        {
          blocker_id: meId,
          blocked_id: target.id,
          kind: 'mute'
        },
        { onConflict: 'blocker_id,blocked_id' }
      );
      if (error) {
        throw new Error(error.message);
      }
    }
  },

  unblockOrUnmuteUser: async (targetUserId) => {
    const { data: authData } = isSupabaseConfigured ? await supabase.auth.getUser() : { data: { user: null } };
    const meId = authData?.user?.id;

    const nextList = get().relations.filter((r) => r.targetUserId !== targetUserId);
    set({ relations: nextList });

    if (isDemoModeEnabled && !isSupabaseConfigured) {
      try {
        localStorage.setItem(DEMO_RELATIONS_KEY, JSON.stringify(nextList));
      } catch {
        // ignore
      }
      return;
    }

    if (isSupabaseConfigured && meId) {
      const { error } = await supabase
        .from('user_blocks')
        .delete()
        .eq('blocker_id', meId)
        .eq('blocked_id', targetUserId);
      if (error) {
        throw new Error(error.message);
      }
    }
  },

  isUserBlocked: (userId) => {
    if (!userId) return false;
    return (
      get().relations.some((r) => r.targetUserId === userId && r.kind === 'block') ||
      get().blockedByOwnerIds.includes(userId)
    );
  },

  isUserMuted: (userId) => {
    if (!userId) return false;
    return get().relations.some((r) => r.targetUserId === userId && r.kind === 'mute');
  },

  isUserHidden: (userId) => {
    if (!userId) return false;
    return (
      get().relations.some((r) => r.targetUserId === userId) ||
      get().blockedByOwnerIds.includes(userId)
    );
  },

  isBlockedByUser: (ownerId) => {
    if (!ownerId) return false;
    return get().blockedByOwnerIds.includes(ownerId);
  },

  submitReport: async (payload) => {
    if (isDemoModeEnabled && !isSupabaseConfigured) {
      const item = {
        id: `rep_${Date.now()}`,
        status: 'pending'
      };
      try {
        const prev = JSON.parse(localStorage.getItem('rauth_report_history') || '[]');
        localStorage.setItem(
          'rauth_report_history',
          JSON.stringify([
            {
              id: item.id,
              targetType: payload.targetType,
              targetId: payload.targetId,
              reason: payload.reason,
              details: payload.details,
              status: 'Under review',
              createdAt: new Date().toISOString()
            },
            ...prev
          ])
        );
      } catch {
        // ignore
      }
      return item;
    }

    const { data: sessionRes } = await supabase.auth.getSession();
    const token = sessionRes.session?.access_token;
    if (!token) {
      throw new Error('Please sign in to submit a report.');
    }

    const resp = await fetch('/api/reports', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    const json = await resp.json();
    if (!resp.ok) {
      throw new Error(json?.error || 'Failed to submit report.');
    }

    return {
      id: json.report.id,
      status: json.report.status
    };
  }
}));

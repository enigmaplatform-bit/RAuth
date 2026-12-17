import { create } from 'zustand';
import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured, isDemoModeEnabled, DbProfile } from '../lib/supabase';
import { useSocialStore } from './useSocialStore';
import { useSafetyStore } from './useSafetyStore';
import { monetizationStore } from '../data/monetizationStore';

export { isDemoModeEnabled };

export const HANDLE_REGEX = /^[a-z0-9_]{3,20}$/;
export const POST_AUTH_REDIRECT_KEY = 'rauth_post_auth_redirect';
const LEGACY_AUTH_STORAGE_KEY = 'rauth_auth_user';

export interface AuthUser {
  id: string;
  email?: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  bannerUrl?: string;
  bio?: string;
  verified: boolean;
  isAdmin?: boolean;
  adminRole?: string | null;
  accountStatus?: 'active' | 'suspended' | 'banned' | 'deactivated' | 'deleted';
  suspendedUntil?: string | null;
  suspensionReason?: string | null;
  isMinor?: boolean;
  needsAgeGate?: boolean;
}

export interface RegisterResult {
  requiresEmailConfirmation: boolean;
  email: string;
}

export interface HandleCheckResult {
  valid: boolean;
  available: boolean;
  error?: string;
}

export interface PasswordValidationResult {
  valid: boolean;
  minLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
  error?: string;
}

export function validateHandle(rawHandle: string): { valid: boolean; normalized: string; error?: string } {
  const normalized = rawHandle.trim().toLowerCase().replace(/^@+/, '');
  if (!normalized) {
    return { valid: false, normalized, error: 'Handle is required.' };
  }
  if (normalized.length < 3 || normalized.length > 20) {
    return {
      valid: false,
      normalized,
      error: 'Handle must be between 3 and 20 characters.'
    };
  }
  if (!HANDLE_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Handle can only contain lowercase letters, numbers, and underscores.'
    };
  }
  return { valid: true, normalized };
}

export function validatePassword(password: string): PasswordValidationResult {
  const minLength = password.length >= 8;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const valid = minLength && hasLetter && hasNumber;

  let error: string | undefined;
  if (!minLength) {
    error = 'Password must be at least 8 characters long.';
  } else if (!hasLetter || !hasNumber) {
    error = 'Password must include at least one letter and one number.';
  }

  return { valid, minLength, hasLetter, hasNumber, error };
}

export function validateDateOfBirth(rawDob: string): {
  valid: boolean;
  age: number;
  isMinor: boolean;
  normalized?: string;
  error?: string;
} {
  const clean = rawDob.trim();
  if (!clean) {
    return { valid: false, age: 0, isMinor: true, error: 'Date of birth is required.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return { valid: false, age: 0, isMinor: true, error: 'Enter a valid date of birth.' };
  }
  const [y, m, d] = clean.split('-').map(Number);
  const dob = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dob.getTime()) || dob.getUTCFullYear() !== y || dob.getUTCMonth() !== m - 1 || dob.getUTCDate() !== d) {
    return { valid: false, age: 0, isMinor: true, error: 'Please enter a valid calendar date.' };
  }

  const now = new Date();
  let age = now.getUTCFullYear() - y;
  const monthDiff = now.getUTCMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < d)) {
    age -= 1;
  }

  if (y < 1900 || dob.getTime() > now.getTime()) {
    return { valid: false, age: 0, isMinor: true, error: 'Please enter a realistic date of birth.' };
  }
  if (age < 13) {
    return {
      valid: false,
      age,
      isMinor: true,
      error: 'You must be at least 13 years old to create a Rauth account.'
    };
  }

  return {
    valid: true,
    age,
    isMinor: age < 18,
    normalized: clean
  };
}

export function sanitizeRedirectPath(path?: string | null): string {
  if (!path || typeof path !== 'string') return '/';
  const trimmed = path.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/';
  if (trimmed === '/login' || trimmed === '/signup') return '/';
  return trimmed;
}

export function setPostAuthRedirect(path?: string | null): string {
  const safe = sanitizeRedirectPath(path);
  try {
    sessionStorage.setItem(POST_AUTH_REDIRECT_KEY, safe);
  } catch {
    // ignore storage errors
  }
  return safe;
}

export function consumePostAuthRedirect(): string | null {
  try {
    const stored = sessionStorage.getItem(POST_AUTH_REDIRECT_KEY);
    if (!stored) return null;
    sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
    return sanitizeRedirectPath(stored);
  } catch {
    return null;
  }
}

interface AuthState {
  user: AuthUser | null;
  profile: DbProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isRecoveryMode: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (redirectPath?: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    handle: string,
    displayName: string,
    dateOfBirth?: string
  ) => Promise<RegisterResult>;
  completeAgeGate: (dateOfBirth: string) => Promise<void>;
  resendConfirmationEmail: (email: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  checkHandleAvailable: (handle: string) => Promise<HandleCheckResult>;
  loginAsDemoUser: (customHandle?: string, name?: string) => void;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<AuthUser>) => Promise<void>;
  clearError: () => void;
  setRecoveryMode: (value: boolean) => void;
}

const DEFAULT_DEMO_USER: AuthUser = {
  id: 'usr-demo-creator-1',
  email: 'creator@rauth.tv',
  handle: 'codewithantonio',
  displayName: 'Code With Antonio',
  avatarUrl:
    'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
  bannerUrl:
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80',
  bio: 'Building full-stack video and live-streaming platforms on Rauth | React + TypeScript + Supabase',
  verified: false
};

let authSubscriptionRegistered = false;

function deriveCandidateHandle(authUser: User): string {
  const metaHandle =
    typeof authUser.user_metadata?.handle === 'string'
      ? authUser.user_metadata.handle
      : '';
  const emailPrefix = authUser.email ? authUser.email.split('@')[0] : '';
  const raw = (metaHandle || emailPrefix || `user_${authUser.id.slice(0, 6)}`)
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_');

  const trimmed = raw.slice(0, 20);
  if (trimmed.length >= 3) return trimmed;
  return `${trimmed}_${authUser.id.slice(0, 4)}`.slice(0, 20);
}

async function fetchOrProvisionProfile(authUser: User): Promise<DbProfile | null> {
  if (!isSupabaseConfigured) return null;

  const { data: existingProfile, error: selectError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (existingProfile) {
    return existingProfile as DbProfile;
  }

  if (selectError && selectError.code !== 'PGRST116') {
    console.warn('Could not read profile from Supabase:', selectError.message);
  }

  const candidateHandle = deriveCandidateHandle(authUser);
  const displayName =
    (typeof authUser.user_metadata?.display_name === 'string' &&
      authUser.user_metadata.display_name.trim()) ||
    (typeof authUser.user_metadata?.full_name === 'string' &&
      authUser.user_metadata.full_name.trim()) ||
    candidateHandle;

  const avatarUrl =
    (typeof authUser.user_metadata?.avatar_url === 'string' &&
      authUser.user_metadata.avatar_url) ||
    `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(candidateHandle)}`;

  const payload = {
    id: authUser.id,
    handle: candidateHandle,
    display_name: displayName,
    avatar_url: avatarUrl,
    verified: false
  };

  const { data: inserted, error: insertError } = await supabase
    .from('profiles')
    .insert(payload)
    .select('*')
    .maybeSingle();

  if (!insertError && inserted) {
    return inserted as DbProfile;
  }

  // Retry once with short uid suffix if derived handle collided on first OAuth sign-in
  if (insertError?.code === '23505') {
    const suffix = authUser.id.replace(/-/g, '').slice(0, 5);
    const fallbackHandle = `${candidateHandle.slice(0, 14)}_${suffix}`;
    const { data: retried } = await supabase
      .from('profiles')
      .insert({ ...payload, handle: fallbackHandle })
      .select('*')
      .maybeSingle();

    if (retried) {
      return retried as DbProfile;
    }
  }

  return null;
}

async function fetchUserSafetyAndRole(userId: string): Promise<{
  role: string | null;
  isMinor: boolean;
  needsAgeGate: boolean;
  hideMatureContent: boolean;
}> {
  if (!isSupabaseConfigured) {
    return { role: null, isMinor: false, needsAgeGate: false, hideMatureContent: true };
  }

  const [{ data: roleRow }, { data: privRow }] = await Promise.all([
    supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
    supabase.from('user_private_details').select('date_of_birth, hide_mature_content').eq('user_id', userId).maybeSingle()
  ]);

  const role = roleRow?.role || null;
  const dob = privRow?.date_of_birth as string | null | undefined;
  let isMinor = false;
  let needsAgeGate = false;

  if (!dob) {
    needsAgeGate = true;
    isMinor = true;
  } else {
    const check = validateDateOfBirth(dob);
    isMinor = check.valid ? check.isMinor : true;
  }

  const hideMatureContent = isMinor ? true : typeof privRow?.hide_mature_content === 'boolean' ? privRow.hide_mature_content : true;
  return { role, isMinor, needsAgeGate, hideMatureContent };
}

function buildAuthUser(
  authUser: User,
  profileData: DbProfile | null,
  extra?: { role?: string | null; isMinor?: boolean; needsAgeGate?: boolean }
): AuthUser {
  const fallbackHandle = deriveCandidateHandle(authUser);
  const handle = profileData?.handle || fallbackHandle;
  const displayName =
    profileData?.display_name ||
    authUser.user_metadata?.display_name ||
    authUser.user_metadata?.full_name ||
    handle;
  const avatarUrl =
    profileData?.avatar_url ||
    authUser.user_metadata?.avatar_url ||
    `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(handle)}`;

  const role = extra?.role || null;
  const isAdmin = Boolean(role && ['moderator', 'admin', 'super_admin'].includes(role));

  return {
    id: authUser.id,
    email: authUser.email,
    handle,
    displayName,
    avatarUrl,
    bannerUrl: profileData?.banner_url || undefined,
    bio: profileData?.bio || undefined,
    // verified MUST come exclusively from the profiles database table
    verified: Boolean(profileData?.verified),
    isAdmin,
    adminRole: role,
    accountStatus: profileData?.account_status || 'active',
    suspendedUntil: profileData?.suspended_until || null,
    suspensionReason: profileData?.suspension_reason || null,
    isMinor: extra?.isMinor ?? false,
    needsAgeGate: extra?.needsAgeGate ?? false
  };
}

function clearClientAuthStorage() {
  try {
    localStorage.removeItem(LEGACY_AUTH_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  isAuthenticated: false,
  isLoading: true,
  isRecoveryMode: false,
  error: null,

  clearError: () => set({ error: null }),
  setRecoveryMode: (value: boolean) => set({ isRecoveryMode: value }),

  initialize: async () => {
    clearClientAuthStorage();

    try {
      set({ isLoading: true, error: null });

      if (!isSupabaseConfigured) {
        // Visitors always start logged out—even when VITE_DEMO_MODE=true
        set({ user: null, profile: null, isAuthenticated: false, isRecoveryMode: false });
        return;
      }

      const syncSessionUser = async (authUser: User | null, recovery = false) => {
        if (!authUser) {
          set({
            user: null,
            profile: null,
            isAuthenticated: false,
            isRecoveryMode: false
          });
          useSafetyStore.getState().resetSafetyState();
          return;
        }

        const [profileData, safetyMeta] = await Promise.all([
          fetchOrProvisionProfile(authUser),
          fetchUserSafetyAndRole(authUser.id)
        ]);
        const mappedUser = buildAuthUser(authUser, profileData, safetyMeta);

        set({
          user: mappedUser,
          profile: profileData,
          isAuthenticated: true,
          ...(recovery ? { isRecoveryMode: true } : {})
        });
        void useSafetyStore.getState().syncFromAuth(
          authUser.id,
          safetyMeta.isMinor,
          safetyMeta.hideMatureContent
        );
        useSocialStore.getState().ensureAuthenticatedSeed();
        void monetizationStore.refreshFromServer();
      };

      if (!authSubscriptionRegistered) {
        authSubscriptionRegistered = true;
        supabase.auth.onAuthStateChange(async (event, session) => {
          if (event === 'SIGNED_OUT') {
            clearClientAuthStorage();
            set({
              user: null,
              profile: null,
              isAuthenticated: false,
              isRecoveryMode: false
            });
            useSafetyStore.getState().resetSafetyState();
            useSocialStore.getState().resetUserState();
            monetizationStore.resetUserState();
            return;
          }

          if (event === 'PASSWORD_RECOVERY') {
            await syncSessionUser(session?.user ?? null, true);
            return;
          }

          if (
            event === 'SIGNED_IN' ||
            event === 'TOKEN_REFRESHED' ||
            event === 'USER_UPDATED' ||
            event === 'INITIAL_SESSION'
          ) {
            await syncSessionUser(session?.user ?? null);
          }
        });
      }

      const {
        data: { session },
        error: sessionError
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      await syncSessionUser(session?.user ?? null);
    } catch (err: any) {
      console.warn('Auth initialize error:', err);
      set({ user: null, profile: null, isAuthenticated: false });
    } finally {
      set({ isLoading: false });
    }
  },

  checkHandleAvailable: async (rawHandle: string): Promise<HandleCheckResult> => {
    const validation = validateHandle(rawHandle);
    if (!validation.valid) {
      return { valid: false, available: false, error: validation.error };
    }

    if (!isSupabaseConfigured) {
      return { valid: true, available: true };
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id')
      .eq('handle', validation.normalized)
      .maybeSingle();

    if (error) {
      return {
        valid: true,
        available: false,
        error: 'Unable to verify handle availability right now. Please try again.'
      };
    }

    if (data) {
      return {
        valid: true,
        available: false,
        error: `@${validation.normalized} is already taken. Choose a unique handle.`
      };
    }

    return { valid: true, available: true };
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        throw new Error('Please enter both your email address and password.');
      }

      if (isSupabaseConfigured) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password
        });

        if (error) {
          if (error.message.toLowerCase().includes('email not confirmed')) {
            throw new Error(
              'Please confirm your email address before signing in. Check your inbox or resend the verification email.'
            );
          }
          throw error;
        }

        if (data.user) {
          const [profileData, safetyMeta] = await Promise.all([
            fetchOrProvisionProfile(data.user),
            fetchUserSafetyAndRole(data.user.id)
          ]);
          const mappedUser = buildAuthUser(data.user, profileData, safetyMeta);
          set({
            user: mappedUser,
            profile: profileData,
            isAuthenticated: true,
            isRecoveryMode: false
          });
          void useSafetyStore.getState().syncFromAuth(
            data.user.id,
            safetyMeta.isMinor,
            safetyMeta.hideMatureContent
          );
          useSocialStore.getState().ensureAuthenticatedSeed();
          void monetizationStore.refreshFromServer();
        }
        return;
      }

      if (isDemoModeEnabled) {
        await new Promise((r) => setTimeout(r, 350));
        const rawHandle = cleanEmail.split('@')[0]?.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'rauth_creator';
        const handle = rawHandle.length >= 3 ? rawHandle.slice(0, 20) : `user_${rawHandle}`;
        const userObj: AuthUser = {
          id: `usr_demo_${handle}`,
          email: cleanEmail,
          handle,
          displayName: handle.charAt(0).toUpperCase() + handle.slice(1),
          avatarUrl:
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
          bio: 'Demo creator session',
          verified: false
        };
        set({
          user: userObj,
          profile: {
            id: userObj.id,
            handle: userObj.handle,
            display_name: userObj.displayName,
            avatar_url: userObj.avatarUrl,
            bio: userObj.bio,
            verified: false
          },
          isAuthenticated: true
        });
        useSocialStore.getState().ensureAuthenticatedSeed();
        return;
      }

      throw new Error(
        'Authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to sign in.'
      );
    } catch (err: any) {
      const msg = err?.message || 'Invalid credentials or login failed.';
      set({ error: msg });
      throw new Error(msg);
    } finally {
      set({ isLoading: false });
    }
  },

  loginWithGoogle: async (redirectPath?: string) => {
    set({ isLoading: true, error: null });
    try {
      const safePath = setPostAuthRedirect(redirectPath || '/');

      if (isSupabaseConfigured) {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}${safePath}`
          }
        });
        if (error) throw error;
        return;
      }

      if (isDemoModeEnabled) {
        await new Promise((r) => setTimeout(r, 450));
        const userObj: AuthUser = {
          id: 'usr_demo_google',
          email: 'google.creator@rauth.tv',
          handle: 'google_creator',
          displayName: 'Google Demo User',
          avatarUrl:
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
          bio: 'Demo Google session',
          verified: false
        };
        set({
          user: userObj,
          profile: {
            id: userObj.id,
            handle: userObj.handle,
            display_name: userObj.displayName,
            avatar_url: userObj.avatarUrl,
            bio: userObj.bio,
            verified: false
          },
          isAuthenticated: true
        });
        useSocialStore.getState().ensureAuthenticatedSeed();
        return;
      }

      throw new Error(
        'Google OAuth is unavailable because Supabase is not configured (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).'
      );
    } catch (err: any) {
      const msg = err?.message || 'Google OAuth failed.';
      set({ error: msg });
      throw new Error(msg);
    } finally {
      set({ isLoading: false });
    }
  },

  register: async (
    email: string,
    password: string,
    customHandle: string,
    customName: string,
    dateOfBirth?: string
  ): Promise<RegisterResult> => {
    set({ isLoading: true, error: null });
    try {
      const cleanEmail = email.trim();
      const cleanDisplayName = customName.trim();

      if (!cleanEmail || !cleanDisplayName || !password) {
        throw new Error('Please fill out display name, handle, email, and password.');
      }

      const dobCheck = validateDateOfBirth(dateOfBirth || '');
      if (!dobCheck.valid || !dobCheck.normalized) {
        throw new Error(dobCheck.error || 'You must be at least 13 years old to join Rauth.');
      }

      const handleCheck = validateHandle(customHandle);
      if (!handleCheck.valid) {
        throw new Error(handleCheck.error || 'Invalid handle.');
      }

      const passwordCheck = validatePassword(password);
      if (!passwordCheck.valid) {
        throw new Error(passwordCheck.error || 'Password does not meet security requirements.');
      }

      const cleanHandle = handleCheck.normalized;

      if (isSupabaseConfigured) {
        const uniqueness = await get().checkHandleAvailable(cleanHandle);
        if (!uniqueness.available) {
          throw new Error(
            uniqueness.error || `@${cleanHandle} is already taken. Please choose another handle.`
          );
        }

        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/login`,
            data: {
              handle: cleanHandle,
              display_name: cleanDisplayName,
              date_of_birth: dobCheck.normalized
            }
          }
        });

        if (error) {
          if (error.message.toLowerCase().includes('already registered')) {
            throw new Error('An account with this email already exists. Try signing in instead.');
          }
          if (error.message.toLowerCase().includes('profiles_handle_key')) {
            throw new Error(`@${cleanHandle} is already taken. Please choose another handle.`);
          }
          throw error;
        }

        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          throw new Error('An account with this email already exists. Try signing in instead.');
        }

        if (data.session && data.user) {
          const [profileData, safetyMeta] = await Promise.all([
            fetchOrProvisionProfile(data.user),
            fetchUserSafetyAndRole(data.user.id)
          ]);
          const mappedUser = buildAuthUser(data.user, profileData, safetyMeta);
          set({
            user: mappedUser,
            profile: profileData,
            isAuthenticated: true
          });
          void useSafetyStore.getState().syncFromAuth(
            data.user.id,
            dobCheck.isMinor,
            true
          );
          useSocialStore.getState().ensureAuthenticatedSeed();
          void monetizationStore.refreshFromServer();
          return { requiresEmailConfirmation: false, email: cleanEmail };
        }

        // Email confirmation required: keep visitor logged out until verified
        set({ user: null, profile: null, isAuthenticated: false });
        return { requiresEmailConfirmation: true, email: cleanEmail };
      }

      if (isDemoModeEnabled) {
        await new Promise((r) => setTimeout(r, 400));
        const userObj: AuthUser = {
          id: `usr_demo_${Date.now()}`,
          email: cleanEmail,
          handle: cleanHandle,
          displayName: cleanDisplayName,
          avatarUrl:
            'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=120&auto=format&fit=crop&q=80',
          bio: 'Creator on Rauth',
          verified: false,
          isMinor: dobCheck.isMinor
        };
        set({
          user: userObj,
          profile: {
            id: userObj.id,
            handle: cleanHandle,
            display_name: cleanDisplayName,
            avatar_url: userObj.avatarUrl,
            bio: userObj.bio,
            verified: false
          },
          isAuthenticated: true
        });
        void useSafetyStore.getState().syncFromAuth(userObj.id, dobCheck.isMinor, true);
        useSocialStore.getState().ensureAuthenticatedSeed();
        return { requiresEmailConfirmation: false, email: cleanEmail };
      }

      throw new Error(
        'Registration is unavailable because Supabase is not configured (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).'
      );
    } catch (err: any) {
      const msg = err?.message || 'Failed to create account.';
      set({ error: msg });
      throw new Error(msg);
    } finally {
      set({ isLoading: false });
    }
  },

  completeAgeGate: async (dateOfBirth: string) => {
    const current = get().user;
    if (!current) throw new Error('Sign in required.');
    const dobCheck = validateDateOfBirth(dateOfBirth);
    if (!dobCheck.valid || !dobCheck.normalized) {
      throw new Error(dobCheck.error || 'Minimum age is 13.');
    }

    if (isSupabaseConfigured) {
      const { error } = await supabase
        .from('user_private_details')
        .upsert(
          {
            user_id: current.id,
            date_of_birth: dobCheck.normalized,
            hide_mature_content: true
          },
          { onConflict: 'user_id' }
        );
      if (error) throw new Error(error.message);
    }

    set({
      user: {
        ...current,
        isMinor: dobCheck.isMinor,
        needsAgeGate: false
      }
    });
    void useSafetyStore.getState().syncFromAuth(current.id, dobCheck.isMinor, true);
  },

  resendConfirmationEmail: async (email: string) => {
    const cleanEmail = email.trim();
    if (!cleanEmail) throw new Error('Email address is required.');
    if (!isSupabaseConfigured) {
      if (isDemoModeEnabled) return;
      throw new Error('Supabase is not configured.');
    }

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: cleanEmail,
      options: {
        emailRedirectTo: `${window.location.origin}/login`
      }
    });
    if (error) throw error;
  },

  requestPasswordReset: async (email: string) => {
    set({ isLoading: true, error: null });
    try {
      const cleanEmail = email.trim();
      if (!cleanEmail) {
        throw new Error('Please enter your email address.');
      }

      if (isSupabaseConfigured) {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/update-password`
        });
        if (error) throw error;
        return;
      }

      if (isDemoModeEnabled) {
        await new Promise((r) => setTimeout(r, 350));
        return;
      }

      throw new Error('Password reset requires Supabase configuration.');
    } catch (err: any) {
      const msg = err?.message || 'Unable to send password reset email.';
      set({ error: msg });
      throw new Error(msg);
    } finally {
      set({ isLoading: false });
    }
  },

  updatePassword: async (newPassword: string) => {
    set({ isLoading: true, error: null });
    try {
      const check = validatePassword(newPassword);
      if (!check.valid) {
        throw new Error(check.error || 'Password does not meet requirements.');
      }

      if (isSupabaseConfigured) {
        const { data, error } = await supabase.auth.updateUser({
          password: newPassword
        });
        if (error) throw error;
        if (data.user) {
          const profileData = await fetchOrProvisionProfile(data.user);
          set({
            user: buildAuthUser(data.user, profileData),
            profile: profileData,
            isAuthenticated: true,
            isRecoveryMode: false
          });
        } else {
          set({ isRecoveryMode: false });
        }
        return;
      }

      if (isDemoModeEnabled) {
        await new Promise((r) => setTimeout(r, 350));
        set({ isRecoveryMode: false });
        return;
      }

      throw new Error('Password update requires Supabase configuration.');
    } catch (err: any) {
      const msg = err?.message || 'Unable to update password.';
      set({ error: msg });
      throw new Error(msg);
    } finally {
      set({ isLoading: false });
    }
  },

  loginAsDemoUser: (customHandle?: string, name?: string) => {
    if (!isDemoModeEnabled) {
      set({ error: 'Demo login is disabled outside demo mode.' });
      return;
    }

    const validation = validateHandle(customHandle || 'codewithantonio');
    const handle = validation.valid ? validation.normalized : 'codewithantonio';
    const displayName =
      name || (handle === 'codewithantonio' ? 'Code With Antonio' : handle);

    const userObj: AuthUser = {
      ...DEFAULT_DEMO_USER,
      handle,
      displayName,
      verified: false
    };

    set({
      user: userObj,
      profile: {
        id: userObj.id,
        handle: userObj.handle,
        display_name: userObj.displayName,
        avatar_url: userObj.avatarUrl,
        banner_url: userObj.bannerUrl,
        bio: userObj.bio,
        verified: false
      },
      isAuthenticated: true,
      error: null
    });
    useSocialStore.getState().ensureAuthenticatedSeed();
  },

  logout: async () => {
    set({ isLoading: true, error: null });
    try {
      if (isSupabaseConfigured) {
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.warn('Logout error:', err);
    } finally {
      clearClientAuthStorage();
      try {
        sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
      } catch {
        // ignore
      }
      useSafetyStore.getState().resetSafetyState();
      useSocialStore.getState().resetUserState();
      monetizationStore.resetUserState();
      void import('../lib/streamClient').then((m) => m.disconnectAllStreamClients()).catch(() => {});
      set({
        user: null,
        profile: null,
        isAuthenticated: false,
        isRecoveryMode: false,
        isLoading: false
      });
    }
  },

  updateProfile: async (updates: Partial<AuthUser>) => {
    const current = get().user;
    if (!current) return;

    // Never allow client-side mutation of verified status
    const { verified: _ignoredVerified, ...safeUpdates } = updates;

    if (safeUpdates.handle) {
      const check = validateHandle(safeUpdates.handle);
      if (!check.valid) {
        throw new Error(check.error || 'Invalid handle.');
      }
      safeUpdates.handle = check.normalized;
    }

    const updated: AuthUser = { ...current, ...safeUpdates, verified: current.verified };
    set({ user: updated });

    if (isSupabaseConfigured && current.id) {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          handle: updated.handle,
          display_name: updated.displayName,
          avatar_url: updated.avatarUrl,
          banner_url: updated.bannerUrl,
          bio: updated.bio
        })
        .eq('id', current.id)
        .select('*')
        .maybeSingle();

      if (error) {
        set({ user: current });
        if (error.code === '23505') {
          throw new Error('That handle is already taken.');
        }
        throw error;
      }

      if (data) {
        set({
          profile: data as DbProfile,
          user: {
            ...updated,
            verified: Boolean(data.verified)
          }
        });
      }
    }
  }
}));

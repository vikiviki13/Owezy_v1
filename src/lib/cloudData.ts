// Cloud data bootstrap. Keeps the historical public API used by App.tsx and
// Profile.tsx; the actual synchronization now lives in src/services/sync.

import type { User } from '@supabase/supabase-js';
import { defaultPreferences } from './preferences';
import { initializeSync, stopSync, syncNow } from '../services/sync/syncManager';
import type { StoredDoc } from '../services/sync/conflictResolver';
import { clearSyncQueue } from '../services/sync/syncQueue';
import { readPrivateData, SecurityServiceError } from './securityService';
import { compressAvatar, dataUrlBytes, isDataAvatar } from './avatar';
import { updateFriend, updateProfile, dedupeFriendsByNumber } from './db';

const RUNTIME_DB_KEY = 'tab_db_session_v2';
const LEGACY_DB_KEY = 'tab_db_v1';
const QUARANTINE_PREFIX = 'tab_db_quarantine_v1_';

// The runtime cache must belong to the signed-in account. If a session
// expired while the app was closed, sign-out cleanup never ran and the
// previous account's document would otherwise be merged into (and pushed
// to) the next account that signs in on this device. Quarantine a foreign
// cache under its owner's key — restored if that owner signs back in —
// and start the current account from its own cloud copy.
export function resolveRuntimeCacheForUser(userId: string): string | null {
  const cached = localStorage.getItem(RUNTIME_DB_KEY);
  if (cached) {
    let ownerId: string | undefined;
    try {
      const parsed = JSON.parse(cached) as { profile?: { id?: string } };
      ownerId = parsed.profile?.id;
    } catch { /* corrupt cache: treat as unowned and drop it below */ }
    if (ownerId === userId) return cached;
    if (ownerId) localStorage.setItem(QUARANTINE_PREFIX + ownerId, cached);
    localStorage.removeItem(RUNTIME_DB_KEY);
    clearSyncQueue();
  }
  const quarantined = localStorage.getItem(QUARANTINE_PREFIX + userId);
  if (quarantined) {
    localStorage.setItem(RUNTIME_DB_KEY, quarantined);
    localStorage.removeItem(QUARANTINE_PREFIX + userId);
    return quarantined;
  }
  return null;
}
const AVATAR_SHRINK_BYTES = 150_000;

export type LegacyMigrationDecision = 'import' | 'discard';

export class LegacyDataChoiceRequired extends Error {
  constructor() {
    super('Older data was found on this device and needs your confirmation.');
    this.name = 'LegacyDataChoiceRequired';
  }
}

type StoredData = Record<string, unknown> & {
  rev?: number;
  updated_at?: string;
  profile: Record<string, unknown>;
};

let activeUser: User | null = null;

function emptyData(user: User): StoredData {
  const now = new Date().toISOString();
  const metadataName = typeof user.user_metadata?.full_name === 'string'
    ? user.user_metadata.full_name.trim()
    : '';

  return {
    rev: 0,
    updated_at: now,
    profile: {
      id: user.id,
      full_name: metadataName || user.email?.split('@')[0] || 'You',
      onboarding_completed: false,
      email: user.email,
      default_currency: 'INR',
      created_at: now,
      updated_at: now,
    },
    preferences: defaultPreferences(user.id),
    friends: [],
    groups: [],
    groupMembers: [],
    expenses: [],
    expenseParticipants: [],
    expenseItems: [],
    expenseItemAssignments: [],
    expenseAdjustments: [],
    repayments: [],
    attachments: [],
  };
}

function prepareData(value: unknown, user: User): StoredData {
  const fallback = emptyData(user);
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fallback;

  const stored = value as Record<string, unknown>;
  const storedProfile = stored.profile && typeof stored.profile === 'object' && !Array.isArray(stored.profile)
    ? stored.profile as Record<string, unknown>
    : {};
  const storedPreferences = stored.preferences && typeof stored.preferences === 'object' && !Array.isArray(stored.preferences)
    ? stored.preferences as Record<string, unknown>
    : {};

  return {
    ...fallback,
    ...stored,
    rev: typeof stored.rev === 'number' ? stored.rev : 0,
    updated_at: typeof stored.updated_at === 'string' && stored.updated_at
      ? stored.updated_at
      : typeof storedProfile.updated_at === 'string' ? storedProfile.updated_at : fallback.updated_at,
    profile: {
      ...fallback.profile,
      ...storedProfile,
      id: user.id,
      email: user.email,
    },
    preferences: {
      ...defaultPreferences(user.id),
      ...storedPreferences,
      user_id: user.id,
    },
  };
}

// Phone photos stored as base64 can grow a document far past the cloud
// limit (2 MB), which makes every sync fail. Recompress any avatar that got
// in before the size cap so the next push succeeds.
async function shrinkStoredAvatars() {
  const raw = localStorage.getItem(RUNTIME_DB_KEY);
  if (!raw) return;
  let db: { profile?: { avatar_url?: string }; friends?: Array<{ id: string; avatar_url?: string }> };
  try {
    db = JSON.parse(raw) as typeof db;
  } catch {
    return;
  }
  const targets: Array<{ id: string; url: string }> = [];
  if (isDataAvatar(db.profile?.avatar_url) && dataUrlBytes(db.profile.avatar_url) > AVATAR_SHRINK_BYTES) {
    targets.push({ id: '', url: db.profile.avatar_url });
  }
  for (const friend of db.friends || []) {
    if (isDataAvatar(friend.avatar_url) && dataUrlBytes(friend.avatar_url) > AVATAR_SHRINK_BYTES) {
      targets.push({ id: friend.id, url: friend.avatar_url });
    }
  }
  for (const target of targets) {
    try {
      const base64 = target.url.slice(target.url.indexOf(',') + 1);
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      const blob = new Blob([bytes]);
      const shrunk = await compressAvatar(blob);
      if (shrunk.length >= target.url.length) continue;
      if (target.id) updateFriend(target.id, { avatar_url: shrunk });
      else updateProfile({ avatar_url: shrunk });
    } catch {
      // Keep the original avatar; it is a display detail, not a blocker.
    }
  }
}

export async function initializeCloudData(user: User, legacyDecision?: LegacyMigrationDecision) {
  stopSync();
  activeUser = user;

  let serverData: StoredData | null = null;
  let serverReadSucceeded = false;
  try {
    const result = await readPrivateData<StoredData>(user.id);
    serverData = result.data;
    serverReadSucceeded = true;
  } catch (caught) {
    const isOffline = navigator.onLine === false
      || (caught instanceof SecurityServiceError && caught.code === 'network_failure');
    if (!isOffline) throw caught;
  }

  const cached = resolveRuntimeCacheForUser(user.id);
  const legacy = localStorage.getItem(LEGACY_DB_KEY);

  // The cloud read failed and there is no runtime cache to fall back on.
  // Opening with a freshly-created empty document here is dangerous: the
  // first sync would treat that empty doc as local truth and push it over
  // the account's real cloud document, wiping it. Fail closed instead and
  // let the user retry once connectivity returns.
  if (!serverReadSucceeded && !cached) {
    throw new SecurityServiceError('offline', "You're offline. Connect to the internet to open your data.");
  }

  // The unbound legacy copy is only offered when the cloud has no document at
  // all; a confirmed server copy supersedes it.
  if (serverReadSucceeded && !serverData && !cached && legacy && !legacyDecision) {
    throw new LegacyDataChoiceRequired();
  }

  if (!serverData && !cached) {
    let data: StoredData;
    if (legacy && legacyDecision === 'import') {
      try {
        data = prepareData(JSON.parse(legacy), user);
      } catch {
        data = emptyData(user);
      }
    } else {
      data = emptyData(user);
    }
    localStorage.setItem(RUNTIME_DB_KEY, JSON.stringify(data));
    if (legacy && legacyDecision) localStorage.removeItem(LEGACY_DB_KEY);
  }

  if (serverData) {
    // A confirmed server copy supersedes the plaintext legacy copy.
    localStorage.removeItem(LEGACY_DB_KEY);
    localStorage.removeItem('tab_legacy_migrated_v1');
  }

  // Pull the cloud document (already fetched above — reuse it so the app
  // opens after a single server round-trip), merge it with the local cache
  // record-by-record, push local-only records back, and wire all sync
  // triggers. The fetched copy is passed only to the first sync; later
  // triggers re-fetch on their own.
  await shrinkStoredAvatars();
  // Only pass the fetched copy as the sync seed when the read actually
  // succeeded. Passing null after a failed read would be indistinguishable
  // from "confirmed: no server document" and could push a stale/empty
  // local cache over the real cloud document. undefined forces a refetch.
  await initializeSync(user.id, serverReadSucceeded ? (serverData as StoredDoc | null) : undefined);
  // The `friends` table is unique on (owner_id, whatsapp_e164), so the same
  // person stored twice under different ids can only come from the client.
  // Collapse those records on load: each duplicate makes the import screen
  // report that number as already added while offering no way to add or
  // remove it. History is repointed at the surviving record, so nothing is
  // lost, and the removals sync to the account's other devices.
  dedupeFriendsByNumber();
}

export function stopCloudData() {
  stopSync();
}

export function clearCloudRuntimeState() {
  stopSync();
  clearSyncQueue();
  activeUser = null;
}

export async function flushCloudData() {
  if (!activeUser) return;
  await syncNow(activeUser.id);
}

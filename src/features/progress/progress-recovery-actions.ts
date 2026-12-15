/**
 * Recovery operations used by the recovery screen and by the backup module of the parent
 * area. `parseProgressJson` is the shared validator for any pasted/stored progress text.
 */
import { diag } from '@/features/diagnostics/diag-log';

import {
  backupRawValue,
  isStorageReadOnly,
  listBackupKeys,
  readRawValue,
  setStorageReadOnly,
  waitForLastWrite,
} from './guarded-progress-storage';
import { setHydrationStatus, useHydrationStatus } from './progress-hydration-status';
import { normalizeRoot } from './normalize-profile';
import { createFreshInstallRoot } from './progress-actions';
import { newProfileId, toRoot, useProgressStore } from './progress-store';
import { PROGRESS_STORAGE_KEY, PROGRESS_VERSION, type ProgressRoot } from './progress-types';
import { sanitizeProgress } from './sanitize-progress';

export type ParseResult = { ok: true; root: ProgressRoot } | { ok: false; reason: 'invalid-json' | 'not-progress' | 'newer-version' };
export type RestoreResult = ParseResult | { ok: false; reason: 'read-only' | 'damaged-profile' | 'backup-failed' | 'write-failed' };

/**
 * Accepts either the persisted envelope `{ state, version }` or a bare ProgressRoot.
 * Requires a `profiles` array with at least one valid profile.
 */
export function parseProgressJson(text: string): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'invalid-json' };
  }
  const envelope = data as { state?: unknown; version?: unknown } | null;
  const isEnvelope = typeof envelope === 'object' && envelope !== null && 'state' in envelope;
  if (isEnvelope && typeof envelope.version === 'number' && envelope.version > PROGRESS_VERSION) {
    return { ok: false, reason: 'newer-version' };
  }
  const candidate = isEnvelope ? envelope.state : data;
  const rawProfiles = (candidate as { profiles?: unknown } | null)?.profiles;
  if (!Array.isArray(rawProfiles)) return { ok: false, reason: 'not-progress' };
  const root = normalizeRoot(candidate);
  if (root.profiles.length === 0) return { ok: false, reason: 'not-progress' };
  return { ok: true, root: root.activeProfileId ? root : { ...root, activeProfileId: root.profiles[0]!.profileId } };
}

/** Newest-first backups of the progress key that parse correctly. */
export interface UsableBackup {
  key: string;
  profiles: number; // readable profiles
  rawProfiles: number; // profiles in the raw blob (more than `profiles` = some unreadable)
}

/** Profiles in the raw text, readable or not. */
export function countRawProfiles(raw: string): number {
  try {
    const data = JSON.parse(raw) as { state?: { profiles?: unknown }; profiles?: unknown };
    const list = data?.state?.profiles ?? data?.profiles;
    return Array.isArray(list) ? list.length : 0;
  } catch {
    return 0;
  }
}

export async function findUsableBackups(): Promise<UsableBackup[]> {
  const usable: UsableBackup[] = [];
  for (const key of await listBackupKeys(PROGRESS_STORAGE_KEY)) {
    const raw = await readRawValue(key);
    const parsed = raw === null ? null : parseProgressJson(raw);
    if (raw !== null && parsed?.ok) {
      usable.push({ key, profiles: parsed.root.profiles.length, rawProfiles: countRawProfiles(raw) });
    }
  }
  return usable;
}

/**
 * Before ANY replacement of stored data: make sure the original raw blob has a backup.
 * Retries the backup if the first attempt (at hydrate error) failed, e.g. quota full.
 */
export async function ensureRawBackup(): Promise<boolean> {
  if (useHydrationStatus.getState().backupKey) return true;
  try {
    const key = await backupRawValue(PROGRESS_STORAGE_KEY);
    if (key) setHydrationStatus({ backupKey: key });
    return true; // key === null: nothing stored, nothing to lose
  } catch (e) {
    diag('progress raw backup retry failed', e);
    return false;
  }
}

/**
 * Progress that could not be written lives only in memory. Try once more; false = it still
 * does, so the page must not reload now. (Read-only data is never written: nothing to wait for.)
 */
export async function savePendingProgress(): Promise<boolean> {
  if (isStorageReadOnly() || !useHydrationStatus.getState().writeFailed) return true;
  useProgressStore.setState({});
  return waitForLastWrite();
}

/**
 * Replace all data and report whether it really reached the disk. If not, everything is as
 * before: same data, same read-only switch, and the recovery screen stays open (the app
 * opens only once the new data is saved).
 */
export async function replaceAllSaved(root: ProgressRoot): Promise<boolean> {
  const previous = toRoot(useProgressStore.getState());
  const wasReadOnly = isStorageReadOnly();
  setStorageReadOnly(false);
  useProgressStore.setState(sanitizeProgress(normalizeRoot(root)));
  if (await waitForLastWrite()) {
    setHydrationStatus({ phase: 'ready', newerVersion: false, errorMessage: null });
    return true;
  }
  setStorageReadOnly(wasReadOnly);
  useProgressStore.setState(previous);
  return false;
}

export async function restoreFromBackup(key: string): Promise<RestoreResult> {
  const raw = await readRawValue(key);
  return raw === null ? { ok: false, reason: 'not-progress' } : restoreFromJson(raw);
}

export async function restoreFromJson(text: string): Promise<RestoreResult> {
  const parsed = parseProgressJson(text);
  if (!parsed.ok) return parsed;
  if (!(await ensureRawBackup())) return { ok: false, reason: 'backup-failed' };
  return (await replaceAllSaved(parsed.root)) ? parsed : { ok: false, reason: 'write-failed' };
}

/** Explicit, confirmed reset: new default profile — only once the raw data is backed up. */
export async function startOver(): Promise<'ok' | 'backup-failed' | 'write-failed'> {
  if (!(await ensureRawBackup())) return 'backup-failed';
  const fresh = createFreshInstallRoot(newProfileId(), new Date().toISOString());
  return (await replaceAllSaved(fresh)) ? 'ok' : 'write-failed';
}

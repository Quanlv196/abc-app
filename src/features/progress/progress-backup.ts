/**
 * Progress backup of the parent area (`BackupPanel`).
 * Export = the persisted envelope `{ state, version }` as text, so a backup is accepted by
 * the recovery screen too. Nothing leaves the device unless the parent copies/shares it.
 */
import { diag } from '@/features/diagnostics/diag-log';

import { backupRawValue, isStorageReadOnly } from './guarded-progress-storage';
import { countRawProfiles, parseProgressJson, replaceAllSaved, savePendingProgress, type RestoreResult } from './progress-recovery-actions';
import { toRoot, useProgressStore } from './progress-store';
import { PROGRESS_STORAGE_KEY, PROGRESS_VERSION } from './progress-types';

/** `backedUpAt` goes into the copy as "last backup", so it is right after a restore too. */
export function exportProgressJson(backedUpAt?: string): string {
  const root = toRoot(useProgressStore.getState());
  return JSON.stringify({ state: backedUpAt ? { ...root, lastBackupAt: backedUpAt } : root, version: PROGRESS_VERSION });
}

/**
 * Replace ALL progress with a pasted backup. The current data is always copied to a raw
 * backup first; if that copy or the restored data cannot be written, nothing changes.
 * Refused while the disk holds data of a newer app version: it must not be overwritten.
 */
export async function importProgressJson(text: string): Promise<RestoreResult> {
  const parsed = parseProgressJson(text);
  if (!parsed.ok) return parsed;
  if (isStorageReadOnly()) return { ok: false, reason: 'read-only' };
  // Good data would be replaced: no partial copies here (the recovery screen does allow them).
  if (parsed.root.profiles.length < countRawProfiles(text)) return { ok: false, reason: 'damaged-profile' };
  // The raw copy is taken from the disk, so the disk must not be behind memory.
  if (!(await savePendingProgress())) return { ok: false, reason: 'backup-failed' };
  try {
    await backupRawValue(PROGRESS_STORAGE_KEY);
  } catch (e) {
    diag('progress backup before import failed', e);
    return { ok: false, reason: 'backup-failed' };
  }
  return (await replaceAllSaved(parsed.root)) ? parsed : { ok: false, reason: 'write-failed' };
}

/**
 * Minimal progress backup (Release 1; the P5 parent area reuses this module).
 * Export = the persisted envelope `{ state, version }` as text, so a backup is accepted by
 * the recovery screen too. Nothing leaves the device unless the parent copies/shares it.
 */
import { diag } from '@/features/diagnostics/diag-log';

import { backupRawValue, waitForLastWrite } from './guarded-progress-storage';
import { useHydrationStatus } from './progress-hydration-status';
import { parseProgressJson, type RestoreResult } from './progress-recovery-actions';
import { toRoot, useProgressStore } from './progress-store';
import { PROGRESS_STORAGE_KEY, PROGRESS_VERSION } from './progress-types';

export function exportProgressJson(): string {
  return JSON.stringify({ state: toRoot(useProgressStore.getState()), version: PROGRESS_VERSION });
}

/**
 * Replace ALL progress with a pasted backup. The current data is always copied to a raw
 * backup first; if that copy or the restored data cannot be written, nothing changes.
 * (`replaceAll` normalizes + sanitizes.)
 */
export async function importProgressJson(text: string): Promise<RestoreResult> {
  const parsed = parseProgressJson(text);
  if (!parsed.ok) return parsed;
  if (useHydrationStatus.getState().writeFailed) {
    // The disk is behind memory, and the raw copy is taken from the disk: save first.
    useProgressStore.setState({});
    if (!(await waitForLastWrite())) return { ok: false, reason: 'backup-failed' };
  }
  try {
    await backupRawValue(PROGRESS_STORAGE_KEY);
  } catch (e) {
    diag('progress backup before import failed', e);
    return { ok: false, reason: 'backup-failed' };
  }
  const previous = toRoot(useProgressStore.getState());
  useProgressStore.getState().replaceAll(parsed.root);
  if (await waitForLastWrite()) return parsed;
  useProgressStore.setState(previous); // the disk still holds it: show what is really saved
  return { ok: false, reason: 'write-failed' };
}

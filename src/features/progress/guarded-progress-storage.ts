/**
 * AsyncStorage wrapper for the progress store (localStorage on web).
 * - READ-ONLY switch: while set, writes are dropped so a broken/newer blob on disk is
 *   NEVER overwritten by in-memory defaults (hydrate error / newer app version).
 * - A failed write never throws (zustand would drop the rejection): it is logged, flagged in
 *   the hydration status for the banner, and readable through `waitForLastWrite`.
 * - Remembers whether the last read found nothing (true fresh install).
 * - Raw backups: `<key>.backup.<timestamp>` copies of the exact stored string.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StateStorage } from 'zustand/middleware';

import { diag } from '@/features/diagnostics/diag-log';

import { setHydrationStatus } from './progress-hydration-status';

let readOnly = false;
let lastReadEmpty = false;
let lastWrite: Promise<boolean> = Promise.resolve(true);

async function write(name: string, value: string): Promise<boolean> {
  try {
    await AsyncStorage.setItem(name, value);
    setHydrationStatus({ writeFailed: false });
    return true;
  } catch (e) {
    diag('progress write failed', e);
    setHydrationStatus({ writeFailed: true });
    return false;
  }
}

export const guardedStorage: StateStorage = {
  async getItem(name) {
    const value = await AsyncStorage.getItem(name);
    lastReadEmpty = value === null;
    return value;
  },
  async setItem(name, value) {
    if (readOnly) return;
    lastWrite = write(name, value);
    await lastWrite;
  },
  async removeItem(name) {
    if (!readOnly) await AsyncStorage.removeItem(name);
  },
};

/** Result of the most recent store write: false = memory is ahead of what is on disk. */
export function waitForLastWrite(): Promise<boolean> {
  return lastWrite;
}

export function setStorageReadOnly(value: boolean): void {
  readOnly = value;
}

export function isStorageReadOnly(): boolean {
  return readOnly;
}

/** True when the most recent hydrate read found no stored value at all. */
export function wasLastReadEmpty(): boolean {
  return lastReadEmpty;
}

const backupPrefix = (name: string) => `${name}.backup.`;

/** Keep at most this many raw backups (oldest dropped) so repeated failures can't fill the quota. */
export const MAX_RAW_BACKUPS = 5;

/**
 * Copy the raw stored string to `<name>.backup.<ts>` and return that key.
 * Returns null only when nothing is stored. Reuses the newest backup if it is identical
 * (opening a broken app repeatedly must not pile up copies). Throws if the write fails.
 */
export async function backupRawValue(name: string, now: number = Date.now()): Promise<string | null> {
  const raw = await AsyncStorage.getItem(name);
  if (raw === null) return null;
  const existing = await listBackupKeys(name);
  const newest = existing[0];
  if (newest && (await AsyncStorage.getItem(newest)) === raw) return newest;
  // Free space BEFORE writing (a full quota is exactly when backups are needed).
  const stale = existing.slice(MAX_RAW_BACKUPS - 1);
  if (stale.length) await AsyncStorage.multiRemove(stale);
  const key = `${backupPrefix(name)}${now}`;
  await AsyncStorage.setItem(key, raw);
  return key;
}

/** Backup keys, newest first. */
export async function listBackupKeys(name: string): Promise<string[]> {
  const keys = await AsyncStorage.getAllKeys();
  return keys
    .filter((k) => k.startsWith(backupPrefix(name)))
    .sort((a, b) => Number(b.slice(backupPrefix(name).length)) - Number(a.slice(backupPrefix(name).length)));
}

export function readRawValue(key: string): Promise<string | null> {
  return AsyncStorage.getItem(key);
}

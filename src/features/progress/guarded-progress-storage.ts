/**
 * AsyncStorage wrapper for the progress store (localStorage on web).
 * - READ-ONLY switch: while set, writes are dropped so a broken/newer blob on disk is
 *   NEVER overwritten by in-memory defaults (hydrate error / newer app version).
 * - Remembers whether the last read found nothing (true fresh install).
 * - Raw backups: `<key>.backup.<timestamp>` copies of the exact stored string.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StateStorage } from 'zustand/middleware';

let readOnly = false;
let lastReadEmpty = false;

export const guardedStorage: StateStorage = {
  async getItem(name) {
    const value = await AsyncStorage.getItem(name);
    lastReadEmpty = value === null;
    return value;
  },
  async setItem(name, value) {
    if (!readOnly) await AsyncStorage.setItem(name, value);
  },
  async removeItem(name) {
    if (!readOnly) await AsyncStorage.removeItem(name);
  },
};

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

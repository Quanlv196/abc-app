import AsyncStorage from '@react-native-async-storage/async-storage';

import { listBackupKeys, waitForLastWrite } from './guarded-progress-storage';
import { restoreFromJson, startOver } from './progress-recovery-actions';
import { createFreshInstallRoot } from './progress-actions';
import { setHydrationStatus, useHydrationStatus } from './progress-hydration-status';
import { toRoot, useProgressStore } from './progress-store';
import { PROGRESS_STORAGE_KEY, PROGRESS_VERSION } from './progress-types';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const NOW = '2026-12-15T08:00:00.000Z';
const backupOf = (name: string) => ({ state: createFreshInstallRoot(`p-${name}`, NOW), version: PROGRESS_VERSION });

beforeEach(async () => {
  await AsyncStorage.clear();
  setHydrationStatus({ backupKey: null, phase: 'ready', writeFailed: false, newerVersion: false, errorMessage: null });
  useProgressStore.getState().replaceAll(createFreshInstallRoot('p-start', NOW));
  await waitForLastWrite();
});

describe('restoreFromJson', () => {
  it('invalid text changes nothing: no data written, no safety copy made', async () => {
    await AsyncStorage.setItem(PROGRESS_STORAGE_KEY, 'current');
    const before = toRoot(useProgressStore.getState());
    expect(await restoreFromJson('{"state": {')).toEqual({ ok: false, reason: 'invalid-json' });
    expect(await AsyncStorage.getItem(PROGRESS_STORAGE_KEY)).toBe('current');
    expect(toRoot(useProgressStore.getState())).toEqual(before);
    expect(await listBackupKeys(PROGRESS_STORAGE_KEY)).toEqual([]);
  });

  it('a valid restore keeps the raw text it replaces as a safety copy', async () => {
    await AsyncStorage.setItem(PROGRESS_STORAGE_KEY, 'raw-before-restore');
    const result = await restoreFromJson(JSON.stringify(backupOf('restored')));
    expect(result.ok).toBe(true);
    const [newest] = await listBackupKeys(PROGRESS_STORAGE_KEY);
    expect(await AsyncStorage.getItem(newest!)).toBe('raw-before-restore');
    expect(useProgressStore.getState().profiles.map((p) => p.profileId)).toEqual(['p-restored']);
  });
});

describe('startOver', () => {
  it('with nothing stored: one default profile, and no safety copy because there was nothing to lose', async () => {
    await AsyncStorage.removeItem(PROGRESS_STORAGE_KEY);
    expect(await startOver()).toBe('ok');
    expect(useProgressStore.getState().profiles.map((p) => p.name)).toEqual(['Bé']);
    expect(await listBackupKeys(PROGRESS_STORAGE_KEY)).toEqual([]);
  });

  it('with data stored: the old raw data is copied before the new profile replaces it', async () => {
    await AsyncStorage.setItem(PROGRESS_STORAGE_KEY, 'old-child-data');
    expect(await startOver()).toBe('ok');
    const [newest] = await listBackupKeys(PROGRESS_STORAGE_KEY);
    expect(await AsyncStorage.getItem(newest!)).toBe('old-child-data');
    expect(useHydrationStatus.getState().backupKey).toBe(newest);
    expect(useHydrationStatus.getState().phase).toBe('ready');
  });
});

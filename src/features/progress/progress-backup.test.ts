import AsyncStorage from '@react-native-async-storage/async-storage';

import { applyLessonResult } from './apply-lesson-result';
import fixture from './fixtures/progress-v1.json';
import { listBackupKeys, waitForLastWrite } from './guarded-progress-storage';
import { exportProgressJson, importProgressJson } from './progress-backup';
import { createFreshInstallRoot } from './progress-actions';
import { useHydrationStatus } from './progress-hydration-status';
import { normalizeRoot } from './normalize-profile';
import { toRoot, useProgressStore } from './progress-store';
import { PROGRESS_STORAGE_KEY, PROGRESS_VERSION } from './progress-types';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const root = () => toRoot(useProgressStore.getState());
const fresh = createFreshInstallRoot('p-fresh', '2026-12-15T08:00:00.000Z');

beforeEach(async () => {
  await AsyncStorage.clear();
  useProgressStore.getState().replaceAll(fresh);
});

describe('progress backup', () => {
  it('round-trips: export → other device → import gives the same data', async () => {
    const full = normalizeRoot((fixture as { state?: unknown }).state ?? fixture);
    expect(full.profiles.length).toBeGreaterThan(0);
    useProgressStore.getState().replaceAll(full);
    const before = root();
    const text = exportProgressJson();

    useProgressStore.getState().replaceAll(fresh);
    expect(root()).not.toEqual(before);
    expect((await importProgressJson(text)).ok).toBe(true);
    expect(root()).toEqual(before);
  });

  it('the copy already holds its own date as "last backup"', async () => {
    const at = '2026-12-15T09:00:00.000Z';
    const text = exportProgressJson(at);
    expect(root().lastBackupAt).toBeNull(); // saved only once the copy really left the app
    await importProgressJson(text);
    expect(root().lastBackupAt).toBe(at);
  });

  it.each([
    ['broken JSON', '{"state": {', 'invalid-json'],
    ['unrelated JSON', '{"hello": 1}', 'not-progress'],
    ['no readable profile', JSON.stringify({ state: { profiles: [{}] }, version: 1 }), 'not-progress'],
    ['newer app version', JSON.stringify({ state: fresh, version: PROGRESS_VERSION + 1 }), 'newer-version'],
  ])('rejects %s and leaves progress untouched', async (_name, text, reason) => {
    const before = root();
    expect(await importProgressJson(text)).toEqual({ ok: false, reason });
    expect(root()).toEqual(before);
  });

  it('keeps a raw copy of the data it replaces, on every import', async () => {
    const backup = exportProgressJson();
    for (const raw of ['first', 'second']) {
      await AsyncStorage.setItem(PROGRESS_STORAGE_KEY, raw);
      await importProgressJson(backup);
      const [newest] = await listBackupKeys(PROGRESS_STORAGE_KEY);
      expect(await AsyncStorage.getItem(newest!)).toBe(raw);
    }
  });

  it('changes nothing when the safety copy cannot be written', async () => {
    const backup = exportProgressJson();
    useProgressStore.getState().addProfile('Bi');
    await AsyncStorage.setItem(PROGRESS_STORAGE_KEY, 'current');
    const before = root();
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('quota'));
    expect(await importProgressJson(backup)).toEqual({ ok: false, reason: 'backup-failed' });
    expect(root()).toEqual(before);
  });

  it('a restore that cannot be saved is rolled back and reported, not shown as done', async () => {
    const backup = exportProgressJson();
    useProgressStore.getState().addProfile('Bi');
    await waitForLastWrite();
    const before = root();
    const onDisk = await AsyncStorage.getItem(PROGRESS_STORAGE_KEY);
    const setItem = jest.mocked(AsyncStorage.setItem);
    setItem
      .mockImplementationOnce(setItem.getMockImplementation()!) // the raw safety copy still fits
      .mockRejectedValueOnce(new Error('quota'));
    expect(await importProgressJson(backup)).toEqual({ ok: false, reason: 'write-failed' });
    await waitForLastWrite();
    expect(root()).toEqual(before);
    expect(await AsyncStorage.getItem(PROGRESS_STORAGE_KEY)).toBe(onDisk);
  });

  it('flags a failed save for the banner and clears the flag once a save works', async () => {
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('quota'));
    useProgressStore.getState().addProfile('Bi');
    expect(await waitForLastWrite()).toBe(false);
    expect(useHydrationStatus.getState().writeFailed).toBe(true);
    useProgressStore.getState().addProfile('Bo');
    expect(await waitForLastWrite()).toBe(true);
    expect(useHydrationStatus.getState().writeFailed).toBe(false);
  });

  it('progress that was never saved is written first, so the safety copy includes it', async () => {
    const backup = exportProgressJson();
    const setItem = jest.mocked(AsyncStorage.setItem);
    setItem.mockRejectedValueOnce(new Error('quota'));
    useProgressStore.getState().addProfile('Bi');
    await waitForLastWrite();
    const before = root();

    setItem.mockRejectedValueOnce(new Error('quota')); // still full → nothing changes
    expect(await importProgressJson(backup)).toEqual({ ok: false, reason: 'backup-failed' });
    expect(root()).toEqual(before);

    expect((await importProgressJson(backup)).ok).toBe(true);
    const [newest] = await listBackupKeys(PROGRESS_STORAGE_KEY);
    expect(JSON.parse((await AsyncStorage.getItem(newest!))!).state).toEqual(before);
  });

  it('accepts a bare progress object without the { state, version } envelope', async () => {
    const full = normalizeRoot((fixture as { state?: unknown }).state ?? fixture);
    expect((await importProgressJson(JSON.stringify(full))).ok).toBe(true);
    expect(root().profiles).toHaveLength(full.profiles.length);
  });

  it('refuses a backup with an unreadable profile instead of silently dropping that child', async () => {
    const good = normalizeRoot((fixture as { state?: unknown }).state ?? fixture).profiles[0]!;
    const text = JSON.stringify({ state: { profiles: [good, { name: 'no id' }] }, version: PROGRESS_VERSION });
    const before = root();
    expect((await importProgressJson(text)).ok).toBe(false);
    expect(root()).toEqual(before);
  });

  it('an import drops progress for content ids the bundle no longer has', async () => {
    const full = normalizeRoot((fixture as { state?: unknown }).state ?? fixture);
    const first = full.profiles[0]!;
    const withStale = {
      ...full,
      profiles: [
        {
          ...first,
          items: { ...first.items, 'letter-removed-in-update': { attempts: 3, mistakes: 1 } },
          stickers: [...first.stickers, { id: 'sticker-removed-in-update', unlockedAt: '2026-12-10T10:00:00.000Z', seen: true }],
        },
        ...full.profiles.slice(1),
      ],
    };
    expect((await importProgressJson(JSON.stringify(withStale))).ok).toBe(true);
    const restored = root().profiles.find((p) => p.profileId === first.profileId)!;
    expect(restored.items['letter-removed-in-update']).toBeUndefined();
    expect(restored.stickers.map((s) => s.id)).not.toContain('sticker-removed-in-update');
    expect(restored.items).toEqual(first.items);
  });

  it('after an import, the restored active profile keeps recording lessons', async () => {
    const full = normalizeRoot((fixture as { state?: unknown }).state ?? fixture);
    await importProgressJson(JSON.stringify({ state: full, version: PROGRESS_VERSION }));
    const before = root();
    const id = before.activeProfileId!;
    const after = applyLessonResult(before, {
      sessionId: 'after-import', itemId: 'letter-a', stars: 2, mistakes: 0, now: '2026-12-16T08:00:00.000Z',
    });
    expect(after.profiles.find((p) => p.profileId === id)!.totalStars)
      .toBe(before.profiles.find((p) => p.profileId === id)!.totalStars + 2);
  });
});

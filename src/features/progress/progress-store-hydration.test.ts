/**
 * Hydration safety of the persisted store (AsyncStorage mock, fresh module per test):
 * corrupt data → backup + recovery, no default profile, nothing overwritten;
 * empty storage → one default profile; newer version → read-only.
 */
import fixture from './fixtures/progress-v1.json';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/features/diagnostics/diag-log', () => ({ diag: jest.fn() }));

type Storage = typeof import('@react-native-async-storage/async-storage').default;

async function loadWith(stored: string | null) {
  jest.resetModules();
  const mod = require('@react-native-async-storage/async-storage');
  const storage: Storage = mod.default ?? mod;
  await storage.clear();
  if (stored !== null) await storage.setItem('abc-progress', stored);
  const store = require('./progress-store') as typeof import('./progress-store');
  const status = require('./progress-hydration-status') as typeof import('./progress-hydration-status');
  for (let i = 0; i < 20 && status.useHydrationStatus.getState().phase === 'hydrating'; i++) {
    await new Promise((r) => setTimeout(r, 5));
  }
  await new Promise((r) => setTimeout(r, 20)); // let async backup/write settle
  return { storage, store: store.useProgressStore, status: status.useHydrationStatus.getState() };
}

describe('progress store hydration', () => {
  it('corrupt JSON → recovery with raw backup, no default profile, original untouched', async () => {
    const { storage, store, status } = await loadWith('{"state": {broken');
    expect(status.phase).toBe('recovery');
    expect(store.getState().profiles).toEqual([]);
    expect(status.backupKey).toMatch(/^abc-progress\.backup\.\d+$/);
    expect(await storage.getItem(status.backupKey!)).toBe('{"state": {broken');
    store.getState().addProfile('X'); // in-memory change must NOT reach disk while read-only
    await new Promise((r) => setTimeout(r, 10));
    expect(await storage.getItem('abc-progress')).toBe('{"state": {broken');
  });

  it.each([
    ['wrong shape (no profiles array)', '{"state":{"hello":1},"version":1}'],
    ['unreadable profile (numeric id)', '{"state":{"profiles":[{"profileId":42,"name":"Bin"}]},"version":1}'],
    ['not an object', '{"state":"oops","version":1}'],
    ['JSON null', 'null'],
    ['envelope without state', '{"version":1}'],
    ['bare root without envelope', '{"profiles":[{"profileId":"p-a","name":"A"}]}'],
    ['duplicate profile ids', '{"state":{"profiles":[{"profileId":"a"},{"profileId":"a"}]},"version":1}'],
  ])('valid JSON but %s → recovery + backup, original untouched', async (_label, blob) => {
    const { storage, store, status } = await loadWith(blob);
    expect(status.phase).toBe('recovery');
    expect(status.backupKey).not.toBeNull();
    store.getState().addProfile('X');
    await new Promise((r) => setTimeout(r, 10));
    expect(await storage.getItem('abc-progress')).toBe(blob);
  });

  it('start over is refused while the raw data has no backup (e.g. quota full)', async () => {
    const { storage, store } = await loadWith('{broken');
    const status = require('./progress-hydration-status') as typeof import('./progress-hydration-status');
    const actions = require('./progress-recovery-actions') as typeof import('./progress-recovery-actions');
    // simulate: the first backup attempt at hydrate failed (no backup key, none stored)
    const backups = (await storage.getAllKeys()).filter((k) => k.startsWith('abc-progress.backup.'));
    await storage.multiRemove(backups);
    status.setHydrationStatus({ backupKey: null });
    jest.spyOn(storage, 'setItem').mockRejectedValueOnce(new Error('QuotaExceededError'));
    await expect(actions.startOver()).resolves.toBe('backup-failed');
    expect(store.getState().profiles).toEqual([]);
    expect(await storage.getItem('abc-progress')).toBe('{broken');
    // once backing up works again, start over proceeds and the backup is kept
    await expect(actions.startOver()).resolves.toBe('ok');
    const key = status.useHydrationStatus.getState().backupKey!;
    expect(await storage.getItem(key)).toBe('{broken');
    expect(store.getState().profiles).toHaveLength(1);
  });

  it.each(['start over', 'restore'])('%s that cannot be saved stays in recovery, the original stays protected', async (action) => {
    const { storage, store } = await loadWith('{broken');
    const { useHydrationStatus } = require('./progress-hydration-status') as typeof import('./progress-hydration-status');
    const actions = require('./progress-recovery-actions') as typeof import('./progress-recovery-actions');
    const run = () => (action === 'restore' ? actions.restoreFromJson(JSON.stringify(fixture)) : actions.startOver());

    jest.spyOn(storage, 'setItem').mockRejectedValueOnce(new Error('QuotaExceededError'));
    const failed = await run();
    expect(typeof failed === 'string' ? failed : !failed.ok && failed.reason).toBe('write-failed');
    expect(useHydrationStatus.getState().phase).toBe('recovery'); // the app never opened in between
    expect(store.getState().profiles).toEqual([]);
    store.getState().addProfile('X'); // still read-only
    await new Promise((r) => setTimeout(r, 10));
    expect(await storage.getItem('abc-progress')).toBe('{broken');

    await run(); // space again
    expect(useHydrationStatus.getState().phase).toBe('ready');
    expect(JSON.parse((await storage.getItem('abc-progress'))!).state.profiles).toEqual(store.getState().profiles);
  });

  it('empty storage (fresh install) → exactly one default "Bé" profile, persisted', async () => {
    const { storage, store, status } = await loadWith(null);
    expect(status.phase).toBe('ready');
    expect(store.getState().profiles.map((p) => p.name)).toEqual(['Bé']);
    expect(store.getState().activeProfileId).toBe(store.getState().profiles[0]!.profileId);
    expect(JSON.parse((await storage.getItem('abc-progress'))!).state.profiles).toHaveLength(1);
  });

  it('valid v1 data hydrates unchanged and does not get a default profile', async () => {
    const { store, status } = await loadWith(JSON.stringify(fixture));
    expect(status.phase).toBe('ready');
    expect(store.getState().profiles.map((p) => p.profileId)).toEqual(['p-bin', 'p-na']);
  });

  describe('celebration ack and "new" marks (persisted store)', () => {
    // Fixture: p-bin (active) waits for sticker-ao. Here p-na (not active) also waits for a sticker.
    const storedWithNaSticker = () => {
      const root = JSON.parse(JSON.stringify(fixture)) as {
        state: { profiles: Record<string, unknown>[] };
        version: number;
      };
      root.state.profiles[1]!.stickers = [{ id: 'sticker-mat-trang', unlockedAt: '2026-12-10T10:00:00.000Z', seen: false }];
      root.state.profiles[1]!.pendingCelebrations = ['sticker-mat-trang'];
      return JSON.stringify(root);
    };

    it('ackCelebration removes the id from the active profile only; repeats and foreign ids are no-ops', async () => {
      const { store } = await loadWith(storedWithNaSticker());
      const naBefore = store.getState().profiles[1];
      store.getState().ackCelebration('sticker-ao');
      const bin = store.getState().profiles[0]!;
      expect(bin.pendingCelebrations).toEqual([]);
      expect(bin.stickers.map((s) => s.id)).toEqual(['sticker-huy-chuong', 'sticker-ao']);
      expect(bin.stickers[1]!.seen).toBe(false); // ack keeps the "new" mark for the album
      expect(store.getState().profiles[1]).toBe(naBefore);

      const afterAck = store.getState().profiles;
      store.getState().ackCelebration('sticker-ao'); // double tap
      store.getState().ackCelebration('sticker-mat-trang'); // waits on p-na, not on the active profile
      expect(store.getState().profiles).toBe(afterAck); // no state change at all
    });

    it('markStickersSeen clears "new" marks on the active profile only and keeps the queue', async () => {
      const { store } = await loadWith(storedWithNaSticker());
      store.getState().markStickersSeen();
      const [bin, na] = store.getState().profiles;
      expect(bin!.stickers.every((s) => s.seen)).toBe(true);
      expect(bin!.pendingCelebrations).toEqual(['sticker-ao']); // seen ≠ ack
      expect(na!.stickers[0]!.seen).toBe(false);

      const afterSeen = store.getState().profiles;
      store.getState().markStickersSeen();
      expect(store.getState().profiles).toBe(afterSeen);
    });

    it('ack and seen marks survive persist + hydrate again, the other profile keeps its queue', async () => {
      const first = await loadWith(storedWithNaSticker());
      first.store.getState().ackCelebration('sticker-ao');
      first.store.getState().markStickersSeen();
      await new Promise((r) => setTimeout(r, 10));
      const saved = await first.storage.getItem('abc-progress');

      const second = await loadWith(saved);
      expect(second.status.phase).toBe('ready');
      const [bin, na] = second.store.getState().profiles;
      expect(bin!.pendingCelebrations).toEqual([]);
      expect(bin!.stickers.every((s) => s.seen)).toBe(true);
      expect(na!.pendingCelebrations).toEqual(['sticker-mat-trang']);
    });
  });

  it('newer stored version → read-only, stored blob preserved', async () => {
    const newer = JSON.stringify({ ...fixture, version: 2 });
    const { storage, store, status } = await loadWith(newer);
    expect(status.newerVersion).toBe(true);
    store.getState().selectProfile('p-na');
    await new Promise((r) => setTimeout(r, 10));
    expect(await storage.getItem('abc-progress')).toBe(newer);

    // Restoring a copy would overwrite the newer data: refused, still read-only.
    const backup = require('./progress-backup') as typeof import('./progress-backup');
    expect(await backup.importProgressJson(JSON.stringify(fixture))).toEqual({ ok: false, reason: 'read-only' });
    expect(await storage.getItem('abc-progress')).toBe(newer);
    const { useHydrationStatus } = require('./progress-hydration-status') as typeof import('./progress-hydration-status');
    expect(useHydrationStatus.getState().newerVersion).toBe(true);
  });
});

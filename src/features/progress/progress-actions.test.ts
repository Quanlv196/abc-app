import {
  addUsageSeconds,
  createFreshInstallRoot,
  createProfile,
  deleteProfile,
  extendToday,
  recordConfusion,
  recordItemAttempt,
  selectProfile,
  setTraceDifficulty,
  updateSettings,
} from './progress-actions';
import { AVATAR_COLORS, createEmptyRoot } from './progress-defaults';
import { sanitizeProgress } from './sanitize-progress';

const NOW = '2026-12-14T08:00:00.000Z';

describe('progress actions', () => {
  it('fresh install root has one active "Bé" profile', () => {
    const root = createFreshInstallRoot('p1', NOW);
    expect(root.profiles).toHaveLength(1);
    expect(root.profiles[0]).toMatchObject({ profileId: 'p1', name: 'Bé', avatarColor: AVATAR_COLORS[0], totalStars: 0 });
    expect(root.activeProfileId).toBe('p1');
  });

  it('creates up to 3 profiles with distinct colours, then no-ops', () => {
    let root = createEmptyRoot();
    for (const id of ['a', 'b', 'c', 'd']) root = createProfile(root, { profileId: id, name: id, now: NOW });
    expect(root.profiles.map((p) => p.profileId)).toEqual(['a', 'b', 'c']);
    expect(new Set(root.profiles.map((p) => p.avatarColor)).size).toBe(3);
  });

  it('ignores duplicate ids and blank names fall back to "Bé"', () => {
    let root = createProfile(createEmptyRoot(), { profileId: 'a', name: '   ', now: NOW });
    expect(root.profiles[0]!.name).toBe('Bé');
    const same = createProfile(root, { profileId: 'a', now: NOW });
    expect(same).toBe(root);
  });

  it('selectProfile only selects existing profiles', () => {
    const root = createFreshInstallRoot('p1', NOW);
    expect(selectProfile(root, 'missing')).toBe(root);
    const two = createProfile(root, { profileId: 'p2', now: NOW });
    expect(selectProfile(two, 'p2').activeProfileId).toBe('p2');
  });

  it('recordItemAttempt counts attempts and mistakes on the active profile only', () => {
    let root = createProfile(createFreshInstallRoot('p1', NOW), { profileId: 'p2', now: NOW });
    root = recordItemAttempt(root, 'letter-a', true);
    root = recordItemAttempt(root, 'letter-a', false);
    expect(root.profiles[0]!.items['letter-a']).toEqual({ attempts: 2, mistakes: 1 });
    expect(root.profiles[1]!.items).toEqual({});
  });

  it('recordConfusion counts the real (asked, picked) pair and a mistake on the asked item', () => {
    let root = createProfile(createFreshInstallRoot('p1', NOW), { profileId: 'p2', now: NOW });
    root = recordItemAttempt(root, 'letter-b', true);
    root = recordConfusion(root, 'letter-b', 'letter-d');
    root = recordConfusion(root, 'letter-b', 'letter-d');
    root = recordConfusion(root, 'letter-d', 'letter-b');
    expect(root.profiles[0]!.confusions).toEqual({ 'letter-b|letter-d': 2, 'letter-d|letter-b': 1 });
    expect(root.profiles[0]!.items).toEqual({
      'letter-b': { attempts: 1, mistakes: 2 },
      'letter-d': { attempts: 0, mistakes: 1 },
    });
    expect(root.profiles[1]!.confusions).toEqual({});
    expect(sanitizeProgress(root)).toEqual(root); // survives the next app start
  });

  it('recording is a no-op without an active profile', () => {
    const root = createEmptyRoot();
    expect(recordItemAttempt(root, 'letter-a', true)).toBe(root);
    expect(recordConfusion(root, 'letter-a', 'letter-b')).toBe(root);
  });
});

describe('parent area actions', () => {
  const three = () => {
    let root = createFreshInstallRoot('a', NOW);
    for (const id of ['b', 'c']) root = createProfile(root, { profileId: id, name: id, now: NOW });
    return root;
  };

  it('deleting the active profile hands over to the first one left, then to nobody', () => {
    let root = deleteProfile(three(), 'a');
    expect([root.profiles.map((p) => p.profileId), root.activeProfileId]).toEqual([['b', 'c'], 'b']);
    root = deleteProfile(deleteProfile(root, 'b'), 'c');
    expect([root.profiles, root.activeProfileId]).toEqual([[], null]);
  });

  it('deleting another profile keeps the active one; an unknown id changes nothing', () => {
    const root = three();
    expect(deleteProfile(root, 'b').activeProfileId).toBe('a');
    expect(deleteProfile(root, 'x')).toBe(root);
  });

  it('a new profile takes the colour the deleted one freed', () => {
    const root = createProfile(deleteProfile(three(), 'b'), { profileId: 'd', now: NOW });
    expect(root.profiles.at(-1)!.avatarColor).toBe(AVATAR_COLORS[1]);
  });

  it('trace difficulty is per profile, settings are shared', () => {
    const root = three();
    const easy = setTraceDifficulty(root, 'b', 'easy');
    expect(easy.profiles.map((p) => p.traceDifficulty)).toEqual(['normal', 'easy', 'normal']);
    expect(setTraceDifficulty(easy, 'b', 'easy')).toBe(easy);
    expect(updateSettings(root, { dailyLimitMinutes: 20 }).settings).toEqual({ dailyLimitMinutes: 20, sfxEnabled: true });
  });

  it('usage adds up per day', () => {
    let root = addUsageSeconds(createEmptyRoot(), '2026-12-14', 15);
    root = addUsageSeconds(addUsageSeconds(root, '2026-12-15', 15), '2026-12-15', 7);
    expect(root.device.dailySeconds).toEqual({ '2026-12-14': 15, '2026-12-15': 22 });
    expect(addUsageSeconds(root, '2026-12-15', 0)).toBe(root);
  });

  it('extensions add up on the same day and need a limit', () => {
    const root = createEmptyRoot();
    expect(extendToday(root, '2026-12-15', 10)).toBe(root);
    const limited = extendToday(extendToday(updateSettings(root, { dailyLimitMinutes: 10 }), '2026-12-15', 10), '2026-12-15', 20);
    expect(limited.device.extraSeconds).toEqual({ '2026-12-15': 1800 });
  });
});

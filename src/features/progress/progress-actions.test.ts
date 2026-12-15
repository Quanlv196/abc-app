import { createFreshInstallRoot, createProfile, recordConfusion, recordItemAttempt, selectProfile } from './progress-actions';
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

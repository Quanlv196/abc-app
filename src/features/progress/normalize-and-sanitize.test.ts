import { normalizeProfile, normalizeRoot } from './normalize-profile';
import { createEmptyRoot } from './progress-defaults';
import { getKnownContentIds, sanitizeProgress } from './sanitize-progress';

describe('normalizeRoot', () => {
  it('returns an empty root for garbage input', () => {
    expect(normalizeRoot(null)).toEqual(createEmptyRoot());
    expect(normalizeRoot('x')).toEqual(createEmptyRoot());
    expect(normalizeRoot({ profiles: 'nope' })).toEqual(createEmptyRoot());
  });

  it('deep-defaults missing profile fields and fixes wrong types', () => {
    const p = normalizeProfile({ profileId: 'a', totalStars: -3, lessons: { 'letter-a': { bestStars: 5 } }, items: { x: { attempts: 2.7 } } });
    expect(p).toMatchObject({ profileId: 'a', name: 'Bé', totalStars: 0, lessons: {}, traceDifficulty: 'normal' });
    expect(p!.items.x).toEqual({ attempts: 2, mistakes: 0 });
    expect(p!.stickers).toEqual([]);
  });

  it('drops profiles without id, duplicate ids, and a dangling activeProfileId', () => {
    const root = normalizeRoot({ activeProfileId: 'ghost', profiles: [{ name: 'x' }, { profileId: 'a' }, { profileId: 'a' }] });
    expect(root.profiles.map((p) => p.profileId)).toEqual(['a']);
    expect(root.activeProfileId).toBeNull();
  });

  it('keeps the time limit off unless a positive number', () => {
    expect(normalizeRoot({ settings: { dailyLimitMinutes: 0 } }).settings.dailyLimitMinutes).toBeNull();
    expect(normalizeRoot({ settings: { dailyLimitMinutes: 15 } }).settings.dailyLimitMinutes).toBe(15);
  });
});

describe('sanitizeProgress', () => {
  it('drops lesson/sticker/pending/item/confusion ids unknown to the content', () => {
    const root = normalizeRoot({
      profiles: [
        {
          profileId: 'a',
          lessons: { 'letter-a': { bestStars: 3, completedAt: 't' }, 'letter-zz': { bestStars: 2, completedAt: 't' } },
          stickers: [{ id: 'sticker-ao', unlockedAt: 't', seen: true }, { id: 'sticker-gone', unlockedAt: 't', seen: false }],
          pendingCelebrations: ['sticker-gone', 'sticker-ao'],
          items: { 'number-3': { attempts: 1, mistakes: 0 }, 'number-99': { attempts: 1, mistakes: 0 } },
          confusions: { 'letter-a|letter-aw': 1, 'letter-a|letter-zz': 4, broken: 1 },
        },
      ],
    });
    const p = sanitizeProgress(root, getKnownContentIds()).profiles[0]!;
    expect(Object.keys(p.lessons)).toEqual(['letter-a']);
    expect(p.stickers.map((s) => s.id)).toEqual(['sticker-ao']);
    expect(p.pendingCelebrations).toEqual(['sticker-ao']);
    expect(Object.keys(p.items)).toEqual(['number-3']);
    expect(p.confusions).toEqual({ 'letter-a|letter-aw': 1 });
  });
});

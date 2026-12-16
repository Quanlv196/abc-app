import { getShapes, getStickers } from '@/content/content-loader';

import { applyLessonResult } from './apply-lesson-result';
import fixture from './fixtures/progress-v1.json';
import { normalizeProfile, normalizeRoot } from './normalize-profile';
import { createEmptyRoot, createProfileProgress } from './progress-defaults';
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
  it('old progress + a package without some of its ids: still works, nothing stale waits for screen 13', () => {
    const all = getKnownContentIds();
    const without = (ids: ReadonlySet<string>, gone: string) => new Set([...ids].filter((id) => id !== gone));
    const items = without(all.items, 'letter-aw');
    const root = sanitizeProgress(normalizeRoot(fixture.state), { items, lessons: items, stickers: without(all.stickers, 'sticker-ao') });
    const bin = root.profiles[0]!;
    expect(Object.keys(bin.lessons)).toEqual(['letter-a', 'number-3']);
    expect(bin.stickers.map((s) => s.id)).toEqual(['sticker-huy-chuong']);
    expect(bin.pendingCelebrations).toEqual([]);
    expect(bin.totalStars).toBe(26); // earned stars stay
    const now = new Date(2026, 11, 12, 12).toISOString();
    const next = applyLessonResult(root, { sessionId: 'new', itemId: 'letter-b', stars: 3, mistakes: 0, now });
    expect(next.profiles[0]).toMatchObject({ streakDays: 4, totalStars: 29 });
    expect(next.profiles[0]!.pendingCelebrations).toContain('sticker-qua-bong');
  });

  it('keeps everything a child did with shapes', () => {
    const shapeIds = getShapes().map((s) => s.id);
    expect(shapeIds).toHaveLength(12);
    const profile = {
      ...createProfileProgress('a', 'Bé', '#fff', 't'),
      totalStars: 36,
      lessons: Object.fromEntries(shapeIds.map((id) => [id, { bestStars: 3 as const, completedAt: 't' }])),
      items: Object.fromEntries(shapeIds.map((id) => [id, { attempts: 4, mistakes: 1 }])),
      confusions: { 'shape-tron|shape-elip': 2 },
      stickers: getStickers().filter((s) => s.order > 35).map(({ id }) => ({ id, unlockedAt: 't', seen: false })),
      pendingCelebrations: ['sticker-hinh-tron', 'sticker-hop-hinh'],
    };
    expect(profile.stickers).toHaveLength(13);
    // The way it comes back from storage when the app opens.
    const stored: unknown = JSON.parse(JSON.stringify({ ...createEmptyRoot(), activeProfileId: 'a', profiles: [profile] }));
    expect(sanitizeProgress(normalizeRoot(stored)).profiles[0]).toEqual(profile);
  });

  it('celebrates only owned stickers, each once', () => {
    const stickers = [{ id: 'sticker-ao', unlockedAt: 't', seen: false }];
    const pendingCelebrations = ['sticker-ao', 'sticker-cai-am', 'sticker-ao'];
    const root = normalizeRoot({ profiles: [{ profileId: 'a', stickers, pendingCelebrations }] });
    expect(sanitizeProgress(root).profiles[0]!.pendingCelebrations).toEqual(['sticker-ao']);
  });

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

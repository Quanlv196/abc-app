/**
 * Rewards through the real entry points (applyLessonResult / applyGameResult) with the
 * bundled content: what a child gets after each lesson or game.
 */
import { getLetters, getNumbers, getShapes, getStickers } from '@/content/content-loader';
import { applyGameResult } from '@/features/progress/apply-game-result';
import { applyLessonResult } from '@/features/progress/apply-lesson-result';
import { createFreshInstallRoot } from '@/features/progress/progress-actions';
import type { LessonStars, ProgressRoot } from '@/features/progress/progress-types';

/** Noon local time of a December 2026 day, as ISO. */
const noon = (day: number) => new Date(2026, 11, day, 12).toISOString();
const fresh = () => createFreshInstallRoot('p1', noon(1));
const child = (root: ProgressRoot) => root.profiles[0]!;
const ownedIds = (root: ProgressRoot) => child(root).stickers.map((s) => s.id);

const lesson = (root: ProgressRoot, itemId: string, stars: LessonStars = 3, day = 15, sessionId = `${itemId}-${day}-${stars}`) =>
  applyLessonResult(root, { sessionId, itemId, stars, mistakes: 0, now: noon(day) });
const game = (root: ProgressRoot, sessionId: string, stars: LessonStars = 3, day = 15) =>
  applyGameResult(root, { sessionId, stars, now: noon(day) });

describe('rewards after a lesson or game', () => {
  it('first lesson with 3 stars: its sticker and the first medal, new and waiting, in content order', () => {
    const p = child(lesson(fresh(), 'letter-a'));
    expect(p.stickers).toEqual([
      { id: 'sticker-ao', unlockedAt: noon(15), seen: false },
      { id: 'sticker-huy-chuong', unlockedAt: noon(15), seen: false },
    ]);
    expect(p.pendingCelebrations).toEqual(['sticker-ao', 'sticker-huy-chuong']);
    expect(p).toMatchObject({ streakDays: 1, lastActiveDate: '2026-12-15' });
  });

  it('1 star is not enough for the letter sticker; doing it again with 2 stars is', () => {
    const once = lesson(fresh(), 'letter-a', 1);
    expect(ownedIds(once)).toEqual(['sticker-huy-chuong']);
    expect(ownedIds(lesson(once, 'letter-a', 2))).toEqual(['sticker-huy-chuong', 'sticker-ao']);
  });

  it('a worse replay keeps the best stars and gives no sticker twice', () => {
    const replay = lesson(lesson(fresh(), 'letter-a', 3), 'letter-a', 1);
    expect(child(replay).lessons['letter-a']?.bestStars).toBe(3);
    expect(ownedIds(replay)).toEqual(['sticker-ao', 'sticker-huy-chuong']);
    expect(child(replay).pendingCelebrations).toHaveLength(2);
  });

  it('the same session twice changes nothing', () => {
    const once = lesson(fresh(), 'letter-a');
    expect(lesson(once, 'letter-a')).toBe(once);
  });

  it('a game adds stars and keeps the streak going, but is not a lesson', () => {
    const after = game(lesson(fresh(), 'letter-a', 3, 14), 'g1', 2, 15);
    expect(child(after)).toMatchObject({ totalStars: 5, streakDays: 2, lastActiveDate: '2026-12-15' });
    expect(Object.keys(child(after).lessons)).toEqual(['letter-a']);
    expect(ownedIds(game(fresh(), 'g1'))).toEqual([]);
  });

  it('milestone: 5 days in a row, a missed day starts over', () => {
    let root = fresh();
    for (const day of [1, 2, 3, 4]) root = game(root, `g${day}`, 1, day);
    const missed = game(root, 'g6', 1, 6);
    expect(child(missed).streakDays).toBe(1);
    expect(ownedIds(missed)).toEqual([]);
    expect(ownedIds(game(root, 'g5', 1, 5))).toEqual(['sticker-ten-lua']);
  });

  it('milestone: 100 stars, also when a game brings the last ones', () => {
    let root = fresh();
    for (let i = 0; i < 33; i++) root = game(root, `g${i}`);
    expect(child(root).totalStars).toBe(99);
    expect(ownedIds(root)).toEqual([]);
    expect(ownedIds(game(root, 'last', 1))).toEqual(['sticker-vuong-mien']);
  });

  it('milestone: all numbers; milestone: 10 lessons with 3 stars', () => {
    const numbers = getNumbers().map((n) => n.id);
    const allButOne = numbers.slice(0, -1).reduce((root, id) => lesson(root, id, 1), fresh());
    expect(ownedIds(allButOne)).not.toContain('sticker-cau-vong');
    expect(ownedIds(lesson(allButOne, numbers.at(-1)!, 1))).toContain('sticker-cau-vong');

    const nine = numbers.slice(0, 9).reduce((root, id) => lesson(root, id), fresh());
    expect(ownedIds(nine)).not.toContain('sticker-trai-tim');
    expect(ownedIds(lesson(nine, numbers[9]!))).toContain('sticker-trai-tim');
  });

  it('shapes: 2 stars open the sticker of that shape, all twelve open the shapes box', () => {
    const shapes = getShapes().map((s) => s.id);
    expect(ownedIds(lesson(fresh(), 'shape-tron', 1))).not.toContain('sticker-hinh-tron');
    const eleven = shapes.slice(0, -1).reduce((root, id) => lesson(root, id, 2), fresh());
    expect(ownedIds(eleven).filter((id) => id.startsWith('sticker-hinh-'))).toHaveLength(11);
    expect(ownedIds(eleven)).not.toContain('sticker-hop-hinh');
    expect(ownedIds(lesson(eleven, shapes.at(-1)!, 1))).toContain('sticker-hop-hinh');
  });

  it('everything learned with 3 stars over 5 days opens all 48 stickers, each once', () => {
    const items = [...getLetters(), ...getNumbers(), ...getShapes()];
    const root = items.reduce((r, item, i) => lesson(r, item.id, 3, 1 + Math.floor(i / 11)), fresh());
    expect([...ownedIds(root)].sort()).toEqual(getStickers().map((s) => s.id).sort());
    expect(child(root).pendingCelebrations).toEqual(ownedIds(root));
  });
});

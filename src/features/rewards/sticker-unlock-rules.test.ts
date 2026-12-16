import type { StickerDef, StickerUnlock } from '@/content/rewards-content-types';
import { createProfileProgress } from '@/features/progress/progress-defaults';
import type { LessonStars, ProfileProgress } from '@/features/progress/progress-types';

import { evaluateNewStickers, type RewardsCatalog } from './sticker-unlock-rules';

const letterIds = ['letter-a', 'letter-b'];
const numberIds = ['number-0', 'number-1'];
const shapeIds = ['shape-tron', 'shape-vuong'];

function sticker(id: string, order: number, unlock: StickerUnlock): StickerDef {
  return {
    id, order, unlock, name: id, category: 'cot-moc', image: '', lockedImage: '',
    nameAudio: { file: '', text: '', duration: 1 },
  };
}

/** Catalog with a single sticker "s" opened by the given rule. */
const catalogOf = (unlock: object): RewardsCatalog => ({
  stickers: [sticker('s', 1, { description: '', ...unlock } as StickerUnlock)],
  letterIds,
  numberIds,
  shapeIds,
});

function profile(stars: Record<string, LessonStars> = {}, over: Partial<ProfileProgress> = {}): ProfileProgress {
  const lessons = Object.fromEntries(Object.entries(stars).map(([id, bestStars]) => [id, { bestStars, completedAt: 't' }]));
  return { ...createProfileProgress('p', 'Bé', '#fff', 't'), lessons, ...over };
}

const opens = (unlock: object, p: ProfileProgress) => evaluateNewStickers(p, catalogOf(unlock)).length === 1;

describe('evaluateNewStickers', () => {
  it('lesson_completed: that lesson, with at least minStars (default 1)', () => {
    const rule = { type: 'lesson_completed', lessonId: 'letter-a', minStars: 2 };
    expect(opens(rule, profile())).toBe(false);
    expect(opens(rule, profile({ 'letter-a': 1 }))).toBe(false);
    expect(opens(rule, profile({ 'letter-b': 3 }))).toBe(false);
    expect(opens(rule, profile({ 'letter-a': 2 }))).toBe(true);
    expect(opens({ ...rule, minStars: undefined }, profile({ 'letter-a': 1 }))).toBe(true);
  });

  it('lessons_completed counts only lessons that exist in the content', () => {
    const rule = { type: 'lessons_completed', count: 2 };
    expect(opens(rule, profile({ 'letter-a': 1, 'letter-gone': 3 }))).toBe(false);
    expect(opens(rule, profile({ 'letter-a': 1, 'number-1': 1 }))).toBe(true);
    expect(opens(rule, profile({ 'letter-a': 1, 'shape-tron': 1 }))).toBe(true);
  });

  it('all_numbers_completed / all_letters_completed / all_shapes_completed need every one of them', () => {
    expect(opens({ type: 'all_numbers_completed' }, profile({ 'number-0': 1, 'letter-a': 1 }))).toBe(false);
    expect(opens({ type: 'all_numbers_completed' }, profile({ 'number-0': 1, 'number-1': 1 }))).toBe(true);
    expect(opens({ type: 'all_letters_completed' }, profile({ 'letter-a': 3 }))).toBe(false);
    expect(opens({ type: 'all_letters_completed' }, profile({ 'letter-a': 3, 'letter-b': 1 }))).toBe(true);
    expect(opens({ type: 'all_shapes_completed' }, profile({ 'shape-tron': 3 }))).toBe(false);
    expect(opens({ type: 'all_shapes_completed' }, profile({ 'shape-tron': 3, 'shape-vuong': 1 }))).toBe(true);
  });

  it('an empty list of letters or shapes is not "all learned"', () => {
    const noLetters = { ...catalogOf({ type: 'all_letters_completed' }), letterIds: [] };
    const noShapes = { ...catalogOf({ type: 'all_shapes_completed' }), shapeIds: [] };
    expect(evaluateNewStickers(profile(), noLetters)).toEqual([]);
    expect(evaluateNewStickers(profile(), noShapes)).toEqual([]);
  });

  it('streak_days and total_stars open exactly at the count', () => {
    expect(opens({ type: 'streak_days', count: 5 }, profile({}, { streakDays: 4 }))).toBe(false);
    expect(opens({ type: 'streak_days', count: 5 }, profile({}, { streakDays: 5 }))).toBe(true);
    expect(opens({ type: 'total_stars', count: 100 }, profile({}, { totalStars: 99 }))).toBe(false);
    expect(opens({ type: 'total_stars', count: 100 }, profile({}, { totalStars: 100 }))).toBe(true);
  });

  it('three_star_lessons counts only known lessons with 3 stars', () => {
    const rule = { type: 'three_star_lessons', count: 2 };
    expect(opens(rule, profile({ 'letter-a': 3, 'letter-b': 2, 'letter-gone': 3 }))).toBe(false);
    expect(opens(rule, profile({ 'letter-a': 3, 'number-0': 3 }))).toBe(true);
    expect(opens(rule, profile({ 'letter-a': 3, 'shape-tron': 3 }))).toBe(true);
  });

  it('an unknown rule type never opens and does not block the other stickers', () => {
    const catalog: RewardsCatalog = {
      letterIds,
      numberIds,
      shapeIds,
      stickers: [
        sticker('future', 1, { type: 'moon_phase', description: '' } as unknown as StickerUnlock),
        sticker('first', 2, { type: 'lessons_completed', count: 1, description: '' }),
      ],
    };
    expect(evaluateNewStickers(profile({ 'letter-a': 1 }), catalog)).toEqual(['first']);
  });

  it('never returns a sticker the child already has', () => {
    const owned = { stickers: [{ id: 's', unlockedAt: 't', seen: true }] };
    expect(opens({ type: 'lessons_completed', count: 1 }, profile({ 'letter-a': 3 }, owned))).toBe(false);
  });
});

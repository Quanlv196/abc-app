import { getRewards } from '@/content/content-loader';
import { starsFromRule } from '@/features/rewards/star-rules';

import { applyGameResult } from './apply-game-result';
import { applyLessonResult } from './apply-lesson-result';
import { createFreshInstallRoot, createProfile } from './progress-actions';
import { APPLIED_SESSIONS_LIMIT, createEmptyRoot } from './progress-defaults';

const NOW = '2026-12-15T08:00:00.000Z';

describe('applyGameResult', () => {
  it.each([[0, 3], [1, 2], [2, 2], [3, 1], [10, 1]])('%i mistakes add %i stars', (mistakes, expected) => {
    const stars = starsFromRule(mistakes, getRewards().stars.rule);
    const root = applyGameResult(createFreshInstallRoot('p1', NOW), { sessionId: 'g1', stars, now: NOW });
    expect(root.profiles[0]!.totalStars).toBe(expected);
    expect(root.appliedSessions).toEqual(['g1']);
  });

  it('applying the same session twice equals once', () => {
    const once = applyGameResult(createFreshInstallRoot('p1', NOW), { sessionId: 'g1', stars: 2, now: NOW });
    expect(applyGameResult(once, { sessionId: 'g1', stars: 2, now: NOW })).toBe(once);
  });

  it('adds to lesson stars, touches neither lessons nor other profiles', () => {
    let root = createProfile(createFreshInstallRoot('p1', NOW), { profileId: 'p2', now: NOW });
    root = applyLessonResult(root, { sessionId: 'l1', itemId: 'letter-a', stars: 3, mistakes: 0, now: NOW });
    const after = applyGameResult(root, { sessionId: 'g1', stars: 1, now: NOW });
    expect(after.profiles[0]).toEqual({ ...root.profiles[0], totalStars: 4 });
    expect(after.profiles[1]).toBe(root.profiles[1]);
  });

  it('is a no-op without an active profile', () => {
    const root = createEmptyRoot();
    expect(applyGameResult(root, { sessionId: 'g1', stars: 3, now: NOW })).toBe(root);
  });

  it('keeps only the last APPLIED_SESSIONS_LIMIT session ids, and recent ones still block a repeat', () => {
    let root = createFreshInstallRoot('p1', NOW);
    for (let i = 0; i < APPLIED_SESSIONS_LIMIT + 5; i++) {
      root = applyGameResult(root, { sessionId: `g${i}`, stars: 1, now: NOW });
    }
    expect(root.appliedSessions).toHaveLength(APPLIED_SESSIONS_LIMIT);
    expect(root.appliedSessions[0]).toBe(`g5`);
    expect(root.appliedSessions.at(-1)).toBe(`g${APPLIED_SESSIONS_LIMIT + 4}`);
    const recent = `g${APPLIED_SESSIONS_LIMIT + 4}`;
    expect(applyGameResult(root, { sessionId: recent, stars: 1, now: NOW })).toBe(root);
  });
});

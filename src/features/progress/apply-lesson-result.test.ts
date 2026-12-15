import { applyLessonResult, type LessonResult } from './apply-lesson-result';
import { newSessionId } from './apply-session-once';
import { createFreshInstallRoot, createProfile } from './progress-actions';
import { APPLIED_SESSIONS_LIMIT, createEmptyRoot } from './progress-defaults';

const NOW = '2026-12-15T08:00:00.000Z';
const LATER = '2026-12-16T08:00:00.000Z';
const result = (over: Partial<LessonResult> = {}): LessonResult => ({
  sessionId: 's1', itemId: 'letter-a', stars: 2, mistakes: 1, now: NOW, ...over,
});

describe('applyLessonResult', () => {
  it('records stars, best result, attempts and the session on the active profile only', () => {
    const root = createProfile(createFreshInstallRoot('p1', NOW), { profileId: 'p2', now: NOW });
    const after = applyLessonResult(root, result());
    expect(after.profiles[0]).toMatchObject({
      totalStars: 2,
      lessons: { 'letter-a': { bestStars: 2, completedAt: NOW } },
      items: { 'letter-a': { attempts: 1, mistakes: 1 } },
    });
    expect(after.profiles[1]).toBe(root.profiles[1]);
    expect(after.appliedSessions).toEqual(['s1']);
  });

  it('applying the same session twice equals once', () => {
    const once = applyLessonResult(createFreshInstallRoot('p1', NOW), result());
    expect(applyLessonResult(once, result({ stars: 3 }))).toBe(once);
  });

  it('keeps the best stars over replays, always adds earned stars', () => {
    let root = createFreshInstallRoot('p1', NOW);
    root = applyLessonResult(root, result({ sessionId: 'a', stars: 3, mistakes: 0 }));
    root = applyLessonResult(root, result({ sessionId: 'b', stars: 1, mistakes: 5, now: LATER }));
    expect(root.profiles[0]).toMatchObject({
      totalStars: 4,
      lessons: { 'letter-a': { bestStars: 3, completedAt: LATER } },
      items: { 'letter-a': { attempts: 2, mistakes: 5 } },
    });
  });

  it('remembers only the latest sessions', () => {
    let root = createFreshInstallRoot('p1', NOW);
    for (let i = 0; i < APPLIED_SESSIONS_LIMIT + 5; i++) root = applyLessonResult(root, result({ sessionId: `s${i}` }));
    expect(root.appliedSessions).toHaveLength(APPLIED_SESSIONS_LIMIT);
    expect(root.appliedSessions.at(-1)).toBe(`s${APPLIED_SESSIONS_LIMIT + 4}`);
  });

  it('is a no-op without an active profile', () => {
    const root = createEmptyRoot();
    expect(applyLessonResult(root, result())).toBe(root);
  });

  it('session ids are unique', () => {
    expect(new Set(Array.from({ length: 200 }, newSessionId)).size).toBe(200);
  });

  it('a new lesson leaves the other lessons and their stats as they were', () => {
    const first = applyLessonResult(createFreshInstallRoot('p1', NOW), result({ itemId: 'letter-a', stars: 3, mistakes: 0 }));
    const second = applyLessonResult(first, result({ sessionId: 's2', itemId: 'letter-c', stars: 1, mistakes: 4, now: LATER }));
    expect(second.profiles[0]).toMatchObject({
      totalStars: 4,
      lessons: { 'letter-a': { bestStars: 3, completedAt: NOW }, 'letter-c': { bestStars: 1, completedAt: LATER } },
      items: { 'letter-a': { attempts: 1, mistakes: 0 }, 'letter-c': { attempts: 1, mistakes: 4 } },
    });
  });
});

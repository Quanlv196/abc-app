/**
 * What every game reads from and writes to the ACTIVE profile: the items it has learned
 * (lesson keys), and the stars of a finished game, saved once per `sessionId`.
 */
import { getRewards } from '@/content/content-loader';
import { useProgressStore } from '@/features/progress/progress-store';
import type { LessonStars } from '@/features/progress/progress-types';
import { starsFromRule } from '@/features/rewards/star-rules';

export function learnedIdsOfActiveProfile(): Set<string> {
  const { profiles, activeProfileId } = useProgressStore.getState();
  return new Set(Object.keys(profiles.find((p) => p.profileId === activeProfileId)?.lessons ?? {}));
}

/** Stars for `mistakes` (rewards.json rule), added to the profile; a repeated `sessionId` adds nothing. */
export function saveGameStars(sessionId: string, mistakes: number): LessonStars {
  const stars = starsFromRule(mistakes, getRewards().stars.rule);
  useProgressStore.getState().applyGameResult({ sessionId, stars, now: new Date().toISOString() });
  return stars;
}

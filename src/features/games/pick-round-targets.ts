/**
 * The item each round of a game asks about (pure).
 */
import type { Rng } from './game-types';

/** Random targets; the same one never comes twice in a row (unless it is the only one). */
export function pickTargets<T>(pool: readonly T[], rounds: number, rng: Rng): T[] {
  const targets: T[] = [];
  for (let i = 0; i < rounds; i++) {
    const options = pool.length > 1 ? pool.filter((item) => item !== targets[i - 1]) : pool;
    const target = options[Math.floor(rng() * options.length)];
    if (target) targets.push(target);
  }
  return targets;
}

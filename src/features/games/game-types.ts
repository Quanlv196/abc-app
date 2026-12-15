/**
 * Types of the two "choose an answer" games (screens "Nghe và chọn", "Đếm và chọn").
 */
import type { LearningItem } from '@/content/content-types';

/** One question: the right answer and the cards on screen (answer included, shuffled). */
export interface GameRound {
  target: LearningItem;
  choices: LearningItem[];
}

/** Random number source in [0, 1): `Math.random` in the app, seeded in tests. */
export type Rng = () => number;

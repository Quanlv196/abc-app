/**
 * Types of the "choose an answer" games ("Nghe và chọn", "Đếm và chọn", "Tìm đồ vật").
 */
import type { LearningItem } from '@/content/content-types';
import type { ShapeExample } from '@/content/shape-content-types';

/** One question: the right answer and the cards on screen (answer included, shuffled). */
export interface GameRound {
  target: LearningItem;
  choices: LearningItem[];
  /** "Tìm đồ vật": the object shown on each card, by the card's shape id. */
  objects?: Readonly<Record<string, ShapeExample>>;
}

/** Random number source in [0, 1): `Math.random` in the app, seeded in tests. */
export type Rng = () => number;

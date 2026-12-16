/**
 * Types of `content/rewards.json`: star rule, sticker categories and stickers with their
 * unlock rule. (`bonusSticker` and `nextStickerHint` are not read: backlog.)
 */
import type { AudioClip } from './content-types';

/** When a sticker opens. `celebrateVoice` (milestones): voice id also spoken on screen 13. */
export type StickerUnlock = { description: string; celebrateVoice?: string } & (
  | { type: 'lesson_completed'; lessonId: string; minStars?: number }
  | { type: 'lessons_completed'; count: number }
  | { type: 'all_numbers_completed' }
  | { type: 'all_letters_completed' }
  | { type: 'all_shapes_completed' }
  | { type: 'streak_days'; count: number }
  | { type: 'three_star_lessons'; count: number }
  | { type: 'total_stars'; count: number }
);

export interface StickerDef {
  id: string;
  order: number;
  name: string;
  category: string; // StickerCategory.id
  image: string;
  lockedImage: string;
  nameAudio: AudioClip;
  unlock: StickerUnlock;
}

export interface StickerCategory {
  id: string;
  name: string;
  color: 'pink' | 'blue' | 'green' | 'orange' | 'yellow';
}

export interface RewardsContent {
  stars: { rule: { mistakesMax: number | null; stars: number }[] };
  categories: StickerCategory[];
  stickers: StickerDef[];
}

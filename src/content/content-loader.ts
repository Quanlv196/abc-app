/**
 * Content loader: validated, memoised getters over the bundled `content/*.json`.
 * JSON is imported statically (bundled by Metro); validation runs once on first access.
 */
import feedbackJson from '../../content/feedback.json';
import gamesJson from '../../content/games.json';
import lettersJson from '../../content/letters.json';
import numbersJson from '../../content/numbers.json';
import rewardsJson from '../../content/rewards.json';
import tracingJson from '../../content/tracing.json';

import type {
  AudioClip,
  ChoiceGame,
  FeedbackContent,
  GamesContent,
  LearningItem,
  LetterItem,
  NumberItem,
  TracingContent,
} from './content-types';
import { validateLetters, validateNumbers } from './content-validator';
import type { RewardsContent, StickerDef } from './rewards-content-types';

let letters: LetterItem[] | undefined;
let numbers: NumberItem[] | undefined;
let stickers: StickerDef[] | undefined;

/** All 29 letters, sorted by `order`. */
export function getLetters(): readonly LetterItem[] {
  letters ??= validateLetters(lettersJson as unknown);
  return letters;
}

/** All 11 numbers (0–10), sorted by `order`. */
export function getNumbers(): readonly NumberItem[] {
  numbers ??= validateNumbers(numbersJson as unknown);
  return numbers;
}

export function getLetter(id: string): LetterItem | undefined {
  return getLetters().find((l) => l.id === id);
}

export function getNumber(id: string): NumberItem | undefined {
  return getNumbers().find((n) => n.id === id);
}

export function getLearningItem(id: string): LearningItem | undefined {
  return getLetter(id) ?? getNumber(id);
}

/** The item after this one in its own list (letters or numbers); undefined after the last. */
export function getNextItem(item: LearningItem): LearningItem | undefined {
  const list: readonly LearningItem[] = item.type === 'letter' ? getLetters() : getNumbers();
  const index = list.findIndex((i) => i.id === item.id);
  return index < 0 ? undefined : list[index + 1];
}

/** Voice prompt by key (games.json → prompts), e.g. "letter-is". */
export function getPrompt(key: string): AudioClip | undefined {
  return (gamesJson as unknown as GamesContent).prompts[key];
}

/** The "choose an answer" games, in content order. */
export function getChoiceGames(): ChoiceGame[] {
  return (gamesJson as unknown as GamesContent).games.filter((g): g is ChoiceGame => g.type !== 'trace');
}

export function getGame(id: string): ChoiceGame | undefined {
  return getChoiceGames().find((g) => g.id === id);
}

export function getRewards(): RewardsContent {
  return rewardsJson as unknown as RewardsContent;
}

/** All 35 stickers, sorted by `order`. */
export function getStickers(): readonly StickerDef[] {
  stickers ??= [...getRewards().stickers].sort((a, b) => a.order - b.order);
  return stickers;
}

export function getSticker(id: string): StickerDef | undefined {
  return getStickers().find((s) => s.id === id);
}

export function getFeedback(): FeedbackContent {
  return feedbackJson as unknown as FeedbackContent;
}

export function getTracing(): TracingContent {
  return tracingJson as unknown as TracingContent;
}

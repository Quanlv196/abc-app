/**
 * Content loader: validated, memoised getters over the bundled `content/*.json`.
 * JSON is imported statically (bundled by Metro); validation runs once on first access.
 */
import feedbackJson from '../../content/feedback.json';
import gamesJson from '../../content/games.json';
import lettersJson from '../../content/letters.json';
import numbersJson from '../../content/numbers.json';

import type { AudioClip, FeedbackContent, GamesContent, LetterItem, NumberItem } from './content-types';
import { validateLetters, validateNumbers } from './content-validator';

let letters: LetterItem[] | undefined;
let numbers: NumberItem[] | undefined;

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

/** Voice prompt by key (games.json → prompts), e.g. "letter-is". */
export function getPrompt(key: string): AudioClip | undefined {
  return (gamesJson as unknown as GamesContent).prompts[key];
}

export function getFeedback(): FeedbackContent {
  return feedbackJson as unknown as FeedbackContent;
}

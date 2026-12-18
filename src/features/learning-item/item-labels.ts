/**
 * Words for a learning item, the same on every screen that handles all three types.
 */
import type { LearningItem } from '@/content/content-types';

/** On a card, without saying what it is: "ă", "3", "Hình tròn". */
export function itemLabel(item: LearningItem): string {
  switch (item.type) {
    case 'letter':
      return item.char;
    case 'number':
      return item.digit;
    case 'shape':
      return item.name;
  }
}

/** First letter upper case, for a word on its own: "quả bóng" → "Quả bóng". */
export function sentenceCase(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/** Inside a sentence: "chữ ă", "số 3", "hình tròn". */
export function itemInSentence(item: LearningItem): string {
  switch (item.type) {
    case 'letter':
      return `chữ ${item.char}`;
    case 'number':
      return `số ${item.digit}`;
    case 'shape':
      return item.name.toLowerCase();
  }
}

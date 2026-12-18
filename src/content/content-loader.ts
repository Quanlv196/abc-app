/**
 * Content loader: validated, memoised getters over the bundled `content/*.json`.
 * JSON is imported statically (bundled by Metro); validation runs once on first access.
 */
import feedbackJson from '../../content/feedback.json';
import gamesJson from '../../content/games.json';
import lettersJson from '../../content/letters.json';
import numbersJson from '../../content/numbers.json';
import rewardsJson from '../../content/rewards.json';
import shapesJson from '../../content/shapes.json';
import tracingJson from '../../content/tracing.json';

import type {
  AudioClip,
  ChoiceGame,
  FeedbackContent,
  GamesContent,
  LearningItem,
  LetterItem,
  NumberItem,
  PlayableGame,
  TracingContent,
} from './content-types';
import { validateLetters, validateNumbers } from './content-validator';
import type { RewardsContent, StickerDef } from './rewards-content-types';
import type { Puzzle, ShapeItem, ShapeLevel, ShapeLevelGroup } from './shape-content-types';
import { validatePuzzles, validateShapes } from './shape-content-validator';

let letters: LetterItem[] | undefined;
let numbers: NumberItem[] | undefined;
let shapes: ShapeItem[] | undefined;
let puzzles: Puzzle[] | undefined;
let shapeLevels: ShapeLevelGroup[] | undefined;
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

/** All 12 shapes, sorted by `order`. */
export function getShapes(): readonly ShapeItem[] {
  shapes ??= validateShapes(shapesJson.shapes as unknown);
  return shapes;
}

const SHAPE_LEVELS: readonly ShapeLevel[] = [1, 2, 3];
const DEFAULT_SNAP_TOLERANCE = 8;

/**
 * The shapes grouped by `level` for the shapes map, levels in order, empty ones left out.
 * Only `levels[].name` is read from the JSON (nothing is locked).
 */
export function getShapeLevels(): readonly ShapeLevelGroup[] {
  shapeLevels ??= SHAPE_LEVELS.map((level) => ({
    level,
    name: shapesJson.levels.find((l) => l.level === level)?.name ?? `Nhóm ${level}`,
    shapes: getShapes().filter((s) => s.level === level),
  })).filter((group) => group.shapes.length > 0);
  return shapeLevels;
}

/** The 7 pictures to build from shapes, in content order. */
export function getPuzzles(): readonly Puzzle[] {
  puzzles ??= validatePuzzles(shapesJson.puzzles as unknown, new Set(getShapes().map((s) => s.id)));
  return puzzles;
}

/** Snap distance (picture units, box 100) of "Ghép hình" (`puzzleRules.snapTolerance`). */
export function getPuzzleSnapTolerance(): number {
  const value: unknown = shapesJson.puzzleRules.snapTolerance;
  return typeof value === 'number' && value > 0 ? value : DEFAULT_SNAP_TOLERANCE;
}

export function getLetter(id: string): LetterItem | undefined {
  return getLetters().find((l) => l.id === id);
}

export function getNumber(id: string): NumberItem | undefined {
  return getNumbers().find((n) => n.id === id);
}

export function getShape(id: string): ShapeItem | undefined {
  return getShapes().find((s) => s.id === id);
}

export function getLearningItem(id: string): LearningItem | undefined {
  return getLetter(id) ?? getNumber(id) ?? getShape(id);
}

const ITEMS_OF_TYPE: Record<LearningItem['type'], () => readonly LearningItem[]> = {
  letter: getLetters,
  number: getNumbers,
  shape: getShapes,
};

/** Every item of one type, sorted by `order`. */
export function getItemsOfType(type: LearningItem['type']): readonly LearningItem[] {
  return ITEMS_OF_TYPE[type]();
}

/** The item after this one in its own list (letters, numbers or shapes); undefined after the last. */
export function getNextItem(item: LearningItem): LearningItem | undefined {
  const list = getItemsOfType(item.type);
  const index = list.findIndex((i) => i.id === item.id);
  return index < 0 ? undefined : list[index + 1];
}

/** Voice prompt by key (games.json → prompts), e.g. "letter-is". */
export function getPrompt(key: string): AudioClip | undefined {
  return (gamesJson as unknown as GamesContent).prompts[key];
}

/**
 * Games with a screen. An allow-list: a newer content package may bring types the app cannot
 * play yet, and each would be a broken card in the games hub.
 */
const CHOICE_GAME_TYPES: readonly string[] = ['listen_choose', 'count_choose', 'find_object'] satisfies ChoiceGame['type'][];
const PLAYABLE_GAME_TYPES: readonly string[] = [...CHOICE_GAME_TYPES, ...(['build_picture'] satisfies PlayableGame['type'][])];

const allGames = () => (gamesJson as unknown as GamesContent).games;

/** The "choose an answer" games, in content order. */
export function getChoiceGames(): ChoiceGame[] {
  return allGames().filter((g): g is ChoiceGame => CHOICE_GAME_TYPES.includes(g.type));
}

/** Every game with a screen (the hub's cards), in content order. */
export function getPlayableGames(): PlayableGame[] {
  return allGames().filter((g): g is PlayableGame => PLAYABLE_GAME_TYPES.includes(g.type));
}

export function getGame(id: string): PlayableGame | undefined {
  return getPlayableGames().find((g) => g.id === id);
}

export function getRewards(): RewardsContent {
  return rewardsJson as unknown as RewardsContent;
}

/** All 48 stickers, sorted by `order`. */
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

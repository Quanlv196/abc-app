/**
 * Types for the imported content package (v1.4.0, `content/*.json`).
 * Shapes and puzzles: shape-content-types.ts.
 * Shapes mirror the real JSON; only fields the app reads are typed strictly.
 * Asset paths are repo-relative strings ("assets/audio/letters/a.mp3") resolved
 * through `asset-registry.generated.ts`.
 */
import type { ShapeItem } from './shape-content-types';

export interface AudioClip {
  file: string;
  text: string;
  duration: number; // seconds
}

export interface ImageRef {
  svg?: string;
  png: string;
}

export type Point = [number, number];

/** One stroke in the 100×100 trace box. `dot` strokes have `center` and no `points`. */
export interface TraceStroke {
  order: number;
  kind: 'line' | 'curve' | 'mixed' | 'dot';
  d: string;
  start: Point;
  end?: Point;
  center?: Point;
  startDir?: Point;
  length: number;
  points?: Point[];
}

/** Which writing lines of tracing.json a glyph is drawn on (and scored with). */
export type GuideSetKey = 'guides' | 'guidesLower';

export interface GlyphTrace {
  strokeCount: number;
  strokes: TraceStroke[];
  /** Letters only (content ≥ 1.5.0): lower case = "guidesLower", upper case = "guides". Numbers: absent = "guides". */
  guides?: GuideSetKey;
  /** Letters only: "tap-viet-lop-1" (lower case) or "in-hoa" (upper case). */
  style?: string;
}

export interface LetterItem {
  id: string; // telex-style: letter-aw = ă, letter-dd = đ
  type: 'letter';
  order: number;
  char: string;
  upper: string;
  sound: string;
  audio: AudioClip;
  example: {
    word: string;
    keyword: string;
    /** Indices into `Array.from(word.normalize('NFC'))` to colour. */
    highlight: number[];
    image: ImageRef;
    audio: AudioClip;
  };
  confusableWith: string[];
  trace: { lower: GlyphTrace; upper: GlyphTrace };
}

export interface CountObject {
  imageKey: string;
  image: ImageRef;
  label: string;
}

export interface NumberItem {
  id: string; // number-0 … number-10
  type: 'number';
  order: number;
  value: number;
  digit: string;
  word: string;
  audio: AudioClip;
  /** `null` for number-0 (nothing to count). */
  countObject: CountObject | null;
  confusableWith: string[];
  trace: GlyphTrace;
}

export type LearningItem = LetterItem | NumberItem | ShapeItem;

export interface FeedbackVoice extends AudioClip {
  id: string;
}

export interface FeedbackSet {
  description: string;
  sfx?: string[]; // keys into FeedbackContent.sfx
  voices?: FeedbackVoice[];
  image?: ImageRef;
  durationMs?: number;
  /** `lessonDone` only, keyed by star count "1"–"3": voice ids and pictures. */
  starVoices?: Record<string, string>;
  starImages?: Record<string, ImageRef>;
  /** `lessonDone`: celebration pictures. */
  confetti?: ImageRef;
  badges?: (ImageRef & { text: string })[];
  /** `stickerUnlock` only: content refs played in order on screen 13. */
  sequence?: string[];
  /** `thinking` only: silence before nudging the child. */
  idleSeconds?: number;
}

export interface FeedbackContent {
  version: string;
  rules: { pickVoice: 'random_no_repeat'; voiceDelayMs: number };
  sfx: Record<string, { file: string; duration: number }>;
  images: Record<string, ImageRef>;
  sets: Record<string, FeedbackSet>;
}

/** The parts of tracing.json the app reads (strokes live on the letters/numbers/shapes). */
export interface TracingContent {
  /** Upper case and numbers (print style). */
  guides: { top: number; mid: number; base: number; bottom: number };
  /** Lower case, Tập viết lớp 1 squared paper: `lines` = 9 lines `li` apart; bold `base` and `mid`. */
  guidesLower: { li: number; lines: number[]; top: number; mid: number; base: number; bottom: number };
  rules: {
    tolerance: number;
    toleranceEasy: number;
    /** Lower case strokes are smaller: tolerance for `guidesLower` glyphs. */
    toleranceLower: number;
    startRadius: number;
    dotRadius: number;
    completeAt: number;
    maxSkip: number;
    failAfterOffPathMs: number;
    hintAfterFails: number;
    idleHintSeconds: number;
  };
  stars: { rule: { failsMax: number | null; stars: number }[] };
  style: {
    guideStroke: { color: string; width: number };
    childStroke: { colors: string[]; width: number };
    startDot: { color: string; radius: number };
    arrow: { color: string };
    guideLines: { color: string; dash: number[] };
  };
  /** Content refs: "sfx.<key>" or "feedback.sets.<name>". */
  feedback: { strokeDone: string; glyphDone: string; offPath: string; idle: string };
  /** No entry for shapes: their prompt is "prompts.trace-shape" (games.json). */
  prompts: { letter: string; number: string };
}

interface ChoiceGameBase {
  id: string;
  title: string;
  /** Cards per question, the right one included. */
  choices: number;
  rounds: number;
  /** Content refs: "prompts.<key>", "item.audio". */
  promptSequence: string[];
  /** Content refs: "feedback.sets.<name>". */
  feedback: { correct: string; wrong: string };
}

/** Hear a letter/number/shape, pick its card. (`distractors` in the JSON is ignored on purpose.) */
export interface ListenChooseGame extends ChoiceGameBase {
  type: 'listen_choose';
  itemType: LearningItem['type'];
  pool: 'learned';
  minPool: number;
}

/** Count pictures, pick the number. */
export interface CountChooseGame extends ChoiceGameBase {
  type: 'count_choose';
  itemType: 'number';
  /** Inclusive [min, max] of the numbers asked. */
  range: [number, number];
}

/** See a shape, pick the everyday object that has it ("Nón lá" for the triangle). */
export interface FindObjectGame extends ChoiceGameBase {
  type: 'find_object';
  itemType: 'shape';
  pool: 'learned';
  /** Not in the package: 3, like the listen games. */
  minPool?: number;
}

export type ChoiceGame = ListenChooseGame | CountChooseGame | FindObjectGame;

/** Drag shapes into the outline of a picture (`shapes.json` puzzles), one picture a game. */
export interface BuildPictureGame {
  id: string;
  type: 'build_picture';
  title: string;
  itemType: 'puzzle';
  /** Content refs: "prompts.<key>". */
  promptSequence: string[];
  /** Content refs: "sfx.<key>", "piece.shape.nameAudio" (the snapped piece's shape). */
  onPieceSnap: string[];
  /** `correct`: "feedback.sets.<name>" at the end; `wrong`: "sfx.<key>" on a wrong drop. */
  feedback: { correct: string; wrong: string };
}

/** Every game with a screen. */
export type PlayableGame = ChoiceGame | BuildPictureGame;

/** Entries of games.json without a screen ("trace" is configured by tracing.json). */
export interface OtherGame {
  id: string;
  type: 'trace' | 'sort' | 'count_sides';
}

export interface GamesContent {
  games: (PlayableGame | OtherGame)[];
  prompts: Record<string, AudioClip>;
}

/**
 * Types for the imported content package (v1.3.0, `content/*.json`).
 * Shapes mirror the real JSON; only fields the app reads are typed strictly.
 * Asset paths are repo-relative strings ("assets/audio/letters/a.mp3") resolved
 * through `asset-registry.generated.ts`.
 */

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

export interface GlyphTrace {
  strokeCount: number;
  strokes: TraceStroke[];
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

export type LearningItem = LetterItem | NumberItem;

export interface FeedbackVoice extends AudioClip {
  id: string;
}

export interface FeedbackSet {
  description: string;
  sfx?: string[]; // keys into FeedbackContent.sfx
  voices?: FeedbackVoice[];
  image?: ImageRef;
  durationMs?: number;
}

export interface FeedbackContent {
  version: string;
  rules: { pickVoice: 'random_no_repeat'; voiceDelayMs: number };
  sfx: Record<string, { file: string; duration: number }>;
  images: Record<string, ImageRef>;
  sets: Record<string, FeedbackSet>;
}

/** Only the `prompts` part of games.json is used in P1 (games arrive in P3). */
export interface GamesContent {
  prompts: Record<string, AudioClip>;
}

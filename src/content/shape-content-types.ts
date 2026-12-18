/**
 * Types of `content/shapes.json`: the 12 shapes and the pictures built from them.
 * Not read by the app: `lessonFlow`, `levels[].unlock` (nothing is locked), `puzzles[].outline`,
 * `puzzleRules` except `snapTolerance` (pieces come already turned; same shape AND size swap).
 */
import type { AudioClip, GlyphTrace, ImageRef } from './content-types';

export type ShapeLevel = 1 | 2 | 3;

/** An everyday object with this shape. Its audio is a whole sentence ("Quả bóng có hình tròn."). */
export interface ShapeExample {
  id: string;
  word: string;
  image: ImageRef;
  audio: AudioClip;
}

export interface ShapeItem {
  id: string; // shape-tron, shape-vuong…
  type: 'shape';
  key: string;
  order: number;
  level: ShapeLevel;
  name: string; // "Hình tròn"
  sides: number;
  corners: number;
  /** False when counting sides would confuse a child (round shapes, the 10-sided star). */
  countable: boolean;
  color: { fill: string; stroke: string };
  image: ImageRef;
  /** Says "hình tròn"; what `audio` is for letters and numbers. */
  nameAudio: AudioClip;
  description: { text: string; audio: AudioClip };
  /** Outline filling the 100×100 box on both axes, whatever the real proportions. */
  geometry: { unitPath: string };
  examples: ShapeExample[];
  confusableWith: string[];
  trace: GlyphTrace;
}

/** A group of the shapes map (`shapes.json` levels): name and its shapes in order. */
export interface ShapeLevelGroup {
  level: ShapeLevel;
  name: string; // "Hình cơ bản"
  shapes: readonly ShapeItem[];
}

/** One shape stretched to `width`×`height` at (`x`, `y`) in the 100×100 picture. */
export interface PuzzlePiece {
  order: number;
  shape: string; // ShapeItem.id
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees, around the centre of the piece
  color: string;
}

export interface Puzzle {
  id: string;
  name: string;
  level: ShapeLevel;
  image: ImageRef;
  pieces: PuzzlePiece[];
}

/**
 * "Ghép hình" rules (pure). A picture's pieces are both the slots of its outline and the
 * pieces in the tray, matched by index: piece i belongs in slot i, but any piece of the
 * same shape, size and turn fits too (the two wheels of the car swap).
 * Coordinates are picture units (box 100×100).
 */
import type { Point } from '@/content/content-types';
import type { Puzzle, PuzzlePiece } from '@/content/shape-content-types';
import type { Rng } from '@/features/games/game-types';
import { shuffle } from '@/features/games/shuffle';
import { visiblePieceColor } from './visible-piece-color';

export interface PuzzleSessionState {
  pieces: readonly PuzzlePiece[];
  /** Piece indices in tray order, shuffled once: each keeps its tray spot. */
  tray: readonly number[];
  /** Slot index → index of the piece placed there. */
  placed: Readonly<Record<number, number>>;
  mistakes: number;
  done: boolean;
}

/** `snapped`: in place. `wrong`: on an empty slot it does not fit (a mistake). `outside`: back to the tray. */
export type DropResult = 'snapped' | 'wrong' | 'outside';

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function createPuzzleSession(puzzle: Puzzle, rng: Rng): PuzzleSessionState {
  const pieces = puzzle.pieces.map((p) => ({ ...p, color: visiblePieceColor(p.color) }));
  return { pieces, tray: shuffle(puzzle.pieces.map((_, i) => i), rng), placed: {}, mistakes: 0, done: false };
}

export function fits(piece: PuzzlePiece, slot: PuzzlePiece): boolean {
  return piece.shape === slot.shape && piece.width === slot.width && piece.height === slot.height && piece.rotation === slot.rotation;
}

export function centerOf(slot: PuzzlePiece): Point {
  return [slot.x + slot.width / 2, slot.y + slot.height / 2];
}

/** Width and height of the upright box around a turned piece (a -90° tail is taller than wide). */
export function turnedSize(piece: PuzzlePiece): { width: number; height: number } {
  const rad = (piece.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  return { width: piece.width * cos + piece.height * sin, height: piece.width * sin + piece.height * cos };
}

/** The slot's upright box on the picture, turn included. */
export function slotBox(slot: PuzzlePiece): Box {
  const [cx, cy] = centerOf(slot);
  const { width, height } = turnedSize(slot);
  return { left: cx - width / 2, top: cy - height / 2, right: cx + width / 2, bottom: cy + height / 2 };
}

function inBox(box: Box, [x, y]: Point): boolean {
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
}

export function isPiecePlaced(state: PuzzleSessionState, pieceIndex: number): boolean {
  return Object.values(state.placed).includes(pieceIndex);
}

function emptySlots(state: PuzzleSessionState): number[] {
  return state.pieces.map((_, i) => i).filter((i) => state.placed[i] === undefined);
}

/**
 * Drop a piece with its centre at `center`:
 *  1. the nearest empty slot it fits, within `tolerance` of that slot's centre → snapped;
 *  2. still inside the box of an empty slot it fits (a door dropped a bit off, even if it
 *     also lies on the wall), or a near miss of one (within 2 × `tolerance`: the window, the
 *     fish eye and the cherry are smaller than the tolerance) → outside, no mistake;
 *  3. inside the box of an empty slot it does not fit → wrong;
 *  4. anywhere else → outside.
 * Fitting slots come first, so overlapping slots (the door in the wall) never count a mistake
 * for a piece in its own place.
 */
export function drop(
  state: PuzzleSessionState,
  pieceIndex: number,
  center: Point,
  tolerance: number,
): { state: PuzzleSessionState; result: DropResult } {
  const piece = state.pieces[pieceIndex];
  if (!piece || state.done || isPiecePlaced(state, pieceIndex)) return { state, result: 'outside' };
  const empty = emptySlots(state);
  const fitting = empty.filter((i) => fits(piece, state.pieces[i]!));
  const distance = (i: number) => {
    const [cx, cy] = centerOf(state.pieces[i]!);
    return Math.hypot(center[0] - cx, center[1] - cy);
  };
  const nearest = fitting.filter((i) => distance(i) <= tolerance).sort((a, b) => distance(a) - distance(b))[0];
  if (nearest !== undefined) {
    const placed = { ...state.placed, [nearest]: pieceIndex };
    const done = Object.keys(placed).length === state.pieces.length;
    return { state: { ...state, placed, done }, result: 'snapped' };
  }
  const nearOwnPlace = (i: number) => distance(i) <= tolerance * 2 || inBox(slotBox(state.pieces[i]!), center);
  if (fitting.some(nearOwnPlace)) return { state, result: 'outside' };
  const onWrongSlot = empty.some((i) => !fitting.includes(i) && inBox(slotBox(state.pieces[i]!), center));
  if (onWrongSlot) return { state: { ...state, mistakes: state.mistakes + 1 }, result: 'wrong' };
  return { state, result: 'outside' };
}

/** "Gợi ý": the first empty slot in drawing order and the first tray piece that fits it. */
export function hintFor(state: PuzzleSessionState): { slot: number; piece: number } | undefined {
  const slots = emptySlots(state).sort((a, b) => state.pieces[a]!.order - state.pieces[b]!.order);
  for (const slot of slots) {
    const piece = state.tray.find((p) => !isPiecePlaced(state, p) && fits(state.pieces[p]!, state.pieces[slot]!));
    if (piece !== undefined) return { slot, piece };
  }
  return undefined;
}

/** Slot indices in drawing order (`order`: the door after the wall, so it shows on top). */
export function slotsInDrawingOrder(state: PuzzleSessionState): number[] {
  return state.pieces.map((_, i) => i).sort((a, b) => state.pieces[a]!.order - state.pieces[b]!.order);
}

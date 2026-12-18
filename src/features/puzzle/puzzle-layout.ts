/**
 * Where "Ghép hình" draws things (pure, px): the square picture board and the tray of pieces,
 * the tray under the board (portrait) or beside it (landscape), whichever leaves the bigger
 * board. Each tray spot is a cell at least `sizes.touchMin` wide and tall: the touch area of
 * its piece, however small the piece (the eye of the fish). Pieces wait in the tray shrunk
 * to their cell, and grow to their size on the board when lifted.
 */
import type { Point } from '@/content/content-types';
import type { PuzzlePiece } from '@/content/shape-content-types';

import { turnedSize } from './puzzle-session';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PuzzleLayout {
  /** The play area, which holds board and tray. */
  width: number;
  height: number;
  board: Rect;
  /** px per picture unit (the board is 100 units wide). */
  scale: number;
  tray: Rect;
  /** One per tray spot, in tray order. */
  cells: Rect[];
}

/** Picture units across the board. */
export const PUZZLE_BOX = 100;
/** Height under the board, or width beside it, kept for the tray. */
export const TRAY_DEPTH = 150;
export const PLAY_GAP = 16;
/** Empty space around a piece inside its tray cell. */
const CELL_PADDING = 10;
/** Screen height around the play area: header, picture name, "Gợi ý" button, paddings. */
const SCREEN_CHROME_HEIGHT = 300;
/** Below this the play area scrolls instead of shrinking (a phone turned sideways). */
const MIN_PLAY_HEIGHT = 360;

/** Space left for the play area on a screen of this size (`insetsHeight`: top + bottom safe area). */
export function availablePlayArea(columnWidth: number, windowHeight: number, insetsHeight: number) {
  return { width: columnWidth, height: Math.max(MIN_PLAY_HEIGHT, windowHeight - insetsHeight - SCREEN_CHROME_HEIGHT) };
}

/** Cells for `count` pieces in `tray`: the grid that gives the biggest cells, centred. */
function trayCells(tray: Rect, count: number): Rect[] {
  let best = { columns: 1, rows: count, size: 0 };
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    const size = Math.min(tray.width / columns, tray.height / rows);
    if (size > best.size) best = { columns, rows, size };
  }
  const width = tray.width / best.columns;
  const height = tray.height / best.rows;
  return Array.from({ length: count }, (_, i) => ({
    x: tray.x + (i % best.columns) * width,
    y: tray.y + Math.floor(i / best.columns) * height,
    width,
    height,
  }));
}

export function puzzleLayout(available: { width: number; height: number }, pieceCount: number): PuzzleLayout {
  const below = Math.floor(Math.min(available.width, available.height - TRAY_DEPTH - PLAY_GAP));
  const beside = Math.floor(Math.min(available.height, available.width - TRAY_DEPTH - PLAY_GAP));
  let board: Rect;
  let tray: Rect;
  let width: number;
  let height: number;
  if (below >= beside) {
    width = available.width;
    height = below + PLAY_GAP + TRAY_DEPTH;
    board = { x: (width - below) / 2, y: 0, width: below, height: below };
    tray = { x: 0, y: below + PLAY_GAP, width, height: TRAY_DEPTH };
  } else {
    width = available.width;
    height = beside;
    const left = (width - (beside + PLAY_GAP + TRAY_DEPTH)) / 2;
    board = { x: left, y: 0, width: beside, height: beside };
    tray = { x: left + beside + PLAY_GAP, y: 0, width: TRAY_DEPTH, height: beside };
  }
  return { width, height, board, scale: board.width / PUZZLE_BOX, tray, cells: trayCells(tray, pieceCount) };
}

/** The piece's size on the board, px (before its turn). */
export function pieceSizePx(piece: PuzzlePiece, scale: number): { width: number; height: number } {
  return { width: piece.width * scale, height: piece.height * scale };
}

/** How much a piece shrinks to wait in its tray cell (1: small enough already). */
export function trayShrink(piece: PuzzlePiece, cell: Rect, scale: number): number {
  const turned = turnedSize(piece);
  const room = (side: number) => Math.max(1, side - CELL_PADDING * 2);
  return Math.min(1, room(cell.width) / (turned.width * scale), room(cell.height) / (turned.height * scale));
}

export function centerOfRect(rect: Rect): Point {
  return [rect.x + rect.width / 2, rect.y + rect.height / 2];
}

/** The tray spot under a touch at `point` (play-area px), -1 when none. */
export function cellAt(layout: PuzzleLayout, [x, y]: Point): number {
  return layout.cells.findIndex((c) => x >= c.x && x <= c.x + c.width && y >= c.y && y <= c.y + c.height);
}

/** Play-area px → picture units. */
export function toPictureUnits(layout: PuzzleLayout, [x, y]: Point): Point {
  return [(x - layout.board.x) / layout.scale, (y - layout.board.y) / layout.scale];
}

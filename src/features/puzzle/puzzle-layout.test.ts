import { getPuzzles } from '@/content/content-loader';
import { sizes, spacing } from '@/design-system/tokens';

import { availablePlayArea, cellAt, centerOfRect, puzzleLayout, toPictureUnits, trayShrink, type Rect } from './puzzle-layout';
import { turnedSize } from './puzzle-session';

/** iPad (768×1024, 820×1180) both ways, then a phone. Safe area: 24 top + 20 bottom. */
const SCREENS = [
  [768, 1024],
  [1024, 768],
  [820, 1180],
  [1180, 820],
  [390, 844],
] as const;
const INSETS = 44;

function layoutFor(width: number, height: number, pieces: number) {
  const column = Math.min(width - spacing.lg * 2, sizes.contentMaxWidth);
  const available = availablePlayArea(column, height, INSETS);
  return { available, layout: puzzleLayout(available, pieces) };
}

function inside(inner: Rect, outer: { width: number; height: number }) {
  return inner.x >= 0 && inner.y >= 0 && inner.x + inner.width <= outer.width + 0.01 && inner.y + inner.height <= outer.height + 0.01;
}

describe('puzzle layout', () => {
  it.each(SCREENS)('%i×%i: board and tray fit, every piece has a touch area of 64 px or more', (w, h) => {
    for (const puzzle of getPuzzles()) {
      const { available, layout } = layoutFor(w, h, puzzle.pieces.length);
      expect(layout.height).toBeLessThanOrEqual(available.height);
      expect(layout.width).toBeLessThanOrEqual(available.width);
      expect(inside(layout.board, layout)).toBe(true);
      expect(inside(layout.tray, layout)).toBe(true);
      expect(layout.cells).toHaveLength(puzzle.pieces.length);
      for (const cell of layout.cells) {
        expect(cell.width).toBeGreaterThanOrEqual(sizes.touchMin);
        expect(cell.height).toBeGreaterThanOrEqual(sizes.touchMin);
        expect(inside(cell, layout)).toBe(true);
      }
      puzzle.pieces.forEach((piece, i) => {
        const shrink = trayShrink(piece, layout.cells[i]!, layout.scale);
        const turned = turnedSize(piece);
        expect(shrink).toBeLessThanOrEqual(1);
        // Upright box of the turned piece, shrunk, sits inside its own cell.
        expect(turned.width * layout.scale * shrink).toBeLessThanOrEqual(layout.cells[i]!.width);
        expect(turned.height * layout.scale * shrink).toBeLessThanOrEqual(layout.cells[i]!.height);
      });
    }
  });

  it('iPad portrait: tray under a board of about 540 px; landscape: tray beside it', () => {
    const portrait = layoutFor(768, 1024, 4).layout;
    expect(portrait.board.width).toBeGreaterThanOrEqual(500);
    expect(portrait.tray.y).toBeGreaterThan(portrait.board.y + portrait.board.height);
    const landscape = layoutFor(1024, 768, 4).layout;
    expect(landscape.tray.x).toBeGreaterThan(landscape.board.x + landscape.board.width);
    expect(landscape.board.width).toBeGreaterThanOrEqual(400);
  });

  it('board and tray never overlap', () => {
    for (const [w, h] of SCREENS) {
      const { board, tray } = layoutFor(w, h, 6).layout;
      const apart = tray.y >= board.y + board.height || tray.x >= board.x + board.width;
      expect(apart).toBe(true);
    }
  });

  it('finds the tray spot under a touch and converts board px to picture units', () => {
    const { layout } = layoutFor(768, 1024, 4);
    layout.cells.forEach((cell, i) => expect(cellAt(layout, centerOfRect(cell))).toBe(i));
    expect(cellAt(layout, centerOfRect(layout.board))).toBe(-1);
    const [x, y] = toPictureUnits(layout, centerOfRect(layout.board));
    expect(x).toBeCloseTo(50);
    expect(y).toBeCloseTo(50);
  });
});

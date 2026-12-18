import { colors } from '@/design-system/tokens';

import { hexLuminance, visiblePieceColor } from './visible-piece-color';

describe('visiblePieceColor', () => {
  it('replaces white and near-white with the visible fallback', () => {
    for (const c of ['#FFFFFF', '#fff', '#FAFAFA', '#FFF8EC']) expect(visiblePieceColor(c)).toBe(colors.puzzleLightPiece);
  });

  it('keeps the colours used by the pictures', () => {
    for (const c of ['#4DA3FF', '#FF6B6B', '#FFD447', '#A9714B', '#3B2F4A', '#6EC6FF', '#FFB020', '#8FD49B', '#E5A15C']) {
      expect(visiblePieceColor(c)).toBe(c);
    }
  });

  it('keeps what is not a hex colour', () => {
    expect(visiblePieceColor('red')).toBe('red');
  });

  it('the fallback itself is visible on white', () => {
    expect(hexLuminance(colors.puzzleLightPiece)!).toBeLessThan(0.6);
  });
});

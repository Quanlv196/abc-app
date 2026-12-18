/**
 * Puzzle pieces sit on a white board and a white tray, so a white (or nearly white) piece
 * from the content would be invisible. Such colours become soft lavender; others are kept.
 * Done in code, not in the content JSON, so a new content import cannot bring it back.
 */
import { colors } from '@/design-system/tokens';

/** Relative luminance (WCAG) above which a colour is too close to the white board. */
const TOO_LIGHT = 0.85;

/** WCAG relative luminance of `#RGB` / `#RRGGBB`; undefined when it is not a hex colour. */
export function hexLuminance(hex: string): number | undefined {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m?.[1]) return undefined;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function visiblePieceColor(color: string): string {
  const luminance = hexLuminance(color);
  return luminance !== undefined && luminance > TOO_LIGHT ? colors.puzzleLightPiece : color;
}

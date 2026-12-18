/**
 * Confetti cannons for screens 09 and 13 (pure, unit tested). Two cannons sit at the bottom
 * corners; each piece is shot up and inwards, slowed by air drag, then flutters down at a
 * gentle terminal speed (like paper) and leaves under the bottom edge. Two waves ~0.45 s apart.
 * Height and reach are spread evenly (Halton sequence + jitter) so the shower fills the whole
 * screen: peaks from ~30 % to ~96 % of the height, each cannon reaching ~6 %–100 % of the width.
 *
 * Units: vertical in screen heights (H), horizontal in screen widths (W), time in seconds,
 * so the same shower fits phone and iPad. `confettiPose` is a worklet: it runs on the UI
 * thread every frame and has no state, which keeps the motion smooth.
 */
import { colors } from '../tokens';

export const CONFETTI_COLORS = [colors.orange, colors.yellow, colors.blue, colors.green, colors.pink] as const;
export const CONFETTI_COUNT = 40;
/** Each piece's flight; by then every piece is below the bottom edge (see tests). */
export const CONFETTI_LIFE_MS = 4200;

/** Air drag (1/s): high, so the burst stops quickly and the fall is slow. */
const DRAG = 2.2;
/** Falling speed once drag wins (H/s): ~2.4 s to cross the screen, like paper. */
const TERMINAL_FALL = 0.42;
/** Launch speed up (H/s): 1.4 → apex ~0.32 H, 3.1 → apex ~0.96 H. */
const UP_MIN = 1.4;
const UP_RANGE = 1.7;
/** Launch speed inwards (W/s): reach = speed / DRAG → ~0.06 W to ~1 W (the far side). */
const SIDE_MIN = 0.13;
const SIDE_RANGE = 2.07;
/** Random nudge added to the even spread so it does not look like a grid. */
const JITTER = 0.08;
const WAVE_GAP_MS = 450;
const WAVE_SPREAD_MS = 150;

export interface ConfettiPiece {
  /** -1 = right cannon (flies left), 1 = left cannon (flies right). */
  dir: -1 | 1;
  /** Launch speed up (H/s), see UP_MIN. */
  up: number;
  /** Launch speed inwards (W/s), see SIDE_MIN. */
  side: number;
  /** Width in px; a rect is 1.6× as tall, a dot is round. */
  size: number;
  shape: 'rect' | 'dot';
  color: string;
  delay: number;
  /** Spin in deg/s (sign = direction). */
  spin: number;
  /** Paper flip speed (turns/s) — rects show their edge now and then. */
  flip: number;
  /** Sideways sway while falling: amplitude px, frequency Hz, phase rad. */
  swayPx: number;
  swayHz: number;
  swayPhase: number;
}

/** Halton low-discrepancy value in [0, 1): evenly spread for i = 1, 2, 3… */
export function halton(i: number, base: number): number {
  let result = 0;
  let f = 1 / base;
  for (let n = i; n > 0; n = Math.floor(n / base)) {
    result += f * (n % base);
    f /= base;
  }
  return result;
}

/** Even spread + small jitter, kept inside [0, 1]. */
function spread(even: number, random: () => number): number {
  return Math.min(1, Math.max(0, even + (random() - 0.5) * JITTER));
}

export function makeConfettiPieces(count = CONFETTI_COUNT, random: () => number = Math.random): ConfettiPiece[] {
  return Array.from({ length: count }, (_, i) => {
    const wave = Math.floor(i / 2) % 2; // pieces alternate left/right, pairs alternate waves
    // Bases 3 and 5 share no factor with the left/right and wave alternation (both period 2),
    // so each cannon and each wave still gets the full spread of heights and reaches.
    const k = i + 1;
    return {
      dir: i % 2 === 0 ? 1 : -1,
      up: UP_MIN + UP_RANGE * spread(halton(k, 3), random),
      side: SIDE_MIN + SIDE_RANGE * spread(halton(k, 5), random),
      size: 8 + Math.round(random() * 6),
      shape: i % 3 === 0 ? 'dot' : 'rect',
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? colors.orange,
      delay: wave * WAVE_GAP_MS + Math.round(random() * WAVE_SPREAD_MS),
      spin: (random() < 0.5 ? -1 : 1) * (180 + random() * 360),
      flip: 0.8 + random() * 1.2,
      swayPx: 10 + random() * 14,
      swayHz: 0.6 + random() * 0.6,
      swayPhase: random() * Math.PI * 2,
    };
  });
}

/** When the last piece has left the screen (ms after the start). */
export function confettiTotalMs(pieces: readonly ConfettiPiece[]): number {
  return pieces.reduce((max, p) => Math.max(max, p.delay + CONFETTI_LIFE_MS), 0);
}

export interface ConfettiPose {
  /** Fraction of the screen width from the left. */
  x: number;
  /** Height above the bottom edge, in screen heights (negative = below it). */
  h: number;
  rotate: number; // deg
  flipScale: number; // -1..1, for scaleY
  swayPx: number;
}

/** Where a piece is `ms` after the cannons fired (before its delay it waits below the corner). */
export function confettiPose(p: ConfettiPiece, ms: number): ConfettiPose {
  'worklet';
  const t = Math.max(0, ms - p.delay) / 1000;
  const slowed = (1 - Math.exp(-DRAG * t)) / DRAG; // ∫ e^(-DRAG·s) ds
  const start = p.dir === 1 ? 0 : 1;
  const falling = Math.min(1, t / 0.8); // sway grows in as the burst calms down
  return {
    x: start + p.dir * p.side * slowed,
    h: -0.04 - TERMINAL_FALL * t + (p.up + TERMINAL_FALL) * slowed,
    rotate: p.spin * t,
    flipScale: p.shape === 'rect' ? Math.cos(2 * Math.PI * p.flip * t) : 1,
    swayPx: falling * p.swayPx * Math.sin(2 * Math.PI * p.swayHz * t + p.swayPhase),
  };
}

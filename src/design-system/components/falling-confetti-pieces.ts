/**
 * Pure maker of the falling-confetti pieces (screens 09 and 13). Two waves (start 0–600 ms
 * and 600–1200 ms), each piece falls in 2.2–3.2 s, so the whole shower ends by ~4.4 s.
 * `random` is injectable so tests get a fixed result.
 */
import { colors } from '../tokens';

export const CONFETTI_COLORS = [colors.orange, colors.yellow, colors.blue, colors.green, colors.pink] as const;
export const CONFETTI_COUNT = 36;

const WAVE_MS = 600;
const MIN_FALL_MS = 2200;
const FALL_SPREAD_MS = 1000;
const MAX_DRIFT_PX = 80;

export interface ConfettiPiece {
  /** Start position as a fraction of the screen width (0..1). */
  x: number;
  /** Width in px; a rect is 1.6× as tall, a dot is round. */
  size: number;
  shape: 'rect' | 'dot';
  color: string;
  delay: number;
  duration: number;
  /** Total spin in degrees over the fall (sign = direction). */
  rotateTo: number;
  /** Sideways drift in px over the fall. */
  drift: number;
}

export function makeConfettiPieces(count = CONFETTI_COUNT, random: () => number = Math.random): ConfettiPiece[] {
  return Array.from({ length: count }, (_, i) => ({
    x: random(),
    size: 8 + Math.round(random() * 6),
    shape: i % 3 === 0 ? 'dot' : 'rect',
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? colors.orange,
    delay: (i % 2) * WAVE_MS + Math.round(random() * WAVE_MS),
    duration: MIN_FALL_MS + Math.round(random() * FALL_SPREAD_MS),
    rotateTo: (random() < 0.5 ? -1 : 1) * (180 + random() * 360),
    drift: (random() - 0.5) * MAX_DRIFT_PX,
  }));
}

/** When the last piece has landed (ms after mount). */
export function confettiTotalMs(pieces: readonly ConfettiPiece[]): number {
  return pieces.reduce((max, p) => Math.max(max, p.delay + p.duration), 0);
}

/**
 * How long a finished glyph stays on screen before the next round: long enough for the
 * praise (`playFeedbackRef` returns its spoken ms) plus a breath, never a frozen-looking wait.
 */
export const ROUND_DELAY_MIN_MS = 900;
export const ROUND_DELAY_MAX_MS = 2000;
const AFTER_VOICE_MS = 300;

export function roundAdvanceDelayMs(spokenMs: number): number {
  const wanted = Number.isFinite(spokenMs) ? spokenMs + AFTER_VOICE_MS : 0;
  return Math.min(ROUND_DELAY_MAX_MS, Math.max(ROUND_DELAY_MIN_MS, wanted));
}

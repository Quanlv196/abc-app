/**
 * Stickers waiting for their celebration (screen 13). The screen shows the HEAD; an id
 * leaves the queue only when the child confirms it, so closing the app half-way loses
 * nothing. Removing by id makes a double tap harmless.
 */
import type { ProfileProgress } from '@/features/progress/progress-types';

export function celebrationHead(p: ProfileProgress): string | undefined {
  return p.pendingCelebrations[0];
}

/** Same profile object when `id` is not waiting (any more). */
export function ackCelebration(p: ProfileProgress, id: string): ProfileProgress {
  if (!p.pendingCelebrations.includes(id)) return p;
  return { ...p, pendingCelebrations: p.pendingCelebrations.filter((waiting) => waiting !== id) };
}

/** From this many waiting stickers on, screen 13 also offers "Nhận tất cả". */
export const ACK_ALL_FROM = 4;

/** "Nhận tất cả": nothing waits any more; the stickers stay "new" for the album. */
export function ackAllCelebrations(p: ProfileProgress): ProfileProgress {
  return p.pendingCelebrations.length === 0 ? p : { ...p, pendingCelebrations: [] };
}

/** The child left the album: nothing is "new" any more. Same object when nothing changes. */
export function markStickersSeen(p: ProfileProgress): ProfileProgress {
  if (p.stickers.every((s) => s.seen)) return p;
  return { ...p, stickers: p.stickers.map((s) => (s.seen ? s : { ...s, seen: true })) };
}

const autoOpenedFor = new Set<string>();

/**
 * True once per child and app session (in memory): home may open screen 13 by itself a
 * single time for each profile. "Để sau" on screen 13 uses the turn up too, otherwise home
 * would reopen it at once.
 */
export function takeAutoOpenTurn(profileId: string): boolean {
  if (autoOpenedFor.has(profileId)) return false;
  autoOpenedFor.add(profileId);
  return true;
}

/**
 * "A parent has just passed the gate": in memory only, 5 minutes since the last touch in the
 * parent area. Ends at once when the child area, "Chọn bé" or "Nghỉ thôi" opens.
 */
import { create } from 'zustand';

const SESSION_MS = 5 * 60_000;

export const useParentSession = create<{ until: number }>(() => ({ until: 0 }));

export function grantParentSession(now: number = Date.now()): void {
  useParentSession.setState({ until: now + SESSION_MS });
}

/** On every touch in the parent area, so it never closes while being used. A session that has
 *  already ended stays ended: the touch may be the child's, on an iPad left lying open. */
export function renewParentSession(now: number = Date.now()): void {
  if (now < useParentSession.getState().until) grantParentSession(now);
}

export function revokeParentSession(): void {
  useParentSession.setState({ until: 0 });
}

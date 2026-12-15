/**
 * Idempotent write to the ACTIVE profile (pure): a `sessionId` that was already applied
 * changes nothing, so a double tap or re-render never adds stars twice. Shared by lessons
 * and games.
 */
import { APPLIED_SESSIONS_LIMIT } from './progress-defaults';
import type { ProfileProgress, ProgressRoot } from './progress-types';

export function newSessionId(): string {
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function applySessionOnce(
  root: ProgressRoot,
  sessionId: string,
  update: (profile: ProfileProgress) => ProfileProgress,
): ProgressRoot {
  if (root.appliedSessions.includes(sessionId)) return root;
  if (!root.profiles.some((p) => p.profileId === root.activeProfileId)) return root;
  return {
    ...root,
    appliedSessions: [...root.appliedSessions, sessionId].slice(-APPLIED_SESSIONS_LIMIT),
    profiles: root.profiles.map((p) => (p.profileId === root.activeProfileId ? update(p) : p)),
  };
}

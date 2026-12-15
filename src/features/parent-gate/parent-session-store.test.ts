import { grantParentSession, renewParentSession, revokeParentSession, useParentSession } from './parent-session-store';

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;
const isOpen = (now: number) => now < useParentSession.getState().until;

describe('parent session', () => {
  beforeEach(revokeParentSession);

  it('lasts 5 minutes after the gate and can be ended at once', () => {
    grantParentSession(NOW);
    expect(isOpen(NOW + 5 * MINUTE - 1)).toBe(true);
    expect(isOpen(NOW + 5 * MINUTE)).toBe(false);
    revokeParentSession();
    expect(isOpen(NOW)).toBe(false);
  });

  it('a touch keeps it open', () => {
    grantParentSession(NOW);
    renewParentSession(NOW + 4 * MINUTE);
    expect(isOpen(NOW + 8 * MINUTE)).toBe(true);
  });

  it('a touch never reopens a session that has ended', () => {
    grantParentSession(NOW);
    renewParentSession(NOW + 6 * MINUTE);
    expect(isOpen(NOW + 6 * MINUTE)).toBe(false);
    revokeParentSession();
    renewParentSession(NOW);
    expect(isOpen(NOW)).toBe(false);
  });
});

import { CONFETTI_COLORS, CONFETTI_COUNT, confettiTotalMs, makeConfettiPieces } from './falling-confetti-pieces';

/** Deterministic pseudo-random in [0, 1). */
function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

describe('makeConfettiPieces', () => {
  it('makes the default count', () => {
    expect(makeConfettiPieces()).toHaveLength(CONFETTI_COUNT);
  });

  it('keeps every piece inside its ranges', () => {
    for (const p of makeConfettiPieces(200, seeded(7))) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(1);
      expect(p.size).toBeGreaterThanOrEqual(8);
      expect(p.size).toBeLessThanOrEqual(14);
      expect(p.delay).toBeGreaterThanOrEqual(0);
      expect(p.delay).toBeLessThanOrEqual(1200);
      expect(p.duration).toBeGreaterThanOrEqual(2200);
      expect(p.duration).toBeLessThanOrEqual(3200);
      expect(Math.abs(p.rotateTo)).toBeGreaterThanOrEqual(180);
      expect(Math.abs(p.drift)).toBeLessThanOrEqual(40);
      expect(CONFETTI_COLORS).toContain(p.color);
    }
  });

  it('falls in two waves', () => {
    const pieces = makeConfettiPieces(CONFETTI_COUNT, seeded(3));
    expect(pieces.filter((_, i) => i % 2 === 0).every((p) => p.delay <= 600)).toBe(true);
    expect(pieces.filter((_, i) => i % 2 === 1).every((p) => p.delay >= 600)).toBe(true);
  });

  it('is deterministic for the same random source', () => {
    expect(makeConfettiPieces(10, seeded(42))).toEqual(makeConfettiPieces(10, seeded(42)));
  });

  it('ends within ~4.4 s', () => {
    const pieces = makeConfettiPieces(CONFETTI_COUNT, seeded(11));
    const total = confettiTotalMs(pieces);
    expect(total).toBe(Math.max(...pieces.map((p) => p.delay + p.duration)));
    expect(total).toBeLessThanOrEqual(4400);
  });

  it('total is 0 with no pieces', () => {
    expect(confettiTotalMs([])).toBe(0);
  });
});

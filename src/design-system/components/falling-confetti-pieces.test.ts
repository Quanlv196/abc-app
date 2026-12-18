import {
  CONFETTI_COLORS,
  CONFETTI_COUNT,
  CONFETTI_LIFE_MS,
  confettiPose,
  confettiTotalMs,
  halton,
  makeConfettiPieces,
  type ConfettiPiece,
} from './falling-confetti-pieces';

/** Deterministic pseudo-random in [0, 1). */
function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const many = makeConfettiPieces(300, seeded(7));
const pieces = makeConfettiPieces(CONFETTI_COUNT, seeded(5));

function apexOf(p: ConfettiPiece): number {
  let apex = -Infinity;
  for (let ms = p.delay; ms <= p.delay + CONFETTI_LIFE_MS; ms += 20) apex = Math.max(apex, confettiPose(p, ms).h);
  return apex;
}
const reachOf = (p: ConfettiPiece) => Math.abs(confettiPose(p, p.delay + CONFETTI_LIFE_MS).x - (p.dir === 1 ? 0 : 1));
/** How many of `bins` equal slices of [lo, hi] hold at least one value. */
function binsHit(values: number[], lo: number, hi: number, bins: number): number {
  return new Set(values.map((v) => Math.min(bins - 1, Math.floor(((v - lo) / (hi - lo)) * bins)))).size;
}
const extremes = [
  ...makeConfettiPieces(4, () => 0),
  ...makeConfettiPieces(4, () => 0.999999),
];

describe('makeConfettiPieces', () => {
  it('makes the default count, half from each cannon', () => {
    const pieces = makeConfettiPieces();
    expect(pieces).toHaveLength(CONFETTI_COUNT);
    expect(pieces.filter((p) => p.dir === 1)).toHaveLength(CONFETTI_COUNT / 2);
  });

  it('uses palette colours and two waves', () => {
    for (const p of many) {
      expect(CONFETTI_COLORS).toContain(p.color);
      expect(p.delay <= 150 || (p.delay >= 450 && p.delay <= 600)).toBe(true);
    }
    expect(many.some((p) => p.delay >= 450)).toBe(true);
  });

  it('is deterministic for the same random source', () => {
    expect(makeConfettiPieces(10, seeded(42))).toEqual(makeConfettiPieces(10, seeded(42)));
  });
});

describe('confettiPose', () => {
  it('waits just below its corner before its delay', () => {
    for (const p of many) {
      const pose = confettiPose(p, 0);
      expect(pose.h).toBeLessThan(0);
      expect(pose.x).toBe(p.dir === 1 ? 0 : 1);
    }
  });

  it('shoots up into the screen, then is back under the bottom by the end of its life', () => {
    for (const p of [...many, ...extremes]) {
      const apex = apexOf(p);
      expect(apex).toBeGreaterThan(0.25);
      expect(apex).toBeLessThan(1);
      expect(confettiPose(p, p.delay + CONFETTI_LIFE_MS).h).toBeLessThan(-0.05);
    }
  });

  it('flies inwards and stays on screen sideways', () => {
    for (const p of [...many, ...extremes]) {
      const end = confettiPose(p, p.delay + CONFETTI_LIFE_MS).x;
      expect(end).toBeGreaterThanOrEqual(0);
      expect(end).toBeLessThanOrEqual(1);
      expect(Math.abs(end - (p.dir === 1 ? 0 : 1))).toBeGreaterThan(0.05);
    }
  });

  it('moves continuously (no jumps between 60 fps frames)', () => {
    for (const p of many.slice(0, 20)) {
      for (let ms = 0; ms <= p.delay + CONFETTI_LIFE_MS; ms += 16) {
        const a = confettiPose(p, ms);
        const b = confettiPose(p, ms + 16);
        expect(Math.abs(b.h - a.h)).toBeLessThan(0.05);
        expect(Math.abs(b.x - a.x)).toBeLessThan(0.05);
      }
    }
  });
});

describe('spread over the whole screen (default 40 pieces)', () => {
  it('peaks fill the height from ~1/3 to the top', () => {
    const apexes = pieces.map(apexOf);
    expect(Math.min(...apexes)).toBeLessThan(0.45);
    expect(Math.max(...apexes)).toBeGreaterThan(0.85);
    expect(binsHit(apexes, 0.3, 1, 6)).toBe(6);
  });

  it('each cannon reaches from near its corner across to the far side', () => {
    for (const dir of [1, -1] as const) {
      const reach = pieces.filter((p) => p.dir === dir).map(reachOf);
      expect(Math.min(...reach)).toBeLessThan(0.2);
      expect(Math.max(...reach)).toBeGreaterThan(0.85);
      expect(binsHit(reach, 0, 1, 5)).toBe(5);
    }
  });

  it('both waves get high and low pieces', () => {
    for (const wave of [0, 1]) {
      const apexes = pieces.filter((p) => (wave === 0 ? p.delay < 300 : p.delay >= 300)).map(apexOf);
      expect(Math.min(...apexes)).toBeLessThan(0.55);
      expect(Math.max(...apexes)).toBeGreaterThan(0.75);
    }
  });

  it('halton gives evenly spread values in [0, 1)', () => {
    expect([1, 2, 3, 4].map((i) => halton(i, 2))).toEqual([0.5, 0.25, 0.75, 0.125]);
  });
});

describe('confettiTotalMs', () => {
  it('is the last delay plus one life, 0 with no pieces', () => {
    const pieces = makeConfettiPieces(CONFETTI_COUNT, seeded(11));
    expect(confettiTotalMs(pieces)).toBe(Math.max(...pieces.map((p) => p.delay)) + CONFETTI_LIFE_MS);
    expect(confettiTotalMs(pieces)).toBeLessThanOrEqual(4800);
    expect(confettiTotalMs([])).toBe(0);
  });
});

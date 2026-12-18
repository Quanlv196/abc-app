import { getPuzzles, getPuzzleSnapTolerance } from '@/content/content-loader';
import type { Point } from '@/content/content-types';
import { createSeededRandom } from '@/features/tracing/seeded-random';

import { centerOf, createPuzzleSession, drop, fits, hintFor, slotBox, slotsInDrawingOrder, turnedSize, type PuzzleSessionState } from './puzzle-session';

const tolerance = getPuzzleSnapTolerance();

function puzzle(id: string) {
  const found = getPuzzles().find((p) => p.id === id);
  if (!found) throw new Error(`no ${id}`);
  return found;
}

function session(id: string, seed = 1): PuzzleSessionState {
  return createPuzzleSession(puzzle(id), createSeededRandom(seed));
}

/** Drop and expect `result`; returns the new state. */
function expectDrop(state: PuzzleSessionState, piece: number, at: Point, result: string): PuzzleSessionState {
  const out = drop(state, piece, at, tolerance);
  expect(out.result).toBe(result);
  return out.state;
}

describe('puzzle session', () => {
  it('reads snapTolerance 8 from the content', () => {
    expect(tolerance).toBe(8);
  });

  it('has the 7 pictures of 3–6 pieces', () => {
    expect(getPuzzles()).toHaveLength(7);
    for (const p of getPuzzles()) expect(p.pieces.length).toBeGreaterThanOrEqual(3);
    for (const p of getPuzzles()) expect(p.pieces.length).toBeLessThanOrEqual(6);
  });

  it.each(getPuzzles().map((p) => p.id))('%s: built in many random orders, with no mistake', (id) => {
    for (let seed = 1; seed <= 20; seed++) {
      let state = session(id, seed);
      expect([...state.tray].sort()).toEqual(state.pieces.map((_, i) => i));
      // The child picks pieces from the shuffled tray, left to right, and drops each on its slot.
      for (const piece of state.tray) state = expectDrop(state, piece, centerOf(state.pieces[piece]!), 'snapped');
      expect(state.done).toBe(true);
      expect(state.mistakes).toBe(0);
    }
  });

  it('snaps within the tolerance only', () => {
    let state = session('puzzle-ngoi-nha');
    const [cx, cy] = centerOf(state.pieces[0]!); // roof (50, 28)
    state = expectDrop(state, 0, [cx + tolerance + 0.5, cy], 'outside'); // still on the roof: no mistake
    state = expectDrop(state, 0, [cx + 5, cy - 5], 'snapped');
    expect(state.placed[0]).toBe(0);
    expect(state.mistakes).toBe(0);
  });

  it('snaps at exactly the tolerance (distance ≤ snapTolerance)', () => {
    const state = session('puzzle-ngoi-nha');
    const [cx, cy] = centerOf(state.pieces[1]!); // square (50, 68)
    const out = drop(state, 1, [cx, cy + tolerance], tolerance);
    expect(out.result).toBe('snapped');
    expect(out.state.placed[1]).toBe(1);
  });

  it('a piece of the same shape and size but another turn does not fit', () => {
    const state = session('puzzle-thuyen');
    const boat = state.pieces[0]!; // thang, turned 180°
    expect(fits(boat, boat)).toBe(true);
    expect(fits(boat, { ...boat, rotation: 0 })).toBe(false);
    expect(fits({ ...boat, rotation: 0 }, boat)).toBe(false);
  });

  it('lets the two wheels of the car swap places', () => {
    let state = session('puzzle-o-to');
    expect(fits(state.pieces[2]!, state.pieces[3]!)).toBe(true);
    state = expectDrop(state, 2, centerOf(state.pieces[3]!), 'snapped');
    state = expectDrop(state, 3, centerOf(state.pieces[2]!), 'snapped');
    expect(state.placed).toEqual({ 3: 2, 2: 3 });
  });

  it('lets the two equal fins of the rocket swap places', () => {
    let state = session('puzzle-ten-lua');
    state = expectDrop(state, 2, centerOf(state.pieces[3]!), 'snapped');
    state = expectDrop(state, 3, centerOf(state.pieces[2]!), 'snapped');
    expect(state.placed).toEqual({ 3: 2, 2: 3 });
  });

  it('never swaps the ice cream scoop and the cherry, both circles: one mistake each', () => {
    let state = session('puzzle-que-kem');
    expect(fits(state.pieces[1]!, state.pieces[2]!)).toBe(false);
    state = expectDrop(state, 2, centerOf(state.pieces[1]!), 'wrong');
    state = expectDrop(state, 1, centerOf(state.pieces[2]!), 'wrong');
    expect(state.mistakes).toBe(2);
    expect(state.placed).toEqual({});
  });

  it('house: a door dropped off its spot but inside it, also on the wall, is no mistake', () => {
    let state = session('puzzle-ngoi-nha');
    state = expectDrop(state, 2, [51, 87], 'outside'); // door box 44–58 × 64–90, wall around it
    state = expectDrop(state, 1, [50, 79], 'outside'); // the wall, centre in the door's box
    expect(state.mistakes).toBe(0);
    state = expectDrop(state, 2, [32, 80], 'wrong'); // on the wall only
    expect(state.mistakes).toBe(1);
    state = expectDrop(state, 3, [95, 5], 'outside'); // nowhere: no mistake
    expect(state.mistakes).toBe(1);
  });

  it('house: the door can go in before or after the wall, drawn on top of it', () => {
    let state = session('puzzle-ngoi-nha');
    state = expectDrop(state, 2, centerOf(state.pieces[2]!), 'snapped');
    state = expectDrop(state, 1, centerOf(state.pieces[1]!), 'snapped');
    expect(slotsInDrawingOrder(state)).toEqual([0, 1, 2, 3]);
  });

  it('a near miss of a piece smaller than the tolerance, on a bigger empty slot, is no mistake', () => {
    // Window 12×12 at (34, 60), dropped 9 off, on the empty wall.
    let house = session('puzzle-ngoi-nha');
    house = expectDrop(house, 3, [43, 60], 'outside');
    // Fish eye 9×9 at (26.5, 46.5), 9.5 off, on the empty body; cherry 10×10 at (50, 11), 9 off, on the scoop.
    const fish = session('puzzle-con-ca');
    expectDrop(fish, 2, [36, 46.5], 'outside');
    const iceCream = session('puzzle-que-kem');
    expectDrop(iceCream, 2, [50, 20], 'outside');
    // Further off it is a mistake again.
    expect(drop(house, 3, [51, 60], tolerance).result).toBe('wrong');
    expect(house.mistakes).toBe(0);
  });

  it('a placed piece or a finished picture does not move', () => {
    let state = session('puzzle-que-kem');
    state = expectDrop(state, 0, centerOf(state.pieces[0]!), 'snapped');
    expect(expectDrop(state, 0, centerOf(state.pieces[0]!), 'outside')).toBe(state);
    state = expectDrop(state, 1, centerOf(state.pieces[1]!), 'snapped');
    state = expectDrop(state, 2, centerOf(state.pieces[2]!), 'snapped');
    expect(state.done).toBe(true);
    expect(drop(state, 1, [0, 0], tolerance).state).toBe(state);
  });

  it('the fish tail turned -90° takes a taller box', () => {
    const tail = puzzle('puzzle-con-ca').pieces[1]!;
    const size = turnedSize(tail);
    expect(size.width).toBeCloseTo(36);
    expect(size.height).toBeCloseTo(34);
    const box = slotBox(tail);
    expect(box.left).toBeCloseTo(61);
    expect(box.top).toBeCloseTo(33);
  });

  it('hint: the first empty slot in drawing order and a tray piece that fits it', () => {
    let state = session('puzzle-o-to');
    expect(hintFor(state)).toEqual({ slot: 0, piece: 0 });
    state = expectDrop(state, 0, centerOf(state.pieces[0]!), 'snapped');
    state = expectDrop(state, 1, centerOf(state.pieces[1]!), 'snapped');
    const hint = hintFor(state)!;
    expect(hint.slot).toBe(2);
    expect([2, 3]).toContain(hint.piece); // either wheel
    state = expectDrop(state, 2, centerOf(state.pieces[2]!), 'snapped');
    state = expectDrop(state, 3, centerOf(state.pieces[3]!), 'snapped');
    expect(hintFor(state)).toBeUndefined();
  });
});

import { getLetter, getNumber, getShape } from '@/content/content-loader';
import type { TraceStroke } from '@/content/content-types';

import { createTraceLessonSession, traceRoundsFor, type TraceLessonSession } from './trace-lesson-session';
import { traceRulesFor } from './trace-rules-for-profile';

const HINT_AFTER = 2;
const letterSession = (id: string) =>
  createTraceLessonSession(traceRoundsFor(getLetter(id)!), (r) => traceRulesFor('normal', 'letter', r.guides), HINT_AFTER);

let clock = 0;
function traceStroke(s: TraceLessonSession, stroke: TraceStroke, portion = 1): void {
  const points = stroke.points!;
  s.down(stroke.start, (clock += 16));
  points.slice(0, Math.ceil(points.length * portion)).forEach((p) => s.move(p, (clock += 16)));
  s.up();
}
const traceGlyph = (s: TraceLessonSession) => s.view().strokes.forEach((st) => traceStroke(s, st));
const failOnce = (s: TraceLessonSession) => traceStroke(s, s.view().strokes[s.view().strokeIndex]!, 0.5);

describe('trace lesson session', () => {
  it('letters go lower → upper, numbers repeat the same glyph, shapes are traced once', () => {
    expect(traceRoundsFor(getLetter('letter-aw')!).map((r) => [r.label, r.guides])).toEqual([
      ['ă', 'guidesLower'],
      ['Ă', 'guides'],
    ]);
    const rounds = traceRoundsFor(getNumber('number-10')!);
    expect(rounds.map((r) => [r.label, r.guides])).toEqual([
      ['10', 'guides'],
      ['10', 'guides'],
    ]);
    expect(traceRoundsFor(getShape('shape-trai-tim')!)).toEqual([
      { label: 'trái tim', strokes: getShape('shape-trai-tim')!.trace.strokes, guides: null },
    ]);
  });

  it('scores each round with its own rules and shows its writing lines', () => {
    const rounds = traceRoundsFor(getLetter('letter-c')!);
    const rulesFor = jest.fn((r: (typeof rounds)[number]) => traceRulesFor('normal', 'letter', r.guides));
    const s = createTraceLessonSession(rounds, rulesFor, HINT_AFTER);
    expect(s.view().guides).toBe('guidesLower');
    traceGlyph(s);
    s.nextRound();
    expect(s.view().guides).toBe('guides');
    expect(rulesFor.mock.calls.map(([r]) => r.label)).toEqual(['c', 'C']);
  });

  it('runs both rounds and adds up fails', () => {
    const s = letterSession('letter-c');
    failOnce(s);
    traceGlyph(s);
    expect(s.view()).toMatchObject({ round: 0, label: 'c', roundDone: true });
    expect(s.isLastRound()).toBe(false);
    s.nextRound();
    expect(s.view()).toMatchObject({ round: 1, label: 'C', strokeIndex: 0, roundDone: false });
    failOnce(s);
    failOnce(s);
    traceGlyph(s);
    expect(s.view().roundDone).toBe(true);
    expect(s.isLastRound()).toBe(true);
    expect(s.totalFails()).toBe(3);
    s.nextRound(); // no third round
    expect(s.view().round).toBe(1);
    expect(s.totalFails()).toBe(3);
  });

  it('cannot skip to the next round before finishing', () => {
    const s = letterSession('letter-c');
    s.nextRound();
    expect(s.view().round).toBe(0);
  });

  it('shows the hand after 2 fails on one stroke, hides it while tracing and after success', () => {
    const s = letterSession('letter-a');
    failOnce(s);
    expect(s.view().showHint).toBe(false);
    failOnce(s);
    expect(s.view().showHint).toBe(true);
    s.down(s.view().strokes[0]!.start, (clock += 16));
    expect(s.view().showHint).toBe(false);
    s.cancel();
    expect(s.view().showHint).toBe(true);
    traceStroke(s, s.view().strokes[0]!);
    expect(s.view()).toMatchObject({ strokeIndex: 1, showHint: false });
  });

  it('restart wipes the glyph but keeps fails, and is ignored once the glyph is done', () => {
    const s = letterSession('letter-a');
    failOnce(s);
    traceStroke(s, s.view().strokes[0]!);
    expect(s.view().strokeIndex).toBe(1);
    s.restartRound();
    expect(s.view().strokeIndex).toBe(0);
    expect(s.totalFails()).toBe(1);
    traceGlyph(s);
    s.restartRound();
    expect(s.view().roundDone).toBe(true);
  });

  it('reports tracing only while a finger is on a stroke', () => {
    const s = letterSession('letter-a');
    expect(s.isTracing()).toBe(false);
    s.down(s.view().strokes[0]!.start, (clock += 16));
    expect(s.isTracing()).toBe(true);
    s.up();
    expect(s.isTracing()).toBe(false);
  });

  it('the hand hint counts fails per stroke: a finished stroke resets it', () => {
    const s = letterSession('letter-a');
    expect(s.view().strokes.length).toBeGreaterThan(1);
    failOnce(s);
    failOnce(s);
    expect(s.view().showHint).toBe(true);
    traceStroke(s, s.view().strokes[0]!);
    expect(s.view()).toMatchObject({ strokeIndex: 1, showHint: false });
    failOnce(s); // one fail on the new stroke is below hintAfterFails
    expect(s.view().showHint).toBe(false);
  });

  it('no hint once the glyph is done, even after fails on its strokes', () => {
    const s = letterSession('letter-a');
    failOnce(s);
    failOnce(s);
    traceGlyph(s);
    expect(s.view()).toMatchObject({ roundDone: true, showHint: false });
  });
});

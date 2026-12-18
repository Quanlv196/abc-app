/**
 * Runs one "Ghép hình" picture: the session, its sounds ("Bé ghép các hình…", a tap and the
 * shape's name on a snap, a soft "oops" on a wrong drop), "Gợi ý", and at the end the stars
 * saved once, `puzzleDone`, then `onComplete`. Leaving mid-game saves nothing; leaving
 * mid-celebration cancels the late sounds and the navigation.
 */
import { useEffect, useRef, useState } from 'react';

import { getPuzzles, getPuzzleSnapTolerance, getRewards, getShape } from '@/content/content-loader';
import type { BuildPictureGame, Point } from '@/content/content-types';
import type { Puzzle, ShapeItem } from '@/content/shape-content-types';
import { audioPlayer } from '@/features/audio/audio-player-service';
import { preloadRefs, speakClips, speakRefs } from '@/features/audio/speak-content-refs';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { diag } from '@/features/diagnostics/diag-log';
import { playFeedbackRef, preloadFeedback } from '@/features/feedback/feedback-player';
import { newSessionId } from '@/features/progress/apply-session-once';
import { useProgressStore } from '@/features/progress/progress-store';
import type { LessonStars } from '@/features/progress/progress-types';
import { starsFromRule } from '@/features/rewards/star-rules';

import type { PuzzleHint } from './puzzle-board';
import { pickPuzzle } from './puzzle-picker';
import { createPuzzleSession, drop as dropPiece, hintFor, isPiecePlaced, type PuzzleSessionState } from './puzzle-session';

const SHAPE_NAME_REF = 'piece.shape.nameAudio';
const HINT_SFX = 'sfx.hint';
const AFTER_NAME_MS = 300;
/** The finished picture stays at least this long, longer when the praise is longer. */
const MIN_CELEBRATION_MS = 1400;
const AFTER_PRAISE_MS = 300;

/** Kept while the app runs: "Chơi lại" brings another picture. */
let lastPuzzleId: string | undefined;

/** The picture of this game, picked once per screen for the active profile. */
export function usePickedPuzzle(): Puzzle | undefined {
  const [puzzle] = useState(() => {
    const { profiles, activeProfileId } = useProgressStore.getState();
    const lessons = profiles.find((p) => p.profileId === activeProfileId)?.lessons ?? {};
    return pickPuzzle(getPuzzles(), new Set(Object.keys(lessons)), lastPuzzleId, Math.random);
  });
  useEffect(() => {
    if (puzzle) lastPuzzleId = puzzle.id; // an effect: a strict-mode double pick must not count
  }, [puzzle]);
  return puzzle;
}

export interface PuzzleGame {
  state: PuzzleSessionState;
  /** The piece in the child's hand. */
  lifted: number | undefined;
  hint: PuzzleHint | undefined;
  pieceAtSpot(spot: number): number | undefined;
  lift(piece: number): void;
  drop(piece: number, center: Point): void;
  cancel(piece: number): void;
  showHint(): void;
  repeatPrompt(): void;
}

export function usePuzzleGame(game: BuildPictureGame, puzzle: Puzzle, onComplete: (stars: LessonStars) => void): PuzzleGame {
  const [sessionId] = useState(newSessionId);
  const [state, setState] = useState(() => createPuzzleSession(puzzle, Math.random));
  // Source of truth between renders: the gesture may call in before React re-renders.
  const current = useRef(state);
  const [lifted, setLifted] = useState<number | undefined>(undefined);
  const [hint, setHint] = useState<PuzzleHint | undefined>(undefined);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const shapeOf = (piece: number): ShapeItem | undefined => getShape(current.current.pieces[piece]?.shape ?? '');
  const later = (ms: number, run: () => void) => void timers.current.push(setTimeout(run, ms));

  useScreenAudio(() => {
    preloadRefs([...game.promptSequence, ...game.onPieceSnap.filter((r) => r !== SHAPE_NAME_REF), game.feedback.wrong, HINT_SFX]);
    audioPlayer.preload(puzzle.pieces.flatMap((p) => getShape(p.shape)?.nameAudio.file ?? []));
    preloadFeedback([game.feedback.correct]);
    void speakRefs(game.promptSequence);
  });
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /** `onPieceSnap`: sound effects, and the shape's name. Returns how long the name lasts, ms. */
  const playSnap = (shape: ShapeItem | undefined): number => {
    let spokenMs = 0;
    for (const ref of game.onPieceSnap) {
      if (ref !== SHAPE_NAME_REF) playFeedbackRef(ref);
      else if (shape) {
        void speakClips([shape.nameAudio]);
        spokenMs = shape.nameAudio.duration * 1000;
      } else diag('puzzle piece without shape', ref);
    }
    return spokenMs;
  };

  /** Runs once: only the last snap reaches `done`. Saved before the celebration. */
  const saveGame = (mistakes: number): LessonStars => {
    const stars = starsFromRule(mistakes, getRewards().stars.rule);
    useProgressStore.getState().applyGameResult({ sessionId, stars, now: new Date().toISOString() });
    return stars;
  };

  const drop = (piece: number, center: Point) => {
    setLifted(undefined);
    const before = current.current;
    const { state: after, result } = dropPiece(before, piece, center, getPuzzleSnapTolerance());
    current.current = after;
    if (after !== before) setState(after);
    if (result === 'wrong') playFeedbackRef(game.feedback.wrong);
    if (result !== 'snapped') return;
    setHint(undefined);
    const nameMs = playSnap(shapeOf(piece));
    if (!after.done) return;
    const stars = saveGame(after.mistakes);
    later(nameMs + AFTER_NAME_MS, () => {
      const praiseMs = playFeedbackRef(game.feedback.correct);
      later(Math.max(MIN_CELEBRATION_MS, praiseMs + AFTER_PRAISE_MS), () => onComplete(stars));
    });
  };

  const pieceAtSpot = (spot: number): number | undefined => {
    const now = current.current;
    const piece = now.tray[spot];
    return now.done || piece === undefined || isPiecePlaced(now, piece) ? undefined : piece;
  };

  const showHint = () => {
    const found = current.current.done ? undefined : hintFor(current.current);
    if (!found) return;
    setHint({ ...found, token: Date.now() });
    playFeedbackRef(HINT_SFX);
    const shape = shapeOf(found.slot);
    if (shape) void speakClips([shape.nameAudio]);
  };

  return {
    state,
    lifted,
    hint,
    pieceAtSpot,
    lift: (piece) => setLifted(piece),
    drop,
    cancel: () => setLifted(undefined),
    showHint,
    repeatPrompt: () => void speakRefs(game.promptSequence),
  };
}

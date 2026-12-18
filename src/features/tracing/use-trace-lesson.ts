/**
 * Runs one tracing lesson for screen 06: finger input → session, audio feedback
 * (`tracing.json.feedback`), idle nudges, round changes, and at the end saving the result
 * once and calling `onComplete` once.
 */
import { useEffect, useRef, useState } from 'react';

import { getTracing } from '@/content/content-loader';
import type { LearningItem } from '@/content/content-types';
import { audioPlayer } from '@/features/audio/audio-player-service';
import { playFeedbackRef, playFeedbackSfxOnly, preloadFeedback } from '@/features/feedback/feedback-player';
import { preloadLessonDoneImages } from '@/features/feedback/preload-lesson-done-images';
import { newSessionId } from '@/features/progress/apply-session-once';
import { useProgressStore } from '@/features/progress/progress-store';
import type { LessonStars, ProfileProgress } from '@/features/progress/progress-types';
import { starsFromRule } from '@/features/rewards/star-rules';

import { createIdlePrompter } from './idle-prompter';
import { roundAdvanceDelayMs } from './round-advance-delay';
import { createTraceLessonSession, traceRoundsFor } from './trace-lesson-session';
import { traceRulesFor } from './trace-rules-for-profile';
import type { TraceEvent, TraceInput } from './trace-types';

/**
 * After the last glyph only its sfx play, no praise: screen 09 brings its own fanfare and
 * voice, so a short beat to see the finished glyph is enough.
 */
const LESSON_DONE_MS = 800;
const OFF_PATH_SFX_EVERY_MS = 1000;
const MAX_IDLE_PROMPTS = 3;

const { feedback, rules, stars: starRules } = getTracing();

function promptWhenQuiet(): boolean {
  if (audioPlayer.isVoiceBusy()) return false;
  playFeedbackRef(feedback.idle);
  return true;
}

export interface TraceLessonOptions {
  item: LearningItem;
  difficulty: ProfileProgress['traceDifficulty'];
  onComplete: (stars: LessonStars) => void;
}

export function useTraceLesson({ item, difficulty, onComplete }: TraceLessonOptions) {
  const [session] = useState(() =>
    createTraceLessonSession(traceRoundsFor(item), (round) => traceRulesFor(difficulty, item.type, round.guides), rules.hintAfterFails),
  );
  const [sessionId] = useState(newSessionId);
  const [idle] = useState(() => createIdlePrompter(rules.idleHintSeconds * 1000, MAX_IDLE_PROMPTS, promptWhenQuiet));
  const [view, setView] = useState(() => session.view());
  const roundTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastOffPathSfx = useRef(-Infinity);

  useEffect(() => {
    preloadFeedback([feedback.glyphDone]); // praise starts at once, so its timing holds
    idle.arm();
    return () => {
      idle.disarm();
      clearTimeout(roundTimer.current); // left mid-celebration → no late navigation
    };
  }, [idle]);

  // Entering the last glyph (at mount for a one-round lesson): warm screen 09's pictures.
  const lessonDonePreloaded = useRef(false);
  useEffect(() => {
    if (lessonDonePreloaded.current || !session.isLastRound()) return;
    lessonDonePreloaded.current = true;
    preloadLessonDoneImages();
  }, [session, view.round]);

  const refresh = () => setView(session.view());

  /** Runs once per glyph: the session emits `glyphDone` a single time per round. */
  const finishRound = () => {
    if (!session.isLastRound()) {
      const spokenMs = playFeedbackRef(feedback.glyphDone);
      roundTimer.current = setTimeout(() => {
        session.nextRound();
        refresh();
        idle.arm();
      }, roundAdvanceDelayMs(spokenMs));
      return;
    }
    playFeedbackSfxOnly(feedback.glyphDone);
    // Save now, not after the celebration: leaving early must not lose the lesson.
    const mistakes = session.totalFails();
    const stars = starsFromRule(mistakes, starRules.rule);
    const now = new Date().toISOString();
    useProgressStore.getState().applyLessonResult({ sessionId, itemId: item.id, stars, mistakes, now });
    roundTimer.current = setTimeout(() => onComplete(stars), LESSON_DONE_MS);
  };

  const handle = (events: TraceEvent[]): TraceEvent[] => {
    const has = (type: TraceEvent['type']) => events.some((e) => e.type === type);
    if (has('glyphDone')) finishRound();
    else if (has('strokeDone')) playFeedbackRef(feedback.strokeDone);
    if (has('offPath') || has('strokeFailed')) {
      const now = Date.now();
      if (now - lastOffPathSfx.current >= OFF_PATH_SFX_EVERY_MS) {
        lastOffPathSfx.current = now;
        playFeedbackRef(feedback.offPath);
      }
    }
    // `progress`/`offPath` arrive on every move and change nothing on screen.
    if (events.some((e) => e.type !== 'progress' && e.type !== 'offPath')) refresh();
    return events;
  };

  const input: TraceInput = {
    down(p, t) {
      idle.disarm();
      return handle(session.down(p, t));
    },
    move: (p, t) => handle(session.move(p, t)),
    up() {
      const events = handle(session.up());
      refresh();
      if (!session.view().roundDone) idle.arm();
      return events;
    },
    cancel() {
      session.cancel();
      refresh();
      if (!session.view().roundDone) idle.arm();
    },
    isTracing: () => session.isTracing(),
    canTakeOver: (p) => session.canTakeOver(p),
  };

  const restart = () => {
    session.restartRound();
    refresh();
    if (!session.view().roundDone) idle.arm();
  };

  return { view, input, restart };
}

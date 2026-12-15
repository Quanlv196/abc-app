/**
 * Runs one tracing lesson for screen 06: finger input → session, audio feedback
 * (`tracing.json.feedback`), idle nudges, round changes, and at the end saving the result
 * once and calling `onComplete` once.
 */
import { useEffect, useRef, useState } from 'react';

import { getTracing } from '@/content/content-loader';
import type { LearningItem } from '@/content/content-types';
import { audioPlayer } from '@/features/audio/audio-player-service';
import { playFeedbackRef } from '@/features/feedback/feedback-player';
import { newLessonSessionId } from '@/features/progress/apply-lesson-result';
import { useProgressStore } from '@/features/progress/progress-store';
import type { LessonStars, ProfileProgress } from '@/features/progress/progress-types';
import { starsFromRule } from '@/features/rewards/star-rules';

import { createIdlePrompter } from './idle-prompter';
import { createTraceLessonSession, traceRoundsFor } from './trace-lesson-session';
import { traceRulesFor } from './trace-rules-for-profile';
import type { TraceEvent, TraceInput } from './trace-types';

/** Time to enjoy the finished glyph (and hear the praise) before moving on. */
const ROUND_DONE_MS = 2000;
/** Longer after the last glyph: leaving the screen stops the voice (longest praise 2.8 s). */
const LESSON_DONE_MS = 3000;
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
  const [session] = useState(() => createTraceLessonSession(traceRoundsFor(item), traceRulesFor(difficulty), rules.hintAfterFails));
  const [sessionId] = useState(newLessonSessionId);
  const [idle] = useState(() => createIdlePrompter(rules.idleHintSeconds * 1000, MAX_IDLE_PROMPTS, promptWhenQuiet));
  const [view, setView] = useState(() => session.view());
  const roundTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastOffPathSfx = useRef(-Infinity);

  useEffect(() => {
    idle.arm();
    return () => {
      idle.disarm();
      clearTimeout(roundTimer.current); // left mid-celebration → no late navigation
    };
  }, [idle]);

  const refresh = () => setView(session.view());

  /** Runs once per glyph: the session emits `glyphDone` a single time per round. */
  const finishRound = () => {
    playFeedbackRef(feedback.glyphDone);
    if (!session.isLastRound()) {
      roundTimer.current = setTimeout(() => {
        session.nextRound();
        refresh();
        idle.arm();
      }, ROUND_DONE_MS);
      return;
    }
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

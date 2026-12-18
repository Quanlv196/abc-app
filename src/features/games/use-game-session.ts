/**
 * Runs one game: questions, voice prompt, feedback, idle nudges, saving wrong picks as they
 * happen and the stars once at the end, then `onComplete` once.
 */
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { getFeedback, getRewards } from '@/content/content-loader';
import type { ChoiceGame } from '@/content/content-types';
import { audioPlayer } from '@/features/audio/audio-player-service';
import { preloadRefs, speakRefs } from '@/features/audio/speak-content-refs';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { playFeedbackRef, playFeedbackWithVoice, preloadFeedback } from '@/features/feedback/feedback-player';
import { newSessionId } from '@/features/progress/apply-session-once';
import { useProgressStore } from '@/features/progress/progress-store';
import type { LessonStars } from '@/features/progress/progress-types';
import { starsFromRule } from '@/features/rewards/star-rules';
import { createIdlePrompter } from '@/features/tracing/idle-prompter';

import { INITIAL_GAME_STATE, reduceGame, type GameAction, type GameState } from './game-session-reducer';
import type { GameRound } from './game-types';
import { generateRounds } from './question-generator';

/** A wrong pick blocks the cards only this long: enough to swallow a double tap. */
const RETRY_AFTER_MS = 300;
/** The right card stays at least this long, longer when the praise is longer. */
const MIN_CELEBRATION_MS = 1400;
const AFTER_PRAISE_MS = 300;
const IDLE_REF = 'feedback.sets.thinking';
const DEFAULT_IDLE_SECONDS = 8;
const MAX_IDLE_PROMPTS = 3;

export interface GameSession {
  state: GameState;
  round: GameRound;
  roundCount: number;
  pick: (id: string) => void;
  /** The speaker button: say the question again. */
  repeatPrompt: () => void;
}

function roundsForActiveProfile(game: ChoiceGame): GameRound[] {
  const { profiles, activeProfileId } = useProgressStore.getState();
  const lessons = profiles.find((p) => p.profileId === activeProfileId)?.lessons ?? {};
  return generateRounds(game, new Set(Object.keys(lessons)), Math.random);
}

function nudgeWhenQuiet(): boolean {
  if (audioPlayer.isVoiceBusy()) return false;
  playFeedbackRef(IDLE_REF);
  return true;
}

function createIdle() {
  const seconds = getFeedback().sets.thinking?.idleSeconds ?? DEFAULT_IDLE_SECONDS;
  return createIdlePrompter(seconds * 1000, MAX_IDLE_PROMPTS, nudgeWhenQuiet);
}

export function useGameSession(game: ChoiceGame, onComplete: (stars: LessonStars) => void): GameSession {
  const [rounds] = useState(() => roundsForActiveProfile(game));
  const [sessionId] = useState(newSessionId);
  const [idle] = useState(createIdle);
  const [state, setState] = useState(INITIAL_GAME_STATE);
  // Source of truth between renders: two taps can arrive before React re-renders.
  const current = useRef(INITIAL_GAME_STATE);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const dispatch = (action: GameAction): GameState => {
    current.current = reduceGame(current.current, action, rounds);
    setState(current.current);
    return current.current;
  };

  const speakPrompt = () => {
    const item = rounds[current.current.round]!.target;
    void speakRefs(game.promptSequence, { item });
  };

  useScreenAudio(() => {
    rounds.forEach((r) => preloadRefs(game.promptSequence, { item: r.target }));
    audioPlayer.preload(rounds.flatMap((r) => r.objects?.[r.target.id]?.audio.file ?? []));
    preloadFeedback([game.feedback.correct, game.feedback.wrong, IDLE_REF]);
    speakPrompt();
  });

  useEffect(() => {
    idle.arm();
    return () => {
      idle.disarm();
      clearTimeout(timer.current); // left mid-feedback → no late prompt or navigation
    };
  }, [idle]);

  /**
   * Leaving the app stops all audio. The voice IS the question, so ask it again on return
   * (on the web AppState follows the page's visibility). An answered round needs nothing:
   * its timer brings the next question.
   */
  const onAppState = useEffectEvent((status: string) => {
    if (status === 'background') idle.disarm();
    if (status !== 'active' || current.current.answered) return;
    speakPrompt();
    idle.arm();
  });
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => onAppState(status));
    return () => subscription.remove();
  }, []);

  /** Runs once: the reducer reaches `done` a single time. Saved before the celebration. */
  const saveGame = (mistakes: number): LessonStars => {
    const stars = starsFromRule(mistakes, getRewards().stars.rule);
    useProgressStore.getState().applyGameResult({ sessionId, stars, now: new Date().toISOString() });
    return stars;
  };

  const pick = (id: string) => {
    const before = current.current;
    const after = dispatch({ type: 'pick', id });
    if (after === before) return;
    idle.disarm();
    const store = useProgressStore.getState();
    const round = rounds[after.round]!;
    const { target } = round;

    if (!after.answered) {
      store.recordConfusion(target.id, id);
      playFeedbackRef(game.feedback.wrong);
      timer.current = setTimeout(() => {
        dispatch({ type: 'unlock' });
        if (AppState.currentState !== 'background') idle.arm();
      }, RETRY_AFTER_MS);
      return;
    }

    store.recordItemAttempt(target.id, true);
    const stars = after.done ? saveGame(after.mistakes) : undefined;
    // "Tìm đồ vật" answers with the object's sentence instead of a praise.
    const answerObject = round.objects?.[target.id];
    const praiseMs = answerObject
      ? playFeedbackWithVoice(game.feedback.correct, answerObject.audio)
      : playFeedbackRef(game.feedback.correct);
    timer.current = setTimeout(
      () => {
        if (stars) {
          onComplete(stars);
          return;
        }
        dispatch({ type: 'nextRound' });
        if (AppState.currentState === 'background') return; // onAppState asks on return
        speakPrompt();
        idle.arm();
      },
      Math.max(MIN_CELEBRATION_MS, praiseMs + AFTER_PRAISE_MS),
    );
  };

  const repeatPrompt = () => {
    if (current.current.answered) return; // would cut the praise and ask an answered question
    speakPrompt();
    idle.arm();
  };

  return { state, round: rounds[state.round]!, roundCount: rounds.length, pick, repeatPrompt };
}

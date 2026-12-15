/**
 * Feedback player: for a feedback set (feedback.json `sets.<name>`), fire its sfx, then
 * after `rules.voiceDelayMs` (250) speak one voice chosen random_no_repeat.
 * The delayed voice uses `audioPlayer.runLater`, so leaving the screen cancels it.
 */
import { getFeedback } from '@/content/content-loader';
import { resolveAudioRef, resolveAudioRefs } from '@/content/content-ref-resolver';
import { APP_SOUNDS } from '@/features/audio/app-sound-assets';
import { audioPlayer } from '@/features/audio/audio-player-service';
import { diag } from '@/features/diagnostics/diag-log';

import { pickVoiceNoRepeat } from './pick-voice-no-repeat';

const lastVoiceBySet = new Map<string, string>();
const SET_PREFIX = 'feedback.sets.';

/** Returns how long the spoken part lasts from now (ms), 0 when nothing is spoken. */
export function playFeedback(setName: string): number {
  const feedback = getFeedback();
  const set = feedback.sets[setName];
  if (!set) {
    diag('unknown feedback set', setName);
    return 0;
  }
  (set.sfx ?? []).forEach((key) => {
    const sfx = feedback.sfx[key];
    if (sfx) audioPlayer.playSfx(sfx.file, { screenBound: true });
  });
  const voice = pickVoiceNoRepeat(set.voices ?? [], lastVoiceBySet.get(setName));
  if (!voice) return 0;
  lastVoiceBySet.set(setName, voice.id);
  const delay = set.sfx?.length ? feedback.rules.voiceDelayMs : 0;
  audioPlayer.runLater(delay, () => {
    audioPlayer.playVoice([voice]).catch((e: unknown) => diag('feedback voice failed', e));
  });
  return delay + voice.duration * 1000;
}

/**
 * Play a feedback ref from content: "feedback.sets.<name>" (sfx + voice) or "sfx.<key>".
 * Returns the length of the spoken part in ms (see `playFeedback`).
 */
export function playFeedbackRef(ref: string): number {
  if (ref.startsWith(SET_PREFIX)) return playFeedback(ref.slice(SET_PREFIX.length));
  const clip = resolveAudioRef(ref);
  if (clip) audioPlayer.playSfx(clip.file, { screenBound: true });
  return 0;
}

/** Load every sound of the given "feedback.sets.<name>" refs, so praise starts at once. */
export function preloadFeedback(refs: readonly string[]): void {
  const { sets, sfx } = getFeedback();
  const files = refs.flatMap((ref) => {
    const set = sets[ref.slice(SET_PREFIX.length)];
    return [...(set?.sfx ?? []).map((key) => sfx[key]?.file), ...(set?.voices ?? []).map((v) => v.file)];
  });
  audioPlayer.preload(files.filter((f) => f !== undefined));
}

/** Screen 09: fanfare, then "Hoàn thành rồi!" and the star count ("1"–"3") read aloud. */
export function playLessonDone(stars: string): void {
  const { rules, sets } = getFeedback();
  const starVoice = sets.lessonDone?.starVoices?.[stars];
  const voices = ['lesson.hoan-thanh', ...(starVoice ? [starVoice] : [])];
  const clips = resolveAudioRefs(voices.map((id) => `feedback.voices.${id}`));
  audioPlayer.preload(clips.map((c) => c.file));
  playFeedbackRef('sfx.lesson-complete');
  audioPlayer.runLater(rules.voiceDelayMs, () => {
    audioPlayer.playVoice(clips, rules.voiceDelayMs).catch((e: unknown) => diag('lesson-done voice failed', e));
  });
}

/**
 * Tap sound for buttons: the app-owned soft keyboard "thock" (replaces the package's
 * harsher `sfx.tap` click, which stays in content untouched).
 */
export function playTapSfx(): void {
  audioPlayer.playSfx(APP_SOUNDS.tap);
}

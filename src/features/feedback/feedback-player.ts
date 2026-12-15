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

export function playFeedback(setName: string): void {
  const feedback = getFeedback();
  const set = feedback.sets[setName];
  if (!set) {
    diag('unknown feedback set', setName);
    return;
  }
  (set.sfx ?? []).forEach((key) => {
    const sfx = feedback.sfx[key];
    if (sfx) audioPlayer.playSfx(sfx.file);
  });
  const voice = pickVoiceNoRepeat(set.voices ?? [], lastVoiceBySet.get(setName));
  if (!voice) return;
  lastVoiceBySet.set(setName, voice.id);
  const delay = set.sfx?.length ? feedback.rules.voiceDelayMs : 0;
  audioPlayer.runLater(delay, () => {
    audioPlayer.playVoice([voice]).catch((e: unknown) => diag('feedback voice failed', e));
  });
}

/** Play a feedback ref from content: "feedback.sets.<name>" (sfx + voice) or "sfx.<key>". */
export function playFeedbackRef(ref: string): void {
  const setPrefix = 'feedback.sets.';
  if (ref.startsWith(setPrefix)) {
    playFeedback(ref.slice(setPrefix.length));
    return;
  }
  const clip = resolveAudioRef(ref);
  if (clip) audioPlayer.playSfx(clip.file);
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

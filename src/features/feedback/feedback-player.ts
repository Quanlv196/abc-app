/**
 * Feedback player: for a feedback set (feedback.json `sets.<name>`), fire its sfx, then
 * after `rules.voiceDelayMs` (250) speak one voice chosen random_no_repeat.
 * The delayed voice uses `audioPlayer.runLater`, so leaving the screen cancels it.
 */
import { getFeedback } from '@/content/content-loader';
import { resolveAudioRef, resolveAudioRefs, type RefContext } from '@/content/content-ref-resolver';
import type { AudioClip } from '@/content/content-types';
import type { StickerDef } from '@/content/rewards-content-types';
import { APP_SOUNDS } from '@/features/audio/app-sound-assets';
import { audioPlayer } from '@/features/audio/audio-player-service';
import { diag } from '@/features/diagnostics/diag-log';
import { useProgressStore } from '@/features/progress/progress-store';

import { pickVoiceNoRepeat } from './pick-voice-no-repeat';

const lastVoiceBySet = new Map<string, string>();
const SET_PREFIX = 'feedback.sets.';

/** Every sound effect goes through here: the parent can switch them off (voices stay on). */
const playSfx: typeof audioPlayer.playSfx = (file, options) => {
  if (useProgressStore.getState().settings.sfxEnabled) audioPlayer.playSfx(file, options);
};

type SpokenClip = Pick<AudioClip, 'file' | 'duration'>;

/** A set by name, logged when the content has no such set. */
function findSet(setName: string) {
  const set = getFeedback().sets[setName];
  if (!set) diag('unknown feedback set', setName);
  return set;
}

/** The set's sfx, then `voice` after `voiceDelayMs` (when there were sfx). Spoken ms from now. */
function playSfxThenVoice(sfxKeys: readonly string[], voice: SpokenClip | undefined): number {
  const { sfx, rules } = getFeedback();
  sfxKeys.forEach((key) => {
    const clip = sfx[key];
    if (clip) playSfx(clip.file, { screenBound: true });
  });
  if (!voice) return 0;
  const delay = sfxKeys.length ? rules.voiceDelayMs : 0;
  audioPlayer.runLater(delay, () => {
    audioPlayer.playVoice([voice]).catch((e: unknown) => diag('feedback voice failed', e));
  });
  return delay + voice.duration * 1000;
}

/** Returns how long the spoken part lasts from now (ms), 0 when nothing is spoken. */
export function playFeedback(setName: string): number {
  const set = findSet(setName);
  if (!set) return 0;
  const voice = pickVoiceNoRepeat(set.voices ?? [], lastVoiceBySet.get(setName));
  if (voice) lastVoiceBySet.set(setName, voice.id);
  return playSfxThenVoice(set.sfx ?? [], voice);
}

/**
 * Play a feedback ref from content: "feedback.sets.<name>" (sfx + voice) or "sfx.<key>".
 * Returns the length of the spoken part in ms (see `playFeedback`).
 */
export function playFeedbackRef(ref: string): number {
  if (ref.startsWith(SET_PREFIX)) return playFeedback(ref.slice(SET_PREFIX.length));
  const clip = resolveAudioRef(ref);
  if (clip) playSfx(clip.file, { screenBound: true });
  return 0;
}

/**
 * Only the sound effects of a feedback ref, no voice: "feedback.sets.<name>" plays the set's
 * sfx, any other ref ("sfx.<key>") plays as usual.
 */
export function playFeedbackSfxOnly(ref: string): void {
  if (ref.startsWith(SET_PREFIX)) playSetSfx(ref.slice(SET_PREFIX.length));
  else playFeedbackRef(ref);
}

/** All sfx of a set by name, together. */
function playSetSfx(setName: string): void {
  (findSet(setName)?.sfx ?? []).forEach((key) => playFeedbackRef(`sfx.${key}`));
}

/**
 * A set's sfx, then `voice` instead of one of the set's own praises ("Tìm đồ vật": "Nón lá
 * có hình tam giác."). Returns the length of the spoken part in ms, like `playFeedback`.
 */
export function playFeedbackWithVoice(setRef: string, voice: SpokenClip): number {
  return playSfxThenVoice(findSet(setRef.slice(SET_PREFIX.length))?.sfx ?? [], voice);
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

/** All sfx of a set together, then the given voices one after another. */
function celebrate(setName: string, voiceRefs: readonly string[], context?: RefContext): void {
  const { rules } = getFeedback();
  const clips = resolveAudioRefs(voiceRefs, context);
  audioPlayer.preload(clips.map((c) => c.file));
  playSetSfx(setName);
  audioPlayer.runLater(rules.voiceDelayMs, () => {
    audioPlayer.playVoice(clips, rules.voiceDelayMs).catch((e: unknown) => diag(`${setName} voice failed`, e));
  });
}

/** Screen 09: fanfare + confetti, then "Hoàn thành rồi!" and the star count ("1"–"3") read aloud. */
export function playLessonDone(stars: string): void {
  const starVoice = getFeedback().sets.lessonDone?.starVoices?.[stars];
  celebrate('lessonDone', ['lesson.hoan-thanh', ...(starVoice ? [starVoice] : [])]);
}

/** Screen 13: "Bé nhận được sticker mới!", its name, and for a milestone what it is for. */
export function playStickerUnlock(sticker: StickerDef): void {
  const voices = (getFeedback().sets.stickerUnlock?.sequence ?? []).filter((ref) => !ref.startsWith('sfx.'));
  const { celebrateVoice } = sticker.unlock;
  celebrate('stickerUnlock', [...voices, ...(celebrateVoice ? [celebrateVoice] : [])], { sticker });
}

/** "Nghỉ thôi": a soft page turn, then "Hết giờ học hôm nay rồi. Mình nghỉ ngơi thôi!" */
export function playBedtime(): void {
  celebrate('bedtime', ['prompts.time-up']);
}

/**
 * Tap sound for buttons: the app-owned soft keyboard "thock" (replaces the package's
 * harsher `sfx.tap` click, which stays in content untouched).
 */
export function playTapSfx(): void {
  playSfx(APP_SOUNDS.tap);
}

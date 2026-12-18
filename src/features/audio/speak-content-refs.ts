/**
 * Speak a sequence of content refs on the voice channel (latest-wins), e.g.
 * `speakRefs(['prompts.letter-is', 'item.audio'], { item })`.
 */
import { resolveAudioRefs, type RefContext, type ResolvedClip } from '@/content/content-ref-resolver';
import { diag } from '@/features/diagnostics/diag-log';

import { audioPlayer, type VoiceResult } from './audio-player-service';

/** Small pause between clips of one sequence so words don't run together. */
export const SEQUENCE_GAP_MS = 200;

export function speakRefs(refs: readonly string[], context: RefContext = {}): Promise<VoiceResult> {
  return speakClips(resolveAudioRefs(refs, context));
}

/** Speak clips already at hand, e.g. a shape example's sentence (no ref points at it). */
export function speakClips(clips: readonly ResolvedClip[]): Promise<VoiceResult> {
  return audioPlayer.playVoice(clips, SEQUENCE_GAP_MS).catch((e: unknown) => {
    diag('speakRefs failed', e);
    return 'failed' as const;
  });
}

/** Preload refs' audio (web decodes ahead so the first play starts instantly). */
export function preloadRefs(refs: readonly string[], context: RefContext = {}): void {
  audioPlayer.preload(resolveAudioRefs(refs, context).map((c) => c.file));
}

/**
 * Resolve content references (strings used in games.json / feedback.json) to audio clips.
 * Scope grows per phase — P1 supports only what screens 01–07 use:
 *   prompts.<key>        → games.json prompts (welcome, letter-is, count-together…)
 *   sfx.<key>            → feedback.json sfx (tap…)
 *   item.audio           → current item's own audio (letter sound / number word)
 *   item.example.audio   → current letter's example word audio
 * Unknown refs resolve to `undefined` and are logged to diagnostics (never throw).
 */
import { diag } from '@/features/diagnostics/diag-log';

import { getFeedback, getPrompt } from './content-loader';
import type { AudioClip, LearningItem } from './content-types';

export interface RefContext {
  item?: LearningItem;
}

export type ResolvedClip = Pick<AudioClip, 'file' | 'duration'>;

function resolveItemRef(path: string, item: LearningItem | undefined): ResolvedClip | undefined {
  if (!item) return undefined;
  if (path === 'audio') return item.audio;
  if (path === 'example.audio' && item.type === 'letter') return item.example.audio;
  return undefined;
}

export function resolveAudioRef(ref: string, context: RefContext = {}): ResolvedClip | undefined {
  const dot = ref.indexOf('.');
  const scope = dot > 0 ? ref.slice(0, dot) : '';
  const key = dot > 0 ? ref.slice(dot + 1) : '';
  let clip: ResolvedClip | undefined;
  if (scope === 'prompts') clip = getPrompt(key);
  else if (scope === 'sfx') clip = getFeedback().sfx[key];
  else if (scope === 'item') clip = resolveItemRef(key, context.item);
  if (!clip) diag('unresolved audio ref', ref);
  return clip;
}

/** Resolve a sequence (e.g. `['prompts.letter-is', 'item.audio']`), dropping unresolved refs. */
export function resolveAudioRefs(refs: readonly string[], context: RefContext = {}): ResolvedClip[] {
  return refs.map((r) => resolveAudioRef(r, context)).filter((c): c is ResolvedClip => c !== undefined);
}

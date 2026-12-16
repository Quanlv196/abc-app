/**
 * Resolve content references (strings used in games.json / feedback.json) to audio clips.
 * Scope grows per phase — supported so far (screens 01–09, 13):
 *   prompts.<key>        → games.json prompts (welcome, letter-is, count-together…)
 *   sfx.<key>            → feedback.json sfx (tap…)
 *   item.audio           → current item's own audio (letter sound / number word / shape name)
 *   item.example.audio   → current letter's example word audio
 *   item.nameAudio, item.description.audio → current shape's name / description
 *   sticker.nameAudio    → current sticker's name
 *   lesson.* / sticker.* / milestone.* → feedback.json voice by id ("lesson.ba-sao"), as
 *                          written in `celebrateVoice` and the `stickerUnlock` sequence
 * Unknown refs resolve to `undefined` and are logged to diagnostics (never throw).
 */
import { diag } from '@/features/diagnostics/diag-log';

import { getFeedback, getPrompt } from './content-loader';
import type { AudioClip, LearningItem } from './content-types';
import type { StickerDef } from './rewards-content-types';

export interface RefContext {
  item?: LearningItem;
  sticker?: StickerDef;
}

/** First part of the voice ids that content uses as refs. */
const VOICE_SCOPES = ['sticker', 'milestone', 'lesson'];

export type ResolvedClip = Pick<AudioClip, 'file'>;

/**
 * Voice by id. The star voices ("lesson.ba-sao"…) are referenced by the package but have
 * no clip entry; their file follows the package convention `<group>.<name>` →
 * `assets/audio/feedback/<name>.mp3` (generate-asset-registry.mjs registers them the same way).
 */
function resolveFeedbackVoice(id: string): ResolvedClip | undefined {
  const sets = Object.values(getFeedback().sets);
  const voice = sets.flatMap((s) => s.voices ?? []).find((v) => v.id === id);
  if (voice) return voice;
  const isStarVoice = sets.some((s) => Object.values(s.starVoices ?? {}).includes(id));
  return isStarVoice ? { file: `assets/audio/feedback/${id.slice(id.indexOf('.') + 1)}.mp3` } : undefined;
}

function resolveItemRef(path: string, item: LearningItem | undefined): ResolvedClip | undefined {
  if (!item) return undefined;
  // `item.audio` works for shapes too, so shared screens need no branch.
  if (item.type === 'shape') {
    if (path === 'audio' || path === 'nameAudio') return item.nameAudio;
    return path === 'description.audio' ? item.description.audio : undefined;
  }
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
  else if (ref === 'sticker.nameAudio') clip = context.sticker?.nameAudio;
  else if (VOICE_SCOPES.includes(scope)) clip = resolveFeedbackVoice(ref);
  if (!clip) diag('unresolved audio ref', ref);
  return clip;
}

/** Resolve a sequence (e.g. `['prompts.letter-is', 'item.audio']`), dropping unresolved refs. */
export function resolveAudioRefs(refs: readonly string[], context: RefContext = {}): ResolvedClip[] {
  return refs.map((r) => resolveAudioRef(r, context)).filter((c): c is ResolvedClip => c !== undefined);
}

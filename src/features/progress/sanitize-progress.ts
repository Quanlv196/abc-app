/**
 * Drop references to ids that no longer exist in the bundled content (after a content
 * update removes/renames something). Pure over `KnownContentIds`; nothing else changes.
 */
import lettersJson from '../../../content/letters.json';
import numbersJson from '../../../content/numbers.json';
import rewardsJson from '../../../content/rewards.json';
import shapesJson from '../../../content/shapes.json';

import type { KnownContentIds, ProfileProgress, ProgressRoot } from './progress-types';

let known: KnownContentIds | undefined;

/**
 * Ids from the current content package (memoised). Read from the RAW JSON, not the
 * validated loader: an item dropped by the production validator must not cause its
 * stored progress to be deleted permanently.
 */
export function getKnownContentIds(): KnownContentIds {
  if (!known) {
    const items = new Set([...lettersJson, ...numbersJson, ...shapesJson.shapes].map((i) => i.id));
    known = { lessons: items, items, stickers: new Set(rewardsJson.stickers.map((s) => s.id)) };
  }
  return known;
}

function pick<T>(rec: Record<string, T>, keep: (key: string) => boolean): Record<string, T> {
  return Object.fromEntries(Object.entries(rec).filter(([k]) => keep(k)));
}

export function sanitizeProfile(p: ProfileProgress, ids: KnownContentIds): ProfileProgress {
  const stickers = p.stickers.filter((s) => ids.stickers.has(s.id));
  const owned = new Set(stickers.map((s) => s.id));
  return {
    ...p,
    lessons: pick(p.lessons, (k) => ids.lessons.has(k)),
    stickers,
    // Only stickers the child owns can be celebrated, each once.
    pendingCelebrations: [...new Set(p.pendingCelebrations)].filter((id) => owned.has(id)),
    items: pick(p.items, (k) => ids.items.has(k)),
    confusions: pick(p.confusions, (k) => {
      const [target, picked] = k.split('|');
      return Boolean(target && picked && ids.items.has(target) && ids.items.has(picked));
    }),
  };
}

export function sanitizeProgress(root: ProgressRoot, ids: KnownContentIds = getKnownContentIds()): ProgressRoot {
  return { ...root, profiles: root.profiles.map((p) => sanitizeProfile(p, ids)) };
}

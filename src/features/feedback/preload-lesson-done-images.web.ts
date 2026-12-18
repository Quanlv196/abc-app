/**
 * Web: warms screen 09's pictures (confetti, badge, mascot, star rows) while the last glyph
 * is traced, so they all appear together instead of popping in one by one on iPad Safari.
 * Best effort: a failure is only logged, screen 09 then loads them itself.
 * Native has them in the app bundle already (see the `.ts` no-op).
 */
import { Asset } from 'expo-asset';
import { Image } from 'expo-image';

import { getAsset } from '@/content/asset-registry.generated';
import { getFeedback } from '@/content/content-loader';
import { diag } from '@/features/diagnostics/diag-log';

/** One bad asset is skipped, it never costs the others their preload. */
function uriOf(path: string | undefined): string[] {
  const assetModule = path ? getAsset(path) : undefined;
  if (assetModule === undefined) return [];
  try {
    return [Asset.fromModule(assetModule).uri];
  } catch (e) {
    diag('lesson-done prefetch skipped', path, e);
    return [];
  }
}

function lessonDoneImageUris(): string[] {
  const set = getFeedback().sets.lessonDone;
  return [
    set?.confetti?.png,
    set?.badges?.[0]?.png,
    set?.image?.png,
    ...Object.values(set?.starImages ?? {}).map((image) => image.png),
  ].flatMap(uriOf);
}

export function preloadLessonDoneImages(): void {
  const uris = lessonDoneImageUris();
  if (!uris.length) return;
  // The web prefetch resolves `false` on failure instead of rejecting.
  Image.prefetch(uris)
    .then((ok) => {
      if (!ok) diag('lesson-done prefetch failed');
    })
    .catch((e: unknown) => diag('lesson-done prefetch failed', e));
}

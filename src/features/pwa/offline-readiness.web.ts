/**
 * Can the app run without network, and the repair for when it cannot. Progress is NOT in
 * these caches (it is in localStorage), so reloading them never touches it.
 */
import { Asset } from 'expo-asset';

import { getPrompt } from '@/content/content-loader';
import { getAudioModule } from '@/features/audio/app-sound-assets';
import { diag } from '@/features/diagnostics/diag-log';
import { savePendingProgress } from '@/features/progress/progress-recovery-actions';

/** The biggest file and one voice: downloaded late, so they tell a half-filled cache. */
function sampleUrls(): string[] {
  const voice = getAudioModule(getPrompt('time-up')?.file ?? '');
  return ['/canvaskit.wasm', ...(voice === undefined ? [] : [Asset.fromModule(voice).uri])];
}

/** `null` = cannot be checked on this platform (native). */
export async function checkOfflineReady(): Promise<boolean | null> {
  try {
    if (!('serviceWorker' in navigator) || typeof caches === 'undefined') return false;
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration?.active) return false;
    // Workbox keys unhashed files as `/canvaskit.wasm?__WB_REVISION__=…`.
    const hits = await Promise.all(sampleUrls().map((url) => caches.match(url, { ignoreSearch: true })));
    return hits.every((hit) => hit !== undefined);
  } catch (e) {
    diag('offline check failed', e);
    return false;
  }
}

/** Slower than this is not a connection to download ~22 MB over. */
const PROBE_TIMEOUT_MS = 8_000;

/**
 * Install the offline files again: forget the service worker and reload, the page then
 * registers it anew. The cached files are KEPT: workbox reuses them and downloads only what
 * is missing, so losing the network half-way costs as little as possible. Refused when the
 * server does not answer (`navigator.onLine` is true on a Wi-Fi without internet) and while
 * progress exists only in memory.
 */
export async function reloadOfflineData(): Promise<'reloading' | 'no-network' | 'unsaved'> {
  if (!(await savePendingProgress())) return 'unsaved';
  try {
    const response = await fetch('/sw.js', { cache: 'no-store', signal: AbortSignal.timeout(PROBE_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`sw.js ${response.status}`);
  } catch (e) {
    diag('offline reload refused', e);
    return 'no-network';
  }
  try {
    const registrations = (await navigator.serviceWorker?.getRegistrations()) ?? [];
    await Promise.all(registrations.map((r) => r.unregister()));
  } catch (e) {
    diag('offline reload: unregister failed', e); // the reload is still worth it
  }
  diag('service worker dropped, reloading');
  window.location.assign('/');
  return 'reloading';
}

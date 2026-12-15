/**
 * One-time web boot, called from the root layout (no inline scripts — CSP is strict).
 * - diagnostics capture
 * - block iOS pinch-zoom (`gesturestart`) and multi-touch zoom fallbacks
 * - audio session = playback (plays with silent switch where Safari supports it)
 * - user-gesture unlock hook: handlers run on EVERY tap so audio can re-unlock after
 *   backgrounding (iOS suspends AudioContext / media elements)
 * - service worker registration
 * - ask the browser to keep the stored progress when the device is full
 */
import { diag, installDiagCapture } from '@/features/diagnostics/diag-log';
import { BUILD_ID } from '@/lib/build-id';

import { requestPersistentStorage } from './storage-persist-status';
import { registerServiceWorker } from './sw-update-manager';

type UnlockHandler = () => void;

const unlockHandlers = new Set<UnlockHandler>();
let booted = false;

function runUnlockHandlers(): void {
  unlockHandlers.forEach((handler) => {
    try {
      handler();
    } catch (error) {
      diag('unlock handler failed', error);
    }
  });
}

/** Register a callback that runs inside each user gesture (touchend/pointerup/keydown). */
export function addUserGestureUnlock(handler: UnlockHandler): () => void {
  unlockHandlers.add(handler);
  return () => unlockHandlers.delete(handler);
}

export function bootWeb(): void {
  if (booted || typeof window === 'undefined') return;
  booted = true;

  installDiagCapture();

  const preventZoom = (e: Event) => e.preventDefault();
  document.addEventListener('gesturestart', preventZoom, { passive: false });
  document.addEventListener('gesturechange', preventZoom, { passive: false });

  // `navigator.audioSession` is Safari 16.4+; absent elsewhere.
  const nav = navigator as Navigator & { audioSession?: { type: string } };
  if (nav.audioSession) {
    try {
      nav.audioSession.type = 'playback';
      diag('audioSession.type = playback');
    } catch (error) {
      diag('audioSession set failed', error);
    }
  }

  for (const type of ['touchend', 'pointerup', 'keydown'] as const) {
    document.addEventListener(type, runUnlockHandlers, { capture: true, passive: true });
  }

  document.addEventListener('visibilitychange', () => diag('visibility', document.visibilityState));
  window.addEventListener('pageshow', (e) => diag('pageshow', e.persisted ? '(bfcache)' : ''));
  diag('boot', BUILD_ID, navigator.userAgent);

  registerServiceWorker();
  void requestPersistentStorage().then((granted) => diag('storage persisted', String(granted)));
}

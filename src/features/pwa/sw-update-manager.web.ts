/**
 * Service worker registration + "update only at a safe point".
 *
 * The generated SW (workbox generateSW) does NOT skipWaiting/clientsClaim, so a new
 * deploy sits in `waiting` until we explicitly call `applyUpdateIfSafe()` — from the
 * home screen mount, cold start or parent area. NEVER call it mid-lesson.
 */
import { Workbox } from 'workbox-window';

import { diag } from '@/features/diagnostics/diag-log';

let wb: Workbox | undefined;
let waiting = false;

export function registerServiceWorker(): void {
  if (wb || __DEV__ || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

  wb = new Workbox('/sw.js');
  wb.addEventListener('installed', (e) => diag('sw installed', e.isUpdate ? '(update)' : '(first)'));
  wb.addEventListener('waiting', () => {
    waiting = true;
    diag('sw waiting');
  });
  wb.addEventListener('controlling', (e) => {
    diag('sw controlling', e.isUpdate ? '(update → reload)' : '(first)');
    if (e.isUpdate) location.reload();
  });
  wb.register().then(
    (reg) => diag('sw registered', reg?.scope ?? ''),
    (error: unknown) => diag('sw register failed', error),
  );
}

/** True when a new version is downloaded and waiting to be activated. */
export function hasWaitingUpdate(): boolean {
  return waiting;
}

/** Activate a waiting SW (page reloads via `controlling`). Call only at safe points. */
export function applyUpdateIfSafe(): void {
  if (!wb) return;
  if (waiting) {
    diag('sw apply update');
    wb.messageSkipWaiting();
    return;
  }
  // No update known yet: ask the browser to check now; it will surface as `waiting`.
  wb.update().catch((error: unknown) => diag('sw update check failed', error));
}

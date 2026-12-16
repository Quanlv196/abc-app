/**
 * Service worker registration + "update only at a safe point".
 *
 * The generated SW (workbox generateSW) does NOT skipWaiting/clientsClaim, so a new
 * deploy sits in `waiting` until we explicitly call `applyUpdateIfSafe()` — from the
 * welcome screen or the parent gate. NEVER call it mid-lesson.
 */
import { Workbox } from 'workbox-window';

import { diag } from '@/features/diagnostics/diag-log';
import { savePendingProgress } from '@/features/progress/progress-recovery-actions';

let wb: Workbox | undefined;
let waiting = false;
let registered: Promise<ServiceWorkerRegistration | undefined> | undefined;

const SCREEN_CHECK_MS = 250;
const SAVE_RETRY_MS = 5_000;

/** The child is tracing or playing: a reload would throw the unfinished work away. */
const isWorking = () => /^\/(trace|games)\/.+/.test(location.pathname);

/**
 * The new version has taken over. This can be ~30 s after we asked for it (Chrome lets a busy
 * old worker finish first), so the child may be in a lesson or game by now: wait until that
 * screen is left, and until no progress exists only in memory. Do not wait for the celebration
 * too: each screen is its own JS file, and the old version's files are gone from the cache and
 * the server. The screen is looked at last because saving may have taken a while.
 */
async function reloadWhenSafe(): Promise<void> {
  for (;;) {
    const saved = await savePendingProgress();
    if (saved && !isWorking()) break;
    await new Promise((resolve) => setTimeout(resolve, saved ? SCREEN_CHECK_MS : SAVE_RETRY_MS));
  }
  location.reload();
}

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
    if (e.isUpdate) void reloadWhenSafe();
  });
  registered = wb.register().then(
    (reg) => {
      diag('sw registered', reg?.scope ?? '');
      return reg;
    },
    (error: unknown) => {
      diag('sw register failed', error);
      return undefined;
    },
  );
}

/** True when a new version is downloaded and waiting to be activated. */
export function hasWaitingUpdate(): boolean {
  return waiting;
}

/** Activate a waiting SW (page reloads via `controlling`). Call only at safe points. */
export function applyUpdateIfSafe(): void {
  void registered?.then((registration) => {
    if (!wb) return;
    // On a cold start the `waiting` event comes later than the first call from screen 01, so
    // look at the registration too: else the child has to tap "Bắt đầu" twice.
    if (waiting || registration?.waiting) {
      diag('sw apply update');
      wb.messageSkipWaiting();
      return;
    }
    // No update known yet: ask the browser to check now; it will surface as `waiting`.
    wb.update().catch((error: unknown) => diag('sw update check failed', error));
  });
}

/**
 * Service worker registration + "update only at a safe point".
 *
 * The generated SW does NOT skipWaiting, so a new deploy sits in `registration.waiting` until we
 * tell it to take over: on the welcome screen, in the parent area, or when the app comes back
 * from the background on a screen where nothing is lost. NEVER mid-lesson: taking over deletes
 * the old version's files, and each screen is its own JS file.
 *
 * State is always read from the browser's registration, never copied: iOS freezes the page for
 * days, and events that fire around that moment are easily missed.
 */
import { diag } from '@/features/diagnostics/diag-log';
import { useHydrationStatus } from '@/features/progress/progress-hydration-status';
import { savePendingProgress } from '@/features/progress/progress-recovery-actions';
import { isActivityPath } from '@/features/session-timer/daily-usage-tracker';

import type { UpdateCheck } from './sw-update-manager';

const SCREEN_CHECK_MS = 250;
const SAVE_RETRY_MS = 5_000;
const NETWORK_RETRY_MS = 5_000;
const CHECK_TIMEOUT_MS = 15_000;
const DOWNLOAD_TIMEOUT_MS = 120_000;

let started = false;
let registration: ServiceWorkerRegistration | undefined;
/** This page belongs to an installed version: the next one to take over is an update. */
let installed = false;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The child is tracing or playing: a reload would throw the unfinished work away. */
const isWorking = () => /^\/(trace|games)\/.+/.test(location.pathname);

/**
 * The new version has taken over. This can be ~30 s after we asked for it (Chrome lets a busy
 * old worker finish first), so the child may be in a lesson or game by now: wait until that
 * screen is left, and until no progress exists only in memory. Do not wait for the celebration
 * too, its JS file may be gone already. The screen is looked at last because saving may have
 * taken a while.
 */
async function reloadWhenSafe(): Promise<void> {
  for (;;) {
    const saved = await savePendingProgress();
    if (saved && !isWorking()) break;
    await wait(saved ? SCREEN_CHECK_MS : SAVE_RETRY_MS);
  }
  // The report would only send the parent back to the gate: show screen 01 and its build id.
  if (location.pathname.startsWith('/parent/report')) location.assign('/');
  else location.reload();
}

function onDownloading(): void {
  const worker = registration?.installing;
  worker?.addEventListener('statechange', () => {
    diag('sw', worker.state, installed ? '(update)' : '(first)');
    if (worker.state === 'installed' && location.pathname === '/') void applyUnattended();
  });
}

/**
 * Ask the server for a new version; its download goes on after this resolves. Registering again
 * costs nothing, and starts over a first install that was cut off.
 */
async function lookForUpdate(): Promise<ServiceWorkerRegistration> {
  const found = await navigator.serviceWorker.register('/sw.js');
  if (found !== registration) {
    registration = found;
    installed ||= found.active !== null;
    found.addEventListener('updatefound', onDownloading);
    onDownloading(); // may have started before we listened
  }
  if (found.active) await found.update();
  return found;
}

const logFailure = (error: unknown) => diag('sw update check failed', error);

/** Nobody asked for this update, so every reason to wait counts. */
async function applyUnattended(): Promise<void> {
  const saved = await savePendingProgress();
  const recovering = useHydrationStatus.getState().phase !== 'ready';
  if (saved && !recovering && !location.pathname.startsWith('/parent/')) applyUpdateIfSafe();
  else await lookForUpdate().catch(logFailure);
}

/**
 * An installed app is rarely closed: iOS brings the same page back for days, and without a page
 * load the browser never looks for a new version. So look on every return.
 */
async function onReturnFromBackground(): Promise<void> {
  if (document.visibilityState !== 'visible') return;
  if (registration?.waiting) return applyUnattended();
  await lookForUpdate().catch(async () => {
    await wait(NETWORK_RETRY_MS); // the network often needs a moment after waking up
    await lookForUpdate().catch(logFailure);
  });
}

export function registerServiceWorker(): void {
  if (started || __DEV__ || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  started = true;
  installed = navigator.serviceWorker.controller !== null;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    diag('sw controlling', installed ? '(update → reload)' : '(first)');
    if (installed) void reloadWhenSafe();
    installed = true;
  });
  document.addEventListener('visibilitychange', () => void onReturnFromBackground());
  lookForUpdate().then((found) => diag('sw registered', found.scope), logFailure);
}

/** True when a new version is downloaded and waiting to be activated. */
export function hasWaitingUpdate(): boolean {
  return Boolean(registration?.waiting);
}

/**
 * Let a downloaded version take over (the page reloads by itself), or look for one. Call only
 * at safe points; a lesson opened in the meantime is still left alone.
 */
export function applyUpdateIfSafe(): void {
  if (!started) return;
  const apply = () => {
    if (!registration?.waiting || isActivityPath(location.pathname)) return false;
    diag('sw apply update');
    registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    return true;
  };
  // Right after a cold start the registration is not known yet: look again once it is.
  if (!apply()) lookForUpdate().then(apply).catch(logFailure);
}

/** Resolves when the worker is downloaded, or given up on. */
function downloaded(worker: ServiceWorker): Promise<void> {
  return new Promise((resolve) => {
    const look = () => {
      if (worker.state !== 'installing') resolve();
    };
    worker.addEventListener('statechange', look);
    look();
  });
}

async function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

/** Ask the server now. `onDownload`: there is a new version and its files are on their way. */
export async function checkForUpdate(onDownload: () => void): Promise<UpdateCheck> {
  if (!started) return 'failed';
  try {
    const found = await withTimeout(lookForUpdate(), CHECK_TIMEOUT_MS);
    const worker = found.installing;
    // Without an active worker this is the first install: the page itself is already the newest.
    if (worker && found.active) {
      onDownload();
      await withTimeout(downloaded(worker), DOWNLOAD_TIMEOUT_MS);
      if (worker.state === 'redundant') return 'failed';
    }
    return found.waiting ? 'ready' : 'latest';
  } catch (error) {
    logFailure(error);
    return 'failed';
  }
}

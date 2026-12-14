/**
 * Native no-op counterpart of `sw-update-manager.web.ts` (Expo Go has no service worker;
 * updates there come from the dev server).
 */
export function registerServiceWorker(): void {}

export function hasWaitingUpdate(): boolean {
  return false;
}

export function applyUpdateIfSafe(): void {}

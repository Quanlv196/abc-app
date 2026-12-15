/**
 * Native counterpart of `offline-readiness.web.ts`: everything is inside the app already,
 * there is nothing to check or to download again.
 */
export function checkOfflineReady(): Promise<boolean | null> {
  return Promise.resolve(null);
}

export function reloadOfflineData(): Promise<'reloading' | 'no-network' | 'unsaved'> {
  return Promise.resolve('no-network');
}

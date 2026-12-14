/**
 * Native no-op counterpart of `web-boot.web.ts`. Native audio needs no gesture unlock.
 */
export function addUserGestureUnlock(_handler: () => void): () => void {
  return () => {};
}

export function bootWeb(): void {}

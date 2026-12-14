/**
 * `false` in static HTML / during hydration, `true` once running on the client.
 * Lets components skip browser-only UI without setState-in-effect or hydration mismatch.
 */
import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

export function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

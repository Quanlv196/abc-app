/**
 * Today's local date key, kept fresh while the app stays open (an iPad app can live for
 * days): checked every 30 s and whenever the app comes back to the foreground.
 */
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { localDateKey } from '@/features/progress/local-date-key';

const CHECK_EVERY_MS = 30_000;

function subscribe(onChange: () => void): () => void {
  const timer = setInterval(onChange, CHECK_EVERY_MS);
  const subscription = AppState.addEventListener('change', onChange);
  return () => {
    clearInterval(timer);
    subscription.remove();
  };
}

const today = () => localDateKey();

export function useDateKey(): string {
  return useSyncExternalStore(subscribe, today, today);
}

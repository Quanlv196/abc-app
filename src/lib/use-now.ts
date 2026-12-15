/**
 * Current time that re-renders every `everyMs` and when the app comes back (timers stand
 * still while the iPad is locked). `refresh` reads the clock at once, for a
 * press whose result depends on the time.
 */
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

export function useNow(everyMs: number): { now: number; refresh: () => void } {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const read = () => setNow(Date.now());
    const timer = setInterval(read, everyMs);
    const subscription = AppState.addEventListener('change', read);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [everyMs]);
  return { now, refresh: () => setNow(Date.now()) };
}

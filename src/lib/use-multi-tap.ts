/**
 * Press handler for a hidden control: `onReached` runs after `taps` quick taps in a row.
 */
import { useRef } from 'react';

const MAX_GAP_MS = 1000;

export function useMultiTap(taps: number, onReached: () => void): () => void {
  const run = useRef({ count: 0, lastAt: 0 });
  return () => {
    const now = Date.now();
    const { count, lastAt } = run.current;
    const next = now - lastAt <= MAX_GAP_MS ? count + 1 : 1;
    run.current = { count: next >= taps ? 0 : next, lastAt: now };
    if (next >= taps) onReached();
  };
}

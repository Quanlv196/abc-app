/**
 * Diagnostics ring buffer (200 lines), persisted to localStorage key `abc-diag` on web.
 *
 * Captures: window errors, unhandled rejections, console.error/warn, CSP violations,
 * plus anything app code passes to `diag()` (SW lifecycle, audio rejections...).
 * Never shown to the child by default — the overlay only renders with `?debug=1`, or after
 * the hidden switch of the parent area (the installed app has no address bar).
 */
import { Platform } from 'react-native';

const STORAGE_KEY = 'abc-diag';
const MAX_LINES = 200;

type Listener = (lines: readonly string[]) => void;

let lines: string[] = loadPersisted();
const listeners = new Set<Listener>();
let captureInstalled = false;

function hasLocalStorage(): boolean {
  try {
    return Platform.OS === 'web' && typeof localStorage !== 'undefined';
  } catch {
    return false; // Safari private mode / sandboxed iframe can throw on access
  }
}

function loadPersisted(): string[] {
  if (!hasLocalStorage()) return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((l): l is string => typeof l === 'string').slice(-MAX_LINES) : [];
  } catch {
    return [];
  }
}

function persist(): void {
  if (!hasLocalStorage()) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // quota exceeded — diagnostics must never break the app
  }
}

function stringify(value: unknown): string {
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

/** Append one diagnostics line (timestamped). Safe to call anywhere, any platform. */
export function diag(...parts: unknown[]): void {
  const time = new Date().toISOString().slice(11, 23);
  lines = [...lines, `${time} ${parts.map(stringify).join(' ')}`].slice(-MAX_LINES);
  persist();
  listeners.forEach((l) => l(lines));
}

export function getDiagLines(): readonly string[] {
  return lines;
}

export function clearDiag(): void {
  lines = [];
  persist();
  listeners.forEach((l) => l(lines));
}

export function subscribeDiag(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** True when the page URL carries `?debug=1` (web only). */
export function isDebugEnabled(): boolean {
  if (Platform.OS !== 'web' || typeof location === 'undefined') return false;
  return new URLSearchParams(location.search).get('debug') === '1';
}

let overlaySwitchedOn = false; // in memory: gone with the next app start

export function isDiagOverlayOn(): boolean {
  return overlaySwitchedOn || isDebugEnabled();
}

export function toggleDiagOverlay(): void {
  overlaySwitchedOn = !overlaySwitchedOn;
  diag('overlay', overlaySwitchedOn ? 'on' : 'off'); // also tells the overlay to look again
}

/** Hook global error sources into the log. Idempotent; web only. */
export function installDiagCapture(): void {
  if (captureInstalled || Platform.OS !== 'web' || typeof window === 'undefined') return;
  captureInstalled = true;

  window.addEventListener('error', (e) => diag('onerror', e.message, `${e.filename}:${e.lineno}`));
  window.addEventListener('unhandledrejection', (e) => diag('unhandledrejection', e.reason));
  document.addEventListener('securitypolicyviolation', (e) =>
    diag('CSP violation', e.violatedDirective, e.blockedURI || '(inline)', e.sourceFile ?? ''),
  );

  for (const level of ['error', 'warn'] as const) {
    const original = console[level].bind(console);
    console[level] = (...args: unknown[]) => {
      diag(`console.${level}`, ...args);
      original(...args);
    };
  }
}

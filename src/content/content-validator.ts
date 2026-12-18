/**
 * Lightweight hand-written runtime validator for content JSON.
 * - strict (dev / tests): throws on the first invalid item, so broken data is noticed.
 * - non-strict (production): drops the invalid item and logs to diagnostics, so one bad
 *   entry never crashes the child's app.
 * Also enforces unique ids. Checks only the fields screens rely on (not trace geometry).
 */
import { diag } from '@/features/diagnostics/diag-log';

import type { AudioClip, LetterItem, NumberItem } from './content-types';

type Obj = Record<string, unknown>;

export const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
export const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
export const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
export const isStrArray = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr);

export function audioErrors(v: unknown, at: string): string[] {
  if (!isObj(v)) return [`${at} missing`];
  const clip = v as Partial<AudioClip>;
  const errors: string[] = [];
  if (!isStr(clip.file) || !clip.file.startsWith('assets/')) errors.push(`${at}.file`);
  if (!isNum(clip.duration)) errors.push(`${at}.duration`);
  return errors;
}

export function imageErrors(v: unknown, at: string): string[] {
  return isObj(v) && isStr(v.png) && v.png.startsWith('assets/') ? [] : [`${at}.png`];
}

export function letterErrors(v: unknown): string[] {
  if (!isObj(v)) return ['not an object'];
  const errors: string[] = [];
  if (!isStr(v.id) || !v.id.startsWith('letter-')) errors.push('id');
  if (v.type !== 'letter') errors.push('type');
  if (!isNum(v.order)) errors.push('order');
  if (!isStr(v.char) || !isStr(v.upper)) errors.push('char/upper');
  errors.push(...audioErrors(v.audio, 'audio'));
  if (!isStrArray(v.confusableWith)) errors.push('confusableWith');
  const ex = v.example;
  if (!isObj(ex)) return [...errors, 'example missing'];
  if (!isStr(ex.word)) errors.push('example.word');
  const chars = isStr(ex.word) ? Array.from(ex.word.normalize('NFC')).length : 0;
  const okHighlight = Array.isArray(ex.highlight) && ex.highlight.every((i) => Number.isInteger(i) && i >= 0 && i < chars);
  if (!okHighlight) errors.push('example.highlight');
  errors.push(...imageErrors(ex.image, 'example.image'), ...audioErrors(ex.audio, 'example.audio'));
  return [...errors, ...traceGuidesErrors(v.trace)];
}

const GUIDE_SET_KEYS: readonly unknown[] = ['guides', 'guidesLower'];

/** The board draws the lines (and scores with the tolerance) named by `trace.<case>.guides`. */
function traceGuidesErrors(trace: unknown): string[] {
  if (!isObj(trace)) return [];
  return ['lower', 'upper'].filter((c) => {
    const glyph = trace[c];
    return isObj(glyph) && glyph.guides !== undefined && !GUIDE_SET_KEYS.includes(glyph.guides);
  }).map((c) => `trace.${c}.guides`);
}

export function numberErrors(v: unknown): string[] {
  if (!isObj(v)) return ['not an object'];
  const errors: string[] = [];
  if (!isStr(v.id) || !v.id.startsWith('number-')) errors.push('id');
  if (v.type !== 'number') errors.push('type');
  if (!isNum(v.order) || !isNum(v.value)) errors.push('order/value');
  if (!isStr(v.digit) || !isStr(v.word)) errors.push('digit/word');
  errors.push(...audioErrors(v.audio, 'audio'));
  if (!isStrArray(v.confusableWith)) errors.push('confusableWith');
  // countObject is legitimately null for number-0.
  if (v.countObject !== null) {
    const co = v.countObject;
    if (!isObj(co) || !isStr(co.label)) errors.push('countObject');
    else errors.push(...imageErrors(co.image, 'countObject.image'));
  }
  return errors;
}

/**
 * Validate an array of items. Returns only valid items, sorted by `order` (items without one
 * keep their place in the content).
 * @param strict throw instead of dropping (defaults to `__DEV__`).
 */
export function validateItems<T extends { id: string; order?: number }>(
  raw: unknown,
  label: string,
  errorsOf: (v: unknown) => string[],
  strict: boolean = __DEV__,
): T[] {
  if (!Array.isArray(raw)) {
    const message = `content ${label}: expected an array`;
    if (strict) throw new Error(message);
    diag(message);
    return [];
  }
  const seen = new Set<string>();
  const valid: T[] = [];
  raw.forEach((item: unknown, index) => {
    const errors = errorsOf(item);
    const id = isObj(item) && isStr(item.id) ? item.id : `#${index}`;
    if (errors.length === 0 && seen.has(id)) errors.push('duplicate id');
    if (errors.length > 0) {
      const message = `content ${label} ${id} invalid: ${errors.join(', ')}`;
      if (strict) throw new Error(message);
      diag(message);
      return;
    }
    seen.add(id);
    valid.push(item as T);
  });
  return valid.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export const validateLetters = (raw: unknown, strict?: boolean) =>
  validateItems<LetterItem>(raw, 'letters', letterErrors, strict);
export const validateNumbers = (raw: unknown, strict?: boolean) =>
  validateItems<NumberItem>(raw, 'numbers', numberErrors, strict);

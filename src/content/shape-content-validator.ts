/**
 * Validators for `content/shapes.json` (same rules as content-validator.ts: throw in dev,
 * drop the bad entry in production).
 */
import { audioErrors, imageErrors, isNum, isObj, isStr, isStrArray, validateItems } from './content-validator';
import type { Puzzle, ShapeItem } from './shape-content-types';

const isLevel = (v: unknown) => v === 1 || v === 2 || v === 3;
const isPositive = (v: unknown) => isNum(v) && v > 0;

function exampleErrors(v: unknown, at: string): string[] {
  if (!isObj(v)) return [`${at} missing`];
  const errors = isStr(v.id) && isStr(v.word) ? [] : [`${at}.id/word`];
  return [...errors, ...imageErrors(v.image, `${at}.image`), ...audioErrors(v.audio, `${at}.audio`)];
}

export function shapeErrors(v: unknown): string[] {
  if (!isObj(v)) return ['not an object'];
  const errors: string[] = [];
  if (!isStr(v.id) || !v.id.startsWith('shape-')) errors.push('id');
  if (v.type !== 'shape') errors.push('type');
  if (!isNum(v.order)) errors.push('order');
  if (!isLevel(v.level)) errors.push('level');
  if (!isStr(v.name)) errors.push('name');
  if (!isNum(v.sides) || !isNum(v.corners) || typeof v.countable !== 'boolean') errors.push('sides/corners/countable');
  if (!isObj(v.color) || !isStr(v.color.fill) || !isStr(v.color.stroke)) errors.push('color');
  errors.push(...imageErrors(v.image, 'image'), ...audioErrors(v.nameAudio, 'nameAudio'));
  if (!isObj(v.description) || !isStr(v.description.text)) errors.push('description');
  else errors.push(...audioErrors(v.description.audio, 'description.audio'));
  if (!isObj(v.geometry) || !isStr(v.geometry.unitPath)) errors.push('geometry.unitPath');
  if (!Array.isArray(v.examples) || v.examples.length === 0) errors.push('examples');
  else v.examples.forEach((e: unknown, i) => errors.push(...exampleErrors(e, `examples[${i}]`)));
  if (!isStrArray(v.confusableWith)) errors.push('confusableWith');
  if (!isObj(v.trace) || !Array.isArray(v.trace.strokes) || v.trace.strokes.length === 0) errors.push('trace.strokes');
  return errors;
}

function pieceErrors(v: unknown, at: string, shapeIds: ReadonlySet<string>): string[] {
  if (!isObj(v)) return [`${at} missing`];
  const errors: string[] = [];
  if (!isStr(v.shape) || !shapeIds.has(v.shape)) errors.push(`${at}.shape`);
  if (!isPositive(v.width) || !isPositive(v.height)) errors.push(`${at}.width/height`);
  if (!isNum(v.order) || !isNum(v.x) || !isNum(v.y) || !isNum(v.rotation)) errors.push(`${at}.order/x/y/rotation`);
  if (!isStr(v.color)) errors.push(`${at}.color`);
  return errors;
}

export function puzzleErrors(v: unknown, shapeIds: ReadonlySet<string>): string[] {
  if (!isObj(v)) return ['not an object'];
  const errors: string[] = [];
  if (!isStr(v.id) || !v.id.startsWith('puzzle-')) errors.push('id');
  if (!isStr(v.name)) errors.push('name');
  if (!isLevel(v.level)) errors.push('level');
  errors.push(...imageErrors(v.image, 'image'));
  if (!Array.isArray(v.pieces) || v.pieces.length === 0) errors.push('pieces');
  else v.pieces.forEach((p: unknown, i) => errors.push(...pieceErrors(p, `pieces[${i}]`, shapeIds)));
  return errors;
}

export const validateShapes = (raw: unknown, strict?: boolean) =>
  validateItems<ShapeItem>(raw, 'shapes', shapeErrors, strict);

/** `shapeIds`: the shapes that can be drawn. A picture needing any other one is invalid. */
export const validatePuzzles = (raw: unknown, shapeIds: ReadonlySet<string>, strict?: boolean) =>
  validateItems<Puzzle>(raw, 'puzzles', (v) => puzzleErrors(v, shapeIds), strict);

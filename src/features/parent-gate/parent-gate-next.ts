/**
 * Where the parent gate leads (`/parent/gate?next=`). Only these values are accepted, so a
 * link can never send the parent anywhere else.
 *  report  progress of the active child + settings (from home)
 *  manage  settings and profiles only (from "Chọn bé", where no child is chosen yet)
 *  extend  more time today (from "Nghỉ thôi")
 */
import type { Href } from 'expo-router';

const NEXT_VALUES = ['report', 'extend', 'manage'] as const;
export type ParentGateNext = (typeof NEXT_VALUES)[number];

export function parseNext(value: unknown): ParentGateNext | null {
  return NEXT_VALUES.find((next) => next === value) ?? null;
}

export function parentGateHref(next: ParentGateNext): Href {
  return { pathname: '/parent/gate', params: { next } };
}

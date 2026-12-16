/**
 * Hrefs derived from a learning item (letter, number or shape).
 */
import type { Href } from 'expo-router';

import type { LearningItem } from '@/content/content-types';

import { LETTERS_MAP_HREF, NUMBERS_MAP_HREF, SHAPES_MAP_HREF } from './index-route-hrefs';

const MAP_HREFS: Record<LearningItem['type'], Href> = {
  letter: LETTERS_MAP_HREF,
  number: NUMBERS_MAP_HREF,
  shape: SHAPES_MAP_HREF,
};

export function itemHref(item: LearningItem): Href {
  const params = { id: item.id };
  switch (item.type) {
    case 'letter':
      return { pathname: '/letters/[id]', params };
    case 'number':
      return { pathname: '/numbers/[id]', params };
    case 'shape':
      // Cast: not in the typed routes until its screen exists.
      return { pathname: '/shapes/[id]', params } as unknown as Href;
  }
}

export function traceHref(item: LearningItem): Href {
  return { pathname: '/trace/[id]', params: { id: item.id } };
}

export function mapHref(item: LearningItem): Href {
  return MAP_HREFS[item.type];
}

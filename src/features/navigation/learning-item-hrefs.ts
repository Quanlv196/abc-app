/**
 * Hrefs derived from a learning item (letter or number).
 */
import type { Href } from 'expo-router';

import type { LearningItem } from '@/content/content-types';

import { LETTERS_MAP_HREF, NUMBERS_MAP_HREF } from './index-route-hrefs';

export function itemHref(item: LearningItem): Href {
  const pathname = item.type === 'letter' ? '/letters/[id]' : '/numbers/[id]';
  return { pathname, params: { id: item.id } };
}

export function traceHref(item: LearningItem): Href {
  return { pathname: '/trace/[id]', params: { id: item.id } };
}

export function mapHref(item: LearningItem): Href {
  return item.type === 'letter' ? LETTERS_MAP_HREF : NUMBERS_MAP_HREF;
}

/**
 * Hrefs of nested index routes. Expo typed routes are generated differently by
 * `expo start` ("/letters") and `expo export` ("/letters/index"); the runtime URL is the
 * same. Casting here keeps `tsc` stable whichever command generated `.expo/types` last.
 */
import type { Href } from 'expo-router';

export const LETTERS_MAP_HREF = '/letters' as Href;
export const NUMBERS_MAP_HREF = '/numbers' as Href;
export const SHAPES_MAP_HREF = '/shapes' as Href;
export const GAMES_HUB_HREF = '/games' as Href;
export const STICKER_ALBUM_HREF = '/stickers' as Href;
/** Screen 13 (not an index route, kept next to its album). */
export const NEW_STICKER_HREF: Href = '/stickers/new';

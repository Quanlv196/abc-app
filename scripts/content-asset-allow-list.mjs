/**
 * Single source of the content asset allow-list (importer + registry generator).
 * Only PNG/MP3 under the known content folders, kebab-case file names.
 */
export const ASSET_ALLOW_LIST =
  /^assets\/(audio\/(letters|words|numbers|prompts|sfx|feedback|stickers|shapes\/(names|descriptions|examples))|images\/(words|feedback|badges|shapes(\/(objects|puzzles))?)|stickers)\/[a-z0-9-]+\.(png|mp3)$/;

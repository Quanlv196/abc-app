/**
 * Shrink a content PNG to a palette PNG (same size in pixels, alpha kept). The pictures are
 * flat cartoons, so this cuts them to about a fifth; without it the offline precache grows
 * past MAX_PRECACHE_BYTES (workbox-config.cjs).
 */
import sharp from 'sharp';

const PNG_OPTIONS = { palette: true, quality: 90, compressionLevel: 9, effort: 10 };

/** Returns the smaller of the compressed and the original bytes. */
export async function compressContentPng(original) {
  const compressed = await sharp(original).png(PNG_OPTIONS).toBuffer();
  return compressed.length < original.length ? compressed : original;
}

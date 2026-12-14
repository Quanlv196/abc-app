#!/usr/bin/env node
/**
 * Generate PWA icons into public/icons/ from the mascot PNG (data package v1.3.0).
 * iOS ignores transparency on apple-touch-icon → all icons get an opaque background;
 * the maskable icon keeps the mascot inside the 80% safe zone.
 *
 * Usage: node scripts/generate-pwa-icons.mjs [source.png]
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SOURCE = process.argv[2] ?? 'assets/images/feedback/mascot-happy.png';
const OUT_DIR = 'public/icons';
const BACKGROUND = '#FFF7E8'; // keep in sync with theme_color / +html.tsx

const ICONS = [
  { file: 'icon-192.png', size: 192, contentRatio: 0.9 },
  { file: 'icon-512.png', size: 512, contentRatio: 0.9 },
  { file: 'maskable-512.png', size: 512, contentRatio: 0.7 },
  { file: 'apple-touch-icon-180.png', size: 180, contentRatio: 0.85 },
];

async function renderIcon({ file, size, contentRatio }) {
  const inner = Math.round(size * contentRatio);
  const mascot = await sharp(SOURCE).resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  const target = path.join(OUT_DIR, file);
  await sharp({ create: { width: size, height: size, channels: 4, background: BACKGROUND } })
    .composite([{ input: mascot, gravity: 'center' }])
    .flatten({ background: BACKGROUND })
    .png({ compressionLevel: 9 })
    .toFile(target);
  console.log(`✓ ${target} (${size}x${size})`);
}

try {
  await mkdir(OUT_DIR, { recursive: true });
  for (const icon of ICONS) await renderIcon(icon);
} catch (error) {
  console.error(`✗ icon generation failed: ${error instanceof Error ? error.message : error}`);
  process.exit(1);
}

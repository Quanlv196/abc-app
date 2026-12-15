#!/usr/bin/env node
/**
 * Web build: BUILD_ID → `expo export -p web` (static) → workbox generateSW → sanity checks.
 *
 * Usage: node scripts/build-web.mjs [--prod]
 *   --prod  fail if dev-only routes (dist/dev) are present in the export.
 *
 * BUILD_ID = <git short sha | nogit>-<yyyymmdd>, exposed to the app as EXPO_PUBLIC_BUILD_ID.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const isProd = process.argv.includes('--prod');
const DIST = 'dist';
const REQUIRED_FILES = ['index.html', '_headers', 'robots.txt', '404.html', 'manifest.webmanifest', 'canvaskit.wasm', 'sw.js'];

function gitShortSha() {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return 'nogit'; // repo without commits yet
  }
}

function today() {
  return new Date().toISOString().slice(0, 10).replaceAll('-', '');
}

/** Run a local package binary through npx (shell needed for npx.cmd on Windows; args are constants). */
function run(label, args, env = process.env) {
  console.log(`\n▶ ${label}: npx ${args.join(' ')}`);
  const isWindows = process.platform === 'win32';
  const result = isWindows
    ? spawnSync(['npx', ...args].join(' '), { stdio: 'inherit', env, shell: true })
    : spawnSync('npx', args, { stdio: 'inherit', env });
  if (result.status !== 0) {
    console.error(`✗ ${label} failed (exit ${result.status ?? result.signal})`);
    process.exit(result.status ?? 1);
  }
}

const buildId = `${gitShortSha()}-${today()}`;
console.log(`BUILD_ID=${buildId}${isProd ? ' (prod)' : ''}`);

rmSync(DIST, { recursive: true, force: true });
run('expo export', ['expo', 'export', '-p', 'web'], { ...process.env, EXPO_PUBLIC_BUILD_ID: buildId });
run('workbox', ['workbox', 'generateSW', 'workbox-config.cjs']);

/**
 * Expo static export emits a tiny inline bootstrap <script> (e.g. hydrate flag). Our CSP has
 * no 'unsafe-inline', so allow exactly those scripts by hash: collect every inline script in
 * dist/**\/*.html and append `'sha256-…'` to script-src in dist/_headers.
 */
function injectInlineScriptHashes() {
  const htmlFiles = readdirSync(DIST, { recursive: true }).filter((f) => String(f).endsWith('.html'));
  const hashes = new Set();
  const inlineScript = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;
  for (const file of htmlFiles) {
    const html = readFileSync(path.join(DIST, String(file)), 'utf8');
    for (const [, body] of html.matchAll(inlineScript)) {
      if (body) hashes.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
    }
  }
  if (hashes.size === 0) return;
  const headersPath = path.join(DIST, '_headers');
  const headers = readFileSync(headersPath, 'utf8');
  const updated = headers.replace(/script-src ([^;]+);/, (_m, sources) => `script-src ${sources} ${[...hashes].join(' ')};`);
  if (updated === headers) {
    console.error('✗ could not find script-src in _headers to add inline script hashes');
    process.exit(1);
  }
  writeFileSync(headersPath, updated);
  console.log(`✓ CSP: allowed ${hashes.size} inline script hash(es): ${[...hashes].join(' ')}`);
}

injectInlineScriptHashes();

const missing = REQUIRED_FILES.filter((f) => !existsSync(path.join(DIST, f)));
if (missing.length > 0) {
  console.error(`✗ missing in ${DIST}/: ${missing.join(', ')}`);
  process.exit(1);
}

/**
 * `wrangler pages deploy` silently skips every folder named node_modules, and Expo exports
 * the assets of npm packages to dist/assets/node_modules/: such a file works locally and is
 * a 404 in production. Only expo-router's own icons (screens we never show) are tolerated.
 */
const neverUploaded = readdirSync(DIST, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => path.relative(DIST, path.join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
  .filter((file) => file.includes('node_modules/') && !file.startsWith('assets/node_modules/expo-router/'));
if (neverUploaded.length > 0) {
  console.error(`✗ Cloudflare Pages will not upload these files; keep a copy in assets/ instead:\n  ${neverUploaded.join('\n  ')}`);
  process.exit(1);
}

if (isProd && existsSync(path.join(DIST, 'dev'))) {
  console.error('✗ --prod build contains dev routes (dist/dev). Remove src/app/dev before releasing.');
  process.exit(1);
}

console.log(`\n✓ web build ${buildId} ready in ${DIST}/`);

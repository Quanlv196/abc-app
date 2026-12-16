#!/usr/bin/env node
/**
 * Import the content data package (zip) into the repo — allow-list + SHA-256 verified.
 *
 * Usage: node scripts/import-content-package.mjs <path-to-zip>
 *
 * - LISTS the zip first and rejects unsafe entry names (absolute, drive letters, `..`,
 *   backslashes) BEFORE extracting anything (no zip-slip); then extracts into a fresh
 *   temp dir (Windows bsdtar → tar → unzip). Symlinks found after extraction are rejected.
 * - Accepts ONLY `content/*.json` and asset paths matching ASSET_ALLOW_LIST; every asset
 *   must be listed in `content/manifest.json.files` with a valid sha256 (16–64 hex,
 *   shortened prefix allowed) matching the file. Content JSON must parse, and is also
 *   sha-verified when the manifest lists it. Everything else is skipped.
 * - Writes accepted files to `<repo>/content/` and `<repo>/assets/` (same relative path)
 *   only after ALL checks pass, then writes `content/import-info.json`.
 * - PNGs are compressed on the way (compress-content-png.mjs), so on disk they no longer
 *   match the sha256 in `manifest.json`: that one covers the package and is checked here.
 * Exit code 1 on any failure; the temp dir is always removed.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { compressContentPng } from './compress-content-png.mjs';
import { ASSET_ALLOW_LIST } from './content-asset-allow-list.mjs';

const CONTENT_JSON = /^content\/[a-z0-9-]+\.json$/;
const SHA_PREFIX = /^[0-9a-f]{16,64}$/;
const PACKAGE_ROOT = 'abc-app-data';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

class ImportError extends Error {}

/** Throw (never exit inside try) so the temp dir is cleaned up in `finally`. */
function fail(message) {
  throw new ImportError(message);
}

function sha256Of(file) {
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function isSafeRelative(rel) {
  return !path.posix.isAbsolute(rel) && !rel.split('/').includes('..') && path.posix.normalize(rel) === rel;
}

function isSafeEntryName(name) {
  const n = name.replace(/\/$/, '');
  return n.length > 0 && !n.includes('\\') && !/^[a-zA-Z]:/.test(n) && isSafeRelative(n);
}

/** Tools that can both list and extract a zip. */
function zipTools(zipFile, destDir) {
  const winTar = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe');
  const tars = process.platform === 'win32' ? [winTar, 'tar'] : ['tar'];
  return [
    ...tars.map((cmd) => ({ cmd, list: ['-tf', zipFile], extract: ['-xf', zipFile, '-C', destDir] })),
    { cmd: 'unzip', list: ['-Z1', zipFile], extract: ['-q', zipFile, '-d', destDir] },
  ];
}

function extractZip(zipFile, destDir) {
  for (const tool of zipTools(zipFile, destDir)) {
    const listed = spawnSync(tool.cmd, tool.list, { encoding: 'utf8' });
    if (listed.status !== 0 || !listed.stdout) continue;
    const unsafe = listed.stdout.split(/\r?\n/).filter(Boolean).find((n) => !isSafeEntryName(n));
    if (unsafe) fail(`unsafe zip entry: ${unsafe}`);
    const result = spawnSync(tool.cmd, tool.extract, { stdio: 'pipe' });
    if (result.status === 0 && fs.readdirSync(destDir).length > 0) return;
  }
  fail('could not list/extract the zip (tried tar, unzip)');
}

/** Recursively list regular files as posix paths relative to `root`; reject symlinks. */
function listFiles(root, dir = root, out = []) {
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = fs.lstatSync(full);
    if (stat.isSymbolicLink()) fail(`symlink rejected: ${path.relative(root, full)}`);
    if (stat.isDirectory()) listFiles(root, full, out);
    else if (stat.isFile()) out.push(path.relative(root, full).split(path.sep).join('/'));
  }
  return out;
}

function verifyPackage(pkgDir) {
  const manifest = JSON.parse(fs.readFileSync(path.join(pkgDir, 'content', 'manifest.json'), 'utf8'));
  const expected = new Map(manifest.files.map((f) => [f.path, String(f.sha256 ?? '').toLowerCase()]));
  const accepted = [];
  let skipped = 0;
  for (const rel of listFiles(pkgDir)) {
    if (!isSafeRelative(rel)) fail(`unsafe path: ${rel}`);
    if (CONTENT_JSON.test(rel)) {
      JSON.parse(fs.readFileSync(path.join(pkgDir, rel), 'utf8')); // must parse
      const want = expected.get(rel); // verified when the manifest lists it (v1.3.0 does not)
      if (want !== undefined && !(SHA_PREFIX.test(want) && sha256Of(path.join(pkgDir, rel)).startsWith(want))) {
        fail(`sha256 mismatch/invalid for ${rel}`);
      }
      accepted.push(rel);
    } else if (ASSET_ALLOW_LIST.test(rel)) {
      const want = expected.get(rel);
      if (want === undefined) fail(`asset not listed in manifest: ${rel}`);
      if (!SHA_PREFIX.test(want)) fail(`manifest sha256 missing/invalid for ${rel}`);
      const got = sha256Of(path.join(pkgDir, rel));
      if (!got.startsWith(want)) fail(`sha256 mismatch: ${rel} (manifest ${want}, got ${got.slice(0, want.length)})`);
      accepted.push(rel);
    } else {
      skipped++;
    }
  }
  const missing = [...expected.keys()].filter((p) => (ASSET_ALLOW_LIST.test(p) || CONTENT_JSON.test(p)) && !accepted.includes(p));
  if (missing.length) fail(`manifest lists ${missing.length} files absent from zip, e.g. ${missing[0]}`);
  return { manifest, accepted, skipped };
}

/** File contents by relative path, PNGs compressed. Nothing is written to the repo yet. */
async function readAccepted(pkgDir, accepted) {
  const files = new Map();
  const png = { count: 0, before: 0, after: 0 };
  for (const rel of accepted) {
    const original = fs.readFileSync(path.join(pkgDir, rel));
    const bytes = rel.endsWith('.png') ? await compressContentPng(original) : original;
    files.set(rel, bytes);
    if (!rel.endsWith('.png')) continue;
    png.count++;
    png.before += original.length;
    png.after += bytes.length;
  }
  return { files, png };
}

async function main() {
  const zipArg = process.argv[2];
  if (!zipArg) fail('usage: node scripts/import-content-package.mjs <zip>');
  const zipFile = path.resolve(zipArg);
  if (!fs.existsSync(zipFile)) fail(`zip not found: ${zipFile}`);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'abc-import-'));
  try {
    extractZip(zipFile, tmp);
    const pkgDir = path.join(tmp, PACKAGE_ROOT);
    if (!fs.existsSync(pkgDir)) fail(`zip must contain top folder ${PACKAGE_ROOT}/`);
    const { manifest, accepted, skipped } = verifyPackage(pkgDir);

    const { files, png } = await readAccepted(pkgDir, accepted);

    for (const [rel, bytes] of files) {
      const dest = path.join(repoRoot, ...rel.split('/'));
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, bytes);
    }
    const info = { zipSha256: sha256Of(zipFile), contentVersion: manifest.contentVersion, importedAt: new Date().toISOString() };
    fs.writeFileSync(path.join(repoRoot, 'content', 'import-info.json'), `${JSON.stringify(info, null, 2)}\n`);
    console.log(`✓ imported ${accepted.length} files (content v${manifest.contentVersion}); skipped ${skipped}`);
    console.log(`✓ compressed ${png.count} PNG: ${(png.before / 1e6).toFixed(2)} MB → ${(png.after / 1e6).toFixed(2)} MB`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

try {
  await main();
} catch (error) {
  console.error(`✗ ${error instanceof ImportError ? error.message : error}`);
  process.exit(1);
}

#!/usr/bin/env node
/**
 * Local static server for dist/ that mimics Cloudflare Pages closely enough to test the
 * PWA (through `npm run tunnel`) before deploying:
 *  - applies dist/_headers rules (CSP, security headers, cache-control)
 *  - clean URLs: `/x` serves x.html, `/x.html` → 308 `/x` (like CF)
 *  - unknown paths → 404.html with status 404
 *  - anything inside a node_modules folder → 404 (wrangler never uploads those)
 *
 * Usage: node scripts/serve-dist-like-cloudflare-pages.mjs [port=3000] [dir=dist]
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';

const port = Number(process.argv[2] ?? 3000);
const root = path.resolve(process.argv[3] ?? 'dist');

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css',
  '.json': 'application/json', '.map': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8', '.ttf': 'font/ttf', '.woff2': 'font/woff2',
};

/** Parse CF `_headers`: unindented line = URL pattern, indented `Name: value` lines = headers. */
function parseHeadersFile() {
  const file = path.join(root, '_headers');
  if (!existsSync(file)) return [];
  const rules = [];
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (!/^\s/.test(line)) rules.push({ pattern: line.trim(), headers: [] });
    else {
      const i = line.indexOf(':');
      rules.at(-1)?.headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
    }
  }
  return rules;
}

const rules = parseHeadersFile();
const matchesPattern = (pattern, p) => (pattern.endsWith('*') ? p.startsWith(pattern.slice(0, -1)) : p === pattern);

/** Resolve a URL path to a file inside root; null when missing or escaping root. */
function resolveFile(urlPath) {
  let file = path.resolve(root, `.${urlPath}`);
  if (!file.startsWith(root)) return null; // path traversal guard
  if (urlPath.includes('/node_modules/')) return null;
  if (urlPath.endsWith('/')) file = path.join(file, 'index.html');
  else if (!existsSync(file) && existsSync(`${file}.html`)) file = `${file}.html`;
  return existsSync(file) && statSync(file).isFile() ? file : null;
}

createServer((req, res) => {
  try {
    const urlPath = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    for (const rule of rules) {
      if (matchesPattern(rule.pattern, urlPath)) rule.headers.forEach(([k, v]) => res.setHeader(k, v));
    }
    if (urlPath.endsWith('.html')) {
      res.writeHead(308, { Location: urlPath.replace(/(?:\/index)?\.html$/, '') || '/' });
      return res.end();
    }
    const file = resolveFile(urlPath);
    if (!file) {
      res.writeHead(404, { 'Content-Type': CONTENT_TYPES['.html'] });
      return res.end(readFileSync(path.join(root, '404.html')));
    }
    res.writeHead(200, { 'Content-Type': CONTENT_TYPES[path.extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  } catch (error) {
    res.writeHead(500).end(String(error));
  }
}).listen(port, () => console.log(`Serving ${root} like Cloudflare Pages on http://localhost:${port}`));

/**
 * Workbox generateSW config (run by scripts/build-web.mjs after `expo export -p web`).
 * No skipWaiting: updates are applied only at safe points via
 * src/features/pwa/sw-update-manager.web.ts → applyUpdateIfSafe().
 */

/** All of it is downloaded on the first launch: the build fails when it grows past this. */
const MAX_PRECACHE_BYTES = 23_000_000;

module.exports = {
  globDirectory: 'dist/',
  globPatterns: ['**/*.{html,js,css,json,wasm,png,ttf,woff2,mp3,wav,ico,webmanifest,txt}'],
  // node_modules: Cloudflare Pages never uploads such folders, so precaching them would 404
  // and fail the whole SW install. What is left there is checked by build-web.mjs.
  // (child): Expo exports each page of the route group twice, as /home and as /(child)/home.
  // The app only links to the first, so the second copy would be downloaded for nothing.
  globIgnores: ['404.html', 'sw.js', 'workbox-*.js', '**/node_modules/**', '(child)/**'],
  swDest: 'dist/sw.js',
  maximumFileSizeToCacheInBytes: 15 * 1024 * 1024, // canvaskit.wasm ~8MB
  cleanupOutdatedCaches: true,
  // Only matters for the very first install: the open page then belongs to this version. Without
  // it a later deploy would replace the worker silently and the page would never hear of it.
  clientsClaim: true,
  // Must equal a precached URL: index.html is rewritten to '/' by manifestTransforms below.
  navigateFallback: '/',
  // Cloudflare Pages serves clean URLs and 308-redirects `/x.html` → `/x`; precache the
  // clean URL so install never stores a redirect. Folder indexes are served at `/x/` (with the
  // slash). One URL that is not a plain 200 makes the whole SW install fail → no offline.
  manifestTransforms: [
    async (entries) => ({
      manifest: entries.map((e) => ({
        ...e,
        url: e.url === 'index.html' ? '/' : e.url.replace(/\/index\.html$/, '/').replace(/\.html$/, ''),
      })),
      warnings: [],
    }),
    async (entries) => {
      const bytes = entries.reduce((sum, e) => sum + e.size, 0);
      if (bytes > MAX_PRECACHE_BYTES) {
        throw new Error(`precache is ${(bytes / 1e6).toFixed(1)} MB, the limit is ${MAX_PRECACHE_BYTES / 1e6} MB (MAX_PRECACHE_BYTES)`);
      }
      return { manifest: entries, warnings: [] };
    },
  ],
};

/**
 * Workbox generateSW config (run by scripts/build-web.mjs after `expo export -p web`).
 * No skipWaiting/clientsClaim: updates are applied only at safe points via
 * src/features/pwa/sw-update-manager.web.ts → applyUpdateIfSafe().
 */
module.exports = {
  globDirectory: 'dist/',
  globPatterns: ['**/*.{html,js,css,json,wasm,png,ttf,woff2,mp3,wav,ico,webmanifest,txt}'],
  // node_modules: Cloudflare Pages never uploads such folders, so precaching them would 404
  // and fail the whole SW install. What is left there is checked by build-web.mjs.
  globIgnores: ['404.html', 'sw.js', 'workbox-*.js', '**/node_modules/**'],
  swDest: 'dist/sw.js',
  maximumFileSizeToCacheInBytes: 15 * 1024 * 1024, // canvaskit.wasm ~8MB
  cleanupOutdatedCaches: true,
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
  ],
};

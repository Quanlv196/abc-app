# Phase 00 — Repo hygiene, PWA spike FIRST (GO/NO-GO), rồi setup, import data, registry, tokens, diagnostics

## Context Links
- [plan.md](./plan.md) · [brainstorm](../reports/brainstorm-261214-0921-react-native-kids-alphabet-app-architecture.md) (§1, §3, §4)
- Gói data: `d:\QUANLV\NATIVE_APP\abc-app\abc-app-data.zip` (top folder `abc-app-data/`, v1.3.0)
- Figma: fileKey `YuWMy5dsJVIoZXElc0LuBL`, Design System `0:1`, 13 node màn (xem plan.md)
- Docs (context7 lúc làm): Expo Router static rendering/`+html.tsx`; Skia web `WithSkiaWeb`; expo-audio; Workbox `generateSW` + `workbox-window`; Cloudflare Pages `_headers`, `404.html`, branch deploy

## Overview
- Priority: P1 (chặn mọi phase) · Status: **In progress** (còn GO/NO-GO iPad, deploy preview, secret scan, commit đầu) · Effort: **24h** <!-- audit -->
- Thứ tự mới <!-- audit -->: (0) .gitignore + secret scan trước commit đầu → (1) ghi version Expo Go → (2) **spike PWA timebox 4–6h trong app trần** → GO/NO-GO (chỉ theo PWA) → (3) setup đầy đủ, import data, registry + integrity test, tokens/fonts, Figma snapshots, manifest/icons/headers/CSP, diagnostics overlay, build/deploy scripts, chốt URL production.

## Key Insights
- Rủi ro lớn nhất là Safari PWA (Skia wasm, audio, SW) → kiểm **trước** khi đầu tư import/registry/tokens. <!-- audit -->
- GO/NO-GO chỉ dựa trên PWA từ icon; Expo Go = best-effort (1 smoke test cuối P6, không QA parity mỗi phase). <!-- audit -->
- Expo Go App Store có thể tự nhảy SDK → **tắt auto-update App Store trên iPad dev**, ghi version Expo Go + SDK. Dự phòng SDK-bump 6–8h nằm trong contingency. <!-- audit -->
- SDK 58 mặc định `web.output: "server"` → set `"static"`. Static export render route trong Node → không chạm Skia lúc SSR.
- Metro không `require()` động → registry sinh bằng script.
- SW cần HTTPS: test nhanh bằng **cloudflared quick tunnel** → `serve dist` (không deploy prod mỗi lần); iPad cài icon **preview** riêng. <!-- audit -->
- **URL production chốt ở P0** trước lần cài thật cho bé (đổi origin = mất localStorage). Dùng production alias `https://<project>.pages.dev`, không dùng URL hash từng deployment. Project name khó đoán. <!-- audit --> **User chốt: `<tên-khó-đoán>.pages.dev`, không domain riêng** (vd `be-vui-hoc-` + 6 ký tự ngẫu nhiên). <!-- Updated: Validation Session 1 - domain -->
- Repo **private** → commit assets bình thường; vẫn ignore zip/`data-source/`. <!-- audit -->
- `manifest.json` của data có `sha256` dạng rút gọn 16 hex → verify bằng **prefix** của sha256 tính được. <!-- audit -->
- CSP chặt cần `'wasm-unsafe-eval'` cho CanvasKit (Safari ≥ 16); không inline script → đăng ký SW trong bundle app (workbox-window). <!-- audit -->

## Requirements
Functional
- `.gitignore` + secret scan pass trước commit/push đầu.
- Spike pass toàn bộ GO items (bên dưới) trên PWA preview từ icon.
- Importer allow-list + sha verify; registry; `content-integrity.test.ts` (gộp registry check). <!-- audit -->
- `public/`: `manifest.webmanifest`, icons, `_headers` (CSP + security + noindex), `robots.txt`, `404.html`. <!-- audit -->
- Diagnostics overlay bật bằng `?debug=1` (P5 thêm toggle ẩn trong khu phụ huynh), không bao giờ hiện cho bé mặc định. <!-- audit -->
- `scripts/build-web.mjs` (BUILD_ID, export, workbox, size, check `dist/dev`), npm scripts deploy preview/prod. <!-- audit -->
- Figma snapshots 13 màn + `0:1` lưu `docs/design-system/figma-snapshots/`. <!-- audit -->

Non-functional
- TS `strict` + `noUncheckedIndexedAccess`; ESLint; jest-expo. devDeps tooling ghim **exact**, chạy qua npm scripts; commit `package-lock.json`, dùng `npm ci`. <!-- audit -->

## Architecture
```
abc-app/
  .gitignore  package.json  package-lock.json  app.json  tsconfig.json  jest.config.js  workbox-config.cjs  README.md
  data-source/abc-app-data-v1.3.0.zip          # gitignored
  content/  *.json (8 file) + import-info.json # {zipSha256, contentVersion, importedAt}
  assets/   audio/** (.mp3)  images/** (.png)  stickers/*.png
  public/   canvaskit.wasm manifest.webmanifest _headers robots.txt 404.html icons/*.png
  scripts/  import-content-package.mjs generate-asset-registry.mjs generate-pwa-icons.mjs build-web.mjs
  src/app/  _layout.tsx +html.tsx index.tsx dev/spike.tsx (xóa cuối P2)
  src/content/ asset-registry.generated.ts content-integrity.test.ts
  src/design-system/ tokens.ts typography.tsx
  src/features/pwa/ sw-update-manager.web.ts (+ .ts no-op) web-boot.web.ts (gesturestart, touch unlock hook)
  src/features/diagnostics/ diag-log.ts diag-overlay.tsx
  docs/design-system/figma-snapshots/{node-id}.md (+ .png nếu lưu được)
```

`.gitignore` (bổ sung template) <!-- audit -->:
```
.env
.env.*
!.env.example
.claude/**/.env
.claude/settings.local.json
.claude/skills/.venv/
.wrangler/
.expo/
dist/
node_modules/
data-source/
*.zip
```

`public/_headers` <!-- audit -->:
```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; worker-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  X-Robots-Tag: noindex, nofollow
/sw.js
  Cache-Control: no-cache
/_expo/static/*
  Cache-Control: public, max-age=31536000, immutable
/assets/*
  Cache-Control: public, max-age=31536000, immutable
```
Nếu export static sinh inline `<script>` không tránh được → thêm `'sha256-…'` vào `script-src` (verify trong spike). `robots.txt`: `User-agent: *` / `Disallow: /`.

`workbox-config.cjs` <!-- audit -->:
```js
module.exports = {
  globDirectory: 'dist/',
  globPatterns: ['**/*.{html,js,css,json,wasm,png,ttf,woff2,mp3,ico,webmanifest,txt}'],
  globIgnores: ['404.html'],
  swDest: 'dist/sw.js',
  maximumFileSizeToCacheInBytes: 15 * 1024 * 1024,     // canvaskit ~7MB
  cleanupOutdatedCaches: true,                          // KHÔNG skipWaiting/clientsClaim
  navigateFallback: '/index.html',
  manifestTransforms: [async (entries) => ({ manifest: entries.map((e) => ({ ...e,
    url: e.url === 'index.html' ? '/' : e.url.replace(/(?:\/index)?\.html$/, '') })) })], // tránh 308 cleanURLs của CF
};
```
SW update tại điểm an toàn (`sw-update-manager.web.ts`) <!-- audit -->:
```ts
const wb = new Workbox('/sw.js'); let waiting = false;
wb.addEventListener('waiting', () => { waiting = true; diag('sw waiting'); });
wb.addEventListener('controlling', () => location.reload());
wb.register();
// gọi ở màn 01 mount / cold start / khu phụ huynh — KHÔNG gọi giữa bài
export function applyUpdateIfSafe() { if (waiting) wb.messageSkipWaiting(); }
```

`+html.tsx`: chỉ meta (viewport no-zoom, apple-mobile-web-app-*, theme-color, manifest, apple-touch-icon) + `ScrollViewStyleReset` + `<style>` (overscroll none, user-select none, tap-highlight transparent). **Không inline script** — `gesturestart` preventDefault + SW register chạy trong `web-boot.web.ts` gọi từ root layout. <!-- audit -->

Registry (emit bằng `JSON.stringify` cho path) <!-- audit -->:
```ts
// AUTO-GENERATED by scripts/generate-asset-registry.mjs — do not edit
export const assetRegistry: Record<string, number> = {
  "assets/audio/letters/a.mp3": require("../../assets/audio/letters/a.mp3"),
};
export function getAsset(path: string): number | undefined { return assetRegistry[path]; }
```
Allow-list path (importer + registry) <!-- audit -->:
```
^assets/(audio/(letters|words|numbers|prompts|sfx|feedback|stickers)|images/(words|feedback|badges)|stickers)/[a-z0-9-]+\.(png|mp3)$
```

## Related Code Files
Create (prefix `d:\QUANLV\NATIVE_APP\abc-app\`)
- `.gitignore`, `package.json`, `package-lock.json`, `app.json`, `tsconfig.json`, `jest.config.js`, `workbox-config.cjs`, `README.md`
- `data-source\abc-app-data-v1.3.0.zip` (move), `content\*.json`, `content\import-info.json`, `assets\**`
- `scripts\import-content-package.mjs`, `generate-asset-registry.mjs`, `generate-pwa-icons.mjs`, `build-web.mjs`
- `public\canvaskit.wasm`, `manifest.webmanifest`, `_headers`, `robots.txt`, `404.html`, `icons\*.png`
- `src\app\_layout.tsx`, `+html.tsx`, `index.tsx`, `dev\spike.tsx`
- `src\content\asset-registry.generated.ts`, `content-integrity.test.ts`
- `src\design-system\tokens.ts`, `typography.tsx`
- `src\features\pwa\sw-update-manager.ts`, `sw-update-manager.web.ts`, `web-boot.web.ts`, `web-boot.ts`
- `src\features\diagnostics\diag-log.ts`, `diag-overlay.tsx`
- `docs\design-system\figma-snapshots\*.md`

Delete
- Example files template; `abc-app-data.zip` ở root (đã move)
- (bỏ so với bản trước) `content-overrides.mjs`, `skia-web-loader(.web).ts` — 1 loader duy nhất ở P2 <!-- audit -->

## Implementation Steps
0. **Repo hygiene** <!-- audit -->: viết `.gitignore` (trên) TRƯỚC `git add` đầu tiên. Trước push đầu: `git status` soát tay + secret scan ghim version (`npx -y @secretlint/quick-start@<exact> "**/*"` hoặc gitleaks cài bằng winget version cố định).
1. **iPad dev** <!-- audit -->: Expo Go **chưa cài** <!-- Updated: Validation Session 1 - Expo Go chưa cài --> → user cài Expo Go từ App Store, tắt App Store auto-update; mở Expo Go → ghi version + Supported SDK (`XX`) vào README. Dùng đúng SDK đó cho `create-expo-app`.
2. Tạo app: `cd d:\QUANLV\NATIVE_APP && npx create-expo-app@latest abc-app-tmp --template default@sdk-XX` → copy (trừ `.git`, `node_modules`) vào repo → `npm install` → xóa tmp + example. Routes ở `src/app/`.
3. **Spike (timebox 4–6h, app trần)** <!-- audit -->:
   - `npx expo install @shopify/react-native-skia react-native-gesture-handler react-native-reanimated expo-audio` (+ `react-native-worklets` nếu Reanimated 4 cần); `npm i workbox-window`; `npm i -D -E workbox-cli@<v> wrangler@<v> serve@<v> cloudflared@<v> sharp@<v>`.
   - `app.json` `web.output:"static"`; `npx setup-skia-web public`; `_headers`, `robots.txt`, `404.html`, manifest + icon tạm (`generate-pwa-icons.mjs` từ `mascot-happy.png`).
   - `dev/spike.tsx`: copy tay `d` chữ `c` lower từ `letters.json` + 3 mp3 copy tay (`letters/c.mp3`, `prompts/letter-is.mp3`, `sfx/tap.mp3`); canvas `WithSkiaWeb` (opts `locateFile: f => '/' + f`) + Pan vẽ vệt; `sw-update-manager.web.ts`; diag log tối thiểu (`?debug=1`).
   - Audio probe 2 cách: expo-audio (HTMLAudio) và Web Audio tối thiểu (1 `AudioContext` resume trong gesture, `decodeAudioData`). Bật `navigator.audioSession.type='playback'` nếu có.
   - Lặp nhanh: `npm run build:web` → `npx serve dist` + `npx cloudflared tunnel --url http://localhost:3000` → iPad.
   - Chốt Pages project name khó đoán (vd `abc-app-<6 ký tự ngẫu nhiên>`), deploy `wrangler pages deploy dist --branch preview` → iPad cài icon **preview**.
4. **GO items (PWA preview mở từ icon, tất cả bắt buộc)** <!-- audit -->:
   - [ ] Tô nét `c` mượt, không cuộn/zoom/bounce
   - [ ] Audio (a) tự phát khi route mount sau `router.push`; (b) phát từ `setTimeout(6000)`; (c) chuỗi 3 clip; (d) sfx + voice chồng nhau; (e) background → resume → phát được; ghi hành vi công tắc im lặng
   - [ ] Máy bay → đóng hẳn → mở lại từ icon: canvas + audio chạy
   - [ ] 0 vi phạm CSP (diag bắt `securitypolicyviolation`); `curl -I` thấy đủ headers; precache `.html` trả 200 không 308
   - [ ] Deploy bản 2 → bản mới chỉ áp khi gọi `applyUpdateIfSafe()`
   - Ghi impl audio thắng (expo-audio hay Web Audio) → quyết định `audio-player-service.web.ts` ở P1. Expo Go: smoke best-effort, không chặn.
   NO-GO → **fallback timebox tối đa 4h** <!-- Updated: Validation Session 1 - NO-GO fallback -->: tô chữ vẽ bằng `react-native-svg` trên web (evaluator giữ nguyên, chỉ đổi lớp render) và/hoặc audio chuyển Web Audio; chạy lại checklist. Vẫn fail → dừng, báo user lỗi cụ thể + phương án (mua Apple acc / đổi stack).
5. Setup đầy đủ: cài nốt `expo-font @expo-google-fonts/baloo-2 @expo-google-fonts/nunito expo-haptics expo-image react-native-svg @react-native-async-storage/async-storage expo-splash-screen zustand`; dev `jest-expo jest @types/jest @testing-library/react-native`; `tsconfig` strict + `noUncheckedIndexedAccess` + `resolveJsonModule` + `@/*`; `npx expo lint`; jest mẫu.
6. **Import data** <!-- audit -->: move zip → `data-source/`. `import-content-package.mjs <zip>`: tính SHA-256 zip; giải nén temp (`tar -xf`, fallback `unzip`/`Expand-Archive`); với mỗi entry: posix normalize, reject `..`/tuyệt đối/symlink (`lstat`), chỉ nhận `content/*.json` + path khớp allow-list; verify sha256 (prefix) theo `manifest.json.files`; copy giữ path; ghi `content/import-info.json`; bỏ scripts/code/preview/csv/báo cáo/`.svg`. Không override nội dung (strategy distractor là hằng trong code — P3).
7. `generate-asset-registry.mjs`: gom string `^assets/` trong JSON; `.svg` bỏ qua; còn lại phải khớp allow-list + tồn tại, else exit 1; emit `JSON.stringify(path)`. `content-integrity.test.ts`: mọi PNG/MP3 có trong registry; `confusableWith`/`unlock.lessonId` tồn tại; counts 29/11/35/137. npm scripts `content:import`, `content:registry`.
8. Tokens/fonts: Figma — trước tiên kiểm seat/quota MCP (1 call thử) <!-- audit -->; `get_variable_defs`/`get_design_context(0:1)` → `tokens.ts` (colors, radius 24/pill, spacing ≥16, touch 64, `boxShadow: '0 6px 0 …'`, fonts). Root layout: fonts + splash + `GestureHandlerRootView` + Stack.
9. **Figma snapshots một lần** <!-- audit -->: `get_design_context` + `get_screenshot` cho 13 node + `0:1` → `docs/design-system/figma-snapshots/<node>.md` (+ PNG nếu lưu được; không thì export PNG tay từ Figma). Phase sau dùng snapshot, chỉ gọi lại MCP khi cần chi tiết.
10. **Diagnostics** <!-- audit -->: `diag-log.ts` ring buffer 200 dòng persist (`localStorage` key `abc-diag`), bắt `onerror`, `unhandledrejection`, console.error/warn, SW lifecycle, audio rejection, CSP violation; `diag-overlay.tsx` hiển thị + `caches.keys()`, `navigator.storage.estimate()`, BUILD_ID; chỉ bật khi `?debug=1`.
11. `build-web.mjs` <!-- audit -->: set `EXPO_PUBLIC_BUILD_ID=<git short sha>-<yyyymmdd>` → `expo export -p web` → `workbox generateSW` → in tổng size precache → với `--prod`: fail nếu tồn tại `dist/dev`. npm scripts: `build:web`, `deploy:preview` (`wrangler pages deploy dist --branch preview`), `deploy:prod` (`npm audit --omit=dev` trước, branch production). Token: `CLOUDFLARE_API_TOKEN` scoped *Pages:Edit*, set env mỗi phiên, không lưu repo; bật 2FA tài khoản CF; tắt CF Web Analytics.
12. Ghi README: SDK/Expo Go version, URL **production** chính thức + URL preview, lệnh dev/build/deploy, kết quả spike. Firewall: rule Private profile chỉ TCP 8081, ưu tiên `npx expo start --lan` thay `--tunnel`. <!-- audit -->

## Todo List (cập nhật 2026-12-14)
- [x] `.gitignore` đã có (file tồn tại, chưa commit)
- [ ] Secret scan trước push đầu (chưa chạy)
- [ ] Tắt auto-update iPad, ghi Expo Go version/SDK vào README (chưa có version)
- [x] Tạo app Expo SDK 58 (theo report test 1409/1435)
- [~] Spike: code có (`dev/spike.tsx`, `sw-update-manager.web.ts`, diag, `_headers`, `404.html`, `robots.txt`, manifest); checklist GO 5 mục CHƯA chạy trên iPad. P2 đã xóa `dev/spike.tsx` + `src/dev-spike/` (GO route không còn, xem plan.md câu hỏi mở)
- [ ] Deploy preview (`wrangler`), GO/NO-GO ghi README
- [x] Setup đầy đủ: deps ghim exact, TS strict, ESLint 0 error, jest-expo
- [ ] Commit `package-lock.json` + kiểm `npm ci` (chưa có bằng chứng)
- [x] Importer allow-list + sha verify + `import-info.json` (285 file import; zip đã move `data-source/`)
- [x] Registry 274 asset + `content-integrity.test.ts`
- [x] Tokens/fonts: `tokens.ts`, `typography.tsx` (từ Figma `0:1`)
- [~] Figma: quota đã hết; `0:1` + màn 01 đầy đủ; 02–13 PARTIAL (chỉ metadata), xem `docs/design-system/figma-snapshots/README.md`
- [x] Diagnostics overlay (`?debug=1`)
- [~] `build-web.mjs` + scripts `build:web`, `deploy:preview`, `deploy:prod` có sẵn; chưa deploy thật
- [ ] Token Cloudflare scoped *Pages:Edit* (chỉ env, không lưu repo; bật 2FA)
- [ ] URL production chốt + ghi README (project `be-vui-hoc-ajbu5m` trong script; chưa deploy)

**Lệch plan (ghi nhận)**
- Jest config nằm trong `package.json` (preset `jest-expo`), không có `jest.config.js`.
- Audio web = Web Audio (`audio-player-service.web.ts`) chọn trong phiên dù spike iPad chưa chạy.
- Figma snapshot 02–13 chỉ metadata do quota; màn 02–07 của P1 dựa trên snapshot PARTIAL.

## Sync 2026-12-15

- Không có bằng chứng P0 mới. Mục mở giữ nguyên: GO/NO-GO trên iPad, ghi Expo Go version/SDK, token Cloudflare + deploy preview, secret scan + commit đầu, chốt URL production.
- Ghi nhận: `web-boot.web.ts` xin `storage.persist()` lúc boot (P5). Precache 503 URL / 24,3 MB (build 2026-12-15) vượt mục tiêu 20 MB, xem phase-06.

## Success Criteria
- Mọi GO item pass trên PWA preview; `tsc`, lint, `npm test` (integrity) pass.
- Không file nhạy cảm trong commit đầu (secret scan sạch).
- URL production cố định ghi README trước Release 1.

## Risk Assessment
| Rủi ro | Giảm thiểu |
|---|---|
| Expo Go tự nhảy SDK | Tắt auto-update; contingency SDK-bump 6–8h |
| expo-audio web fail mục a–e | Web Audio impl (`audio-player-service.web.ts`) — đã probe trong spike |
| CSP chặn wasm/inline của Expo | `'wasm-unsafe-eval'`; hash inline nếu bắt buộc; iPadOS < 16 → cân nhắc `'unsafe-eval'` |
| CF cleanURLs 308 làm hỏng precache | `manifestTransforms` bỏ `.html`; verify `curl -I` |
| Data zip chứa path độc | Allow-list + reject `..`/symlink + sha verify |
| Figma MCP hết quota | Snapshot 1 lần; fallback export PNG tay |

## Security Considerations
- Secret scan + .gitignore trước commit; token CF scoped, chỉ env; 2FA.
- URL public nhưng `noindex` + robots + tên khó đoán; không analytics, 0 request bên thứ ba (QA).
- CSP chặt, không inline script; không chạy script Python/JS của gói data.

## Next Steps
- GO → P1. Spike route xóa cuối P2. Expo Go smoke cuối P6.

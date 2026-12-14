# Kiến trúc hệ thống

> Cập nhật: 2026-12-14 · Trạng thái: nền PWA và build/deploy đã có (spike). Lớp học, tiến độ, nội dung là **kế hoạch** (xem [project-roadmap.md](./project-roadmap.md)).

## 1. Tổng quan

App là **static site** (không server). Bé dùng PWA cài từ Safari trên iPad. Không có backend.

```
┌──────────────────────── Phát triển (Windows) ────────────────────────┐
│  src/ + assets/ + content/ ──► npm run build:web                      │
│                                 ├─ expo export -p web  → dist/        │
│                                 ├─ workbox generateSW  → dist/sw.js   │
│                                 └─ hash inline script  → dist/_headers│
└──────────────────────────────────┬────────────────────────────────────┘
                                   │ wrangler pages deploy
                                   ▼
┌──────────── Cloudflare Pages: be-vui-hoc-ajbu5m ─────────────────────┐
│  production (branch main)  https://be-vui-hoc-ajbu5m.pages.dev        │
│  preview    (branch preview) https://preview.be-vui-hoc-ajbu5m.pages.dev│
│  Header: CSP, noindex, cache immutable (/_expo/static, /assets)       │
└──────────────────────────────────┬────────────────────────────────────┘
                                   │ HTTPS (1 lần tải, sau đó offline)
                                   ▼
┌──────────────────────── iPad (Safari, PWA từ icon) ───────────────────┐
│  Service worker (Workbox precache)  ◄── Cache Storage                  │
│  React app (Expo Router)            ◄── localStorage (tiến độ)          │
│  Skia/CanvasKit (wasm, lazy)  ·  Web Audio / HTMLAudio (âm thanh)      │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Lớp ứng dụng

```
src/app/            Route (Expo Router, file-based). Không chứa logic nghiệp vụ.
   │
src/features/*      Logic theo tính năng: pwa, diagnostics, (kế hoạch) audio, progress,
   │                tracing, games, rewards, session-timer, parent-gate
   │
src/content/        Loader + validator + ref resolver + asset registry (kế hoạch)
src/design-system/  Token, component dùng chung (kế hoạch)
```

Quy tắc phụ thuộc: route gọi feature; feature không import route. Logic thuần (evaluator, generator, reducer) không import React hay Skia.

## 3. Vòng đời PWA và Service Worker

### 3.1 Cài đặt và precache

- `workbox generateSW` sinh `dist/sw.js` precache các file `html, js, css, json, wasm, png, ttf, woff2, mp3, ico, webmanifest, txt` (trừ `404.html`, `sw.js`, `workbox-*.js`).
- `manifestTransforms` đổi `index.html` → `/` và `/x.html` → `/x`. Lý do: Cloudflare Pages trả 308 cho `/x.html`; precache không được lưu redirect.
- `navigateFallback: '/'`: URL này phải đã có trong precache (hiện có).
- Giới hạn một file 15MB (`canvaskit.wasm` ~8MB). Precache hiện 40 URL, ~11,2MB.

### 3.2 Cập nhật an toàn

Cấu hình **không** có `skipWaiting` và `clientsClaim`. Bản mới nằm ở trạng thái `waiting` cho đến khi app gọi `applyUpdateIfSafe()` ở điểm an toàn.

```mermaid
sequenceDiagram
    participant App as React app (web-boot)
    participant WB as Workbox (window)
    participant SW as sw.js (waiting)
    App->>WB: register('/sw.js')
    WB->>SW: install + precache bản mới
    SW-->>WB: event 'waiting' (không tự kích hoạt)
    WB-->>App: hasWaitingUpdate() = true
    Note over App: Chỉ tại điểm an toàn:<br/>Trang chủ mount, cold start, khu phụ huynh
    App->>WB: applyUpdateIfSafe() → messageSkipWaiting()
    SW-->>WB: event 'controlling'
    WB-->>App: location.reload() (chỉ khi isUpdate)
```

Điểm an toàn: màn Trang chủ (mount), cold start, khu phụ huynh. **Không** gọi giữa bài học hoặc trò chơi.

### 3.3 Điều kiện offline

- Mở lần đầu cần mạng. Sau đó app chạy offline từ Cache Storage.
- Xóa icon trên màn hình chính hoặc đổi origin làm mất dữ liệu localStorage. Chi tiết và cách sao lưu: [deployment-guide.md](./deployment-guide.md) (mục hướng dẫn phụ huynh, kế hoạch P6).

## 4. Header và CSP

Nguồn: `public/_headers` (Cloudflare Pages áp dụng). Tóm tắt:

| Header | Giá trị chính | Lý do |
|---|---|---|
| `Content-Security-Policy` | `default-src 'self'`; `script-src 'self' 'wasm-unsafe-eval'` + hash inline; `img-src 'self' data: blob:`; `media-src 'self' blob:`; `frame-ancestors 'none'`; `base-uri 'none'`; `form-action 'none'` | Không bên thứ ba; CanvasKit cần `wasm-unsafe-eval`; không inline script |
| `X-Robots-Tag` | `noindex, nofollow` (cũng có `<meta name="robots">`) | URL công khai nhưng không lập chỉ mục |
| `Referrer-Policy` | `no-referrer` | Không lộ URL |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | Không cần quyền |
| `Cache-Control` | `/sw.js` no-cache; `/_expo/static/*` và `/assets/*` immutable 1 năm | Bản mới SW luôn được kiểm tra; file hash-named cache lâu |

Hash inline script: `build-web.mjs` quét `dist/**/*.html`, tính `sha256` từng `<script>` không có `src`, nối vào `script-src`. Nếu không tìm thấy `script-src` trong `_headers` thì build fail.

**Lưu ý iPadOS:** CSP `'wasm-unsafe-eval'` cần Safari 16+. Nếu iPadOS cũ hơn, xem phương án trong plan (cân nhắc `'unsafe-eval'`).

## 5. Vẽ và tô chữ (Skia)

- `@shopify/react-native-skia` 2.14.0 trên web dùng CanvasKit (`public/canvaskit.wasm`).
- Spike hiện tại: `WithSkiaWeb` với `opts={{ locateFile: f => '/' + f }}`, render sau mount, import canvas bằng `getComponent={() => import(...)}`.
- Kế hoạch P2: **một loader Skia duy nhất**, mọi module chạm Skia nằm trong `src/features/tracing/skia/` và chỉ load lazy. Kiểm tra: `grep -rln "react-native-skia" src` chỉ trả về host `tracing-canvas-host*.tsx` và thư mục `skia/`.
- Gesture: `react-native-gesture-handler` v3, `maxPointers(1)`. Ngón thứ hai bị bỏ qua (không fail nét).
- Vệt mực: Reanimated shared value + `Skia.PathBuilder`, bật bằng `inkEnabled`.

Engine chấm nét (kế hoạch P2) là hàm thuần TS, port từ `code/trace-engine.js` trong gói data, có `cancel()` và auto-continue.

## 6. Âm thanh (kế hoạch P1, đã probe ở spike)

Hai backend được probe trong spike:

| Backend | Cách | Trạng thái |
|---|---|---|
| `expo` | `expo-audio` (HTMLAudioElement trên web) | Đã probe, chờ kết quả iPad |
| `webaudio` | Một `AudioContext` dùng chung, resume trong gesture, `decodeAudioData` | Đã probe, chờ kết quả iPad |

Quyết định backend cho P1 chờ kết quả GO items a–e trên iPad (xem [roadmap](./project-roadmap.md#milestones)).

Thiết kế đích (kế hoạch P1):

- Hai kênh: **sfx** (bắn rồi quên) và **voice** (độc quyền, latest-wins).
- **Generation token**: `stopAll()` tăng token; mọi timer và bước chuỗi kiểm token trước khi phát.
- `play()` reject → đánh dấu `needsUnlock`; unlock lại ở lần chạm kế.
- Mọi lần chạm chạy `addUserGestureUnlock()` (đã có trong `web-boot`).
- `navigator.audioSession.type = 'playback'` (Safari 16.4+, đã set).

## 7. Lưu trữ tiến độ (kế hoạch P1)

| Thành phần | Thiết kế |
|---|---|
| Kho | zustand `persist` + AsyncStorage; web dùng localStorage. Tên khóa `abc-progress`, `version: 1` |
| Hydrate | Timeout ~3s; kiểm lại `hasHydrated()` sau khi subscribe |
| Lỗi parse/migrate | Copy chuỗi gốc sang `abc-progress.backup.<ts>`; hiện màn khôi phục; **không** tự tạo profile mặc định |
| Version cao hơn hiện tại | Chỉ đọc (read-only) + thông báo "Cần cập nhật app" |
| Chuẩn hóa | `normalizeProfile()` điền giá trị mặc định mỗi lần hydrate; `sanitizeProgress(content)` bỏ id lạ |
| Idempotency | `appliedSessions` (ring ~20 id) để kết quả bài/game không ghi hai lần |
| Thời gian dùng | Theo thiết bị (`device.dailySeconds`), không theo hồ sơ |

Đổi shape dữ liệu phải: tăng `version`, viết migrate, thêm golden fixture trong test.

## 8. Chẩn đoán (diagnostics)

- `diag-log.ts`: ring buffer 200 dòng, lưu `localStorage['abc-diag']`.
- Bắt tự động: `error`, `unhandledrejection`, `console.error`, `console.warn`, `securitypolicyviolation`, `visibilitychange`, `pageshow`.
- SW lifecycle: `installed`, `waiting`, `controlling`, `registered`.
- Hiển thị: `DiagOverlay` chỉ khi có `?debug=1`: BUILD_ID, `caches.keys()`, `storage.estimate()`, `navigator.serviceWorker.controller`.
- BUILD_ID = `<git short sha | nogit>-<yyyymmdd>`, đưa vào app qua `EXPO_PUBLIC_BUILD_ID`.

Kế hoạch P5: toggle diagnostics ẩn trong khu phụ huynh (chạm 5 lần vào BUILD_ID).

## 9. Nội dung (kế hoạch P0–P1)

```
abc-app-data.zip (gitignored, đặt trong data-source/)
   │  scripts/import-content-package.mjs
   │   - sha256 zip, giải nén tạm
   │   - bỏ entry có '..', đường dẫn tuyệt đối, symlink
   │   - chỉ nhận content/*.json và asset khớp allow-list
   │   - verify sha256 (prefix 16 hex) theo manifest.json
   ▼
content/*.json + content/import-info.json   (commit vào repo)
   │  scripts/generate-asset-registry.mjs
   │   - gom mọi chuỗi "assets/..." trong JSON; kiểm allow-list và tồn tại
   ▼
src/content/asset-registry.generated.ts     (require() tĩnh cho Metro)
   │
   ▼
content-loader / validator  →  màn học, game, sticker
```

Allow-list đường dẫn:

```
^assets/(audio/(letters|words|numbers|prompts|sfx|feedback|stickers)|images/(words|feedback|badges)|stickers)/[a-z0-9-]+\.(png|mp3)$
```

Test `content-integrity.test.ts` (kế hoạch) kiểm asset trong registry, `confusableWith` và `unlock.lessonId` tồn tại, số lượng 29 chữ / 11 số / 35 sticker / 137 nét.

## 10. Build và deploy

| Bước | Lệnh | Việc làm |
|---|---|---|
| 1 | `npm run build:web` | `BUILD_ID`; xóa `dist/`; `expo export -p web` (static); `workbox generateSW`; hash inline script; kiểm file bắt buộc |
| 2 | `npm run build:web:prod` | Như trên + fail nếu có `dist/dev` |
| 3 | `npm run serve:dist` | Giả lập CF Pages ở `:3000` |
| 4 | `npm run tunnel` | `cloudflared` quick tunnel → HTTPS cho iPad thử |
| 5 | `npm run deploy:preview` | Build + `wrangler pages deploy dist --branch preview` |
| 6 | `npm run deploy:prod` | `npm audit --omit=dev` + build prod + deploy `--branch main` |

Chi tiết lệnh và kiểm tra sau deploy: [deployment-guide.md](./deployment-guide.md).

Các file bắt buộc có trong `dist/` (kiểm bởi `build-web.mjs`): `index.html`, `_headers`, `robots.txt`, `404.html`, `manifest.webmanifest`, `canvaskit.wasm`, `sw.js`.

## 11. Route

| Route | Trạng thái | Ghi chú |
|---|---|---|
| `/` | Có (tạm) | Trang chủ tạm; kế hoạch P1 thành màn 01 (chào mừng) |
| `/dev/spike` | Có (spike) | Xóa cuối P2 |
| Các route học, game, phần thưởng, phụ huynh | Kế hoạch | Xem [codebase-summary.md](./codebase-summary.md#6-cấu-trúc-dự-kiến-theo-plan) |

## 12. Quyết định kiến trúc và lệch so với plan

| # | Quyết định | Lý do | Nơi ghi |
|---|---|---|---|
| 1 | `+html.tsx` dùng `useServerDocumentContext()` để render `headNodes`/`bodyNodes` | SDK 58 yêu cầu; nếu không, HTML không có script và style của bundle | Đây |
| 2 | Hash inline script được thêm vào CSP lúc build | Expo export có script inline; CSP không cho `unsafe-inline` | Đây, [deployment-guide.md](./deployment-guide.md) |
| 3 | `navigateFallback: '/'` thay vì `/index.html` | URL phải đã có trong precache sau `manifestTransforms` | Đây |
| 4 | Dùng script giả lập CF Pages thay gói `serve` | Kiểm được `_headers`, 308, 404 giống CF | Đây, [codebase-summary.md](./codebase-summary.md) |
| 5 | Không có `skipWaiting`/`clientsClaim` | Không đổi bản giữa bài | Đây |

## 13. Giới hạn đã biết

- Chưa kiểm trên Safari iPad thật: audio, offline, update, mở từ icon (đang chờ user test).
- Chưa cấu hình ESLint và jest (kế hoạch P0 bước 5).
- Web không có UI thread thật (Reanimated chạy trên JS): giữ tiến độ tô ngoài React state.
- Giọng đọc edge-tts không chính thức: chỉ dùng trong gia đình.

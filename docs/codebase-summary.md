# Tóm tắt codebase

> Cập nhật: 2026-12-14 · Trạng thái: Phase 0 (spike PWA + nền tảng build/deploy). Tổng ~1.070 dòng trong `src/`, `scripts/`, `public/_headers` (đo bằng `wc -l`).

**Lưu ý:** tài liệu này tổng hợp từ việc đọc source trực tiếp. Chưa sinh `repomix-output.xml` (xem mục 7).

## 1. Cấu trúc thư mục hiện tại

```
abc-app/
├── src/
│   ├── app/                      # Expo Router: mỗi file = 1 route
│   │   ├── _layout.tsx           # Root: GestureHandlerRootView + Stack + bootWeb() + DiagOverlay
│   │   ├── +html.tsx             # Khung HTML static (meta, manifest, style; không inline script)
│   │   ├── index.tsx             # Trang chủ tạm (điểm an toàn gọi applyUpdateIfSafe)
│   │   └── dev/spike.tsx         # SPIKE: route thử Skia + audio (xóa cuối P2)
│   ├── dev-spike/                # SPIKE: code thử nghiệm (xóa cuối P2)
│   │   ├── spike-trace-canvas.tsx          # Canvas Skia + pan gesture + vệt mực
│   │   ├── spike-trace-canvas-host.tsx     # Host native
│   │   ├── spike-trace-canvas-host.web.tsx # Host web: WithSkiaWeb lazy load canvaskit.wasm
│   │   ├── spike-audio-backends.ts         # 2 backend audio: expo-audio và Web Audio
│   │   ├── spike-audio-probe-panel.tsx     # Bảng test GO items audio a–e
│   │   └── spike-letter-c-stroke.ts        # Nét chữ "c" mẫu
│   └── features/
│       ├── pwa/
│       │   ├── web-boot.ts / web-boot.web.ts               # Boot web: diag, chặn zoom, audioSession, unlock, đăng ký SW
│       │   ├── sw-update-manager.ts / .web.ts              # Workbox: đăng ký SW, applyUpdateIfSafe()
│       └── diagnostics/
│           ├── diag-log.ts                                 # Ring buffer 200 dòng, localStorage 'abc-diag'
│           └── diag-overlay.tsx                            # Badge DBG, chỉ khi ?debug=1
├── public/                       # Copy nguyên trạng ra dist/ (static)
│   ├── _headers                  # Header CF Pages: CSP, noindex, cache
│   ├── manifest.webmanifest      # PWA manifest (lang vi, standalone, portrait)
│   ├── robots.txt                # Disallow: /
│   ├── 404.html                  # Trang 404 cho Cloudflare Pages
│   ├── canvaskit.wasm            # CanvasKit (~8MB) cho Skia web
│   └── icons/                    # icon-192, icon-512, maskable-512, apple-touch-icon-180
├── scripts/                      # Node .mjs (không dùng Python)
│   ├── build-web.mjs             # BUILD_ID → expo export → workbox → hash inline script vào CSP
│   ├── serve-dist-like-cloudflare-pages.mjs  # Giả lập CF Pages local (_headers, 308, 404)
│   └── generate-pwa-icons.mjs    # Sinh public/icons từ mascot (sharp)
├── assets/                       # Asset nguồn cho Metro
│   ├── audio/letters/c.mp3, prompts/letter-is.mp3, sfx/tap.mp3   # Clip spike (copy tay)
│   ├── images/                   # icon, splash, favicon, feedback/mascot-happy.png (template + spike)
│   └── expo.icon/                # Icon template của Expo (iOS) — chưa dùng cho web
├── docs/                         # Tài liệu (thư mục này)
├── plans/                        # Plan MVP + reports (brainstorm)
├── .claude/                      # Rules, agents, skills của Claude Code
├── workbox-config.cjs            # Cấu hình generateSW
├── app.json                      # Cấu hình Expo (web.output static, plugins, typedRoutes, reactCompiler)
├── tsconfig.json                 # strict + noUncheckedIndexedAccess + resolveJsonModule + alias @/*
├── package.json / package-lock.json
├── expo-env.d.ts                 # Do Expo sinh (gitignored)
├── AGENTS.md / CLAUDE.md         # Hướng dẫn cho AI agent
└── README.md                     # Tổng quan, lệnh, trạng thái spike
```

## 2. Vai trò từng module

| Module | Vai trò | Ghi chú |
|---|---|---|
| `src/app/_layout.tsx` | Gốc app: gesture root, Stack, boot web 1 lần, overlay debug | `bootWeb()` chạy trong `useEffect` |
| `src/app/+html.tsx` | Khung HTML static, chạy ở Node lúc export | Dùng `useServerDocumentContext()` (SDK 58 bắt buộc để render script/style); không có `<script>` inline |
| `src/app/index.tsx` | Trang chủ tạm; import `spike-audio-backends` để tap đầu tiên unlock audio | Gọi `applyUpdateIfSafe()` lúc mount |
| `src/features/pwa/web-boot.web.ts` | Chặn `gesturestart`/`gesturechange`, set `audioSession.type='playback'`, chạy unlock handler mỗi `touchend`/`pointerup`/`keydown`, đăng ký SW | File `web-boot.ts` (không đuôi `.web`) là no-op cho native |
| `src/features/pwa/sw-update-manager.web.ts` | `Workbox('/sw.js')`; ghi trạng thái waiting; `applyUpdateIfSafe()` gọi `messageSkipWaiting()` hoặc `wb.update()` | Không gọi `skipWaiting` tự động; `__DEV__` thì không đăng ký |
| `src/features/diagnostics/diag-log.ts` | `diag(...)` ghi ring buffer 200 dòng; bắt `error`, `unhandledrejection`, `console.error/warn`, `securitypolicyviolation` | Lỗi ghi localStorage bị nuốt, không làm vỡ app |
| `src/features/diagnostics/diag-overlay.tsx` | Badge DBG + panel: BUILD_ID, `caches.keys()`, `storage.estimate()`, trạng thái SW | Chỉ render khi `?debug=1` |
| `src/dev-spike/*` | Thử nghiệm Skia, audio; không phải code sản phẩm | Xóa cuối P2 |
| `scripts/build-web.mjs` | Quy trình build web (xem [deployment-guide.md](./deployment-guide.md)) | `--prod` fail nếu còn `dist/dev` |
| `scripts/serve-dist-like-cloudflare-pages.mjs` | Server local bắt chước CF Pages | Chặn path traversal; `/x.html` → 308 `/x` |
| `workbox-config.cjs` | Precache `dist/**` theo đuôi file; `manifestTransforms` đổi `.html` thành URL sạch | `navigateFallback: '/'` (URL đã precache) |

## 3. Scripts npm

| Lệnh | Việc làm | Trạng thái |
|---|---|---|
| `npm ci` | Cài đúng `package-lock.json` | Có |
| `npm run start` / `start:lan` / `web` | Dev server Expo (LAN cho Expo Go / trình duyệt) | Có |
| `npm run typecheck` | `tsc --noEmit` | Có |
| `npm run lint` | `expo lint` | Có trong script; cấu hình ESLint đầy đủ là bước P0 (chưa xác minh) |
| `npm run icons:pwa` | Sinh icon PWA | Có |
| `npm run build:web` / `build:web:prod` | Build static + SW + CSP hash | Có |
| `npm run serve:dist` | Phục vụ `dist/` ở `:3000` | Có |
| `npm run tunnel` | `cloudflared tunnel --url http://localhost:3000` | Có |
| `npm run deploy:preview` | Build + deploy branch `preview` | Có (cần token) |
| `npm run deploy:prod` | `npm audit --omit=dev` + build prod + deploy `main` | Có (cần token) |
| `npm test`, `content:import`, `content:registry` | Unit test, import gói data, sinh registry | Kế hoạch (P0–P1) |

## 4. Phụ thuộc chính

| Nhóm | Gói (phiên bản trong package.json) |
|---|---|
| Nền | `expo ~58.1.3`, `react 19.3.0`, `react-native 0.88.2`, `expo-router ~58.1.0` |
| Vẽ và cử chỉ | `@shopify/react-native-skia 2.14.0`, `react-native-gesture-handler ~3.3.0`, `react-native-reanimated 4.7.1`, `react-native-worklets 0.13.0` |
| Âm thanh | `expo-audio ~58.0.12` |
| PWA | `workbox-window ^7.4.1` (runtime); `workbox-cli 7.4.1` (dev, exact) |
| Deploy | `wrangler 4.173.1`, `cloudflared 0.9.0`, `sharp 0.35.6` (dev, exact) |
| Khác | `expo-image`, `expo-font`, `expo-splash-screen`, `react-native-web ~0.21.4`, `react-native-safe-area-context`, `react-native-screens` |

**Dependency thừa (template Expo, chưa dùng trong `src/`):** `@expo/ui`, `expo-glass-effect`, `expo-symbols`, `expo-web-browser`, `expo-linking`, `expo-device`, `expo-system-ui`, `expo-status-bar`. Cân nhắc gỡ khi làm bước 5 của P0 (theo YAGNI). Đây là ghi nhận, chưa phải quyết định.

Chưa có trong package.json (theo plan P0): `@expo-google-fonts/baloo-2`, `@expo-google-fonts/nunito`, `expo-haptics`, `react-native-svg`, `@react-native-async-storage/async-storage`, `zustand`, `jest-expo`, `jest`, ESLint.

## 5. Tệp cấu hình quan trọng

| File | Điểm cần biết |
|---|---|
| `app.json` | `web.output: "static"`; `experiments.typedRoutes` và `reactCompiler` bật; plugin `expo-audio`, `expo-asset`; `scheme: abcapp`; còn một số giá trị template (icon Android, `ios.icon` trỏ `assets/expo.icon`) |
| `tsconfig.json` | Kế thừa `expo/tsconfig.base`; alias `@/*` → `src/*`, `@/assets/*` → `assets/*` |
| `public/_headers` | CSP, `Referrer-Policy`, `X-Robots-Tag`, cache immutable cho `/_expo/static/*` và `/assets/*`; `/sw.js` no-cache. `build-web.mjs` thêm hash inline script vào `script-src` lúc build |
| `.gitignore` | Chặn `.env*`, `.wrangler/`, `.expo/`, `dist/`, `node_modules/`, `data-source/`, `*.zip`, `expo-env.d.ts`, native folders |

## 6. Cấu trúc dự kiến (theo plan)

| Thư mục | Phase | Nội dung |
|---|---|---|
| `content/` | P0 | 8 file JSON + `import-info.json` (do importer sinh) |
| `src/content/` | P0–P1 | `asset-registry.generated.ts`, loader, validator, ref resolver, integrity test |
| `src/design-system/` | P0–P1 | `tokens.ts` (từ Figma), `typography.tsx`, components dùng chung |
| `src/features/audio/` | P1 | `audio-player-service` (native), `.web.ts` (nếu chọn Web Audio), unlock |
| `src/features/feedback/`, `progress/`, `learning-map/`, `session-timer/`, `parent-gate/` | P1–P5 | Phản hồi, tiến độ, bản đồ, giới hạn thời gian, cổng |
| `src/features/tracing/` | P2 | Evaluator thuần TS + `skia/` (chỉ load lazy) |
| `src/features/games/` | P3 | Generator, reducer, hook phiên |
| `src/features/rewards/` | P2–P4 | Quy tắc sao, streak, sticker, hàng đợi ăn mừng |
| `src/app/(child)/`, `src/app/parent/` | P1–P5 | Route học, game, phần thưởng, khu phụ huynh |
| `scripts/` | P0–P6 | `import-content-package.mjs`, `generate-asset-registry.mjs` |
| `docs/design-system/figma-snapshots/` | P0 | Snapshot 1 lần của 13 màn + node `0:1` |

## 7. Ghi nhận về công cụ tổng hợp

- Quy trình chuẩn của dự án yêu cầu chạy `repomix` để sinh `repomix-output.xml`. Lần này lệnh `npx repomix@latest` không được phép chạy (chặn bởi permission của phiên, vì tải package không ghim version). Chưa có `repomix-output.xml`.
- Cần: ghim version repomix (exact) trong devDependencies hoặc chạy bằng một phiên bản đã ghim, rồi làm mới tài liệu này.

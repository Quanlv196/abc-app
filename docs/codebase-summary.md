# Tóm tắt codebase

> Cập nhật: 2026-12-14 · Trạng thái: Phase 0 xong phần setup, Phase 1 Implemented (chờ QA iPad). `src/` có 91 file (đếm bằng `find`).

Tài liệu tổng hợp từ việc đọc source trực tiếp. Chưa sinh `repomix-output.xml` (xem mục 6).

## 1. Cấu trúc thư mục

```
abc-app/
├── src/
│   ├── app/                        # Expo Router: mỗi file = 1 route
│   │   ├── _layout.tsx             # Root: fonts, boot web, StandaloneGuard → HydrationGate → Stack
│   │   ├── +html.tsx               # Khung HTML static (không inline script)
│   │   ├── index.tsx               # 01 Chào mừng (`/`)
│   │   ├── profiles.tsx            # 02 Chọn bé (`/profiles`)
│   │   ├── coming-soon.tsx         # Placeholder "Sắp có rồi!"
│   │   ├── (child)/                # Khu học: cần active profile
│   │   │   ├── _layout.tsx         # Không có profile → redirect `/profiles`
│   │   │   ├── home.tsx            # 03 Trang chủ (`/home`)
│   │   │   ├── letters/index.tsx   # 04 Bản đồ chữ (`/letters`)
│   │   │   ├── letters/[id].tsx    # 05 Học một chữ
│   │   │   ├── numbers/index.tsx   # Bản đồ số (`/numbers`)
│   │   │   └── numbers/[id].tsx    # 07 Học một số
│   │   └── dev/spike.tsx           # SPIKE (xóa cuối P2)
│   ├── content/                    # Lớp nội dung (đọc content/*.json)
│   │   ├── content-types.ts        # Kiểu: LetterItem, NumberItem, AudioClip, FeedbackContent...
│   │   ├── content-loader.ts       # getLetters, getNumbers, getPrompt, getFeedback
│   │   ├── content-validator.ts    # Kiểm shape bằng tay (letterErrors, numberErrors, validateItems)
│   │   ├── content-ref-resolver.ts # Ref chuỗi → clip (prompts.*, sfx.*, item.*)
│   │   ├── asset-registry.generated.ts  # SINH TỰ ĐỘNG: path → require() tĩnh
│   │   └── *.test.ts               # content-integrity, content-loader, content-ref-resolver
│   ├── design-system/              # Token và component dùng chung
│   │   ├── tokens.ts               # Màu, font, radius, shadow, spacing, size (từ Figma 0:1)
│   │   ├── typography.tsx          # AppText (variant từ typeScale)
│   │   ├── use-press-feedback.ts   # Tap sfx + haptic (native) khi nhấn
│   │   └── components/             # 10 component, xem design-system/components.md
│   ├── features/                   # Logic theo tính năng (không import route)
│   │   ├── audio/                  # Audio 2 kênh, unlock, backend native/web
│   │   ├── feedback/               # playFeedback, chọn voice không lặp
│   │   ├── progress/               # Store, hydrate, backup, recovery, sanitize, fixture
│   │   ├── pwa/                    # Boot web, SW update, standalone guard
│   │   ├── learning-map/           # Lưới bản đồ chữ/số, layout ô
│   │   ├── learning-item/          # Glyph card, từ tô sáng, lưới đếm vật
│   │   ├── home/                   # HomeEntryCard (4 mục trang chủ)
│   │   ├── navigation/             # Href của route index lồng nhau
│   │   └── diagnostics/            # diag-log (ring buffer), diag-overlay (?debug=1)
│   ├── lib/use-is-client.ts        # useSyncExternalStore: false lúc hydrate, true ở client
│   └── dev-spike/                  # SPIKE: Skia, audio probe (xóa cuối P2)
├── content/                        # JSON nội dung đã import (commit vào repo)
│   ├── manifest.json, import-info.json
│   ├── letters.json (29), numbers.json (11), games.json, rewards.json
│   ├── feedback.json, collection.json, tracing.json
├── assets/
│   ├── audio/                      # letters, numbers, prompts, sfx, feedback, stickers, words
│   ├── images/, stickers/          # Ảnh nội dung (mascot, feedback, badges)
│   └── expo.icon/                  # Icon template (chưa dùng cho web)
├── data-source/                    # Zip gói data (gitignored)
├── scripts/                        # Node .mjs
│   ├── import-content-package.mjs  # Zip → content/ + assets (allow-list, sha256, zip-slip)
│   ├── content-asset-allow-list.mjs # Regex allow-list duy nhất (importer + registry)
│   ├── generate-asset-registry.mjs # content/*.json → asset-registry.generated.ts
│   ├── generate-ui-tap-sounds.mjs  # Sinh assets/audio/ui/tap-soft.wav (âm tap của nút)
│   ├── build-web.mjs               # BUILD_ID → expo export → workbox → hash CSP
│   ├── serve-dist-like-cloudflare-pages.mjs
│   └── generate-pwa-icons.mjs
├── public/                         # Copy nguyên trạng ra dist/ (_headers, manifest, robots...)
├── docs/                           # Tài liệu
├── plans/                          # Plan MVP và reports
└── .claude/                        # Rules, agents, skills của Claude Code
```

## 2. Vai trò module chính

| Module | Vai trò | Ghi chú |
|---|---|---|
| `src/app/_layout.tsx` | Gốc: fonts, boot web, audio unlock, `StandaloneGuard` → `HydrationGate` → `Stack` | Overlay debug chỉ với `?debug=1` |
| `src/app/index.tsx` | Màn 01: "Bắt đầu" mở khóa audio, có thể áp dụng SW update một lần | Điểm an toàn cho SW update |
| `src/app/profiles.tsx` | Màn 02: chọn bé, tối đa 3 hồ sơ | "Khu phụ huynh" → `/coming-soon` (P5) |
| `src/app/(child)/_layout.tsx` | Chặn khu học khi chưa có active profile | Redirect `/profiles` |
| `src/content/content-loader.ts` | Truy cập nội dung đã kiểm tra | `getLetter(id)`, `getNumber(id)` |
| `src/content/content-ref-resolver.ts` | Ref chuỗi (vd `prompts.welcome`, `item.audio`) → clip | Ref không resolve: `diag` + bỏ qua, không throw |
| `src/features/audio/create-audio-player-service.ts` | Logic 2 kênh, generation/voice/owner token | Không import React; nhận `AudioBackend` |
| `src/features/audio/use-screen-audio.ts` | Hook claim/release audio theo focus màn | Dùng `useIsFocused` của expo-router |
| `src/features/audio/web-audio-backend.ts` | Web Audio: 1 AudioContext, buffer cache, resume ≤ 300 ms | Chỉ `audio-player-service.web.ts` import |
| `src/features/feedback/feedback-player.ts` | sfx + voice `random_no_repeat` sau 250 ms | `runLater` nên rời màn là hủy |
| `src/features/progress/progress-store.ts` | Store zustand persist `abc-progress` v1 | `merge` và `onRehydrateStorage` quyết định recovery |
| `src/features/progress/guarded-progress-storage.ts` | Ghi bị chặn khi read-only; backup raw | `MAX_RAW_BACKUPS = 5` |
| `src/features/progress/hydration-gate.tsx` | Chặn app đến khi hydrate xong | Timeout 3 s |
| `src/features/progress/progress-recovery-*.ts(x)` | Màn khôi phục và các thao tác | Restore backup, dán JSON, bắt đầu lại |
| `src/features/pwa/standalone-guard.tsx` | Web: chỉ chạy từ icon Màn hình chính | Quyết định một lần mỗi page load |
| `src/features/navigation/index-route-hrefs.ts` | Href `/letters`, `/numbers` ép kiểu `Href` | Xem [system-architecture.md](./system-architecture.md#typed-routes) |
| `src/features/diagnostics/diag-log.ts` | Ring buffer 200 dòng, `localStorage['abc-diag']` | Bắt error, unhandledrejection, CSP, visibility, pageshow |
| `src/features/pwa/sw-update-manager.web.ts` | Workbox: đăng ký SW, `applyUpdateIfSafe()` | Không `skipWaiting` tự động |
| `src/design-system/tokens.ts` | Nguồn token duy nhất | Shadow đặc qua `solidShadow()` (chuỗi `boxShadow`) |
| `scripts/import-content-package.mjs` | Importer gói data | Liệt kê zip trước khi giải nén |
| `scripts/generate-ui-tap-sounds.mjs` + `src/features/audio/app-sound-assets.ts` | Âm tap do app tự sinh (WAV) + lookup `getAudioModule` | Ngoài gói nội dung, import không ghi đè |
| `scripts/generate-asset-registry.mjs` | Sinh registry từ JSON | Lỗi nếu asset không có trong allow-list hoặc trên đĩa |

File có hậu tố `.web.ts(x)` là bản web; file không có hậu tố là bản native hoặc no-op. Quy ước chi tiết: [code-standards.md](./code-standards.md).

## 3. Scripts npm

| Lệnh | Việc làm | Ghi chú |
|---|---|---|
| `npm ci` | Cài đúng `package-lock.json` | |
| `npm run start` / `start:lan` / `web` | Dev server Expo | Dev: Expo Go (best-effort) hoặc trình duyệt |
| `npm run typecheck` | `tsc --noEmit` | Phải pass trước commit |
| `npm run lint` | `expo lint` | 0 error; 8 warning `require()` trong test (có chủ ý) |
| `npm test` | `jest` (preset jest-expo) | Chỉ quét `src/**/*.test.ts(x)` |
| `npm run content:import` | `node scripts/import-content-package.mjs data-source/abc-app-data-v1.3.0.zip` | Cần zip ở `data-source/` (không commit) |
| `npm run content:registry` | Sinh `src/content/asset-registry.generated.ts` | Chạy sau khi đổi `content/` hoặc `assets/audio` |
| `npm run icons:pwa` | Sinh icon PWA từ mascot | |
| `npm run build:web` / `build:web:prod` | Build static + SW + hash CSP | `--prod` fail nếu còn `dist/dev` |
| `npm run serve:dist` | Phục vụ `dist/` ở `:3000` | Giả lập Cloudflare Pages |
| `npm run tunnel` | `cloudflared tunnel --url http://localhost:3000` | Mở trên iPad |
| `npm run deploy:preview` | Build + deploy branch `preview` | Cần token Cloudflare |
| `npm run deploy:prod` | `npm audit --omit=dev` + build prod + deploy `main` | Cần token Cloudflare |

## 4. Nội dung và kiểm thử

| Thành phần | Số lượng (theo `content/manifest.json`) |
|---|---|
| Chữ cái (`letters.json`) | 29 |
| Số (`numbers.json`) | 11 (0–10) |
| Sticker | 35 |
| Nét tô (`tracing.json`) | 137 |
| Audio | 163 file (prompts 19, sfx 10, feedback voices 30, sticker voices 35) |

| Test file | Phạm vi |
|---|---|
| `src/content/content-integrity.test.ts` | Số lượng nội dung, `confusableWith`, `unlock.lessonId`, asset trong registry tồn tại |
| `src/content/content-loader.test.ts`, `content-ref-resolver.test.ts` | Truy cập nội dung, resolve ref |
| `src/features/audio/audio-player-service.test.ts` | Thứ tự voice, cancel, token |
| `src/features/feedback/pick-voice-no-repeat.test.ts` | Không lặp voice liền kề |
| `src/features/progress/*.test.ts` | Hydrate, recovery, normalize/sanitize, actions, fixture v1, ngày local |
| `src/features/learning-map/map-node-layout.test.ts`, `learning-item/highlighted-word.test.ts` | Layout ô, tô sáng từ |

Số liệu đo ngày 2026-12-14: 12 suite, 72 test pass.

## 5. Phụ thuộc chính

| Nhóm | Gói (theo `package.json`) |
|---|---|
| Nền | `expo ~58.1.3`, `react 19.3.0`, `react-native 0.88.2`, `expo-router ~58.1.0`, `typescript ~6.0.3` |
| Trạng thái và lưu trữ | `zustand ^5.1.0`, `@react-native-async-storage/async-storage 2.2.0` |
| Âm thanh, rung | `expo-audio ~58.0.12`, `expo-haptics ~58.0.8`, `expo-asset ~58.0.21` |
| Vẽ và cử chỉ | `@shopify/react-native-skia 2.14.0`, `react-native-gesture-handler ~3.3.0`, `react-native-reanimated 4.7.1`, `react-native-svg 15.16.0` |
| Font và hình | `@expo-google-fonts/baloo-2`, `@expo-google-fonts/nunito`, `expo-image`, `expo-font` |
| PWA | `workbox-window ^7.4.1` (runtime); `workbox-cli 7.4.1` (dev, exact) |
| Test và lint | `jest 30.5.2`, `jest-expo 58.0.16`, `eslint ^9`, `eslint-config-expo ~58.0.4` |
| Deploy | `wrangler 4.173.1`, `cloudflared 0.9.0`, `sharp 0.35.6` (dev, exact) |

**Dependency chưa dùng trong `src/` (template Expo):** `@expo/ui`, `expo-glass-effect`, `expo-symbols`, `expo-web-browser`, `expo-linking`, `expo-device`, `expo-system-ui`, `expo-status-bar`. Cân nhắc gỡ theo YAGNI. Đây là ghi nhận, chưa phải quyết định.

## 6. Ghi nhận công cụ tổng hợp

- Quy trình chuẩn yêu cầu `repomix` tạo `repomix-output.xml`. Chưa chạy: `npx repomix@latest` tải package không ghim version nên bị chặn trong phiên. Cần ghim version (exact) rồi làm mới mục này.

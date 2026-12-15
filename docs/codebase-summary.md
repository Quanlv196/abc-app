# Tóm tắt codebase

> Cập nhật: 2026-12-15 · Trạng thái: Phase 0–1 xong (chờ QA iPad). Phase 2 code xong (tô chữ, màn 09, sao lưu tối thiểu; chưa deploy, chưa QA iPad). Phase 3 code xong (trò chơi 08 và hub `/games`; chưa deploy, chưa QA iPad). Phase 4 code xong (sticker, streak, màn 12–13; chưa deploy, chưa QA iPad). `src/` có 160 file (đếm bằng `find`).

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
│   │   │   ├── numbers/[id].tsx    # 07 Học một số
│   │   │   ├── trace/[id].tsx      # 06 Tô chữ/số (chữ: thường → hoa; số: ×2)
│   │   │   ├── games/index.tsx     # Hub trò chơi (`/games`, 3 thẻ từ content)
│   │   │   ├── games/listen-choose.tsx # 08 Nghe và chọn (`?gameId=`)
│   │   │   ├── games/count-choose.tsx  # 08 Đếm và chọn (`?gameId=`)
│   │   │   ├── lesson-complete.tsx # 09 Hoàn thành bài (`?id=` hoặc `?gameId=`; sao, "Mở quà" khi có sticker, tiếp/bản đồ hoặc hub)
│   │   │   └── stickers/
│   │   │       ├── index.tsx       # 12 Bộ sưu tập (`/stickers`, x/35)
│   │   │       └── new.tsx         # 13 Nhận sticker mới (`/stickers/new`)
│   │   └── backup.tsx              # Sao lưu/khôi phục tiến độ (ẩn: chạm mascot 5 lần ở 01)
│   ├── content/                    # Lớp nội dung (đọc content/*.json)
│   │   ├── content-types.ts        # Kiểu: LetterItem, NumberItem, AudioClip, FeedbackContent...
│   │   ├── content-loader.ts       # getLetters, getNumbers, getStickers, getSticker, getPrompt, getFeedback
│   │   ├── content-validator.ts    # Kiểm shape bằng tay (letterErrors, numberErrors, validateItems)
│   │   ├── content-ref-resolver.ts # Ref chuỗi → clip (prompts.*, sfx.*, item.*, sticker.nameAudio, voice lesson/sticker/milestone)
│   │   ├── rewards-content-types.ts # Kiểu rewards.json: StickerDef, StickerUnlock (7 loại), StickerCategory
│   │   ├── asset-registry.generated.ts  # SINH TỰ ĐỘNG: path → require() tĩnh
│   │   └── *.test.ts               # content-integrity, content-loader, content-ref-resolver
│   ├── design-system/              # Token và component dùng chung
│   │   ├── tokens.ts               # Màu, font, radius, shadow, spacing, size (từ Figma 0:1)
│   │   ├── typography.tsx          # AppText (variant từ typeScale)
│   │   ├── use-press-feedback.ts   # Tap sfx + haptic (native) khi nhấn
│   │   └── components/             # 14 component (gồm answer-card, sticker-cell, new-dot, confetti-burst), xem design-system/components.md
│   ├── features/                   # Logic theo tính năng (không import route)
│   │   ├── audio/                  # Audio 2 kênh, unlock, backend native/web
│   │   ├── feedback/               # playFeedback, chọn voice không lặp
│   │   ├── games/                  # Trò chơi 08: sinh câu hỏi, reducer, hook phiên; components/ (khung, lưới đếm, hàng thẻ)
│   │   ├── progress/               # Store, hydrate, apply-lesson-result, apply-game-result, apply-session-once, progress-backup, recovery, sanitize, fixture
│   │   ├── pwa/                    # Boot web, SW update, standalone guard
│   │   ├── learning-map/           # Lưới bản đồ chữ/số, layout ô
│   │   ├── learning-item/          # Glyph card, từ tô sáng, lưới đếm vật
│   │   ├── home/                   # HomeEntryCard (4 mục trang chủ)
│   │   ├── tracing/                # Tô nét: evaluator thuần, session, primary-pointer; skia/ (Skia)
│   │   ├── rewards/                # Sao (star-rules), streak, luật sticker, apply-rewards, hàng đợi màn 13, dev-reward-actions (chỉ dev)
│   │   ├── navigation/             # Href: route index lồng nhau, /trace, /lesson-complete theo item, game-hrefs (`/games/*`)
│   │   └── diagnostics/            # diag-log (ring buffer), diag-overlay (?debug=1)
│   └── lib/                        # use-is-client (false lúc hydrate), copy-or-share-text (sao lưu)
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
| `src/features/tracing/trace-evaluator.ts` | Đánh giá nét (thuần, không React/Skia) | Port `trace-engine.js`; auto-continue không fail nét kế |
| `src/features/tracing/trace-lesson-session.ts` | Một bài tô: nhiều vòng, tổng lỗi, hint | Gọi evaluator theo vòng |
| `src/features/tracing/use-trace-lesson.ts` | Hook màn 06: input → session, audio, lưu kết quả, chuyển màn 09 | Lưu `applyLessonResult` một lần khi xong bài |
| `src/features/tracing/primary-pointer.ts` | Chỉ nhận một ngón (ngón thứ 2 bị bỏ qua) | Dùng bởi `skia/use-trace-gesture.ts` |
| `src/features/tracing/skia/` | Canvas Skia, glyph path, hoạt ảnh bàn tay gợi ý | Chỉ import qua `tracing-canvas-host*.tsx` |
| `src/features/rewards/star-rules.ts` | `starsFromRule(mistakes, rule)` | Bảng từ `tracing.json` (tô) và `rewards.json` (game, P3) |
| `src/features/progress/apply-lesson-result.ts` | Ghi kết quả bài vào profile active | Idempotent theo `sessionId` (ring 20) |
| `src/features/progress/apply-session-once.ts` | Ghi idempotent theo `sessionId` dùng chung cho bài và game | Ring 20 |
| `src/features/progress/apply-game-result.ts` | Cộng sao của một game vào profile active | Không ghi `lessons`; lỗi sai đã ghi từng lần (`recordConfusion`) |
| `src/features/games/question-generator.ts` | Sinh toàn bộ câu hỏi của một game (thuần, nhận `Rng`) | Cặp âm dễ nhầm `SAME_SOUND` (s/x, d/r) |
| `src/features/games/distractor-picker.ts` | Chọn đáp án nhiễu | `DISTRACTOR_STRATEGY = 'random'` (hằng) |
| `src/features/games/game-session-reducer.ts` | Trạng thái một game (thuần): khóa khi chọn, đếm sai | Lần chọn đầu khóa đồng bộ |
| `src/features/games/use-game-session.ts` | Hook phiên game: tiếng, lưu sai ngay, lưu sao khi xong | Gọi `onComplete` một lần |
| `src/features/navigation/game-hrefs.ts` | Href `/games/*` (kèm `gameId`) và `/lesson-complete` cho game | Hub: `GAMES_HUB_HREF` trong `index-route-hrefs.ts` |
| `src/features/progress/progress-backup.ts` | Xuất JSON tiến độ; nhập = thay toàn bộ, có backup và rollback | Dùng bởi `src/app/backup.tsx` |
| `src/features/rewards/apply-rewards.ts` | Bước thưởng sau mỗi bài/game: streak → sticker mới → hàng đợi | Gọi trong `applySessionOnce`; nạp catalog từ content |
| `src/features/rewards/streak-rules.ts` | `nextStreak(streakDays, lastActiveDate, today)` | Ngày local (`local-date-key.ts`) |
| `src/features/rewards/sticker-unlock-rules.ts` | `evaluateNewStickers(profile, catalog)`: 7 loại `unlock.type` | Loại lạ: `diag`, không mở |
| `src/features/rewards/celebration-queue.ts` | Đầu hàng đợi, ack theo id, `markStickersSeen`, lượt tự mở 13 (trong bộ nhớ) | Dùng bởi 03, 09, 12, 13 |
| `src/features/rewards/dev-reward-actions.tsx` | Nút QA "DEV: …" trên màn 12 | Chỉ dev server: `require` sau `__DEV__` |
| `src/features/progress/sanitize-progress.ts` | Bỏ id nội dung không còn; `pendingCelebrations` chỉ giữ sticker đang sở hữu | Chạy khi hydrate và `replaceAll` |
| `src/design-system/components/sticker-cell.tsx` | Ô sticker: sở hữu / mới / chưa mở | Màn 12 |
| `src/design-system/components/confetti-burst.tsx` | Hình confetti nở một lần, không nhận chạm | Màn 09 và 13 |
| `src/design-system/components/new-dot.tsx` | Chấm hồng "mới" ở góc | Ô 12, thẻ 03 |

File có hậu tố `.web.ts(x)` là bản web; file không có hậu tố là bản native hoặc no-op. Quy ước chi tiết: [code-standards.md](./code-standards.md).

## 3. Scripts npm

| Lệnh | Việc làm | Ghi chú |
|---|---|---|
| `npm ci` | Cài đúng `package-lock.json` | |
| `npm run start` / `start:lan` / `web` | Dev server Expo | Dev: Expo Go (best-effort) hoặc trình duyệt |
| `npm run typecheck` | `tsc --noEmit` | Phải pass trước commit |
| `npm run lint` | `expo lint` | 0 error; 9 warning: 8 `require()` trong test (có chủ ý), 1 eslint-disable thừa ở file sinh tự động |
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
| `src/features/tracing/*.test.ts`, `rewards/star-rules.test.ts` | Evaluator (1 bài, mọi glyph, auto-continue), session, pointer, idle, rules theo độ khó, sao |
| `src/features/progress/apply-lesson-result.test.ts`, `progress-backup.test.ts` | Ghi kết quả bài (idempotent), xuất/nhập sao lưu |
| `src/features/progress/apply-game-result.test.ts` | Cộng sao game (idempotent theo `sessionId`) |
| `src/features/games/*.test.ts` | Sinh câu hỏi (seed), chọn nhiễu, pool đã học, reducer game |
| `src/features/rewards/*.test.ts` | Streak, luật sticker (7 loại), apply-rewards, hàng đợi màn 13 |
| `src/features/audio/audio-player-service.test.ts` (bổ sung) | sfx `screenBound` bị hủy khi rời màn lúc đang tải |

Số liệu đo ngày 2026-12-15 (sau P4): `npm test` 33 suite, 508 test pass; lint 0 error, 9 warning.

## 5. Phụ thuộc chính

| Nhóm | Gói (theo `package.json`) |
|---|---|
| Nền | `expo ~58.1.3`, `react 19.3.0`, `react-native 0.88.2`, `expo-router ~58.1.0`, `typescript ~6.0.3` |
| Trạng thái và lưu trữ | `zustand ^5.1.0`, `@react-native-async-storage/async-storage 2.2.0` |
| Âm thanh, rung | `expo-audio ~58.0.12`, `expo-haptics ~58.0.8`, `expo-asset ~58.0.21` |
| Vẽ và cử chỉ | `@shopify/react-native-skia 2.14.0`, `react-native-gesture-handler ~3.3.0`, `react-native-reanimated 4.7.1`, `react-native-svg 15.16.0` |
| Font và hình | File `.ttf` trong `assets/fonts/` (Baloo 2, Nunito; OFL), `expo-image`, `expo-font` |
| PWA | `workbox-window ^7.4.1` (runtime); `workbox-cli 7.4.1` (dev, exact) |
| Test và lint | `jest 30.5.2`, `jest-expo 58.0.16`, `eslint ^9`, `eslint-config-expo ~58.0.4` |
| Deploy | `wrangler 4.173.1`, `cloudflared 0.9.0`, `sharp 0.35.6` (dev, exact) |

**Dependency chưa dùng trong `src/` (template Expo):** `@expo/ui`, `expo-glass-effect`, `expo-symbols`, `expo-web-browser`, `expo-linking`, `expo-device`, `expo-system-ui`, `expo-status-bar`. Cân nhắc gỡ theo YAGNI. Đây là ghi nhận, chưa phải quyết định.

## 6. Ghi nhận công cụ tổng hợp

- Quy trình chuẩn yêu cầu `repomix` tạo `repomix-output.xml`. Chưa chạy: `npx repomix@latest` tải package không ghim version nên bị chặn trong phiên. Cần ghim version (exact) rồi làm mới mục này.

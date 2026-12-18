# Tóm tắt codebase

> Cập nhật: 2026-12-18 · Trạng thái: Phase 0–1 xong (chờ QA iPad). Phase 2–6 code xong (tô chữ, trò chơi, sticker, khu phụ huynh, PWA hardening; chưa deploy, chưa QA iPad). Hình dạng phase 1–4 code xong (Ghép hình phase 4 commit trên main, preview đã deploy; chưa QA iPad). `src/` có 230 file (`find src -type f`, gồm test và 1 fixture JSON).

Tài liệu tổng hợp từ việc đọc source trực tiếp. Chưa sinh `repomix-output.xml` (xem mục 6).

## 1. Cấu trúc thư mục

```
abc-app/
├── src/
│   ├── app/                        # Expo Router: mỗi file = 1 route
│   │   ├── _layout.tsx             # Root: fonts, boot web, StandaloneGuard → HydrationGate → Stack, overlay debug
│   │   ├── +html.tsx               # Khung HTML static (không inline script)
│   │   ├── index.tsx               # 01 Chào mừng (`/`), hiện dòng build
│   │   ├── profiles.tsx            # 02 Chọn bé (`/profiles`); "Khu phụ huynh" → `/parent/gate?next=manage`
│   │   ├── rest.tsx                # "Nghỉ thôi" (`/rest`): hết giờ học hôm nay
│   │   ├── parent/                 # Khu phụ huynh (ngoài `(child)`)
│   │   │   ├── gate.tsx            # 10 Cổng phụ huynh (`/parent/gate?next=`)
│   │   │   └── report.tsx          # 11 Báo cáo phụ huynh (`/parent/report`)
│   │   └── (child)/                # Khu học: cần active profile, đếm giờ
│   │       ├── _layout.tsx         # Không có profile → `/profiles`; hết giờ → `/rest`; thu phiên phụ huynh
│   │       ├── home.tsx            # 03 Trang chủ (`/home`)
│   │       ├── letters/index.tsx   # 04 Bản đồ chữ (`/letters`)
│   │       ├── letters/[id].tsx    # 05 Học một chữ
│   │       ├── numbers/index.tsx   # Bản đồ số (`/numbers`)
│   │       ├── numbers/[id].tsx    # 07 Học một số
│   │       ├── shapes/index.tsx    # 14 Hình dạng (`/shapes`, 3 cấp, khối trò chơi hình)
│   │       ├── shapes/[id].tsx     # 15 Học một hình (`/shapes/[id]`)
│   │       ├── trace/[id].tsx      # 06 Tô chữ/số (chữ: thường → hoa; số: ×2)
│   │       ├── games/index.tsx     # Hub trò chơi (`/games`, 6 thẻ từ `getPlayableGames()`)
│   │       ├── games/listen-choose.tsx # 08 Nghe và chọn (`?gameId=`)
│   │       ├── games/count-choose.tsx  # 08 Đếm và chọn (`?gameId=`)
│   │       ├── games/find-object.tsx   # 16 Tìm đồ vật (`?gameId=`)
│   │       ├── games/build-picture.tsx # 17 Ghép hình (`?gameId=`)
│   │       ├── lesson-complete.tsx # 09 Hoàn thành bài (`?id=` hoặc `?gameId=`; sao, "Mở quà" khi có sticker)
│   │       └── stickers/
│   │           ├── index.tsx       # 12 Bộ sưu tập (`/stickers`, x/48)
│   │           └── new.tsx         # 13 Nhận sticker mới (`/stickers/new`)
│   ├── content/                    # Lớp nội dung (đọc content/*.json)
│   │   ├── content-types.ts        # Kiểu: LearningItem (chữ, số, hình), AudioClip, FeedbackContent...
│   │   ├── content-loader.ts       # getLetters, getNumbers, getShapes, getShapeLevels, getPuzzles, getItemsOfType, getStickers, getSticker, getPrompt, getFeedback, getPlayableGames, getGame, getPuzzleSnapTolerance
│   │   ├── content-validator.ts    # Kiểm shape bằng tay (letterErrors, numberErrors, validateItems)
│   │   ├── shape-content-types.ts  # Kiểu shapes.json: ShapeItem, Puzzle, PuzzlePiece
│   │   ├── shape-content-validator.ts # Kiểm hình và tranh ghép (shapeErrors, puzzleErrors)
│   │   ├── content-ref-resolver.ts # Ref chuỗi → clip (prompts.*, sfx.*, item.*, sticker.nameAudio, voice lesson/sticker/milestone)
│   │   ├── rewards-content-types.ts # Kiểu rewards.json: StickerDef, StickerUnlock (8 loại), StickerCategory
│   │   ├── asset-registry.generated.ts  # SINH TỰ ĐỘNG: path → require() tĩnh
│   │   └── *.test.ts               # content-integrity, content-loader, content-ref-resolver
│   ├── design-system/              # Token và component dùng chung
│   │   ├── tokens.ts               # Màu, font, radius, shadow, spacing, size (từ Figma 0:1)
│   │   ├── typography.tsx          # AppText (variant từ typeScale)
│   │   ├── use-press-feedback.ts   # Tap sfx + haptic (native) khi nhấn
│   │   └── components/             # Component dùng chung (gồm answer-card, sticker-cell, new-dot, falling-confetti, star-rating), xem design-system/components.md
│   ├── features/                   # Logic theo tính năng (không import route)
│   │   ├── audio/                  # Audio 2 kênh, unlock, backend native/web
│   │   ├── feedback/               # playFeedback, chọn voice không lặp; playSfx (mọi sfx đi qua đây)
│   │   ├── games/                  # Trò chơi 08 và 16: sinh câu hỏi, reducer, hook phiên, thẻ hub (`game-card-look`); components/
│   │   ├── home/                   # HomeEntryCard (5 mục trang chủ)
│   │   ├── puzzle/                 # Ghép hình (màn 17): luật thả, chọn tranh, layout (thuần); SVG, hook kéo thả
│   │   ├── learning-map/           # Lưới bản đồ chữ/số, layout ô
│   │   ├── learning-item/          # Glyph card, từ tô sáng, lưới đếm vật
│   │   ├── navigation/             # Href: route index lồng nhau, /trace, /lesson-complete theo item, game-hrefs (`/games/*`)
│   │   ├── parent-gate/            # Cổng: phép cộng, cooldown, phiên phụ huynh (trong bộ nhớ), bàn phím, panel thêm giờ
│   │   ├── parent-report/          # Màn 11: tiến độ, thời gian tuần, cài đặt, quản lý bé, sao lưu, trạng thái app
│   │   ├── progress/               # Store, hydrate, apply-*-result, apply-session-once, backup, recovery, sanitize, fixture
│   │   ├── pwa/                    # Boot web, SW update, standalone guard, offline-readiness, storage-persist-status
│   │   ├── rewards/                # Sao (star-rules), streak, luật sticker, apply-rewards, hàng đợi màn 13, dev-reward-actions (chỉ dev)
│   │   ├── session-timer/          # Giờ học theo thiết bị: bộ đếm (thuần), hook đếm giờ, ngày local đang chạy
│   │   ├── shapes/                 # Màn 14–15: bản đồ hình (tile, cấp), học hình (ví dụ)
│   │   ├── tracing/                # Tô nét: evaluator thuần, session, primary-pointer; skia/ (Skia)
│   │   └── diagnostics/            # diag-log (ring buffer), diag-overlay (?debug=1 hoặc 5 lần chạm phiên bản)
│   └── lib/                        # use-is-client, copy-or-share-text, use-now (giờ hiện tại), use-multi-tap, build-id
├── content/                        # JSON nội dung đã import (commit vào repo)
│   ├── manifest.json, import-info.json
│   ├── letters.json (29), numbers.json (11), games.json, rewards.json
│   ├── feedback.json, collection.json, tracing.json
├── assets/
│   ├── audio/                      # letters, numbers, prompts, sfx, feedback, stickers, words, shapes/{names,descriptions,examples}
│   ├── images/, stickers/          # Ảnh nội dung (words, feedback, badges, shapes/{objects,puzzles}); PNG palette, nén lúc import
│   └── expo.icon/                  # Icon template (chưa dùng cho web)
├── data-source/                    # Zip gói data (gitignored)
├── scripts/                        # Node .mjs
│   ├── import-content-package.mjs  # Zip → content/ + assets (allow-list, sha256, zip-slip)
│   ├── compress-content-png.mjs    # Nén PNG sang palette (importer gọi)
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
| `src/app/_layout.tsx` | Gốc: fonts, boot web, audio unlock, `StandaloneGuard` → `HydrationGate` → `Stack` | Overlay debug với `?debug=1` hoặc từ khu phụ huynh |
| `src/app/index.tsx` | Màn 01: "Bắt đầu" mở khóa audio, có thể áp dụng SW update (nút "Bắt đầu" kiểm `writeFailed`) | Điểm an toàn cho SW update |
| `src/app/profiles.tsx` | Màn 02: chọn bé, tối đa 3 hồ sơ | "Khu phụ huynh" → `/parent/gate?next=manage`; thu phiên khi quay lại |
| `src/app/(child)/_layout.tsx` | Chặn khu học khi chưa có active profile; đếm giờ; `/rest` khi hết giờ | Thu phiên phụ huynh khi một màn con focus |
| `src/app/rest.tsx` | "Nghỉ thôi": hiện khi hết giờ, tự về `/home` khi còn giờ | Nút phụ huynh → `?next=extend` |
| `src/app/parent/gate.tsx` | Màn 10: cổng phép cộng | `savePendingProgress` trước `applyUpdateIfSafe` |
| `src/app/parent/report.tsx` | Màn 11: khu phụ huynh, gia hạn phiên khi chạm | Hết phiên → về cổng |
| `src/features/parent-gate/` | Phép cộng (`math-challenge-generator.ts`), cooldown (`gate-cooldown.ts`), `next` hợp lệ, phiên (`parent-session-store.ts`) | Phiên và cooldown xem [system-architecture mục 16](./system-architecture.md#16-khu-phụ-huynh-và-giới-hạn-thời-gian-phase-5) |
| `src/features/parent-report/` | Các khối màn 11: tiến độ, thời gian tuần, cài đặt, quản lý bé, sao lưu, trạng thái app | `progress-report.ts` thuần, có test |
| `src/features/session-timer/` | `daily-usage-tracker.ts` (thuần: giới hạn, grace 180 s, bộ đếm), `use-child-session-timer.ts`, `use-date-key.ts` | Đếm theo thiết bị, giây học |
| `src/features/audio/create-audio-player-service.ts` | Logic 2 kênh, generation/voice/owner token | Không import React; nhận `AudioBackend` |
| `src/features/audio/use-screen-audio.ts` | Hook claim/release audio theo focus màn | Dùng `useIsFocused` của expo-router |
| `src/features/audio/web-audio-backend.ts` | Web Audio: 1 AudioContext, buffer cache, resume ≤ 300 ms | Chỉ `audio-player-service.web.ts` import |
| `src/features/feedback/feedback-player.ts` | Mọi sfx (kể cả tap) qua `playSfx`, kiểm `settings.sfxEnabled`; voice `random_no_repeat` sau 250 ms; `playFeedbackWithVoice` đọc câu đồ vật (Tìm đồ vật); `playFeedbackSfxOnly` chỉ phát sfx (vòng cuối tô) | `runLater` nên rời màn là hủy |
| `src/features/feedback/preload-lesson-done-images.web.ts` | Nạp ảnh màn 09 (`Image.prefetch`) khi vào vòng cuối tô | Bản `.ts` native là no-op |
| `src/features/progress/progress-store.ts` | Store zustand persist `abc-progress` v1; `update(reducer)` | `merge` và `onRehydrateStorage` quyết định recovery |
| `src/features/progress/guarded-progress-storage.ts` | Ghi bị chặn khi read-only; `writeFailed`; backup raw | `MAX_RAW_BACKUPS = 5` |
| `src/features/progress/progress-recovery-actions.ts` | `replaceAllSaved` (giữ màn khi ghi lỗi), `savePendingProgress`, `restoreFromJson`, `startOver` | Dùng cho màn recovery và khu phụ huynh |
| `src/features/progress/hydration-gate.tsx` | Chặn app đến khi hydrate xong; banner "Chưa lưu được tiến độ mới" | Timeout 3 s |
| `src/features/progress/progress-recovery-*.ts(x)` | Màn khôi phục và các thao tác | Restore backup, dán JSON, bắt đầu lại |
| `src/features/pwa/standalone-guard.tsx` | Web: chỉ chạy từ icon Màn hình chính | Quyết định một lần mỗi page load |
| `src/features/pwa/offline-readiness.web.ts` | "Sẵn sàng offline", "Tải lại dữ liệu offline" | Giữ cache; bản native là no-op |
| `src/features/pwa/storage-persist-status.web.ts` | `storage.persist()` khi boot và hiển thị ở màn 11 | Bản native là no-op |
| `src/features/navigation/index-route-hrefs.ts` | Href `/letters`, `/numbers` ép kiểu `Href` | Xem [system-architecture.md](./system-architecture.md#typed-routes) |
| `src/features/diagnostics/diag-log.ts` | Ring buffer 200 dòng, `localStorage['abc-diag']`; overlay bật trong bộ nhớ | Bắt error, unhandledrejection, CSP, visibility, pageshow |
| `src/features/pwa/sw-update-manager.web.ts` | Đăng ký SW, tự kiểm bản mới khi quay lại từ nền, `applyUpdateIfSafe()`, `checkForUpdate()`, `reloadWhenSafe()` | API trình duyệt, không thư viện; bảng điểm an toàn: [system-architecture mục 3.2](./system-architecture.md#32-cập-nhật-an-toàn) |
| `src/features/pwa/sw-update-manager.ts` | Bản native: no-op (`registerServiceWorker`, `hasWaitingUpdate`, `applyUpdateIfSafe`, `checkForUpdate`) | Expo Go không có SW |
| `src/design-system/tokens.ts` | Nguồn token duy nhất | Shadow đặc qua `solidShadow()` (chuỗi `boxShadow`) |
| `src/lib/use-multi-tap.ts`, `use-now.ts`, `build-id.ts` | Chạm nhiều lần (ẩn), giờ hiện tại có làm mới, BUILD_ID | Dùng ở màn 11 và 01 |
| `scripts/import-content-package.mjs` | Importer gói data | Liệt kê zip trước khi giải nén |
| `scripts/generate-ui-tap-sounds.mjs` + `src/features/audio/app-sound-assets.ts` | Âm tap do app tự sinh (WAV) + lookup `getAudioModule` | Ngoài gói nội dung, import không ghi đè |
| `scripts/generate-asset-registry.mjs` | Sinh registry từ JSON | Lỗi nếu asset không có trong allow-list hoặc trên đĩa |
| `src/features/tracing/trace-evaluator.ts` | Đánh giá nét (thuần, không React/Skia) | Port `trace-engine.js`; auto-continue không fail nét kế; hình giữ nét khi nhấc tay (`resumeOnLift`) |
| `src/features/tracing/trace-lesson-session.ts` | Một bài tô: nhiều vòng, tổng lỗi, hint | Gọi evaluator theo vòng |
| `src/features/tracing/use-trace-lesson.ts` | Hook màn 06: input → session, audio, lưu kết quả, chuyển màn 09 | Lưu `applyLessonResult` một lần khi xong bài; vòng giữa theo `round-advance-delay.ts`, vòng cuối sang màn 09 sau 800 ms |
| `src/features/tracing/round-advance-delay.ts` | Nhịp chuyển vòng: clamp(độ dài lời khen + 300, 900, 2000) ms | Test: `round-advance-delay.test.ts` |
| `src/features/tracing/trace-rules-for-profile.ts` | Luật tô theo độ khó và loại item | Hình: `resumeOnLift`, `SHAPE_COMPLETE_AT` 0,95 (chờ QA iPad); chữ/số giữ `tracing.json` |
| `src/features/tracing/trace-stroke-geometry.ts` | Hình học nét (thuần): khoảng cách, điểm gần nhất phía trước | Dùng bởi `trace-evaluator.ts` |
| `src/features/tracing/primary-pointer.ts` | Chỉ nhận một ngón (ngón thứ 2 bị bỏ qua) | Dùng bởi `skia/use-trace-gesture.ts` |
| `src/features/tracing/skia/` | Canvas Skia, glyph path, hoạt ảnh bàn tay gợi ý | Chỉ import qua `tracing-canvas-host*.tsx` |
| `src/features/rewards/star-rules.ts` | `starsFromRule(mistakes, rule)` | Bảng từ `tracing.json` (tô) và `rewards.json` (game) |
| `src/features/progress/apply-lesson-result.ts` | Ghi kết quả bài vào profile active | Idempotent theo `sessionId` (ring 20) |
| `src/features/progress/apply-session-once.ts` | Ghi idempotent theo `sessionId` dùng chung cho bài và game | Ring 20 |
| `src/features/progress/apply-game-result.ts` | Cộng sao của một game vào profile active | Không ghi `lessons`; lỗi sai đã ghi từng lần (`recordConfusion`) |
| `src/features/games/question-generator.ts` | Sinh toàn bộ câu hỏi của một game (thuần, nhận `Rng`) | Cặp âm dễ nhầm `SAME_SOUND` (s/x, d/r) |
| `src/features/games/find-object-rounds.ts` | Câu hỏi "Tìm đồ vật" (thuần): mỗi thẻ là đồ vật của một hình khác; id thẻ = id hình | `ALSO_LOOKS_LIKE` viết tay; nhiễu theo `confusableWith` hai chiều |
| `src/features/games/pick-round-targets.ts` | Chọn đích của mọi câu (dùng chung cho chữ, số, hình, đồ vật) | Không lặp đích liền nhau |
| `src/features/games/game-card-look.tsx` | Phụ đề, màu, ảnh của thẻ trò chơi (hub, `/shapes`) | `switch` theo type |
| `src/features/games/distractor-picker.ts` | Chọn đáp án nhiễu | `DISTRACTOR_STRATEGY = 'random'` (hằng) |
| `src/features/games/game-session-reducer.ts` | Trạng thái một game (thuần): khóa khi chọn, đếm sai | Lần chọn đầu khóa đồng bộ |
| `src/features/games/use-game-session.ts` | Hook phiên game: tiếng, lưu sai ngay, lưu sao khi xong | Gọi `onComplete` một lần |
| `src/features/navigation/game-hrefs.ts` | Href `/games/*` (listen-choose, count-choose, find-object, build-picture; kèm `gameId`) và `/lesson-complete` cho game | Hub: `GAMES_HUB_HREF` trong `index-route-hrefs.ts` |
| `src/features/games/active-profile-game-progress.ts` | `learnedIdsOfActiveProfile`, `saveGameStars` dùng chung cho hai hook game | Ghi sao qua `applyGameResult` |
| `src/features/puzzle/puzzle-session.ts` | Luật thả (thuần): snapped / wrong / outside; hoán đổi mảnh cùng hình, cỡ, xoay; gần ô trống của chính nó (2 × `snapTolerance`) không tính lỗi | `snapTolerance` từ `shapes.json` (mặc định 8) |
| `src/features/puzzle/puzzle-picker.ts` | Chọn tranh ngẫu nhiên từ hình đã học; không lặp tranh vừa chơi; không có thì cấp 1 | Thuần |
| `src/features/puzzle/puzzle-layout.ts` | Layout bảng và khay (dưới hoặc cạnh); ô chạm ≥ 64 px | Thuần; xoay màn tính lại trừ lúc giữ mảnh |
| `src/features/puzzle/use-piece-drag-gesture.ts` | Kéo một ngón (RNGH v3), vị trí trong shared value | `touchAction` none |
| `src/features/puzzle/use-puzzle-game.ts` | Hook màn 17: âm, gợi ý, lưu sao một lần | Dùng `applyGameResult` qua helper games |
| `src/features/progress/progress-backup.ts` | `exportProgressJson` (có `lastBackupAt`); `importProgressJson` = thay toàn bộ, có raw backup và rollback | Dùng bởi `parent-report/backup-panel.tsx` |
| `src/features/rewards/apply-rewards.ts` | Bước thưởng sau mỗi bài/game: streak → sticker mới → hàng đợi | Gọi trong `applySessionOnce`; nạp catalog từ content |
| `src/features/rewards/streak-rules.ts` | `nextStreak(streakDays, lastActiveDate, today)` | Ngày local (`local-date-key.ts`) |
| `src/features/rewards/sticker-unlock-rules.ts` | `evaluateNewStickers(profile, catalog)`: 7 loại `unlock.type` | Loại lạ: `diag`, không mở |
| `src/features/rewards/celebration-queue.ts` | Đầu hàng đợi, ack theo id, `markStickersSeen`, lượt tự mở 13 (trong bộ nhớ) | Dùng bởi 03, 09, 12, 13 |
| `src/features/rewards/dev-reward-actions.tsx` | Nút QA "DEV: …" trên màn 12 | Chỉ dev server: `require` sau `__DEV__` |
| `src/features/progress/sanitize-progress.ts` | Bỏ id nội dung không còn; `pendingCelebrations` chỉ giữ sticker đang sở hữu | Chạy khi hydrate và `replaceAll` |
| `src/design-system/components/sticker-cell.tsx` | Ô sticker: sở hữu / mới / chưa mở | Màn 12 |
| `src/design-system/components/falling-confetti.tsx` | Pháo giấy bắn từ 2 góc dưới lên rồi rơi, tự gỡ, không nhận chạm, tắt khi Reduce Motion | Màn 09 và 13 (prop `overlay` của `ScreenContainer`) |
| `src/design-system/components/star-rating.tsx` | 3 ô sao theo `bestStars` | Tile map chữ/số, tile hình |
| `src/design-system/components/new-dot.tsx` | Chấm hồng "mới" ở góc | Ô 12, thẻ 03 |

File có hậu tố `.web.ts(x)` là bản web; file không có hậu tố là bản native hoặc no-op. Quy ước chi tiết: [code-standards.md](./code-standards.md).

## 3. Scripts npm

| Lệnh | Việc làm | Ghi chú |
|---|---|---|
| `npm ci` | Cài đúng `package-lock.json` | |
| `npm run start` / `start:lan` / `web` | Dev server Expo | Dev: Expo Go (best-effort) hoặc trình duyệt |
| `npm run typecheck` | `tsc --noEmit` | Phải pass trước commit |
| `npm run lint` | `expo lint` | 0 error; 14 warning: 13 `require()` trong test (có chủ ý), 1 eslint-disable thừa ở file sinh tự động |
| `npm test` | `jest` (preset jest-expo) | Chỉ quét `src/**/*.test.ts(x)` |
| `npm run content:import` | `node scripts/import-content-package.mjs data-source/abc-app-data-1612.zip` | Cần zip ở `data-source/` (không commit) |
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
| Hình (`shapes.json`) | 12 (3 cấp, 19 đồ vật ví dụ, 7 tranh ghép) |
| Sticker | 48 |
| Nét tô | 135 chữ/số + 13 hình (content 1.5.0: chữ thường mẫu Tập viết lớp 1) |
| Audio | 229 file mp3 (prompts 29, sfx 10, feedback voices 30, sticker voices 48, hình 43) |

| Test file | Phạm vi |
|---|---|
| `src/content/content-integrity.test.ts` | Số lượng nội dung, `confusableWith`, `unlock.lessonId`, asset trong registry tồn tại |
| `src/content/content-loader.test.ts`, `content-ref-resolver.test.ts` | Truy cập nội dung, nhóm hình theo cấp (`getShapeLevels`), resolve ref |
| `src/features/audio/audio-player-service.test.ts` | Thứ tự voice, cancel, token, sfx `screenBound` |
| `src/features/feedback/pick-voice-no-repeat.test.ts`, `feedback-player.test.ts` | Không lặp voice liền kề; sfx đi qua `playSfx` |
| `src/features/progress/*.test.ts` | Hydrate, recovery (`progress-recovery-actions`), normalize/sanitize, actions, fixture v1, ngày local, backup |
| `src/features/parent-gate/*.test.ts` | Phép cộng, cooldown, `next` hợp lệ, phiên phụ huynh |
| `src/features/parent-report/progress-report.test.ts` | Tuần, trung bình, cặp hay nhầm |
| `src/features/session-timer/daily-usage-tracker.test.ts` | Giới hạn, grace 180 s, bộ đếm theo tick và pause |
| `src/features/pwa/sw-update-manager.test.ts` | Áp bản chờ theo từng màn, quay lại từ nền, lần cài đầu, reload đợi màn tô/game, kiểm tra cập nhật (mạng lỗi, tải đứt, timeout) |
| `src/features/learning-map/map-node-layout.test.ts`, `learning-item/highlighted-word.test.ts` | Layout ô, tô sáng từ |
| `src/features/tracing/*.test.ts`, `rewards/star-rules.test.ts` | Evaluator (1 bài, mọi glyph, mọi hình, auto-continue, resume khi nhấc tay), session, pointer, idle, rules theo độ khó và loại item, sao |
| `src/features/progress/apply-lesson-result.test.ts`, `apply-game-result.test.ts` | Ghi kết quả bài và game (idempotent) |
| `src/features/games/*.test.ts` | Sinh câu hỏi (seed), chọn nhiễu, pool đã học, reducer game, câu Tìm đồ vật (`find-object-rounds.test.ts`) |
| `src/features/puzzle/*.test.ts` | Luật thả (session), chọn tranh (picker), layout (≥ 64 px, khớp màn iPad) |
| `src/features/rewards/*.test.ts` | Streak, luật sticker (7 loại), apply-rewards, hàng đợi màn 13 |

Số liệu đo ngày 2026-12-18 (Hình phase 3, trên máy): `npm test` 47 suite, 766 test pass; lint 0 error, 14 warning.

## 5. Phụ thuộc chính

| Nhóm | Gói (theo `package.json`) |
|---|---|
| Nền | `expo ~58.1.3`, `react 19.3.0`, `react-native 0.88.2`, `expo-router ~58.1.0`, `typescript ~6.0.3` |
| Trạng thái và lưu trữ | `zustand ^5.1.0`, `@react-native-async-storage/async-storage 2.2.0` |
| Âm thanh, rung | `expo-audio ~58.0.12`, `expo-haptics ~58.0.8`, `expo-asset ~58.0.21` |
| Vẽ và cử chỉ | `@shopify/react-native-skia 2.14.0`, `react-native-gesture-handler ~3.3.0`, `react-native-reanimated 4.7.1`, `react-native-svg 15.16.0` |
| Font và hình | File `.ttf` trong `assets/fonts/` (Baloo 2, Nunito; OFL), `expo-image`, `expo-font` |
| PWA | `workbox-cli 7.4.1` (dev, exact); runtime dùng API trình duyệt |
| Test và lint | `jest 30.5.2`, `jest-expo 58.0.16`, `eslint ^9`, `eslint-config-expo ~58.0.4` |
| Deploy | `wrangler 4.173.1`, `cloudflared 0.9.0`, `sharp 0.35.6` (dev, exact) |

**Dependency chưa dùng trong `src/` (template Expo):** `@expo/ui`, `expo-glass-effect`, `expo-symbols`, `expo-web-browser`, `expo-linking`, `expo-device`, `expo-system-ui`, `expo-status-bar`. Cân nhắc gỡ theo YAGNI. Đây là ghi nhận, chưa phải quyết định.

## 6. Ghi nhận công cụ tổng hợp

- Quy trình chuẩn yêu cầu `repomix` tạo `repomix-output.xml`. Chưa chạy: `npx repomix@latest` tải package không ghim version nên bị chặn trong phiên. Cần ghim version (exact) rồi làm mới mục này.

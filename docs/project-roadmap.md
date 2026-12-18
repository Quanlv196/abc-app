# Lộ trình dự án

> Cập nhật: 2026-12-18 · Nguồn: [plan MVP](../plans/261214-0921-kids-alphabet-numbers-mvp/plan.md). Tổng công ước tính ~191h (gồm contingency 25h).

## Trạng thái các phase

| # | Phase | Trạng thái | Effort | Chi tiết |
|---|---|---|---|---|
| 0 | Repo hygiene, spike PWA (GO/NO-GO), setup, import data, registry, headers/CSP, diagnostics | **Đang làm** (còn test iPad, deploy) | 24h | [phase-00](../plans/261214-0921-kids-alphabet-numbers-mvp/phase-00-setup-tokens-content-loader-pwa-spike.md) |
| 1 | Content layer, audio 2 kênh, progress store, màn 01–05, 07, bản đồ số | **Implemented — chờ QA iPad** | 34h | [phase-01](../plans/261214-0921-kids-alphabet-numbers-mvp/phase-01-design-system-and-core-learning-screens.md) |
| 2 | Trace engine, màn 06, màn 09 cơ bản, sao lưu tối thiểu → **Release 1** | **Code xong — chưa deploy, chưa QA iPad** | 38h | [phase-02](../plans/261214-0921-kids-alphabet-numbers-mvp/phase-02-tracing-engine-and-trace-screen.md) |
| 3 | Trò chơi và question generator | **Code xong — chưa deploy, chưa QA iPad** | 16h | [phase-03](../plans/261214-0921-kids-alphabet-numbers-mvp/phase-03-games-and-question-generator.md) |
| 4 | Sticker, streak, màn 12, 13 | **Code xong — chưa deploy, chưa QA iPad** | 14h | [phase-04](../plans/261214-0921-kids-alphabet-numbers-mvp/phase-04-rewards-stars-and-stickers.md) |
| 5 | Khu phụ huynh: cổng, báo cáo, cài đặt, sao lưu, giới hạn thời gian, Nghỉ thôi | **Code xong — chưa deploy, chưa QA iPad** | 18h | [phase-05](../plans/261214-0921-kids-alphabet-numbers-mvp/phase-05-profiles-parent-gate-report-time-limit.md) |
| 6 | Content QA, PWA hardening, QA iPad cuối, hoàn thiện docs | **Làm trên máy xong — chờ deploy, QA iPad, Expo Go** | 22h | [phase-06](../plans/261214-0921-kids-alphabet-numbers-mvp/phase-06-content-qa-pwa-finalize-ipad-qa.md) |
| — | Contingency 15% (gồm SDK-bump Expo Go 6–8h) | — | 25h | — |

## Sau MVP: mục Hình dạng

[Plan](../plans/261216-1119-shapes-learning-feature/plan.md), commit thẳng lên `main`.

| # | Phase | Trạng thái |
|---|---|---|
| 1 | Data v1.4.0, nén PNG, content layer, tiến độ, rule sticker | **Xong trên máy** |
| 2 | Bản đồ hình (màn 14), học hình (màn 15), tô hình có nhấc tay | **Code xong trên máy — chưa QA iPad** |
| 3 | Nghe chọn hình, Tìm đồ vật (màn 16, hub 5 thẻ) | **Code xong trên máy — chưa QA iPad** |
| 4 | Ghép hình (màn 17, trò `build_picture`) | **Code xong trên máy, preview đã deploy — chưa QA iPad** |
| 5 | Hardening, QA iPad, phát hành | Chưa làm |

## Phase 0: đã xong và còn lại

**Đã xong**

- [x] `.gitignore` (chặn secret, `dist/`, `data-source/`, `*.zip`).
- [x] Scaffold Expo SDK 58 (expo ~58.1.3, RN 0.88.2, React 19.3, TS 6 strict + `noUncheckedIndexedAccess`, React Compiler bật).
- [x] Spike PWA: route `/dev/spike` (đã xóa khi làm P2), canvas Skia, 2 backend audio.
- [x] Lớp PWA: SW update tại điểm an toàn, boot web, chặn zoom.
- [x] Diagnostics `?debug=1`.
- [x] Script build, serve giả lập CF, tunnel, deploy preview/prod.
- [x] Setup: fonts Baloo 2 + Nunito, zustand, AsyncStorage, jest-expo (`npm test`), ESLint (`npm run lint`: 0 error).
- [x] Importer gói data: allow-list, sha256, zip-slip, `content/import-info.json`.
- [x] Asset registry sinh tự động + `content-integrity.test.ts`.
- [x] Tokens từ Figma `0:1` (`src/design-system/tokens.ts`).
- [x] Kiểm trên Chrome headless qua server giả lập CF: 0 vi phạm CSP, 308/404 đúng, SW precache.
- [x] `tsc` pass; export iOS bundle OK.

**Còn lại (theo plan)**

- [ ] Test iPad: GO/NO-GO spike (xem bảng [milestones](#milestones)). Chặn M0.
- [ ] Token Cloudflare (Pages:Edit) và deploy preview.
- [ ] Ghi version Expo Go và Supported SDK vào README.
- [~] Snapshot Figma 13 màn + `0:1`: **partial**. Figma MCP hết quota sau màn 01; màn 02–13 thiếu màu, font, variant, screenshot. Xem [figma-snapshots/README.md](./design-system/figma-snapshots/README.md).
- [ ] Secret scan trước push đầu tiên.
- [ ] Commit: repo có commit nền `f78e06a`; thay đổi P0–P1 chưa commit.

## Phase 1: đã làm và còn lại

**Đã làm (Implemented, chưa QA iPad)**

- [x] Content layer: loader, validator, ref resolver, registry.
- [x] Audio 2 kênh (sfx, voice latest-wins), generation token, ownership theo màn, Web Audio (web) và expo-audio (native).
- [x] Feedback: sfx + voice `random_no_repeat`, trễ 250 ms.
- [x] Progress store v1: hydrate an toàn, backup raw, read-only, recovery, timeout 3 s, golden fixture.
- [x] Standalone guard (web chỉ chạy từ icon).
- [x] Màn 01, 02, 03, 04, 05, 07, bản đồ số. (`/coming-soon` đã gỡ ở P5.)
- [x] Review lần 1 (H1–H3, M1–M7) đã xử lý; re-review: 0 Critical, 0 High (các Medium còn mở đã thấy xử lý trong code).
- [x] Smoke headless Chrome: 38/38 check.

**Còn lại**

- [ ] QA iPad Safari (PWA từ icon): audio thật, unlock sau nền/idle, standalone dương tính, lần chạm đầu có tiếng.
- [ ] Test H1 tích hợp hook + router (push A→B, intro B không bị cancel).
- [ ] Log `cancelled` cho `playVoice` để kiểm tự động ca voice không bị hủy ngay.
- [~] `replaceAll` chờ persist xong: khôi phục, bắt đầu lại và sao lưu đã dùng `replaceAllSaved` (P5). Fresh install và `replaceAll` của store vẫn không chờ.
- [ ] Đưa smoke sang E2E tự động (hiện là script ngoài repo).
- [ ] Đối chiếu số test: báo cáo retest 67, lúc cập nhật docs 72.

## Phase 2: đã làm và còn lại

**Đã làm (code xong, chưa deploy, chưa QA iPad)**

- [x] Tracing engine: evaluator, session, primary-pointer, idle prompter; canvas Skia (native và web host).
- [x] Màn 06 `/trace/[id]`, màn 09 `/lesson-complete`.
- [x] Ghi kết quả bài (`applyLessonResult`, idempotent) và bảng sao dùng chung.
- [x] Sao lưu tối thiểu (màn ẩn `/backup`, đã gỡ ở P5 và chuyển vào khu phụ huynh); khôi phục có raw backup và rollback khi ghi lỗi; banner `writeFailed`.
- [x] Sửa precache `letters/`, `numbers/` (SW install, offline từ P1).
- [x] Xóa spike (`src/app/dev/`, `src/dev-spike/`).
- [x] Kiểm: jest 423 pass, tsc 0 lỗi, `build:web:prod` pass, smoke Chrome pass.

**Còn lại**

- [ ] Deploy preview: user cấp token Cloudflare qua env phiên, xem [deployment-guide](./deployment-guide.md#12-release-1-phase-2-quy-trình).
- [ ] Kiểm trên *.pages.dev: SW cài được, `/letters` (không `/` cuối), offline.
- [ ] QA iPad: tô nét (không cuộn/zoom), audio trong bài, offline từ icon, standalone.
- [ ] Kiểm lại các GO item cũ trên màn thật (`/trace/[id]`, `/letters/[id]`), vì route spike đã xóa.
- [ ] Deploy production sau khi preview QA pass.

## Phase 3: đã làm và còn lại

**Đã làm (code xong, chưa deploy, chưa QA iPad)**

- [x] Hub `/games` (thẻ từ content) và màn 08: `/games/listen-choose`, `/games/count-choose` (`?gameId=`).
- [x] Sinh câu hỏi thuần (`question-generator.ts`), đáp án nhiễu random (`DISTRACTOR_STRATEGY`), cặp dễ nhầm s/x, d/r.
- [x] Reducer khóa đồng bộ; chọn sai ghi `confusions` ngay; sao ghi một lần khi đúng vòng cuối (`applyGameResult`, idempotent).
- [x] Màn 09 cho game (`?gameId=`): "Chơi lại" hoặc "Về trò chơi".
- [x] Hỏi lại câu khi quay lại từ nền; sfx đúng/sai/sao không phát sau khi rời màn (`screenBound`).
- [x] Kiểm: jest 29 suite / 462 test pass; `tsc` 0 lỗi; lint 0 error / 8 warning; `build:web:prod` pass; smoke Chrome headless (3 game, tap dồn, offline, reload, xuống nền rồi quay lại).

**Còn lại**

- [ ] QA iPad Safari: âm đúng/sai, hỏi lại khi quay lại từ nền, công tắc im lặng.
- [ ] Deploy preview cùng bản P2 (chờ token Cloudflare).
- [ ] Gộp hai lưới đếm (`CountingObjectsGrid`, `CountObjectsGrid`) nếu thấy trùng ý.
- [ ] Quyết định giữ hay xóa các trường `games.json`/`rewards.json` không được đọc (xem [system-architecture mục 14](./system-architecture.md#14-trò-chơi-phase-3)).

## Hình dạng phase 4: đã làm và còn lại

**Đã làm (code xong, commit trên main `29d497a`, `70231f0`; preview đã deploy, chưa QA iPad)**

- [x] Màn 17 `/games/build-picture` (`?gameId=`): viền nét đứt, mảnh xáo trên khay, kéo một ngón; hút đúng chỗ thì gọi tên hình.
- [x] Luật thả thuần (`puzzle-session.ts`) và chọn tranh thuần (`puzzle-picker.ts`), có test; `snapTolerance` đọc từ `shapes.json`.
- [x] Xoay màn tính lại layout, trừ lúc đang giữ mảnh; ô chạm ≥ 64 px.
- [x] Gợi ý nhấp nháy một ô và mảnh của nó; sao ghi một lần khi xong tranh.
- [x] Hub `/games` và `/shapes` có Ghép hình; màn 09 "Chơi lại" mở tranh khác.
- [x] Jest 50 suite / 799 test pass; `tsc` 0 lỗi (báo cáo tester 2026-12-18).

**Còn lại**

- [ ] QA iPad thật: kéo một ngón, xoay màn, âm, gợi ý.
- [ ] Đo lại `snapTolerance` (mặc định 8) trên cảm ứng thật.

## Phase 4: đã làm và còn lại

**Đã làm (code xong, chưa deploy, chưa QA iPad)**

- [x] Streak theo ngày local (`streak-rules.ts`) và bước thưởng `applyRewards`, chạy trong `applySessionOnce` cho cả bài và game.
- [x] Luật mở sticker: 7 loại `unlock.type` trong `rewards.json`; 35 sticker. Loại lạ: `diag`, không mở.
- [x] Hàng đợi `pendingCelebrations`: ack theo id; sanitize chỉ giữ sticker đang sở hữu.
- [x] Màn 12 `/stickers`: bộ sưu tập theo nhóm, `x/35`, chấm mới, chạm đọc tên.
- [x] Màn 13 `/stickers/new`: nút khóa 900 ms đầu; "Tiếp" / "Nhận tất cả" (hơn 3 sticker chờ) / "Để sau"; tự mở một lần mỗi phiên app cho từng bé.
- [x] Màn 09: confetti, huy hiệu, nút "Mở quà" khi có quà chờ.
- [x] Thẻ Sticker ở 03: số `x / 35`, chấm "có mới".
- [x] Nút QA "DEV: …" ở màn 12, chỉ dev server.
- [x] Kiểm: jest 33 suite / 508 test pass; lint 0 error / 9 warning; smoke Chrome headless qua `serve:dist` pass.

**Còn lại**

- [ ] QA iPad Safari: cảm giác nhận quà, chấm mới, animation, âm mở sticker, tên sticker đọc đúng.
- [ ] Nghe và thay 12 file audio tên và khen sticker (cùng việc của P6).
- [x] Xác nhận nút DEV không có trong bản `build:web:prod`.
- [ ] Gỡ 1 `eslint-disable` thừa ở `asset-registry.generated.ts` (vẫn còn ở P5, trong 13 warning).
- [ ] Deploy preview cùng bản P2–P4 (chờ token Cloudflare).
- [ ] Backlog: `bonusSticker`, `nextStickerHint` (không đọc trong code).

## Phase 5: đã làm và còn lại

**Đã làm (code xong, chưa deploy, chưa QA iPad)**

- [x] Cổng `/parent/gate` (10): phép cộng 2 chữ số, bàn phím số, cooldown 30 s rồi 2 phút (lưu trong tiến độ), `next` chỉ nhận 3 giá trị.
- [x] Phiên phụ huynh 5 phút trong bộ nhớ, gia hạn khi chạm; kết thúc khi vào khu bé, `/rest`, `/profiles`.
- [x] Báo cáo `/parent/report` (11): tiến độ theo bé, thời gian tuần, cặp hay nhầm, cài đặt (giới hạn, âm hiệu ứng), quản lý bé, sao lưu, trạng thái app.
- [x] Giới hạn thời gian theo thiết bị (đếm trong `(child)/_layout`), grace 180 s cho bài/game đang làm, màn "Nghỉ thôi" `/rest`, thêm 10/20 phút.
- [x] Sao lưu: "Sao chép tiến độ" (clipboard, share sheet, ô text dự phòng); khôi phục bằng dán JSON có xác nhận; `replaceAllSaved` giữ màn khi ghi lỗi.
- [x] PWA: "Sẵn sàng offline ✓", "Tải lại dữ liệu offline" (giữ cache); `storage.persist` khi boot; `savePendingProgress` trước khi tải lại.
- [x] Gỡ `/backup` (màn ẩn, chạm mascot 5 lần) và `/coming-soon`.
- [x] Overlay debug bật bằng 5 lần chạm dòng phiên bản trong màn 11 (trong bộ nhớ).
- [x] Kiểm: jest 41 suite / 607 test pass; `tsc` 0 lỗi; lint 0 error / 13 warning; `build:web:prod` pass; smoke Chrome headless 62/62.

**Còn lại**

- [ ] QA iPad Safari: cổng (cooldown, bàn phím), sao chép và dán khôi phục (clipboard và share sheet), "Tải lại dữ liệu offline" (giữ mạng tới khi hiện lại ✓).
- [ ] QA iPad: giới hạn thời gian, "Nghỉ thôi", và phiên phụ huynh khi app xuống nền rồi quay lại.
- [ ] Nghe âm thật: "Nghỉ thôi" (bedtime) và khen; chưa có kết quả.
- [x] Đo lại precache sau P5: 411 URL / 21,9 MB (2026-12-16, sau `globIgnores` `(child)/**`). Xem P6.
- [ ] Chụp lại Figma 10, 11 khi có quota; đối chiếu khối "Các bé", "Sao lưu", "Ứng dụng".
- [ ] Deploy preview cùng bản P2–P5 (chờ token Cloudflare).

## Phase 6: đã làm và còn lại

**Đã làm (trên máy, chưa deploy, chưa QA iPad)**

- [x] Precache: `globIgnores` thêm `(child)/**`; 503 URL / 24,3 MB → 411 URL / 21,9 MB. Build fail khi > 23 MB (`MAX_PRECACHE_BYTES`). NFR-03 đổi mục tiêu sang ≤ 23 MB (quyết định phiên, chờ user xác nhận).
- [x] SW: cold start ở màn 01 áp bản đang chờ (không cần bấm "Bắt đầu" hai lần). Reload chờ khi bé rời màn tô/game và tiến độ đã ghi được. Chi tiết: [system-architecture mục 3.2](./system-architecture.md#32-cập-nhật-an-toàn).
- [x] `npm audit --omit=dev`: 6 lỗ hổng moderate (css-what, minimatch) làm `deploy:prod` dừng. Vá bằng `overrides` trong `package.json`; hiện 0 lỗ hổng.
- [x] Hub trò chơi (`/games`): không thêm giọng dẫn, vì gói data chưa có câu phù hợp.
- [x] Kiểm trên máy: jest 42 suite / 621 test pass; `tsc` 0 lỗi; lint 0 error / 14 warning; `build:web:prod` pass; smoke Chrome headless qua `serve:dist` 40/40 (chạy 5 lần): offline 20 route; cài lần đầu bị cắt mạng rồi tự hoàn tất khi mở lại; bản SW mới khi đang tô không reload; 0 request bên thứ ba; 0 CSP violation; 404 và header đúng.
- [x] Docs: [deployment-guide](./deployment-guide.md) (giới hạn precache, audit, cập nhật SW, mục 13 audio, mục 14 checklist QA iPad), README, codebase-summary, system-architecture, changelog.
- [x] Mục dời từ P5 (docs): sửa mục sao lưu trong deployment-guide, bỏ "chạm mascot 5 lần".

**Còn lại**

- [ ] Deploy preview và production (chờ `CLOUDFLARE_API_TOKEN`); `curl -I` trên `*.pages.dev`; kiểm `/letters` và SW cài được (dời từ P2).
- [ ] QA iPad theo [deployment-guide mục 14](./deployment-guide.md#14-checklist-qa-ipad-p6), gồm các mục dời từ P2 và P5 (`BARELY_MOVED`, ngón thứ hai, M4, H1/H2).
- [ ] Expo Go smoke test (01 → 05 → 06 → 09), ghi kết quả.
- [ ] Rollback thử trên preview; Guided Access khóa app.
- [ ] Nghe 15 file audio (mục 13 deployment-guide). Hiện không nghe soát theo lựa chọn của user; sai thì thay file.
- [ ] Chờ user xác nhận: NFR-03 ≤ 23 MB; ngữ nghĩa `extendToday` (còn giờ thì cộng vào phần thêm đã có; hết giờ thì tính từ lúc bấm).
- [ ] Gỡ `overrides` trong `package.json` khi upstream tự nâng dependency.

## Milestones

| Mốc | Điều kiện | Trạng thái |
|---|---|---|
| M0: Spike GO/NO-GO | Mọi GO item pass trên PWA mở từ icon (tô `c`, audio a–e, máy bay → mở lại, 0 vi phạm CSP, deploy bản 2 chỉ áp tại điểm an toàn) | Chờ iPad |
| M0b: Fallback NO-GO | Nếu M0 fail: đổi render SVG và/hoặc Web Audio, timebox 4h; vẫn fail thì dừng và báo user | Chưa cần |
| M1: Release 1 | Sau P2; URL production; bé học chữ và số; sao lưu tối thiểu | Code P2 xong; chờ QA iPad và deploy |
| M2: MVP đầy đủ | Sau P6; QA iPad pass; 0 request bên thứ ba | Chưa đến |

### Bảng GO items (trùng README)

| GO item | Kết quả |
|---|---|
| Tô nét `c` mượt, không cuộn/zoom/bounce | Chờ iPad |
| Audio (a) tự phát khi vào route sau `router.push` | Chờ iPad (code P1 đã có `useScreenAudio`) |
| Audio (b) phát từ `setTimeout(6000)` | Chờ iPad |
| Audio (c) chuỗi 3 clip | Chờ iPad |
| Audio (d) sfx và voice chồng nhau | Chờ iPad |
| Audio (e) background → resume → phát được; ghi hành vi công tắc im lặng | Chờ iPad |
| Máy bay → đóng hẳn → mở lại từ icon: canvas và audio chạy | Chờ iPad |
| 0 vi phạm CSP; `curl -I` đủ header; precache `.html` trả 200, không 308 | Chrome headless OK; chờ Safari và CF |
| Deploy bản 2 → chỉ áp khi gọi `applyUpdateIfSafe()` | Chờ iPad |

## Phụ thuộc và rủi ro đang mở

| Mục | Ảnh hưởng | Cách gỡ |
|---|---|---|
| Test iPad chưa có kết quả | Chặn M0, QA P1; QA P2–P5 cũng chờ | User test theo checklist GO và checklist P5 trong [README](../README.md) |
| Token Cloudflare chưa có | Chặn deploy preview | User cấp token (scoped Pages:Edit) qua env phiên |
| Figma MCP hết quota (Starter) | Snapshot màn 02–13 thiếu màu/font/variant | Nâng plan hoặc đợi reset quota; hoặc user xác nhận giá trị |
| Expo Go chưa ghi version | Chỉ ảnh hưởng dev | Ghi README sau khi cài |
| 15 file audio chưa nghe soát (user chọn bỏ qua) | Rủi ro nhẹ: phát hiện sai khi dùng | User gửi file thay; copy đè, `npm run content:registry`, `npm test` (xem [deployment-guide mục 13](./deployment-guide.md#13-audio-cần-lưu-ý)) |
| Hình: tô và nhấc tay chưa test trên iPad; `SHAPE_COMPLETE_AT` 0,95 là giá trị tạm | Chặn chốt hình phase 2; nhấc tay có thể lệch trên cảm ứng thật | QA iPad theo plan hình phase 2; chỉnh hằng số trong `trace-rules-for-profile.ts` nếu cần |
| Hình phase 3: thẻ nhiễu và câu đồ vật chọn tay (`ALSO_LOOKS_LIKE`); ảnh đồ vật và câu mô tả chưa nghe thật | Có thể còn đồ vật gây nhầm; âm chưa kiểm trên iPad | QA iPad và nghe thử; sửa bảng trong `find-object-rounds.ts` |
| Giọng đọc edge-tts không chính thức | Rủi ro pháp lý/ổn định nguồn | Chỉ dùng trong gia đình (xem [system-architecture.md](./system-architecture.md#12-quyết-định-kiến-trúc-và-giới-hạn)) |

## Lịch sử thay đổi

| Ngày | Thay đổi |
|---|---|
| 2026-12-14 | Khởi tạo lộ trình từ plan MVP (đã audit và validate ngày 2026-12-14) |
| 2026-12-14 | Cập nhật: P0 phần setup/importer/registry/tokens xong; P1 Implemented chờ QA iPad |
| 2026-12-15 | P2 code xong (chưa deploy, chưa QA iPad); sửa precache `letters/`, `numbers/`; xóa spike |
| 2026-12-15 | P3 code xong (trò chơi 08, hub `/games`; chưa deploy, chưa QA iPad) |
| 2026-12-15 | P4 code xong (sticker, streak, màn 12–13, "Mở quà" ở 09; chưa deploy, chưa QA iPad) |
| 2026-12-15 | P5 code xong (khu phụ huynh, giới hạn thời gian, Nghỉ thôi; gỡ `/backup`, `/coming-soon`; chưa deploy, chưa QA iPad) |
| 2026-12-16 | P6 làm trên máy xong (precache 21,9 MB, SW cold start, audit 0 lỗ hổng, docs); chờ deploy, QA iPad, Expo Go |
| 2026-12-16 | Hình dạng phase 1 xong trên máy (data v1.4.0, precache 21,3 MB); chưa có màn học hình |
| 2026-12-18 | Hình dạng phase 2 code xong trên máy (màn 14, 15, tô hình có nhấc tay; jest 46 suite / 752 test); chưa QA iPad, chưa deploy |
| 2026-12-18 | Hình dạng phase 3 code xong trên máy (Nghe chọn hình, Tìm đồ vật ở màn 16, hub 5 thẻ; jest 47 suite / 766 test); chưa QA iPad, chưa deploy, chưa commit |
| 2026-12-18 | Hình dạng phase 4 code xong (Ghép hình, màn 17; commit `29d497a`, `70231f0`; jest 50 suite / 799 test); preview đã deploy, chưa QA iPad |

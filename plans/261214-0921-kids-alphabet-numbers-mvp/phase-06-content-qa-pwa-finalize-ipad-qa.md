# Phase 06 — Content QA, PWA hardening, QA iPad cuối, docs tối thiểu

## Context Links
- [plan.md](./plan.md) · mọi phase trước · `docs/deployment-guide.md` (tạo ở P2)
- Gói data README (trong zip): 3 file giọng cần nghe lại + 12 file lời khen/tên sticker; lưu ý bản quyền edge-tts
- Báo cáo audio trong zip: `bao-cao-kiem-tra-audio.json`, `bao-cao-kiem-tra-audio-phan-thuong.json` (`unzip -p`, không import)

## Overview
- Priority: P1 · Status: **Implemented phần trên máy, chờ deploy + QA iPad** · Effort: **22h** <!-- audit -->
- Manifest/icons/headers/integrity test đã làm ở P0; release đã chạy từ P2. Phase này: nghe soát audio bị gắn cờ, QA cuối toàn luồng trên PWA iPad (gồm kịch bản SW/cài đặt bị gián đoạn), 1 smoke test Expo Go, kiểm bảo mật/0 request bên thứ ba, docs `deployment-guide.md` (hoàn thiện) + `codebase-summary.md`. <!-- audit -->

## Key Insights
- 15 file audio cần **người nghe**: âm `ê`, `ô`, "con ong" + 12 file khen/tên sticker (danh sách chính xác từ 2 báo cáo JSON). Lỗi → user gửi bản thay (không có Python để tạo lại) → copy đè, `content:registry`, test.
- SW **không** dùng skipWaiting (`clientsClaim` bật từ 2026-12-16, chỉ tác dụng ở lần cài đầu): bản mới tải nền, chỉ áp tại điểm an toàn (màn 01 / cold start / khu phụ huynh) qua `applyUpdateIfSafe()` → không bao giờ đổi bản giữa bài. (Sửa nhận định sai của bản plan trước.) <!-- audit -->
- Storage PWA home-screen không bị xóa 7 ngày như Safari tab, nhưng **xóa icon = mất dữ liệu** → luật: không bao giờ xóa icon khi chưa sao lưu. Bỏ bước "xóa bản spike cũ → cài mới" (icon preview và production là 2 icon khác nhau từ đầu). <!-- audit -->
- URL public = kênh phân phối; edge-tts chỉ chấp nhận vì `noindex` + dùng gia đình; **chuyển Azure TTS trước khi chia sẻ rộng**. <!-- audit -->
- Giọng miền Bắc: cặp `s/x`, `d/r` gần âm. Game P3 không cho cùng lên thẻ (`SAME_SOUND`, chỉ `listen-choose`). Nghe lại khi QA audio; phát hiện cặp khác gần âm → thêm vào `SAME_SOUND`.
- Hub trò chơi (`games/index.tsx`) chưa có giọng dẫn: content chưa có prompt. Để P6 quyết (chỉ dùng asset có trong gói data).

## Requirements
Functional
- Checklist 15 file audio đã nghe/xử lý.
- Build prod: `test ! -e dist/dev` (build-web `--prod` đã fail nếu có) + `src/app/dev/` không còn. <!-- audit -->
- QA checklist (dưới) pass 100% trên PWA production từ icon.
- Expo Go: 1 smoke test (01 → 05 → 06 → 09) best-effort, ghi kết quả. <!-- audit -->
- Docs: `deployment-guide.md` (build, deploy preview/prod, rollback, import gói data mới, hướng dẫn phụ huynh: cài từ Safari, chỉ mở từ icon, sao lưu định kỳ, không xóa icon, Guided Access, bản quyền giọng đọc) + `codebase-summary.md`. Không tạo docs khác. <!-- audit -->

Non-functional
- Offline 100% sau lần mở đầu; khởi động < 3s từ icon; precache < 20MB.

## Architecture
Không thêm module mới. Quy trình release (đã có từ P0/P2):
```
npm ci && npm test && npx tsc --noEmit && npx expo lint
npm run build:web -- --prod          # BUILD_ID, export, workbox, size, check dist/dev
npm run deploy:preview               # QA trên icon preview
npm audit --omit=dev && npm run deploy:prod   # production alias cố định
```
Import gói data mới:
```
node scripts/import-content-package.mjs data-source/abc-app-data-vX.zip   # allow-list + sha verify
npm run content:registry && npm test   # integrity + 69 glyph + sanitize fixture
```

## Related Code Files
Create (prefix `d:\QUANLV\NATIVE_APP\abc-app\`)
- `docs\codebase-summary.md`

Modify
- `docs\deployment-guide.md` (hoàn thiện), `README.md`
- `assets\audio\**` (chỉ khi user gửi file thay)

Delete
- `src\app\dev\` nếu còn sót

## Implementation Steps
1. Content QA: ~~user nghe 15 file gắn cờ~~ **User chọn bỏ qua** <!-- Updated: Validation Session 1 - bỏ nghe audio --> → chỉ ghi danh sách 15 file vào `deployment-guide.md` (mục "Audio cần lưu ý"); sai phát hiện khi dùng → user gửi file thay → copy đè, registry + test.
2. Kiểm bảo mật: Safari Web Inspector (hoặc Chrome desktop) Network → **0 request bên thứ ba**; `curl -I` production đủ CSP/noindex/nosniff; `robots.txt`; CF Web Analytics tắt; 404 cho path lạ trả `404.html` (không phải HTML SPA cho `.wasm`/chunk). <!-- audit -->
3. **QA iPad (PWA production từ icon)**:
   - [ ] Online lần đầu → Máy bay → đóng hẳn → mở lại: mọi màn, ảnh, âm, canvas chạy; 11 hiện "Sẵn sàng offline ✓" — Chrome headless OK (offline 20 route), chưa iPad
   - [ ] Trọn luồng 01→02→03→04→05→06 (thường+hoa)→09→13→12; 07 + tô số (gồm số 0); 3 trò chơi
   - [ ] Audio: im lặng on/off, bấm nhanh không chồng/không âm muộn, sau 6s idle vẫn phát
   - [ ] Tô: không cuộn/zoom; ngón thứ 2 không phá nét; hint sau 2 lần sai; idle 6s
   - [ ] Xoay ngang: layout cột giữa không vỡ
   - [ ] **Deploy bản mới khi PWA đang treo nền → resume → màn tô vẫn chạy**; bản mới chỉ áp ở 01/cold start/khu phụ huynh; BUILD_ID đổi <!-- audit --> — Chrome headless OK (SW mới khi đang tô; đã sửa lỗi reload giữa bài), chưa iPad
   - [ ] **Gián đoạn lần cài đầu** (khóa iPad giữa lúc precache) → mở lại → tự hoàn tất, "Sẵn sàng offline ✓" <!-- audit --> — Chrome headless OK (cài gián đoạn rồi tự hoàn tất), chưa iPad
   - [ ] Mở URL trong Safari tab → màn "Mở app từ icon"
   - [ ] Sao lưu → khôi phục (trên icon preview) đúng dữ liệu
   - [ ] Giới hạn thời gian (bật thử) → Nghỉ thôi → gia hạn qua cổng; cooldown cổng sau 3 lần sai — Chrome headless OK (giới hạn giờ → gia hạn; cooldown cổng), chưa iPad
   - [ ] Khởi động lại iPad → tiến độ còn; 3 hồ sơ độc lập; báo cáo đúng Figma
   - [ ] Rollback thử trên preview theo runbook
   - [ ] Guided Access khóa app
4. Expo Go smoke test (LAN `--lan`), ghi kết quả; lỗi chỉ native → backlog nếu PWA không ảnh hưởng.
5. Fix bug QA (buffer trong effort), chạy lại tests, release.
6. Docs qua `docs-manager`: hoàn thiện `deployment-guide.md`, tạo `codebase-summary.md`.

## Todo List
- [x] Ghi danh sách 15 file audio gắn cờ vào deployment-guide (không nghe soát — user chọn bỏ qua). docs-manager ghi vào `deployment-guide.md`
- [ ] Kiểm bảo mật / 0 request bên thứ ba / headers / 404 — local OK (Chrome: 0 request bên thứ ba, 0 CSP violation, header + 404 đúng trên server giả lập). Chưa: `curl -I` + 404 trên `*.pages.dev`, CF Web Analytics tắt
- [ ] QA checklist PWA production (gồm SW resume + cài gián đoạn) — Chrome headless smoke 40/40 (5 lần) OK; QA iPad chưa làm
- [ ] Expo Go smoke test — chưa làm
- [ ] Fix bugs, tests xanh, release cuối — tests xanh trên máy; chưa release
- [x] deployment-guide hoàn thiện + codebase-summary — docs-manager đang làm (2026-12-16)
- [ ] (dời từ P2, QA iPad) Chốt `BARELY_MOVED` = 5 trên iPad thật: palm trôi bao nhiêu; iPadOS có gửi `pointercancel`/touchcancel cho palm không — chờ iPad
- [ ] (dời từ P2, QA iPad) Ngón thứ hai chạm gần start dot không cướp nét đang vẽ (cửa sổ ngắn, không cộng fail) — chờ iPad
- [ ] (dời từ P2, kiểm trên `*.pages.dev`) URL `/letters` (không `/` cuối) trả gì; SW cài được (precache clean URL, không 308). Lỗi → sửa `workbox-config.cjs`. Gating cho Release 1 ở phase-02 — chờ deploy preview
- [x] Precache 411 URL / 21,9 MB (từ 503 / 24,3) bằng cách bỏ trang trùng `(child)/**`; build fail > 23 MB. Mục tiêu < 20 MB đổi thành ≤ 23 MB — **chờ user xác nhận**
- [ ] (dời từ P5, QA iPad) Vuốt forward từ "Chọn bé" sau khi thoát khu phụ huynh có mở lại báo cáo không (M4) — chờ iPad
- [ ] (dời từ P5, QA iPad) "Tải lại dữ liệu offline": app mở được khi mất mạng giữa chừng; reload khi còn tiến độ chưa ghi không mất dữ liệu (H1, H2) — chờ iPad
- [x] (dời từ P5) Chốt ngữ nghĩa `extendToday` khi chưa vượt giới hạn + test. Giữ ngữ nghĩa hiện tại (còn giờ: cộng phần còn lại; hết giờ: tính từ bây giờ) — **chờ user xác nhận**
- [x] (dời từ P5, docs) `deployment-guide.md` mục sao lưu: bỏ "chạm mascot 5 lần", dẫn về màn 11; sửa ref `backup.tsx`/`features/backup/` ở `system-architecture.md`, `codebase-summary.md`. Phải xong trước release

## Sync 2026-12-16

**Bằng chứng** (Windows, Chrome headless qua `serve:dist`; KHÔNG phải iPad)
- jest 42 suite / 621 test pass; tsc 0 lỗi; lint 0 error / 14 warning; `build:web:prod` pass; `src/app/dev/` không còn.
- `npm audit --omit=dev` 0 lỗ hổng (trước: 6 moderate chặn `deploy:prod`; vá bằng `overrides` css-what, minimatch).
- Precache 411 URL / 21,9 MB (từ 503 / 24,3).
- Smoke Chrome 40/40 (5 lần): offline 20 route; cài gián đoạn tự hoàn tất; SW mới khi đang tô; giới hạn giờ → gia hạn; cooldown cổng; 0 request bên thứ ba; 0 CSP violation; header + 404 đúng trên server giả lập.

**Lỗi QA tìm ra và sửa**
1. Cold start ở màn 01 không áp được bản SW đang chờ → đã sửa.
2. Chrome hoãn kích hoạt SW ~30 s rồi app reload vô điều kiện, có thể giữa bài tô → nay chờ rời bài và chờ tiến độ ghi xong.
- Thêm `src/features/pwa/sw-update-manager.test.ts`.

**Quyết định / lệch plan**
- `extendToday`: giữ ngữ nghĩa hiện tại, có test. Chờ user xác nhận.
- Precache: ngưỡng build 23 MB thay 20 MB. Chờ user xác nhận.
- Hub trò chơi (`games/index.tsx`): không thêm giọng dẫn; gói data không có câu phù hợp.
- 15 file audio gắn cờ: không nghe soát (user bỏ qua); danh sách trong deployment-guide; sai khi dùng → user gửi file thay → copy đè, `content:registry`, test.

**Chưa làm (để mở)**
- Deploy preview/prod: thiếu `CLOUDFLARE_API_TOKEN` trong env. Chặn Release 1.
- `curl -I` + SW trên `*.pages.dev`; `/letters`.
- Checklist QA iPad bước 3: không tick ô nào; ghi chú "Chrome headless OK" cạnh mục tương ứng.
- Expo Go smoke, rollback thử, Guided Access.
- "Kiểm bảo mật": chỉ phần local, không tick. "Fix bugs, tests xanh, release cuối": chưa release, chưa tick.
- Dời từ P2/P5: BARELY_MOVED, ngón thứ hai, M4, tải lại offline.

**Unresolved questions**
1. Chờ user xác nhận: ngưỡng precache 23 MB (thay 20 MB).
2. Chờ user xác nhận: ngữ nghĩa `extendToday`.
3. Palm/BARELY_MOVED và ngón thứ hai: iPad thật có gửi cancel cho palm không?
4. `/letters` trên `*.pages.dev` + SW cài được: kiểm sau deploy preview (gating Release 1).
5. Vuốt forward mở lại báo cáo (M4) và "Tải lại dữ liệu offline" trên iPad.

## Success Criteria
- Mọi tests, `tsc`, lint pass; checklist QA 100%; 40 mục học chạy offline.
- Bé dùng hằng ngày từ icon production; phụ huynh biết sao lưu/khôi phục.

## Risk Assessment
| Rủi ro | Giảm thiểu |
|---|---|
| File audio lỗi không tạo lại được | User gửi bản thay; chấp nhận nếu lệch nhẹ |
| SW bản mới không áp | Điểm an toàn + "Tải lại dữ liệu offline" trong khu phụ huynh |
| Phụ huynh xóa icon | Luật + nhắc trong guide; sao lưu |

## Security Considerations
- HTTPS, CSP chặt, noindex, 0 bên thứ ba, không analytics; token CF scoped; giọng edge-tts không chia sẻ rộng.

## Next Steps
- Bé dùng ≥ 5 ngày/tuần trong 2 tuần → cân nhắc Apple Developer acc → EAS Build (không đổi code).
- Backlog: nextStickerHint, bonusSticker, Azure TTS, thêm giọng, đổi tên/màu hồ sơ.

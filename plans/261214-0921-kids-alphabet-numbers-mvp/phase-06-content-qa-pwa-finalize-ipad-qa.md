# Phase 06 — Content QA, PWA hardening, QA iPad cuối, docs tối thiểu

## Context Links
- [plan.md](./plan.md) · mọi phase trước · `docs/deployment-guide.md` (tạo ở P2)
- Gói data README (trong zip): 3 file giọng cần nghe lại + 12 file lời khen/tên sticker; lưu ý bản quyền edge-tts
- Báo cáo audio trong zip: `bao-cao-kiem-tra-audio.json`, `bao-cao-kiem-tra-audio-phan-thuong.json` (`unzip -p`, không import)

## Overview
- Priority: P1 · Status: pending · Effort: **22h** <!-- audit -->
- Manifest/icons/headers/integrity test đã làm ở P0; release đã chạy từ P2. Phase này: nghe soát audio bị gắn cờ, QA cuối toàn luồng trên PWA iPad (gồm kịch bản SW/cài đặt bị gián đoạn), 1 smoke test Expo Go, kiểm bảo mật/0 request bên thứ ba, docs `deployment-guide.md` (hoàn thiện) + `codebase-summary.md`. <!-- audit -->

## Key Insights
- 15 file audio cần **người nghe**: âm `ê`, `ô`, "con ong" + 12 file khen/tên sticker (danh sách chính xác từ 2 báo cáo JSON). Lỗi → user gửi bản thay (không có Python để tạo lại) → copy đè, `content:registry`, test.
- SW **không** dùng skipWaiting/clientsClaim: bản mới tải nền, chỉ áp tại điểm an toàn (màn 01 / cold start / khu phụ huynh) qua `applyUpdateIfSafe()` → không bao giờ đổi bản giữa bài. (Sửa nhận định sai của bản plan trước.) <!-- audit -->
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
   - [ ] Online lần đầu → Máy bay → đóng hẳn → mở lại: mọi màn, ảnh, âm, canvas chạy; 11 hiện "Sẵn sàng offline ✓"
   - [ ] Trọn luồng 01→02→03→04→05→06 (thường+hoa)→09→13→12; 07 + tô số (gồm số 0); 3 trò chơi
   - [ ] Audio: im lặng on/off, bấm nhanh không chồng/không âm muộn, sau 6s idle vẫn phát
   - [ ] Tô: không cuộn/zoom; ngón thứ 2 không phá nét; hint sau 2 lần sai; idle 6s
   - [ ] Xoay ngang: layout cột giữa không vỡ
   - [ ] **Deploy bản mới khi PWA đang treo nền → resume → màn tô vẫn chạy**; bản mới chỉ áp ở 01/cold start/khu phụ huynh; BUILD_ID đổi <!-- audit -->
   - [ ] **Gián đoạn lần cài đầu** (khóa iPad giữa lúc precache) → mở lại → tự hoàn tất, "Sẵn sàng offline ✓" <!-- audit -->
   - [ ] Mở URL trong Safari tab → màn "Mở app từ icon"
   - [ ] Sao lưu → khôi phục (trên icon preview) đúng dữ liệu
   - [ ] Giới hạn thời gian (bật thử) → Nghỉ thôi → gia hạn qua cổng; cooldown cổng sau 3 lần sai
   - [ ] Khởi động lại iPad → tiến độ còn; 3 hồ sơ độc lập; báo cáo đúng Figma
   - [ ] Rollback thử trên preview theo runbook
   - [ ] Guided Access khóa app
4. Expo Go smoke test (LAN `--lan`), ghi kết quả; lỗi chỉ native → backlog nếu PWA không ảnh hưởng.
5. Fix bug QA (buffer trong effort), chạy lại tests, release.
6. Docs qua `docs-manager`: hoàn thiện `deployment-guide.md`, tạo `codebase-summary.md`.

## Todo List
- [ ] Ghi danh sách 15 file audio gắn cờ vào deployment-guide (không nghe soát — user chọn bỏ qua)
- [ ] Kiểm bảo mật / 0 request bên thứ ba / headers / 404
- [ ] QA checklist PWA production (gồm SW resume + cài gián đoạn)
- [ ] Expo Go smoke test
- [ ] Fix bugs, tests xanh, release cuối
- [ ] deployment-guide hoàn thiện + codebase-summary
- [ ] (dời từ P2, QA iPad) Chốt `BARELY_MOVED` = 5 trên iPad thật: palm trôi bao nhiêu; iPadOS có gửi `pointercancel`/touchcancel cho palm không
- [ ] (dời từ P2, QA iPad) Ngón thứ hai chạm gần start dot không cướp nét đang vẽ (cửa sổ ngắn, không cộng fail)
- [ ] (dời từ P2, kiểm trên `*.pages.dev`) URL `/letters` (không `/` cuối) trả gì; SW cài được (precache clean URL, không 308). Lỗi → sửa `workbox-config.cjs`. Gating cho Release 1 ở phase-02
- [ ] Precache hiện 503 URL / 24,3 MB (build P5, 2026-12-15), vượt mục tiêu < 20 MB: giảm dung lượng hoặc chỉnh mục tiêu
- [ ] (dời từ P5, QA iPad) Vuốt forward từ "Chọn bé" sau khi thoát khu phụ huynh có mở lại báo cáo không (M4)
- [ ] (dời từ P5, QA iPad) "Tải lại dữ liệu offline": app mở được khi mất mạng giữa chừng; reload khi còn tiến độ chưa ghi không mất dữ liệu (H1, H2)
- [ ] (dời từ P5) Chốt ngữ nghĩa `extendToday` khi chưa vượt giới hạn (cộng phần còn lại hay tính từ bây giờ) + test
- [x] (dời từ P5, docs) `deployment-guide.md` mục sao lưu: bỏ "chạm mascot 5 lần", dẫn về màn 11; sửa ref `backup.tsx`/`features/backup/` ở `system-architecture.md`, `codebase-summary.md`. Phải xong trước release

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

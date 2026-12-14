# Retest Phase 01 — "Bé vui học" (sau code review)

Ngày: 2026-12-14 · Môi trường: Windows 11, Node 24.20.0, Expo SDK 58, `dist/` build mới (`npm run build:web`)
Phạm vi: jest, tsc, smoke runtime headless Chrome (22 bước cũ + ca a–e mới). Không sửa `src/`, không commit, không đưa script QA vào repo.

## 1. Tổng quan

| Hạng mục | Kết quả |
|---|---|
| `npx jest` | PASS — 12/12 suite, 67/67 test (~3.5s) |
| `npx tsc --noEmit` | PASS — exit 0, 0 lỗi |
| `npm run serve:dist` (port 3000) | PASS — 200 `/`, `/coming-soon`; đã dừng, port 3000 trả về không listen |
| Smoke runtime (38 check, gồm 22 bước cũ + a–e) | **38/38 PASS** |
| Console error / pageerror | 0 |
| CSP violation (securitypolicyviolation + diag) | 0 |

Không có blocker.

## 2. Kết quả theo mục yêu cầu

| Mục | Kết quả | Chi tiết |
|---|---|---|
| 1. jest + tsc | PASS | 67/67, 0 lỗi TS (kỳ vọng 67/67, 0 lỗi) |
| 2. Smoke 22 bước (01→02→03→04→05/07, number-0, coming-soon, guard không `?debug=1`, hydrate `{broken`) | PASS 22/22 | Luồng fresh install: 1 hồ sơ "Bé", 4 thẻ home, 29 ô chữ, number-0 "Không có gì để đếm cả!", number-3 đếm 3 đối tượng, Trò chơi → /coming-soon. Guard hiển thị "Mở app từ biểu tượng nhé!". `{broken` → "Không đọc được dữ liệu học", backup `abc-progress.backup.<ts>` = `{broken`, `abc-progress` không bị ghi đè |
| 3a. "Khu phụ huynh" trên 02 → /coming-soon | PASS | Tới `/coming-soon`, sau 1.5s vẫn ở `/coming-soon`, không redirect về `/profiles` |
| 3b. Blob hợp lệ sai shape `{"state":{"hello":1},"version":1}` | PASS | Hiện "Không đọc được dữ liệu học", có backup key chứa đúng blob, `abc-progress` giữ nguyên blob |
| 3c. "Bắt đầu lại" → "Đồng ý, bắt đầu lại" | PASS | Thoát recovery, qua "Bắt đầu" → /profiles, đúng 1 hồ sơ "Bé", 2 backup key vẫn còn |
| 3d. 04 chạm "a" → 05, diag quanh thời điểm đó | PASS (có giới hạn) | Không có dòng `speakRefs failed` / `feedback voice failed` / `audio refused` (sau unlock) / cancel mới. Diag mới: 0 dòng. Xem mục 3 |
| 3e. Kích thước nút "Bắt đầu" ở 01 | PASS | Box đo được **280×72**, không full-width (820px viewport). Khớp với nút nhìn thấy trong `01-welcome.png` (~270→550 px ngang, ~72 px cao) |
| 4. Screenshot 820×1180 (01, 03, 05, 07, recovery) + landscape 1180×820 màn 04 | PASS | Đã ghi đè vào `plans/reports/screenshots-phase-01/` (xem mục 5) |
| 5. Dừng server | PASS | `taskkill` PID 17344 (+ cây process); curl sau đó trả 000 |

## 3. Chi tiết ca đáng chú ý

**Audio autoplay (bước 21, đã sửa cách kiểm).** Check cũ "không có `audio refused`" fail: 8 dòng `audio refused ... AudioContext suspended (needs a tap)` xuất hiện. Phân tích diag đầy đủ theo từng boot (page load):
- Refused xảy ra trước gesture đầu tiên của mỗi page load (`goto` = reload, AudioContext suspended). Đây là hành vi đúng của `needsUnlock`, không phải lỗi.
- Refused **sau** `webaudio unlocked` trong cùng boot: **0**.
- Tiêu chí đúng là "0 refused sau unlock". Script đã đổi check sang tiêu chí này, không làm yếu check.

**Lưu ý về script cũ.** Bước 21–22 của script cũ chạy trên màn recovery nên `clickLabel(...).catch(() => {})` nuốt lỗi, check gần như vô nghĩa. Bản mới chạy trên state hợp lệ.

**Ca 3d.** Tap "a" không sinh dòng diag nào. Ca `cancelled` của `playVoice` trả về `'cancelled'` lặng lẽ, không `diag()`, nên diag không thể chứng minh voice có bị cancel hay không. Chỉ xác nhận được: không có lỗi play/refuse và không có `speakRefs failed`. Muốn kiểm cancel thật cần instrument (log khi `VoiceResult === 'cancelled'`) hoặc test audio trên thiết bị thật.

**Reset (3c).** Sau "Đồng ý, bắt đầu lại" app quay về `/?debug=1` (màn welcome) và phải bấm "Bắt đầu" lần nữa mới tới /profiles. Không phải lỗi theo check, nhưng cần xác nhận đây là hành vi mong muốn.

**Diag có `sw update check failed InvalidStateError`** (1 lần khi boot trên localhost, như lần trước). Không xuất hiện trong console error, không chặn.

## 4. Lỗi / rủi ro

Không có FAIL thực sự trên app. Không có lỗi cần fix bắt buộc.

Ghi nhận (low):
1. `sw update check failed InvalidStateError` trên localhost, lặp lại từ lần test trước. Chưa xác minh trên `*.pages.dev`.
2. Ca 3d không kiểm được cancel thật (xem mục 3).
3. Mascot path `/assets/assets/...` từ report trước: không kiểm lại trong lần này.

## 5. Screenshot

Thư mục: `d:/QUANLV/NATIVE_APP/abc-app/plans/reports/screenshots-phase-01/`
- Portrait 820×1180: `01-welcome`, `02-profiles`, `03-home`, `04-letters-map`, `05-letter-a`, `05-letter-a-after-tap`, `06-number-0`, `07-number-3`, `08-coming-soon`, `08b-coming-soon-from-profiles`, `09-standalone-guard`, `10-recovery`.
- Landscape 1180×820: `04-letters-map-landscape.png`.

Đã xem trực quan `01-welcome.png`: layout đúng, nút "Bắt đầu" kích thước đúng như đo. Các ảnh còn lại chỉ xác nhận bằng assert text, chưa review mắt.

## 6. Hạn chế

- Không có audio thật (headless). Chưa test iPad Safari / PWA standalone thật.
- Nhánh standalone positive (`display-mode: standalone`) chưa test.
- Chạy 1 lần; chưa đo flaky qua nhiều lần.
- Script QA nằm ngoài repo: `C:/Users/Admin/AppData/Local/Temp/claude/s/705185102908/scratchpad/qa/qa-phase01-retest.mjs`. Kết quả JSON và diag đầy đủ cùng thư mục (`results-retest.json`, `diag-full-retest.txt`).

## 7. Khuyến nghị (ưu tiên)

1. (P1) Test trên iPad Safari PWA thật: audio thật, standalone thật, unlock sau idle.
2. (P2) Thêm log `cancelled` cho `playVoice` (hoặc test đơn vị) để ca "voice không bị cancel ngay" kiểm được tự động.
3. (P2) Đưa các ca a–e vào E2E (`npm run test:e2e`) thay vì script scratch.
4. (P3) Điều tra SW `InvalidStateError` trên localhost và trên preview thật.

## Câu hỏi chưa giải quyết

1. Sau "Bắt đầu lại", app về màn welcome và yêu cầu bấm "Bắt đầu" lần nữa — đây có phải UX mong muốn?
2. Có cần instrument log `cancelled` cho voice để kiểm chứng ca 3d tự động không? (Cần quyết định vì đụng `src/`, lần này không sửa.)
3. Ai chạy test trên iPad Safari thật, và khi nào?
4. `sw update check failed InvalidStateError` có xuất hiện trên `*.pages.dev` không, hay chỉ localhost?

# Sync-back plan — P0 còn thiếu + Phase 01

Ngày: 2026-12-14 · Plan: `plans/261214-0921-kids-alphabet-numbers-mvp/`

## Đã sync

| File | Thay đổi |
|---|---|
| `plan.md` | Status table: P0 "In progress", P1 "Implemented, chờ QA iPad". Thêm trạng thái ngắn. Tách audit + validation sang file riêng (plan còn ~70 dòng, < 80). |
| `audit-and-validation-log.md` (mới) | Chuyển nguyên văn bảng audit 15 finding + validation log 6 câu từ plan.md |
| `phase-00-...` | Status "In progress". Todo: 6 [x], 4 [~], 5 [ ] (kèm ghi chú). Mục lệch plan |
| `phase-01-...` | Status "Implemented — chờ QA iPad". Todo: 9 [x], QA iPad [ ]. Mục Sync: bằng chứng, lệch plan, lỗi mở |

Phase 02–06: không đổi, vẫn Pending.

## Bằng chứng

- Jest: 12 suite (tester 1435: 67/67). Tsc 0 lỗi. Smoke headless 38/38. CSP violation 0.
- Review: 7.5 → 8.7 (0 Critical/High). Vòng 3 đang chạy, chưa có report.
- Chưa có: iPad thật (audio, standalone, unlock sau idle), spike GO checklist trên iPad, deploy preview.

## Chưa đánh dấu xong (thiếu bằng chứng)

- P0: GO/NO-GO iPad, Expo Go version, secret scan, commit `package-lock` + `npm ci`, token CF, deploy preview, URL production.
- P1: QA iPad PWA preview.
- P1 review: M-N1, M-N2 (Medium) chưa có bằng chứng đã fix.

## Việc user/main agent cần làm để hoàn thành plan

Plan còn nhiều việc mở. Main agent PHẢI hoàn thành implementation plan và các task chưa xong. Đây là điều quan trọng nhất:
1. Chạy checklist GO trên iPad (P0), ghi kết quả README.
2. Ghi Expo Go version, tắt auto-update, chạy secret scan, commit đầu.
3. Fix M-N1, M-N2 (và review vòng 3) rồi chạy lại jest/tsc/smoke.
4. Deploy preview, chốt URL production trước khi bé cài.
5. QA iPad P1 theo checklist gộp, rồi mới sang P2.

## Unresolved questions

1. Test count: report 1435 ghi 67; user báo 72. Cần chạy `npx jest` để xác nhận.
2. Kết quả review vòng 3 và có fix M-N1/M-N2 chưa?
3. Ai và khi nào chạy QA iPad thật cho P0 và P1?
4. Sau "Bắt đầu lại", app về welcome và phải bấm "Bắt đầu" lần nữa. Đây có đúng UX mong muốn?
5. Màn 02–07 build từ snapshot PARTIAL. Có cần chụp lại Figma khi quota reset để so màu/variant?
6. Jest config nằm trong `package.json`, không `jest.config.js` như plan. Chấp nhận lệch?

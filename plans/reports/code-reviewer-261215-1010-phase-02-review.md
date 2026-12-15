# Code review Phase 02 — tracing engine + trace screen

Tổng hợp từ 2 vòng của agent `code-reviewer` (agent không ghi được file, report này ghi lại từ nội dung trả về) và trạng thái xử lý.

| Vòng | Điểm | Critical | High | Medium | Low |
|---|---|---|---|---|---|
| 1 | 8/10 | 0 | 1 | 3 | 8 |
| 2 | 9/10 | 0 | 0 | 1 | 6 |

Chưa có vòng 3: các bản sửa sau vòng 2 mới qua test tự động + smoke, chưa được review độc lập.

## Vòng 1

| Mục | Nội dung | Trạng thái |
|---|---|---|
| H1 | Nút "Thử lại" ở ErrorBoundary vô hiệu vì Skia giữ promise CanvasKit đã reject | Đã sửa: web reload trang |
| M1 | Ghi progress lỗi (quota) bị nuốt; restore báo thành công sai | Đã sửa: cờ `writeFailed` + banner; restore chờ ghi, lỗi thì rollback |
| M2 | Palm trên start dot khoá ngón của bé | Đã sửa: `canTakeOver`; hoàn thiện ở vòng 2 (M1) |
| M3 | Docs/README còn nhắc spike | Làm ở finalize (`docs-manager`) |
| L1, L2, L4–L8 | Dispose ink, delay 3 s, comment, spacing, message, tách test, multi-touch | Đã sửa |
| L3 | sfx phát trễ sau `stopAll` | Dời P3 (chặn bằng token sẽ mất tiếng lần chạm đầu) |

## Vòng 2

| Mục | Nội dung | Trạng thái |
|---|---|---|
| M1 | "Vừa bắt đầu" đo bằng `progress` → chạm lệch + rung nhẹ bị tính fail, palm trôi vẫn khoá (15–20% vị trí chạm) | Đã sửa: đo quãng ngón rời điểm chạm (`BARELY_MOVED` = 5) |
| L1 | Bấm "Tô lại" khi ngón còn trên bảng để lại vệt mực | Đã sửa: `hasInk` |
| L2 | Ngón thứ hai gần start dot có thể cướp nét vừa bắt đầu | Chờ QA iPad (cửa sổ ngắn, không cộng fail) |
| L3 | Recovery (`restoreFromJson`, `startOver`) báo ok dù chưa ghi được; có banner | Dời P5 |
| L4 | Import khi `writeFailed` bỏ mất phần chỉ có trong memory | Đã sửa: ghi state trước khi backup |
| L5 | Rollback không trả lại read-only/`newerVersion`; hiện không với tới được | Dời P5 |
| L6 | Comment `onTouchesCancel` sai trên web | Đã sửa |

## Kiểm tra sau khi sửa vòng 2

- jest 24 suites / 423 test pass; tsc 0 lỗi; lint 0 error / 8 warning; `build:web:prod` pass.
- Smoke Chrome (cảm ứng giả lập): luồng 05→06→09, 7 chữ có dấu, offline qua service worker, palm trôi trên start dot, "Tô lại" giữa nét. Quota đầy, chặn wasm rồi "Thử lại" cũng pass.
- Chưa chạy trên iPad thật, chưa deploy.

## Câu hỏi chưa giải quyết

1. Recovery mà không ghi được: cho vào app ở chế độ chưa lưu (như hiện tại, có banner) hay giữ ở màn recovery? Quyết ở P5.
2. Palm thật trên iPad trôi bao nhiêu, iPadOS có gửi `pointercancel` cho palm không? Cần QA để chốt `BARELY_MOVED`.

# Code review Phase 03: trò chơi + question generator

**9/10 · Critical 0 · High 0 · Medium 2 · Low 5.** Review bằng đọc code + jest/tsc/lint. Không chạy iPad.

| ID | Phát hiện | Xử lý |
|---|---|---|
| M1 | Giọng miền Bắc: `s`/`x` và `d`/`r` có thể cùng âm, hai thẻ cùng lên màn thì bé nghe đúng vẫn bị tính sai (~5% số ván khi học đủ 29 chữ) | Đã sửa: `SAME_SOUND` trong `question-generator.ts` (chỉ listen-choose) + test |
| M2 | App xuống nền giữa ván → `stopAll()`, quay lại không đọc lại câu hỏi; timer có thể phát prompt khi đang ẩn | Đã sửa: `AppState` trong `use-game-session.ts`. Còn QA iPad |
| L1 | Chọn sai rồi thoát → `attempts: 0, mistakes: 1` | Ràng buộc cho P5: không chia `mistakes/attempts` khi chưa chặn 0 |
| L2 | Bé chưa học chữ nào luôn gặp a/ă/â cả 5 round | Đã sửa: user chốt lấy đáp án nhiễu từ ít nhất 8 mục |
| L3 | Hub không có giọng dẫn | Content chưa có prompt, để P6 |
| L4 | Hook `use-game-session` và `isCurrent` của web backend chưa có unit test | Mới kiểm bằng smoke trình duyệt |
| L5 | `idle-prompter` nằm ở `features/tracing`; docs/plan chưa cập nhật | Docs/plan cập nhật ở bước finalize; không dời file |

## Lệch plan (reviewer đánh giá hợp lý)
- `applyGameResult` không nhận `mistakes`: đã ghi từng lần sai qua `recordConfusion`, tránh đếm đôi.
- Màn 09 dùng `?gameId=` thay `source=game`.
- `screenBound` chỉ cho feedback sfx, không cho tap sfx.
- Bong bóng hiện chữ đáp án theo Figma `7:214` → `confusions` không thuần đo khả năng nghe. **Cập nhật 2026-12-15:** user chốt ẩn chữ, đã sửa.

## Câu hỏi chưa giải quyết
1. `s/x`, `d/r` nghe có phân biệt được không? Cần người nghe file.
2. ~~Bé chưa học chữ nào: giữ a/ă/â hay đáp án nhiễu rộng hơn?~~ Đã chốt: rộng hơn.
3. iPad: quay lại app có phát được tiếng mà không cần chạm không?

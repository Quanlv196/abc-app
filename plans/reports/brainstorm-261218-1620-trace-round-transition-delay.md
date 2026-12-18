# Brainstorm — Delay khi chuyển vòng tô (thường → in hoa) và sang màn hoàn thành

Ngày: 2026-12-18 · Nền tảng gặp lỗi: Web/PWA (iPad Safari)

## Vấn đề
Sau khi tô xong chữ thường, phải chờ một lúc mới sang chữ in hoa; tô xong chữ in hoa lại chờ tiếp mới sang màn 09 (Hoàn thành). Người dùng cảm thấy app bị lag.

## Nguyên nhân (đã kiểm tra code)
- Không phải do load chậm. Đây là **timer cố ý** trong `src/features/tracing/use-trace-lesson.ts`:
  - `ROUND_DONE_MS = 2000`: chờ cố định trước khi sang vòng tiếp.
  - `LESSON_DONE_MS = 3000`: chờ cố định trước khi `router.replace('/lesson-complete')`. Lý do: rời màn hình sẽ cắt giọng đọc, mà lời khen dài nhất là 2.8s.
- Lời khen `feedback.sets.traceDone` thực tế dài **0.86–2.53s** (+ `voiceDelayMs` 250ms), trung bình khoảng 1.4s. Thời gian chờ cố định vì vậy dư 0.5–1.5s.
- Trong lúc chờ, bảng tô **đứng yên**, không có hiệu ứng nào báo là đã xong, nên trông như bị đơ.
- Ở vòng cuối, lời khen của `traceDone` bị nối ngay bằng fanfare của màn 09 (`playLessonDone`), nên giọng bị phát hai lần liền nhau và phần chờ 3s gần như vô ích.
- Web: 4 ảnh của màn 09 (confetti, badge, mascot, sao) không được preload, nên trên iPad Safari ảnh có thể hiện lần lượt từng cái sau khi chuyển màn.

## Các hướng đã xét
| Hướng | Ưu | Nhược |
|---|---|---|
| A. Rút ngắn timer + hiệu ứng ăn mừng + preload (**đã chọn**) | Nhanh hơn rõ rệt; lúc chờ trông như đang ăn mừng chứ không như lag; ảnh màn 09 hiện đủ ngay | Thêm 1 animation nhỏ |
| B. Chỉ rút ngắn timer | Sửa ít nhất | Vẫn đứng yên 1–2.8s |
| C. Giữ timer, thêm spinner/loading | Dễ làm | Không có gì đang load: spinner nói sai sự thật, trong app trẻ em còn làm app có vẻ chậm hơn. **Loại** |
| D. Chuyển ngay | Nhanh nhất | Cắt lời khen, bé không kịp thấy chữ mình vừa tô xong. **Loại** |

## Giải pháp chốt
1. **Chờ theo độ dài lời khen** (vòng không cuối): `playFeedbackRef` đã trả về số ms phần giọng đọc, nên đặt `delay = clamp(spokenMs + 300, 900, 2000)`. Bỏ hằng số 2000 cứng.
2. **Vòng cuối không đọc lời khen**: chỉ phát sfx (`trace-done`, `star`), chuyển sang màn 09 sau khoảng 800ms; màn 09 tự lo fanfare và giọng đọc. Thời gian chờ giảm từ 3000ms còn khoảng 800ms.
   - Vẫn lưu kết quả ngay như hiện tại (`applyLessonResult` trước khi đặt timer).
3. **Hiệu ứng ăn mừng trên bảng tô** khi `view.roundDone`: chữ nảy nhẹ (scale 1 → 1.08 → 1, spring, Reanimated) bọc quanh `TracingCanvasHost` trong `trace-board.tsx`. Tùy chọn: hiện mascot/ngôi sao nhỏ ở góc. Không đụng vào Skia, chỉ animate `Animated.View`.
4. **Preload ảnh màn 09**: khi bắt đầu vòng cuối (hoặc lúc mount nếu chỉ có 1 vòng), gọi `Image.prefetch` (expo-image) cho `lessonDone.confetti/badges[0]/image/starImages[*]`. Đường dẫn phải resolve qua `getAsset()` và lấy `Asset.fromModule(...).uri` trên web.

Ước tính: lower→upper từ 2.0s còn khoảng 1.1–2.0s (trung bình khoảng 1.5s, có hiệu ứng nên không thấy lag); upper→hoàn thành từ 3.0s còn khoảng 0.8s.

## File dự kiến sửa
- `src/features/tracing/use-trace-lesson.ts`: logic delay, sfx-only cho vòng cuối, kích hoạt preload.
- `src/features/tracing/trace-board.tsx`: wrapper animate khi `roundDone`. Nếu file vượt 200 dòng thì tách thành `trace-board-celebration-bounce.tsx`.
- `src/features/feedback/feedback-player.ts`: có thể cần thêm helper phát sfx của một set mà không đọc giọng (hoặc gọi `playFeedbackRef('sfx.trace-done')` trực tiếp, cách này đơn giản hơn).
- Helper preload (ví dụ `src/features/feedback/preload-lesson-done-images.ts`) hoặc đặt cạnh `preloadRefs`.

## Rủi ro
- Bé chạm tiếp trong lúc nảy: canvas vẫn nhận input khi `roundDone`. Hiện session đã chặn sau khi xong vòng, cần kiểm lại.
- `Image.prefetch` với asset module trên web: cần resolve ra URI. Nếu service worker đã precache thì không tốn gì thêm.
- Test hiện có (`trace-lesson-session`, `trace-evaluator-*`) không phụ thuộc timer. Nên thêm test cho hàm tính delay (pure function `roundAdvanceDelayMs(spokenMs)`).
- Nếu tắt sfx trong cài đặt phụ huynh: vòng cuối sẽ im lặng khoảng 800ms. Chấp nhận được vì có hiệu ứng nảy và màn 09 có fanfare ngay sau đó.

## Tiêu chí kiểm
- iPad Safari (PWA): chuyển thường → in hoa ≤ 2s và có hiệu ứng; in hoa → màn 09 ≤ 1s; ảnh màn 09 hiện đủ ngay khi vào.
- Lời khen ở vòng không cuối không bị cắt.
- Rời màn hình giữa lúc ăn mừng: không điều hướng muộn (giữ `clearTimeout` trong cleanup).
- jest pass, `tsc` 0 lỗi.

## Câu hỏi còn mở
- Ngoài timer, có còn độ trễ thật nào khi Skia vẽ lại ở vòng mới trên iPad Safari không? Cần đo bằng performance trace nếu sau khi sửa vẫn thấy chậm.
- Có muốn thêm mascot/sao nhỏ trên bảng khi xong vòng, hay chỉ cần hiệu ứng nảy?

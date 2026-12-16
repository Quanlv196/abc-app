# Phase 02 — Bản đồ hình, học hình, tô hình

## Context Links
- [plan.md](./plan.md) · [brainstorm mục 3.3, 3.4](../reports/brainstorm-261216-1119-shapes-learning-feature.md)
- Mockup trong zip: `figma/mockups/14-be-hoc-hinh.png`, `15-hoc-hinh-tron.png`
- Code: `src/features/tracing/`, `src/app/(child)/letters/[id].tsx`, `src/features/learning-map/`

## Overview
- Priority: P1 · Status: **Pending** · Blocked by: P1
- Trọn một bài hình: trang chủ → bản đồ → thẻ hình → tô → hoàn thành → sticker.

## Key Insights
- Chu vi là một nét liền, dài nhất 304 (nét chữ dài nhất 170). `up()` hiện gọi `fail()` và xóa cả nét.
- `completeAt` 0,85 làm hình tự khép khi còn hở 18–45 đơn vị (hình vuông: hơn nửa cạnh cuối).
- Nhấc tay thì canvas gọi `clearInk()`. Giữ `progress` trong evaluator là **chưa đủ**: phải vẽ lại phần đã tô.
- `stroke.start` đang dùng cứng ở 4 chỗ: `down`, `canTakeOver`, `StartDotOverlay`, mũi tên.
- Nét khép kín có `start` ≈ `end`; cửa sổ `maxSkip` đã ngăn nhảy thẳng tới cuối.
- Trái tim có 2 nét, nét 2 bắt đầu xa chỗ nét 1 kết thúc → không auto-continue.
- Data ghi ngôi sao 10 cạnh, bán nguyệt 1 cạnh 2 góc → chip cạnh/góc chỉ hiện khi `countable`.

## Requirements
Functional
- 03: thẻ "Hình dạng" `x / 12 hình`, đặt sau thẻ Số.
- 14 `/shapes`: 3 nhóm theo `level`, ô có ảnh + tên, dấu ✓ khi đã học, viền ô nên học tiếp. Không khóa.
- 15 `/shapes/[id]`: ảnh (chạm nghe lại), tên, mô tả, chip cạnh/góc, 1–2 đồ vật (chạm nghe câu), nút "Tô hình". Nút "Chơi nào" thêm ở P3.
- Tô `/trace/shape-*`: 1 vòng, không đường kẻ, prompt `prompts.trace-shape` + tên hình.
- Nhấc tay: giữ phần đã tô, chấm bắt đầu dời tới chỗ dừng. Đi lệch quá 400 ms: tính 1 lỗi, **giữ** phần đã tô. Nút "Tô lại từ đầu" xóa hết.
- 09: "Bé đã tô xong hình tròn"; "Tiếp tục" → hình kế; về `/shapes`.
- 11: cột "Hình dạng"; cặp hay nhầm hiện tên hình; đổi tiêu đề thành "Bé hay nhầm".

Non-functional
- Luật chữ/số không đổi: test evaluator hiện có pass mà không sửa.

## Architecture
```ts
// trace-types.ts
interface TraceRules { /* … */ resumeOnLift: boolean }        // false cho chữ/số
// trace-evaluator.ts
resumePoint(): Point   // progress === 0 ? stroke.start : points[floor(progress * last)]
// down(): so khoảng cách với resumePoint(); begin() giữ progress khi resumeOnLift
// up(), cancel(), fail(): resumeOnLift → active = false, giữ progress; fail() vẫn fails++
// trace-rules-for-profile.ts
traceRulesFor(difficulty, itemType)  // 'shape' → { resumeOnLift: true, completeAt: SHAPE_COMPLETE_AT /* 0.95 */ }
// TraceLessonView thêm: progress, resumePoint
```
- Canvas: vẽ phần đã tô bằng `<Path path={shape.path} end={view.progress}>`. `view` chỉ refresh khi nhấc tay/fail nên không render mỗi move. Lúc đang tô, ink vẽ tiếp từ chỗ chạm.
- Điều kiện: thứ tự và chiều của `points` khớp `d` (test: điểm trên `d` tại `progress` lệch `resumePoint` < 2 đơn vị).
- Mũi tên: ẩn khi `progress > 0`. Bàn tay gợi ý: chạy từ `progress` tới cuối.
- Thêm prop `showGuides` cho canvas, false với hình.

## Related Code Files
Create
- `src/app/(child)/shapes/index.tsx`, `src/app/(child)/shapes/[id].tsx`
- `src/features/shapes/shape-tile.tsx`, `shape-level-section.tsx`, `shape-example-card.tsx`
- (P1 đã tạo `src/features/learning-item/item-labels.ts`: `itemLabel`, `itemInSentence`. Dùng lại, không tạo mới.)
- `src/features/tracing/trace-evaluator-resume.test.ts`, `trace-evaluator-all-shapes.test.ts`

Modify
- `src/features/tracing/`: `trace-types.ts`, `trace-evaluator.ts` (179 dòng, tách helper nếu > 200), `trace-rules-for-profile.ts`, `trace-lesson-session.ts`, `use-trace-lesson.ts`, `trace-board.tsx`, `start-dot-overlay.tsx`, `tracing-canvas-host*.tsx`, `skia/tracing-canvas.tsx`, `skia/hint-hand-animation.ts`
- `src/app/(child)/trace/[id].tsx` (`generateStaticParams` + prompt), `home.tsx`, `lesson-complete.tsx`
- `src/features/navigation/index-route-hrefs.ts` (`SHAPES_MAP_HREF`), `learning-item-hrefs.ts`
- `src/features/parent-report/progress-overview.tsx`

## Implementation Steps
1. Viết test evaluator cho resume trước: nhấc tay giữa chừng rồi tiếp; chạm lại xa chỗ dừng → `hintStart`; lệch → fail nhưng giữ `progress`; `resumeOnLift: false` y hệt cũ.
2. Sửa evaluator, rules, session, view.
3. Test 12 hình: tay run ±4 → xong, 0 lỗi; tô ngược → không xong; 3 lần nhấc tay → xong, 0 lỗi. Không dùng ca "quick flick" 5 điểm: hình có góc sẽ bị cắt góc.
4. Sửa canvas, chấm, mũi tên, bàn tay.
5. Nhãn, hrefs, màn 09 đã có nhánh hình từ P1. Còn: bỏ cast `/shapes/[id]` trong `learning-item-hrefs.ts` khi route đã có; cột hình trong báo cáo.
6. Màn `/shapes`, `/shapes/[id]`. Dùng `buildMapNodes` cho trạng thái, token màu có sẵn.
7. Audio: vào `/shapes` phát `prompts.shapes-intro`; vào bài phát `prompts.shape-is` → `item.nameAudio` → `item.description.audio`.
8. Thẻ trang chủ. Kiểm cuộn với 5 thẻ ở cả hai chiều xoay.
9. `serve:dist`: `/shapes` và `/shapes/shape-tron` trả 200, không 308 sai; SW install đủ.
10. Deploy preview (hỏi user) hoặc tunnel, QA iPad nhanh: hình tròn, vuông, ngôi sao, trái tim. Chốt `SHAPE_COMPLETE_AT`.

## Todo List
- [ ] Evaluator resume + test
- [ ] Test 12 hình
- [ ] Canvas vẽ phần đã tô, dời chấm, ẩn đường kẻ
- [ ] Label/href helper, 09, 11
- [ ] `/shapes`, `/shapes/[id]`, thẻ trang chủ
- [ ] Kiểm `serve:dist`, QA iPad nhanh

## Success Criteria
- Hoàn thành 1 bài hình ≥ 2 sao → sticker tương ứng ở màn 13.
- Đủ 12 hình → "Hộp hình khối" và đọc "Bé đã biết hết các hình rồi!".
- Mọi test tracing cũ pass, không sửa kỳ vọng.

## Risk Assessment
- `end` của Skia tính theo độ dài path, `progress` theo chỉ số điểm. Điểm gần cách đều nên gần bằng nhau; test ở mục Architecture canh sai lệch.
- Resume khiến bé dễ đạt 3 sao hơn: chấp nhận, mục tiêu là khích lệ. Xem lại sau QA.

## Security Considerations
- `id` từ URL đi qua `getShape()`; không hợp lệ → Redirect `/shapes`.

## Next Steps
- P3, rồi P4.

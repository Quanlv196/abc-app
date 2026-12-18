# Phase 04 — Ghép hình

## Context Links
- [plan.md](./plan.md) · [brainstorm mục 3.6](../reports/brainstorm-261216-1119-shapes-learning-feature.md) · Mockup trong zip: `figma/mockups/17-ghep-hinh.png`
- Data: `content/shapes.json` → `puzzles`, `puzzleRules` · Tham khảo: `src/features/tracing/skia/use-trace-gesture.ts`

## Overview
- Priority: P2 · Status: **Code xong trên máy + preview (2026-12-18), chờ QA iPad** (commit `29d497a`, `70231f0` trên main; preview, chưa production) · Blocked by: P1, P2
- Cơ chế kéo thả mới, rủi ro cao nhất plan. **Spike 1 tranh trên iPad trước khi làm đủ.**

## Key Insights
- `unitPath` phủ 0–100 ở cả hai trục → scale `width/100`, `height/100`. **Không** chia cho `geometry.width/height`.
- Khớp theo hình **và** kích thước: 2 bánh xe đổi chỗ được; viên kem (44×40) và quả cherry (10×10) cùng là hình tròn nhưng không đổi được.
- Mảnh nhỏ trên khung 540 px: mắt cá ≈ 49 px, cột buồm rộng ≈ 22 px → vùng chạm tối thiểu 64 px.
- Tường nhà ≈ 300 px, không vừa khay → khay thu nhỏ, phóng về cỡ thật khi nhấc.
- `ScreenContainer` bọc `ScrollView`: kéo dọc sẽ cuộn màn. Cần `touchAction="none"` (web) và activate gesture ngay (native), như canvas tô.
- `sw-update-manager.web.ts` đã coi `/games/*` là đang làm việc → không reload giữa ván.
- `puzzleDone` là set feedback riêng; màn 09 vẫn phát `lessonDone` sau đó.
- **Lệch (a)** — xoay iPad: khung re-fit khi xoay, **không** khóa kích thước như `TraceBoard`. Không re-fit khi đang giữ mảnh. Lý do: state puzzle theo đơn vị picture nên re-fit an toàn; khóa làm khay không tới được sau khi xoay.
- **Lệch (b)** — thả trong 2 × `snapTolerance` của ô trống khớp → `outside` (không lỗi), vì cửa sổ, mắt cá, cherry nhỏ hơn tolerance.
- Chưa đo trên iPad thật: spike kéo thả đã test bằng Puppeteer (emulated iPad 768×1024 và 1024×768), chưa phải thiết bị thật.

## Requirements
Functional
- 7 tranh, 3–6 mảnh. Khung nét đứt; mảnh trộn thứ tự trong khay, **đã đúng góc xoay**.
- Thả gần tâm ô hợp lệ (≤ `snapTolerance` = 8): hút vào, `sfx.tap` + đọc tên hình.
- Thả trúng ô trống sai hình/kích thước: về khay, `sfx.wrong-soft`, tính 1 lỗi. Thả chỗ khác: về khay, không lỗi.
- Nút "Gợi ý": nháy một ô và mảnh khớp; không trừ sao.
- Xong: `feedback.sets.puzzleDone` → lưu sao → màn 09 ("Chơi lại" = tranh khác).
- Chọn tranh: ngẫu nhiên trong tranh có mọi hình đã học; không có thì cấp 1. Không lặp tranh vừa chơi (bộ nhớ phiên), trừ khi chỉ có một tranh.

Non-functional
- Không xoay, không đa chạm. Vẽ bằng `react-native-svg`; không import Skia.
- Không đổi schema: chỉ cộng sao qua `applyGameResult`.

## Architecture
```ts
// puzzle-session.ts (thuần)
createPuzzleSession(puzzle, rng): { pieces, placed, mistakes, done }
drop(state, pieceId, center: Point): { state, result: 'snapped' | 'wrong' | 'outside' }
fits(piece, slot) = piece.shape === slot.shape && piece.width === slot.width && piece.height === slot.height && piece.rotation === slot.rotation
// puzzle-picker.ts (thuần): pickPuzzle(puzzles, learnedIds, lastId, rng)
```
- `drop`: ô khớp còn trống gần nhất trong 8 đơn vị → `snapped`; nếu không, tâm nằm trong khung ô trống không khớp → `wrong`; còn lại `outside`.
- Ô chồng nhau (cửa nằm trong tường): luôn xét ô khớp trước, nên cửa đặt trước tường không bị tính sai.
- Mảnh thả lệch nhưng vẫn nằm trong chính ô khớp của nó: `outside`, không tính lỗi, kể cả khi cũng đè lên ô khác.
- Vẽ mảnh đã đặt theo `order` (cửa trên tường), mảnh đang kéo trên cùng.
- Vị trí kéo nằm trong shared value; React chỉ render khi thả.
- **Thêm (d)** — gợi ý: phát `sfx.hint` và đọc tên hình của ô. Viền gợi ý giữ màu xanh cho tới khi có snap.

## Related Code Files
Create (`src/features/puzzle/`)
- `puzzle-session.ts` (+ test), `puzzle-picker.ts` (+ test), `puzzle-layout.ts` (+ test: khung, khay, vùng chạm)
- `use-puzzle-game.ts`, `puzzle-board.tsx`, `draggable-piece.tsx`, `shape-svg.tsx`
- `src/app/(child)/games/build-picture.tsx`
- Thêm ngoài kế hoạch: `puzzle-tray.tsx`, `hint-blink.tsx`, `use-piece-drag-gesture.ts`, `features/games/active-profile-game-progress.ts`

Modify
- `src/content/content-types.ts` (`BuildPictureGame`), `content-loader.ts` (`getGame` nhận `build_picture`; tách `PlayableGame` khỏi `ChoiceGame`)
- `src/features/navigation/game-hrefs.ts`, `src/app/(child)/games/index.tsx`, `lesson-complete.tsx`, `shapes/index.tsx`

## Implementation Steps
1. **Spike**: `puzzle-session` tối thiểu + kéo thả tranh ngôi nhà. Deploy preview (hỏi user) hoặc tunnel. iPad: kéo không cuộn, không zoom, ngón thứ hai không phá, mảnh theo tay mượt.
2. Spike fail → thử bỏ `ScrollView` cho màn này. Vẫn fail → đổi sang chạm mảnh rồi chạm ô (logic thuần giữ nguyên), báo user.
3. Test session: 7 tranh ghép đúng theo nhiều thứ tự ngẫu nhiên → `done`, 0 lỗi; bánh xe đổi chỗ được; kem/cherry không đổi được; 2 tam giác bằng nhau của tên lửa đổi chỗ được.
4. Test layout: mọi mảnh có vùng chạm ≥ 64 px, khay không tràn ở 768×1024 và 1024×768.
5. Hook phiên: audio, gợi ý, lưu một lần (`newSessionId`), xử lý cancel gesture (mảnh về khay, không lỗi).
6. Màn, thẻ hub, thẻ `/shapes`, màn 09.
7. QA 7 tranh trên iPad.

## Todo List
- [ ] Spike kéo thả đạt trên iPad
- [x] Session + picker + layout, có test
- [x] Board, mảnh, khay, gợi ý
- [x] Nối hub, `/shapes`, 09
- [ ] QA 7 tranh (iPad, user làm trên preview)

## Success Criteria
- Cả 7 tranh ghép xong được trên iPad ở hai chiều xoay.
- Thoát giữa ván không lưu sao, không phát âm muộn.

## Risk Assessment
- Kéo thả khó với bé 3 tuổi: có thể nới `snapTolerance` sau QA.
- Xoay iPad giữa ván: đã xử lý bằng re-fit, không khóa (lệch (a)). Chờ QA xác nhận.
- **M2** (review): "thả sai ô" dùng bounding box, gồm góc trống của tam giác/tròn. Quyết định sản phẩm sau QA iPad.

## Unresolved Questions
- `ScrollView` có xung đột với kéo thả trên iPad thật không? Chỉ mới test emulated, cần QA thiết bị thật (bước 1 và bước 7).
- M2: thả sai ô có dùng hình thật (bỏ góc trống) thay bounding box không? Chốt sau QA iPad.

## Security Considerations
- `unitPath` từ content đóng gói, không từ người dùng. Không `dangerouslySetInnerHTML`.

## Next Steps
- P5.

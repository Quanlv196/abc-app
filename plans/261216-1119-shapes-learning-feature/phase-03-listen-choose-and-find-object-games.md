# Phase 03 — Nghe chọn hình và Tìm đồ vật

## Context Links
- [plan.md](./plan.md) · [brainstorm mục 3.5](../reports/brainstorm-261216-1119-shapes-learning-feature.md) · Mockup trong zip: `figma/mockups/16-tim-do-vat.png`
- Code: `src/features/games/`, `src/app/(child)/games/`

## Overview
- Priority: P2 · Status: **Pending** · Blocked by: P2
- Hai trò dùng lại reducer, hook phiên và khung màn 08.

## Key Insights
- Tìm đồ vật: nếu mỗi lựa chọn đến từ **một hình khác nhau** thì dùng id hình làm id lựa chọn. Reducer, `recordConfusion` và sanitize giữ nguyên, không cần id đồ vật.
- `examples_of_other_shapes` chưa đủ an toàn: ngôi nhà (ngũ giác) có cả tam giác, vuông, chữ nhật. `confusableWith` không đối xứng (lục giác → tròn có, tròn → lục giác không).
- Đã kiểm trên data: lọc hai chiều + ngoại lệ ngôi nhà vẫn còn 7–9 hình nhiễu cho mỗi hình. Luôn đủ 2.
- Đáp án nhiễu của Nghe chọn hình vẫn theo `DISTRACTOR_STRATEGY = 'random'`.
- `games.json` không có `minPool` cho `find_object` → mặc định 3.

## Requirements
Functional
- Nghe chọn hình: thẻ là **ảnh hình**, không chữ; câu hỏi "Bé nghe rồi chọn hình nhé!".
- Tìm đồ vật: hiện hình + "Đồ vật nào có hình tam giác?", 3 thẻ ảnh đồ vật + tên; đúng → sfx rồi đọc "Nón lá có hình tam giác.".
- Hub `/games`: thêm 2 thẻ. `/shapes`: khối "Trò chơi hình". `/shapes/[id]`: nút "Chơi nào" → Tìm đồ vật.

Non-functional
- Không câu nào có hơn một đáp án hợp lý.

## Architecture
```ts
// game-types.ts
interface GameRound { target: LearningItem; choices: LearningItem[]; objects?: Record<string, ShapeExample> } // key = shape id
// find-object-rounds.ts (thuần)
generateFindObjectRounds(game, learnedIds, rng): GameRound[]
isFairDistractor(target, other): boolean            // confusableWith hai chiều
const ALSO_LOOKS_LIKE = { 'ngoi-nha': ['shape-tam-giac', 'shape-vuong', 'shape-chu-nhat'] }
```
- `AnswerCard`: nhận `art?: ReactNode` thay cho `label` lớn, và `caption?`.
- `useGameSession`: với vòng có `objects`, đúng → `sfx.correct` + `playVoice(answer.audio)` thay lời khen ngẫu nhiên; thời gian chờ tính theo `duration` của câu.

## Related Code Files
Create
- `src/features/games/find-object-rounds.ts` (+ test), `src/app/(child)/games/find-object.tsx`

Modify
- `src/content/content-types.ts` (`FindObjectGame`), `content-loader.ts` (gỡ điều kiện loại `shape`, nhận `find_object`)
- `src/features/games/`: `game-types.ts`, `question-generator.ts`, `use-game-session.ts`, `components/answer-choices-row.tsx`
- `src/design-system/components/answer-card.tsx`
- `src/features/navigation/game-hrefs.ts`
- `src/app/(child)/games/index.tsx`, `games/listen-choose.tsx`, `shapes/index.tsx`, `shapes/[id].tsx`
- Test: `content-loader.test.ts` (danh sách trò), `question-generator.test.ts`

## Implementation Steps
1. Test `find-object-rounds`: 500 seed, nhiều tập đã học (rỗng, 1 hình, 4 hình, đủ 12) → 3 lựa chọn khác id, đúng 1 đáp án, mọi nhiễu qua `isFairDistractor`, không vi phạm `ALSO_LOOKS_LIKE`.
2. Viết generator. Đồ vật của hình đáp án chọn ngẫu nhiên.
3. `gameHref`: chuyển sang `switch` theo `type` để thiếu nhánh là `tsc` báo.
4. `AnswerCard` + `AnswerChoicesRow` cho ảnh; chữ/số giữ giao diện cũ.
5. Mở rộng `useGameSession`; preload câu đồ vật.
6. Màn `find-object`, hub, lối tắt ở `/shapes`, nút "Chơi nào".
7. Smoke: chơi hết 2 trò, tap dồn, xuống nền rồi quay lại, offline.

## Todo List
- [ ] Generator + test công bằng
- [ ] Thẻ đáp án dạng ảnh
- [ ] Đọc câu đồ vật khi đúng
- [ ] Màn + hub + lối tắt
- [ ] Smoke

## Success Criteria
- Test 500 seed pass. Chọn sai ghi `confusions` dạng `shape-x|shape-y` và còn sau reload.
- 3 trò cũ không đổi hành vi.

## Risk Assessment
- Tên dài ("quả bóng bầu dục") tràn thẻ rộng 140: cho 2 dòng, kiểm trên iPad.

## Security Considerations
- `gameId` từ URL qua `getGame()`; sai loại → Redirect hub.

## Next Steps
- Có thể phát hành tại đây (chạy P5 cho phạm vi P1–P3), hoặc sang P4.

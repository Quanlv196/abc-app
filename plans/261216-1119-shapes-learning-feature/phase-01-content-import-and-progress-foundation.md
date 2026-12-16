# Phase 01 — Import v1.4.0, nén PNG, content layer, nền tiến độ

## Context Links
- [plan.md](./plan.md) · [brainstorm mục 3.1, 3.2, 3.7](../reports/brainstorm-261216-1119-shapes-learning-feature.md)
- Code: `scripts/import-content-package.mjs`, `src/content/`, `src/features/progress/sanitize-progress.ts`, `src/features/rewards/`

## Overview
- Priority: P1 · Status: **Done** trên máy (2026-12-16) · Blocked by: không (P0 đã bỏ qua)
- Đưa data vào app mà **chưa đổi gì trên màn hình của bé**, trừ album sticker lên 48 ô.

## Key Insights
- Asset và `letters/numbers.json` của v1.3.0 không đổi trong v1.4.0. Chỉ thêm file; `games/rewards/feedback/tracing.json` được mở rộng.
- Import một mình sẽ làm hỏng hub: `getChoiceGames()` lọc `type !== 'trace'`, nên `sort`, `build_picture`, `find_object`, `count_sides` lọt qua. **Import + allow-list loại trò phải cùng commit.**
- Nén palette đã đo: 175 PNG (words, feedback, shapes, sticker) 4,9 MB → 0,84 MB. Precache ước tính khoảng 22 MB (không nén: khoảng 26 MB, build fail).
- Sau khi nén, file trên đĩa không còn khớp sha trong `manifest.json`. Chấp nhận: sha chỉ kiểm lúc import, trên file gốc.
- Sticker rule lạ hiện chỉ `diag`, không bao giờ mở → phải thêm `all_shapes_completed`.
- `celebrateVoice: "prompts.shapes-done"`: resolver đã có scope `prompts`, chỉ cần test.
- `tracing.json.prompts` không có key `shape`.

## Requirements
Functional
- Import zip 1612: verify sha256 file gốc → nén → ghi `assets/`.
- `getShapes()`, `getShape(id)`, `getPuzzles()`; `getLearningItem`, `getNextItem` nhận hình.
- Ref audio mới: `item.nameAudio`, `item.description.audio`.
- Tiến độ hình sống sót qua hydrate; 13 sticker mới mở đúng rule.

Non-functional
- Không đổi hành vi chữ/số. Precache ≤ 23 MB. Không thêm dependency (`sharp` đã có).

## Architecture
```ts
// shape-content-types.ts (content-types.ts đã 172 dòng nên tách)
interface ShapeExample { id: string; word: string; image: ImageRef; audio: AudioClip }
interface ShapeItem {
  id: string; type: 'shape'; key: string; order: number; level: 1 | 2 | 3; name: string;
  sides: number; corners: number; countable: boolean;
  color: { fill: string; stroke: string }; image: ImageRef;
  nameAudio: AudioClip; description: { text: string; audio: AudioClip };
  geometry: { unitPath: string };
  examples: ShapeExample[]; confusableWith: string[]; trace: GlyphTrace;
}
interface PuzzlePiece { order: number; shape: string; x: number; y: number; width: number; height: number; rotation: number; color: string }
interface Puzzle { id: string; name: string; level: 1 | 2 | 3; image: ImageRef; pieces: PuzzlePiece[] }
// content-types.ts
type LearningItem = LetterItem | NumberItem | ShapeItem;
```
Allow-list:
```js
/^assets\/(audio\/(letters|words|numbers|prompts|sfx|feedback|stickers|shapes\/(names|descriptions|examples))|images\/(words|feedback|badges|shapes(\/(objects|puzzles))?)|stickers)\/[a-z0-9-]+\.(png|mp3)$/
```
Nén: `sharp(buf).png({ palette: true, quality: 90, compressionLevel: 9, effort: 10 })`; kết quả lớn hơn gốc thì giữ gốc.

## Related Code Files
Create
- `scripts/compress-content-png.mjs`
- `src/content/shape-content-types.ts`, `src/content/shape-content-validator.ts` (+ test)

Modify
- `scripts/content-asset-allow-list.mjs`, `scripts/import-content-package.mjs`, `package.json` (đường dẫn zip)
- `content/*.json`, `assets/**`, `src/content/asset-registry.generated.ts` (do script sinh)
- `src/content/content-types.ts`, `content-loader.ts`, `content-ref-resolver.ts`, `rewards-content-types.ts`
- `src/features/progress/sanitize-progress.ts`
- `src/features/rewards/sticker-unlock-rules.ts`, `apply-rewards.ts`, `dev-reward-actions.tsx` (nút "Xong tất cả hình")
- Test: `content-integrity`, `content-loader`, `content-ref-resolver`, `normalize-and-sanitize`, `sticker-unlock-rules`, `apply-rewards`

Delete: không.

## Implementation Steps
1. Tạo branch `feat/shapes`. Mở rộng allow-list.
2. Viết `compress-content-png.mjs`, gọi trong importer ở bước copy, **sau** khi mọi file đã verify. Log tổng trước/sau.
3. Đổi `getChoiceGames()`: chỉ nhận `listen_choose` và `count_choose`, tạm loại `itemType === 'shape'` (P3 gỡ điều kiện này).
4. Chạy `npm run content:import`, `npm run content:registry`. Soi `git diff --stat`: `letters.json`, `numbers.json` không đổi.
5. Thêm types, validator, loader. Validator kiểm: id `shape-`, `type`, `order`, `level`, audio, ảnh, `examples` ≥ 1, `trace.strokes` ≥ 1, `unitPath`. Puzzle: mọi `piece.shape` tồn tại, kích thước > 0.
6. Mở rộng resolver. `item.audio` với hình trả `nameAudio`, để màn dùng chung không phải rẽ nhánh.
7. `getKnownContentIds()`: thêm id từ `shapes.json` **raw** (giữ lý do ghi trong comment hiện tại).
8. `RewardsCatalog.shapeIds`; `isEarned`: gộp hình vào `lessons`; thêm `all_shapes_completed`.
9. Sửa chỗ `tsc` báo lỗi do union mới bằng cách **thêm nhánh hình**, không cast. Rà cả ternary `type === 'letter' ? … : …` mà `tsc` không báo: `learning-item-hrefs.ts:11,20`, `content-loader.ts:55`, `question-generator.ts:42`, `trace/[id].tsx:70`, `games/index.tsx:22`, `listen-choose.tsx:26`.
10. Cập nhật test: 48 sticker, 12 hình, 13 nét, 19 ví dụ, 7 puzzle; "everything learned" gồm cả hình.
11. Test mới: profile có `lessons['shape-tron']`, `items`, `confusions['shape-tron|shape-elip']`, sticker hình → qua `sanitizeProgress` vẫn nguyên.
12. `npm run build:web`, ghi số precache thật vào phase file này.
13. So bằng mắt album sticker, mascot, ảnh từ trước/sau nén trên trình duyệt.

## Todo List
- [x] Allow-list + nén PNG trong importer
- [x] Allow-list loại trò (cùng commit với import)
- [x] Import, registry, diff sạch
- [x] Types, validator, loader, resolver + test
- [x] Sanitize giữ tiến độ hình + test
- [x] Rule `all_shapes_completed`, catalog + test
- [x] Đo precache, so ảnh

## Kết quả đo (2026-12-16)
- Import: 418 file; 180 PNG 4,99 → 0,86 MB; `letters.json`, `numbers.json`, mp3 cũ không đổi.
- Precache: **543 URL / 21,35 MB** (giới hạn 23 MB, còn 1,65 MB cho P2–P4).
- So ảnh: sai số trung bình lớn nhất 0,23/255; xem bằng mắt các cặp lệch nhất, không thấy khác. Không loại ảnh nào khỏi nén.
- jest 44 suite / 679 test, `tsc` 0 lỗi, lint 0 error. Chrome headless: hub 3 thẻ, album 48 ô, tiến độ hình còn nguyên.
- Review: 9/10, [report](../reports/code-reviewer-261216-1135-shapes-phase-01.md).

## Success Criteria
- jest, `tsc`, lint pass. Hub `/games` vẫn đúng 3 thẻ.
- Fixture `progress-v1.json` pass, không sửa fixture.
- `build:web` pass với giới hạn 23 MB.

## Risk Assessment
- Nén làm bệt gradient: bước 13; ảnh nào hỏng thì loại khỏi nén.
- Bundle JS tăng do `shapes.json` 65 KB: chấp nhận.

## Security Considerations
- Giữ nguyên chống zip-slip, từ chối symlink, sha256. Mở regex đúng các thư mục mới, không dùng wildcard.

## Next Steps
- P2.

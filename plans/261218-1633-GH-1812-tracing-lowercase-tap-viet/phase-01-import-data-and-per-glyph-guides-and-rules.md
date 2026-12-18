# Phase 01: Import data v1.5.0, guide set theo round, rules theo glyph, tests

## Context Links
- [plan.md](./plan.md) · [brainstorm](../reports/brainstorm-261218-1633-GH-1812-tracing-lowercase-tap-viet.md)
- Data: `data-source/abc-app-data-1812.zip` (README trong zip, `code/test-trace-lower.mjs`)

## Overview
- Priority: P1 · Status: Done · Effort: 2h
- Đưa data mới vào repo. App đọc `trace.guides` của từng glyph để biết khung và tolerance. Logic thuần, chưa đụng tới Skia.

## Key Insights
- So với 1.4.0, chỉ `letters.json`, `tracing.json`, `manifest.json` đổi. Numbers, shapes, audio, ảnh giữ nguyên.
- Mỗi glyph chữ có `trace.lower.guides = "guidesLower"`, `trace.upper.guides = "guides"`, kèm `style`. `numbers.json` KHÔNG có `guides` → mặc định `'guides'`.
- b, r chữ thường còn 1 nét (trước 2) → tổng nét 137 → 135.
- `createTraceLessonSession` đã tạo evaluator mới cho mỗi round (dòng 63, 68) → chỉ cần đổi `rules` thành hàm theo round.
- Evaluator đã tổng quát theo số điểm và có `WALK_STEP` nội suy, nên 48 điểm không cần sửa gì.

## Requirements
- Functional: chữ thường chấm theo tolerance 8 (easy 11); chữ hoa và số giữ 12/16; shape giữ nguyên luật.
- Non-functional: data-driven theo `trace.guides`, không hardcode "lower ⇒ guidesLower". File < 200 dòng.

## Architecture
```ts
// content-types.ts
export type GuideSetKey = 'guides' | 'guidesLower';
export interface GuideSet { top: number; mid: number; base: number; bottom: number; li?: number; lines?: number[] }
GlyphTrace { strokeCount; strokes; guides?: GuideSetKey; style?: string }
TracingContent { guides: GuideSet; guidesLower: GuideSet & { li: number; lines: number[] }; rules: { …; toleranceLower: number } }

// trace-lesson-session.ts
TraceRound { label; strokes; guides: GuideSetKey | null }   // null = shape (không kẻ dòng)
createTraceLessonSession(rounds, rulesFor: (round: TraceRound) => TraceRules, hintAfterFails)
TraceLessonView += guides: GuideSetKey | null               // của round hiện tại

// trace-rules-for-profile.ts
traceRulesFor(difficulty, itemType?, guides?: GuideSetKey | null)
  guidesLower → tolerance = easy ? Math.round(toleranceLower*toleranceEasy/tolerance) : toleranceLower
```
Luồng: `use-trace-lesson` gọi `createTraceLessonSession(traceRoundsFor(item), (r) => traceRulesFor(difficulty, item.type, r.guides), …)`.

## Related Code Files
- Modify: `content/*.json` (qua script import), `src/content/content-types.ts`, `src/content/content-validator.ts`, `src/features/tracing/trace-lesson-session.ts`, `src/features/tracing/trace-rules-for-profile.ts`, `src/features/tracing/use-trace-lesson.ts`, `src/features/tracing/trace-evaluator.ts` (chỉ comment "ơ", "Ư"), `src/content/content-integrity.test.ts`, `src/features/tracing/trace-evaluator-all-glyphs.test.ts`, `src/features/tracing/trace-rules-for-profile.test.ts`, `src/features/tracing/trace-lesson-session.test.ts`
- Create: không
- Delete: không

## Implementation Steps
1. Commit hoặc gộp plan 261218-1620 trước (đụng `use-trace-lesson.ts`).
2. `node scripts/import-content-package.mjs data-source/abc-app-data-1812.zip`. Kiểm `content/import-info.json` có `contentVersion: 1.5.0` và `git diff --stat content/` chỉ có letters/tracing/manifest/import-info. Nếu asset registry bị sinh lại, kiểm tra nó không đổi.
3. Types: thêm `GuideSetKey`, `GuideSet`, `guidesLower`, `rules.toleranceLower`, `GlyphTrace.guides?`, `GlyphTrace.style?`.
4. Validator: nếu glyph có `guides` thì giá trị phải là key có trong tracing.json (`guides` | `guidesLower`). Báo lỗi rõ ràng theo kiểu validator hiện có.
5. `traceRoundsFor`: letter → `guides: item.trace.lower.guides ?? 'guides'` / upper tương tự; number → `'guides'`; shape → `null`. Thêm `guides` vào `TraceLessonView`.
6. `createTraceLessonSession`: tham số `rules` → `rulesFor(round)`. Gọi ở cả 2 chỗ tạo evaluator.
7. `traceRulesFor`: thêm tham số `guides`. Nhánh `guidesLower` như phần Architecture; shape vẫn override `completeAt`/`resumeOnLift` như cũ.
8. `use-trace-lesson.ts:47`: truyền lambda rules theo round.
9. `trace-evaluator.ts`: sửa comment auto-continue nhắc "ơ", "Ư" cho đúng (râu giờ bắt đầu ở đỉnh, không còn nằm sát điểm cuối nét O).
10. Tests:
    - integrity: 135 nét; có `guidesLower.lines.length === 9`; mọi `trace.lower.guides === 'guidesLower'`.
    - all-glyphs: dựng rules theo glyph bằng `traceRulesFor('normal', undefined, guides)`. Giữ 4 nhóm case (rung ±4, nghỉ 1s, vuốt 5 sự kiện, tô ngược).
    - rules: guidesLower normal = 8, easy = 11; guides giữ 12/16; shape không đổi.
    - session: round chữ thường và chữ hoa nhận rules khác nhau (`rulesFor` được gọi với đúng round).
    - chiều râu: với ơ, ư, Ơ, Ư, nét cuối có `start[1] < end[1]` (đi từ trên xuống).
11. Chạy `npm test`, typecheck, lint.

## Todo List
- [x] Chốt plan 261218-1620 (commit hoặc gộp)
- [x] Import zip 1812, kiểm diff content
- [x] Types + validator
- [x] TraceRound.guides + view.guides
- [x] rulesFor theo round + traceRulesFor(guides)
- [x] Comment evaluator
- [x] Tests (integrity, all-glyphs, rules, session, chiều râu)
- [x] test + typecheck + lint xanh

## Success Criteria
- Mọi test xanh, gồm 69 glyph × 4 nhóm case với rules theo glyph.
- `traceRulesFor('easy', 'letter', 'guidesLower').tolerance === 11`.

## Risk Assessment
- Case "vuốt nhanh 5 sự kiện" có thể fail với tolerance 8 ở nét dài (b 157, l 122, g/y 105). Trước hết kiểm `WALK_STEP` hoạt động đúng. Nếu vẫn fail, báo lại để quyết: nới tolerance qua data hoặc giảm độ khó của case test. Không được hạ chuẩn test cho tới khi có quyết định.
- Script import có thể từ chối file mới (`school.py`, `test-trace-lower.mjs`). Hai file này nằm ngoài allow-list và bị bỏ qua, đúng như mong muốn.

## Security Considerations
- Import qua allow-list + sha256 của script sẵn có. Không giải nén tay vào repo.

## Next Steps
- Phase 02 dùng `view.guides` để vẽ khung và chọn hệ số co.

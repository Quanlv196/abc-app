# Phase 02 — Tracing engine (port TS) + Skia canvas + màn 06 + màn 09 cơ bản → Release 1

## Context Links
- [plan.md](./plan.md) · [phase-01](./phase-01-design-system-and-core-learning-screens.md)
- Data: `content/tracing.json` (box 100, guides, rules, stars, style, feedback, prompts); `letters.json` `trace.lower|upper`; `numbers.json` `trace`; `games.json` `game-trace-letter` (`case:[lower,upper]`, `rounds:2`), `game-trace-number` (`rounds:2`)
- Mẫu gốc trong zip: `abc-app-data/code/trace-engine.js`, `code/test-trace.mjs` (đọc `unzip -p`, KHÔNG chạy); `preview-strokes.png`
- Figma snapshots: 06 `7:155`, 09 `8:193`

## Overview
- Priority: P1 · Status: pending · Effort: **38h** <!-- audit --> <!-- Updated: Validation Session 1 - +2h backup sớm -->
- Port evaluator sang TS (+ `cancel()`, auto-continue), port test 69 glyph; canvas Skia trong 1 lazy subtree; gesture chỉ theo ngón đầu; màn 06 (thường → hoa / số ×2); **màn 09 cơ bản** (sao + tiếp tục); idempotency `sessionId`. Kết thúc: **Release 1** lên URL production — bé học chữ/số hằng ngày. <!-- audit -->

## Key Insights
- Toạ độ ô 100×100, y xuống: `p = [x*100/size, y*100/size]`.
- Engine gốc: cửa sổ tìm điểm `[progress, progress+maxSkip]` trên 32 `points`; lệch > tolerance ≥ 400ms → fail; nhấc tay progress > 0.1 chưa đạt 0.85 → fail; `dot` chạm trong `dotRadius`.
- Bổ sung so với engine gốc <!-- audit -->:
  - `cancel()`: reset nét hiện tại **không tính fail** — gọi khi gesture kết thúc `!success` (hệ thống hủy, cuộc gọi, ngón thứ 2 làm hủy).
  - Ngón thứ 2 bị **bỏ qua** (không fail gesture): theo dõi pointer id đầu tiên.
  - Auto-continue: sau `strokeDone`, nếu ngón vẫn trong `startRadius` của `start` nét kế → tự `strokeStart` (bé không phải nhấc tay).
- Vệt mực <!-- audit -->: chỉ vẽ khi `inkEnabled` (shared value) = evaluator active; xóa vệt (hintStart/strokeFailed/strokeDone) **cùng thread đang append** (`runOnUI(clearInk)()`, sau đó `moveTo` tường minh). Khóa `size` canvas theo round (đo 1 lần lúc bắt đầu round; đổi size → rebuild gesture ở round sau).
- Web không có UI thread thật (Reanimated chạy JS) → evaluator O(32) rẻ, progress giữ trong ref/shared value, **không** trong React state mỗi move. <!-- audit -->
- **Một loader Skia duy nhất** <!-- audit -->: `WithSkiaWeb` với `opts={{ locateFile: (f) => '/' + f }}` trong `tracing-canvas-host.web.tsx`. Mọi module chạm Skia (canvas, gesture hook, path builder, hint) nằm trong `src/features/tracing/skia/` và chỉ được load qua lazy import. Check: `grep -rln "react-native-skia" src | grep -v "src/features/tracing/skia/"` chỉ ra `tracing-canvas-host*.tsx`.
- **Sao bài tô** <!-- audit -->: `lessonFails = fails(round1) + fails(round2)` → `tracing.json.stars.rule` (failsMax 0→3, ≤2→2, else 1). (Game dùng `rewards.json` rule theo mistakes — P3.)
- Idempotency <!-- audit -->: mỗi bài có `sessionId`; `applyLessonResult` no-op nếu id có trong `appliedSessions` (ring 20); điều hướng sang 09 1 lần qua ref guard.

## Requirements
Functional
- `createTraceEvaluator(strokes, rules)` + `cancel()` + auto-continue, typed events.
- Canvas: guide lines dashed, ghost glyph (`#E9E4F0` w9), nét xong màu `childStroke.colors[i%5]`, vệt đang tô, start dot (số = RN Text overlay), mũi tên `startDir`.
- Feedback (`tracing.json.feedback`): strokeDone `sfx.star`; glyphDone `feedback.sets.traceDone`; offPath `sfx.wrong-soft` throttle 1s; idle 6s `feedback.sets.thinking` (bỏ qua khi voice đang phát); hint bàn tay sau `hintAfterFails` (2).
- Vào màn: `prompts.trace-letter|trace-number` → `item.audio`. Mở rộng resolver cho các ref này.
- Lesson: chữ = lower rồi upper; số = glyph ×2 → sao → `applyLessonResult(sessionId, id, stars, mistakes)` → 09.
- 09 cơ bản (`8:193`): ảnh `starImages[stars]`, mascot-cheer, sfx `lesson-complete` → `lesson.hoan-thanh` → `starVoices[stars]`; "Tiếp tục" (bài kế theo order) + "Về bản đồ". P4 thêm sticker/confetti.
- Web: wrapper `touchAction:'none'`.

Non-functional
- 60fps cảm nhận trên iPad PWA. `size = min(containerWidth, windowHeight*0.55)`, cột maxWidth 600.

## Architecture
```
src/features/tracing/
  trace-types.ts  trace-evaluator.ts  trace-evaluator.test.ts  trace-evaluator-all-glyphs.test.ts
  seeded-random.ts  trace-rules-for-profile.ts  use-trace-lesson.ts   # JS thuần, không Skia
  tracing-canvas-host.tsx        # native: import trực tiếp ./skia/tracing-canvas
  tracing-canvas-host.web.tsx    # WithSkiaWeb opts locateFile + getComponent={() => import('./skia/tracing-canvas')}
  start-dot-overlay.tsx
  skia/ tracing-canvas.tsx  use-trace-gesture.ts  glyph-paths.ts  hint-hand-animation.ts
src/features/rewards/ star-rules.ts (+test)        # starsFromRule(n, rule) — dùng cho cả tracing & game
src/features/progress/ apply-lesson-result.ts (+test)
src/app/(child)/trace/[id].tsx   # 06 (generateStaticParams 40 id)
src/app/(child)/lesson-complete.tsx  # 09 cơ bản
docs/deployment-guide.md          # tạo sớm: release + rollback (hoàn thiện P6)
```
Evaluator:
```ts
export interface TraceEvaluator {
  readonly state: { stroke: number; progress: number; fails: number; finished: boolean; active: boolean };
  down(p: Pt, t: number): TraceEvent[];
  move(p: Pt, t: number): TraceEvent[];   // strokeDone + ngón trong startRadius nét kế → kèm strokeStart
  up(): TraceEvent[];
  cancel(): void;                          // reset nét hiện tại, KHÔNG tăng fails
}
export function createTraceEvaluator(strokes: Stroke[], rules: TraceRules): TraceEvaluator;
```
Gesture (pseudo, ngón đầu):
```ts
Gesture.Manual()
  .onTouchesDown((e, m) => { 'worklet'; if (activeId.value !== -1) return;   // bỏ qua ngón thêm
    const t = e.changedTouches[0]; activeId.value = t.id; m.activate(); runOnJS(onDown)(t.x/scale, t.y/scale, Date.now()); })
  .onTouchesMove((e) => { 'worklet'; const t = e.allTouches.find(x => x.id === activeId.value); if (!t) return;
    if (inkEnabled.value) ink.modify(p => p.lineTo(t.x, t.y)); runOnJS(onMove)(t.x/scale, t.y/scale, Date.now()); })
  .onTouchesUp((e, m) => { 'worklet'; if (e.changedTouches.some(x => x.id === activeId.value)) { activeId.value = -1; runOnJS(onUp)(); m.end(); } })
  .onFinalize((_e, success) => { 'worklet'; if (!success && activeId.value !== -1) { activeId.value = -1; runOnJS(onCancel)(); } });
// JS: events → strokeStart: runOnUI(resetInkAt)(x,y) + inkEnabled=true; strokeDone/strokeFailed/hintStart: inkEnabled=false + runOnUI(clearInk)()
```
(Kiểm API Manual gesture/`ink.modify` theo version RNGH/Skia đã cài.)

## Related Code Files
Create (prefix `d:\QUANLV\NATIVE_APP\abc-app\`)
- `src\features\tracing\trace-types.ts`, `trace-evaluator.ts`, `trace-evaluator.test.ts`, `trace-evaluator-all-glyphs.test.ts`, `seeded-random.ts`, `trace-rules-for-profile.ts`, `use-trace-lesson.ts`, `tracing-canvas-host.tsx`, `tracing-canvas-host.web.tsx`, `start-dot-overlay.tsx`
- `src\features\tracing\skia\tracing-canvas.tsx`, `use-trace-gesture.ts`, `glyph-paths.ts`, `hint-hand-animation.ts`
- `src\features\rewards\star-rules.ts`, `star-rules.test.ts`
- `src\features\progress\apply-lesson-result.ts`, `apply-lesson-result.test.ts`
- `src\app\(child)\trace\[id].tsx`, `src\app\(child)\lesson-complete.tsx`
- `docs\deployment-guide.md` (release + rollback runbook)

Modify
- `src\content\content-ref-resolver.ts` (+ ref tracing/09), `src\features\progress\progress-store.ts` (action), `(child)\letters\[id].tsx`, `(child)\numbers\[id].tsx` (nút Tô)

Delete
- `src\app\dev\spike.tsx` + file spike; (không làm glyph-gallery) <!-- audit -->

## Implementation Steps
1. Port `trace-engine.js` → `trace-evaluator.ts` (rules bắt buộc, bỏ `stars()`), thêm `cancel()`, auto-continue.
2. Unit tests: hintStart ngoài startRadius; offPath < 400ms không fail, ≥ 400ms fail; nhấc tay 0.5 → fail, < 0.1 → không; maxSkip; dot; tô ngược không xong; **cancel không tăng fails**; **auto-continue** khi ngón ở start nét kế; **multi-pointer** (ở mức hook: điểm từ pointer khác không gọi evaluator — test hàm lọc pointer thuần). <!-- audit -->
3. Port `test-trace.mjs` → `trace-evaluator-all-glyphs.test.ts` (69 glyph, seeded jitter ±4 → finished 0 fail; reverse → không xong).
4. `star-rules.ts` `starsFromRule(n, rule)` hỗ trợ `failsMax|mistakesMax`, null = else, không bao giờ 0; tests biên.
5. `apply-lesson-result.ts` (pure): check `appliedSessions` → `bestStars=max`, `completedAt`, `totalStars += stars`, `items[id]` attempts/mistakes, push sessionId (ring 20). Tests: apply 2 lần cùng session = 1 lần.
6. `skia/` modules + host native/web (1 loader). Chạy grep check.
7. `use-trace-gesture.ts` theo pseudo; `inkEnabled`; clear qua `runOnUI`; size khóa theo round.
8. `use-trace-lesson.ts`: rounds, evaluator/round, idle timer (skip khi `isVoiceBusy()`), hint, feedback, sessionId, kết thúc → apply → `router.replace('/lesson-complete', …)` một lần (ref guard).
9. Màn 06 + 09 cơ bản từ snapshots.
10. Soát hình **một lần**: tô thử 7 chữ có dấu (ă â đ ê ô ơ ư) thường + hoa, đối chiếu `preview-strokes.png`. <!-- audit -->
11. **Release 1** <!-- audit -->: `npm run build:web -- --prod` → `deploy:preview` → QA iPad icon preview → `deploy:prod` → trên iPad của bé mở **URL production**, Thêm vào MH chính → mở từ icon → kiểm BUILD_ID (diag `?debug=1` trên preview). Viết `docs/deployment-guide.md` mục Release + Rollback: rollback bằng dashboard Pages → mở app 2 lần khi online → xác nhận BUILD_ID; **không rollback qua schema version** (forward-fix); **không bao giờ xóa icon** khi chưa có backup (backup có ở P5 — trước đó rủi ro chấp nhận vì dữ liệu ít).

## Todo List
- [ ] Port evaluator + cancel + auto-continue + unit tests
- [ ] Port test 69 glyph (seeded)
- [ ] star-rules + apply-lesson-result (idempotent) + tests
- [ ] skia/ subtree + 1 loader + grep check
- [ ] Gesture ngón đầu, inkEnabled, clear runOnUI, size khóa
- [ ] use-trace-lesson (rounds, idle, hint, feedback, sessionId)
- [ ] Màn 06 + 09 cơ bản, nối từ 05/07
- [ ] Soát 7 chữ có dấu, xóa spike
- [ ] **Sao lưu tối thiểu trước Release 1** (~2h) <!-- Updated: Validation Session 1 - backup sớm -->: `src/features/progress/progress-backup.ts` (`exportProgressJson()` / `importProgressJson(text)`: parse → version ≤ hiện tại → `normalizeProfile` + `sanitizeProgress` → thay store) + màn ẩn `src/app/backup.tsx` (mở bằng chạm 5 lần vào logo màn 01): nút "Sao chép tiến độ" (Clipboard/`navigator.share`) + ô dán "Khôi phục" có xác nhận; jest test round-trip + JSON hỏng. P5 dời UI này vào khu phụ huynh (tái dùng module).
- [ ] deployment-guide (release/rollback, cách sao lưu), Release 1 production

## Success Criteria
- Jest 69/69 glyph + unit (cancel, auto-continue, pointer filter, idempotency) pass.
- Tô mượt trên iPad PWA; ngón thứ 2/lòng bàn tay không phá nét; không vệt mực "ma".
- Bé dùng Release 1 từ icon production; BUILD_ID đúng.

## Risk Assessment
| Rủi ro | Giảm thiểu |
|---|---|
| `runOnJS` mỗi frame nghẽn (web là JS thread) | Evaluator rẻ, không setState mỗi move; throttle điểm < 1 đơn vị |
| Manual gesture API khác version | Tra docs RNGH đã cài; fallback Pan + lọc pointer |
| Skia import lọt ra ngoài lazy subtree → SSR crash | Thư mục `skia/` + grep check |
| Ngưỡng khó bé 3 tuổi | `traceDifficulty: easy` (P5 setting) |
| Release 1 chưa có backup | **Đã xử lý**: sao lưu tối thiểu trong P2 (xem Implementation Steps) <!-- Updated: Validation Session 1 - backup sớm --> |

## Security Considerations
- Không dữ liệu nhạy cảm; deploy prod chỉ qua npm script ghim wrangler + token scoped.

## Next Steps
- P3 game (dùng `seeded-random`, `star-rules`); P4 thêm sticker vào 09. Mỗi phase sau = 1 release cập nhật SW tại chỗ.

# Code Review — Shapes Phase 02 (bản đồ hình, học hình, tô hình resumable)

Ngày: 2026-12-18 · Branch `feat/shapes` (chưa commit) · Plan: `plans/261216-1119-shapes-learning-feature/phase-02-shape-lessons-and-resumable-tracing.md`

## Scope
- 17 file sửa (+216/−72) + 8 file mới (2 route, 3 component shapes, geometry helper, 2 test).
- Mọi file < 200 dòng (lớn nhất `trace-evaluator.ts` 194). Kebab-case OK. Không thêm dependency.
- Đã kiểm thêm: fuzz HEAD vs working tree trên **toàn bộ 29×2 chữ + số** (4140 chuỗi sự kiện ngẫu nhiên, có gate `canTakeOver` như `primary-pointer`), Sonar diff audit (sonarjs, HEAD vs cur), đọc API `react-native-skia 2.14` (`PathProps.start/end` → `Path.Trim`) và `reanimated 4.7` (`useDerivedValue` deps = `__closure`).

## Điểm: **8/10**
Thiết kế resume gọn (pause/resetStroke/stop tách rõ), test 12 hình rất tốt (kể cả test `d` ↔ `points` cho `<Path end>`). Trừ điểm vì **1 regression hành vi chữ/số** ở takeover (vi phạm ràng buộc "luật chữ/số không đổi") mà test hiện có không bắt được.

## Critical
Không có.

## High

### H1. Takeover bằng ngón thứ hai đổi hành vi chữ/số — `src/features/tracing/trace-evaluator.ts:156`
```ts
const from = resumePoint() ?? stroke.start;
```
`down()` được gọi cả khi evaluator **đang active** (takeover: `canTakeOver` true → `pointer.accept` → `input.down`). Lúc đó `progress > 0` kể cả với chữ/số (ca "lòng bàn tay chạm phía xa chấm start", progress > 10% nét ngắn), nên `resumePoint()` trả điểm tại progress chứ không phải `stroke.start`. `canTakeOver` (dùng `anchor` = start) cho qua, nhưng `down` lại so với điểm khác → `hintStart`.

Tái hiện (stroke `DOWN` của fixtures, `resumeOnLift` undefined):
| | `down([20,19])`, `move([21,20])`, rồi ngón 2 `down(start)` |
|---|---|
| HEAD | `strokeStart`, progress 0 → tô tiếp OK |
| working tree | `hintStart`, **vẫn active**, progress 0.129, `finger`/`landedAt` cũ |

Fuzz HEAD vs cur (gate như thật): 7/4140 chuỗi lệch; sau fix bên dưới: **0/4140**.

Hệ quả UI: pointer đã chuyển sang ngón mới nhưng evaluator giữ `finger` của lòng bàn tay (move đầu tiên "walk" từ chỗ palm), `travelled` tính theo `landedAt` của palm; `refresh()` do `hintStart` → `view.progress > 0` với **chữ** → canvas vẽ đoạn `<Path end>` của nét hiện tại và **ẩn mũi tên** (`tracing-canvas.tsx:91`). Với hình cũng sai tương tự (so với progress hiện tại thay vì chỗ đã nhặt nét).

Fix (1 dòng, đã kiểm bằng fuzz):
```ts
const from = active ? anchor : (resumePoint() ?? stroke.start);
```
Thêm test hồi quy vào `trace-evaluator.test.ts` (block `canTakeOver`, sau ca "trembling on the far side", dòng ~117) — hoặc file test mới để không đụng kỳ vọng cũ:
```ts
ev.down([20, 19], 0); ev.move([21, 20], 16);
expect(types(ev.down(start, 32))).toEqual(['strokeStart']);
expect(ev.state.progress).toBe(0);
```

## Medium

### M1. Hình: nhấc tay khi "chưa bắt đầu" vẫn giữ progress nhỏ — `trace-evaluator.ts:184-190`
Với `resumeOnLift`, `up()` luôn `pause()`. Chạm phía xa chấm start rồi nhấc (không `travelled`) giữ progress ~3–7% → mũi tên ẩn (`progress === 0` false), chấm xanh dời đi vài đơn vị, xuất hiện một mẩu nét màu. Với bé 3–6 tuổi chạm thử là rất thường. Gợi ý: nhớ progress lúc nhặt nét và khôi phục khi `!travelled`:
```ts
let pickedUpAt = 0; // set trong down(): pickedUpAt = progress (trước begin)
// up(): if (rules.resumeOnLift && !travelled) progress = pickedUpAt;
```
(Không ảnh hưởng chữ/số vì nhánh `resumeOnLift`.)

### M2. Sonar: cognitive complexity 17 > 15 — `src/features/tracing/trace-evaluator-all-shapes.test.ts:25` (`trace()`)
Hai ternary lồng trong 2 vòng `for` + `if break`. Tách vòng trong thành `tracePart(evaluator, all, part, lifts, t)` trả `t` mới, hoặc tính `from/resumeAt` qua helper `pickUpPoint(evaluator, all, part)`.

## Low
- L1. `use-trace-gesture.ts:47/74`: lúc tô tiếp, ink bắt đầu tại ngón tay, kept path kết thúc tại `resumePoint` → có thể hở ≤ `startRadius` (10 units). Muốn liền mạch: `startInk` nhận thêm điểm neo (`moveTo(resumePoint).lineTo(p)`) khi `view.progress > 0`. Chấp nhận được nếu QA iPad không thấy.
- L2. `hint-hand-animation.ts:39`: `from` trong deps thừa (đã nằm trong `length`). Vô hại.
- L3. `tracing-canvas.tsx:3`: dòng comment header dài bất thường, nên xuống dòng.
- L4. `trace-evaluator.ts:79`: plan ghi `floor`, code dùng `Math.round` — tương đương vì `progress` luôn = `index/last` chính xác; nên ghi chú 1 dòng để người sau không "sửa" lại.
- L5. `index-route-hrefs.ts:10` vẫn cast `'/shapes' as Href` — đúng chủ ý file (typed routes khác nhau giữa start/export), không cần đổi.

## Kiểm theo trọng tâm

### 1. Evaluator — tương đương chữ/số khi `resumeOnLift` undefined
- `stop()` ≡ `resetStroke()`; `begin()` → `resetStroke()`; `fail()`/`cancel`/`offPath` auto → `resetStroke()`: y hệt cũ.
- `up()`: `midway` = điều kiện cũ (bỏ `stroke` ra ngoài) → `fail` / `resetStroke` y hệt. Sonar expression-complexity cũ (4) nay hết.
- Khi **không active**, `progress` luôn 0 với chữ/số (mọi đường ra khỏi active đều reset) ⇒ `resumePoint()` = `stroke.start`, `anchor` = `stroke.start` ⇒ `down`, `canTakeOver` tương đương. **Ngoại lệ duy nhất: `down` khi đang active (H1).**
- `anchor` cũ với stroke auto-start không sao: `canTakeOver` trả false khi `autoStarted`.
- `nearestPointAhead` tách ra giữ nguyên thuật toán.
- Resume: `begin(…, auto=false)` giữ progress; auto-start luôn reset (đúng — nét mới). `offPath` auto quá hạn → `stop()` giữ progress với hình. Fail vẫn `fails++` và giữ progress. Trái tim 2 nét: nét 2 xa → không auto-continue; test 12 hình (±4, easy, 3 lần nhấc, ngược) pass. Nét chấm: không đi qua nhánh resume (test "dots are unchanged").

### 2. Canvas
- `<Path end={progress}>`: đúng API Skia 2.14 (`PathProps.start/end`, Recorder `Path.Trim(path, start, end, false)` theo độ dài). Test `d` ↔ `points` < 2 units đảm bảo khớp `resumePoint`.
- `useDerivedValue` (reanimated 4.7): không truyền deps → deps = `[...__closure, workletHash]`, `from`/`points` nằm trong closure ⇒ mapper tạo lại khi `progress` đổi. OK.
- Perf: `view` chỉ refresh khi có event ≠ `progress/offPath` (down/up/fail/done) → không render mỗi move; kept path chỉ đổi khi nhấc/fail. OK.
- `showGuides` tách `GuideLines` gọn; chữ/số `progress` luôn 0 (sau fix H1) ⇒ render y hệt.
- `trace-board.tsx:38`: không có stroke non-dot nào có `center` trong content (đã kiểm) ⇒ đổi từ `center ?? start` sang `resumePoint` không đổi vị trí chấm của chữ/số.

### 3. Màn hình / UX
- `/shapes`: 3 nhóm từ `getShapeLevels()`, tick + viền "current" qua `buildMapNodes`, không khoá, footer "Học hình …". Tile ≥ 120px khi 4 cột, gap 16. a11y label "…, đã học". Audio `prompts.shapes-intro` qua `useScreenAudio`. OK.
- `/shapes/[id]`: `prompts.shape-is` → `item.nameAudio` → `item.description.audio` (có preload); chạm ảnh nghe tên; chip chỉ khi `countable`; ví dụ dùng `speakClips([example.audio])`, label = câu đầy đủ; asset ví dụ đều có trong `asset-registry` (đã kiểm 12 hình). id sai → `Redirect` `/shapes` (hook gọi trước redirect, đúng thứ tự hook).
- Home: thẻ "Hình dạng" sau "Số", `x / 12 hình`, art 2×2 (44·2 + 8 = 96). Báo cáo 11: cột "Hình dạng", tiêu đề "Bé hay nhầm". Trace: không đường kẻ, chữ hướng dẫn riêng cho hình.

### 4. Sonar audit (nest ≤ 3, cognitive ≤ 15, boolean ≤ 3) trên file mới/sửa
- Production code: 0 vi phạm (vi phạm expression-complexity cũ ở `up()` đã được gỡ).
- Test: 1 vi phạm (M2).
- **Sonar audit: FAIL** (chỉ do `trace-evaluator-all-shapes.test.ts:25`; nếu Sonar của dự án loại test khỏi S3776 thì PASS).

## Recommended Actions
1. H1: sửa 1 dòng `trace-evaluator.ts:156` + test hồi quy takeover khi đang active.
2. M2: tách helper trong `trace()` của test 12 hình.
3. M1: khôi phục progress lúc nhặt nét khi nhấc tay mà chưa `travelled` (chỉ nhánh `resumeOnLift`).
4. Sau đó QA iPad (plan bước 10): chốt `SHAPE_COMPLETE_AT`, kiểm L1 (khe hở ink).

## Metrics
- tsc 0 lỗi · lint 0 error · jest 750/750 (theo lead) · build:web pass.
- Fuzz tương đương chữ/số: cur 7/4140 lệch → fix 0/4140.

## Unresolved Questions
1. Sonar của dự án có tính cognitive complexity cho file `*.test.ts` không? (quyết định PASS/FAIL cuối).
2. M1 có phải hành vi mong muốn (giữ mọi mẩu progress) hay nên bỏ qua chạm thử?
3. Prompt tô hình phát "Bé tô theo đường viền của hình nhé!" rồi "hình tròn" — thứ tự câu có ổn với PO không, hay nên tên hình trước?
4. Todo plan bước 9–10 (`serve:dist` 200 cho `/shapes`, `/shapes/shape-tron`; QA iPad) chưa thấy bằng chứng — tester đang chạy?

# Phase 01 — Timer theo độ dài lời khen + vòng cuối chỉ sfx

## Context Links
- [brainstorm](../reports/brainstorm-261218-1620-trace-round-transition-delay.md)
- `src/features/tracing/use-trace-lesson.ts` (`finishRound`, `ROUND_DONE_MS`, `LESSON_DONE_MS`)
- `src/features/feedback/feedback-player.ts` (`playFeedbackRef` trả về số ms giọng đọc; `celebrate()` có vòng lặp phát sfx của set)
- `content/feedback.json` `sets.traceDone`: sfx `[trace-done, star]`, 8 voice dài 0.86–2.53s; `rules.voiceDelayMs = 250`

## Overview
Priority P2 · Status Done (code + test pass; commit `97069fb`, có trong preview). Bỏ 2 hằng số chờ cứng. Vòng không cuối chờ vừa đủ cho lời khen; vòng cuối không đọc lời khen vì màn 09 tự có fanfare và giọng đọc.

## Key Insights
- `playFeedbackRef(feedback.glyphDone)` hiện đã trả về `delay + voice.duration*1000`, nhưng giá trị này đang bị bỏ qua.
- Vòng cuối: lời khen `traceDone` nối ngay sau là `playLessonDone` ở màn 09, nên giọng bị phát hai lần liền nhau. Bỏ lời khen ở vòng cuối giúp gọn hơn và nhanh hơn.
- `router.replace` sang màn 09 sẽ cắt tiếng (`screenBound`), nên sfx phải ngắn hoặc để bị cắt cũng không sao. `trace-done`/`star` là sfx ngắn.

## Requirements
- Vòng không cuối: `delay = clamp(spokenMs + 300, 900, 2000)`. Nếu không có giọng (spokenMs = 0) thì vẫn chờ 900ms để bé kịp nhìn chữ đã tô.
- Vòng cuối: chỉ phát các sfx của set `traceDone` (đọc từ content, không hardcode key), sau đó điều hướng sau `LESSON_DONE_MS = 800`.
- Giữ nguyên: lưu `applyLessonResult` **trước** khi đặt timer; `clearTimeout` trong cleanup.

## Architecture
```ts
// src/features/tracing/round-advance-delay.ts (mới, pure)
export const ROUND_DELAY_MIN_MS = 900;
export const ROUND_DELAY_MAX_MS = 2000;
const AFTER_VOICE_MS = 300;
/** How long to admire a finished glyph before the next round: the praise plus a breath. */
export function roundAdvanceDelayMs(spokenMs: number): number {
  return Math.min(ROUND_DELAY_MAX_MS, Math.max(ROUND_DELAY_MIN_MS, spokenMs + AFTER_VOICE_MS));
}
```
```ts
// feedback-player.ts — tách vòng lặp sfx có sẵn trong celebrate() thành hàm export (DRY)
/** Only the sound effects of a "feedback.sets.<name>" ref, no voice. */
export function playFeedbackSfxOnly(setRef: string): void {
  (findSet(setRef.slice(SET_PREFIX.length))?.sfx ?? []).forEach((key) => playFeedbackRef(`sfx.${key}`));
}
// celebrate(): thay dòng forEach bằng playFeedbackSfxOnly(SET_PREFIX + setName)
```
```ts
// use-trace-lesson.ts — finishRound
const LESSON_DONE_MS = 800; // screen 09 brings its own fanfare and voice
const finishRound = () => {
  if (!session.isLastRound()) {
    const spokenMs = playFeedbackRef(feedback.glyphDone);
    roundTimer.current = setTimeout(() => { session.nextRound(); refresh(); idle.arm(); }, roundAdvanceDelayMs(spokenMs));
    return;
  }
  playFeedbackSfxOnly(feedback.glyphDone);
  // ...save như cũ...
  roundTimer.current = setTimeout(() => onComplete(stars), LESSON_DONE_MS);
};
```
Lưu ý: `feedback.glyphDone` là `"feedback.sets.traceDone"`. Nếu content đổi thành ref `sfx.*` thì `findSet` sẽ log `unknown feedback set`. Fallback: nếu ref không bắt đầu bằng `feedback.sets.` thì gọi `playFeedbackRef(ref)`.

## Related Code Files
- Sửa: `src/features/tracing/use-trace-lesson.ts`, `src/features/feedback/feedback-player.ts`
- Tạo: `src/features/tracing/round-advance-delay.ts`, `src/features/tracing/round-advance-delay.test.ts`
- Xóa: không

## Implementation Steps
1. Tạo `round-advance-delay.ts` cùng test: các trường hợp spokenMs 0 → 900, 940 → 1240, 2530+250 → 2000 (bị chặn trên), giá trị âm hoặc NaN → 900 (`Number.isFinite` guard).
2. Thêm `playFeedbackSfxOnly` vào `feedback-player.ts`, kèm fallback cho ref không phải set; cho `celebrate()` dùng lại hàm này.
3. Sửa `finishRound` theo đoạn code trên; xóa `ROUND_DONE_MS`; đổi `LESSON_DONE_MS` thành 800 và sửa comment.
4. Cập nhật comment đầu file `use-trace-lesson.ts` nếu còn nhắc tới thời gian cũ.
5. `npx tsc --noEmit`, `npx jest`, `npx eslint src/features/tracing src/features/feedback`.

## Todo List
- [x] `round-advance-delay.ts` + test
- [x] `playFeedbackSfxOnly` + dùng lại trong `celebrate`
- [x] Sửa `finishRound`
- [x] tsc / jest / lint pass (jest 51 suite / 808 test; tsc 0 lỗi; eslint 0 error ở file đổi)

## Success Criteria
- Vòng không cuối: lời khen không bị cắt, sang vòng tiếp trong ≤ 2000ms.
- Vòng cuối: chỉ có sfx, sang màn 09 sau khoảng 800ms; kết quả đã được lưu (reload màn 09 không cộng sao 2 lần).
- jest pass toàn bộ, tsc 0 lỗi.

## Risk Assessment
- Voice decode trễ trên Safari (lần đầu): `duration` là số liệu từ content, không phải thời gian phát thật, nên có thể bị cắt khoảng 100–200ms cuối. Giảm thiểu: đã thêm `preloadFeedback([feedback.glyphDone])` lúc mount `use-trace-lesson` (trước đó chỉ preload `sfx.star/trace-done/wrong-soft`).
- Khoảng chờ thực tế vòng không cuối khi có lời khen: 1410–2000ms (plan ban đầu ghi 1150, đã sửa).
- Phụ huynh tắt sfx: vòng cuối im lặng 800ms. Chấp nhận được vì có hiệu ứng nảy (P2) và màn 09 phát âm thanh ngay sau đó.

## Security Considerations
Không ảnh hưởng.

## Next Steps
Phase 02.

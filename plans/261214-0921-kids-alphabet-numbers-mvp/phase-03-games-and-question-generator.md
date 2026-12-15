# Phase 03 — Trò chơi: Nghe và chọn (chữ/số), Đếm và chọn + question generator

## Context Links
- [plan.md](./plan.md) · [phase-01](./phase-01-design-system-and-core-learning-screens.md) · [phase-02](./phase-02-tracing-engine-and-trace-screen.md)
- Data: `content/games.json` — `game-listen-choose-letter|number` (`pool:"learned"`, `minPool:3`, `choices:3`, `rounds:5`, `promptSequence`, `feedback`), `game-count-choose` (`range:[1,10]`, `objectSource:"countObject"`); `rewards.json.stars.rule` (mistakes); `feedback.json` sets `correct`, `encourage`, `thinking` (idleSeconds 8)
- Figma snapshot: 08 `7:214` (Đếm và chọn tái dùng layout)

## Overview
- Priority: P2 · Status: **Implemented, chờ deploy + QA iPad** · Effort: **16h** <!-- audit -->
- Generator thuần TS seedable; màn 08 dùng chung chữ/số; Đếm và chọn; hub 3 thẻ thay "sắp có" ở 03. Sao game 1–3 theo số lần chọn sai. Ghi cặp nhầm thực tế. Kết thúc: release cập nhật.

## Key Insights
- **Quyết định user**: đáp án nhiễu = random. Không override JSON, không `distractorsOriginal`: hằng `DISTRACTOR_STRATEGY = 'random'` trong code + nhánh `confusableWith` ~10 dòng giữ lại (đổi hằng là đổi hành vi). Field `distractors` trong `games.json` bị bỏ qua (ghi comment). <!-- audit -->
- **Sao game (user chốt)**: 1–3 sao/game theo tổng lần chọn sai, dùng `rewards.json.stars.rule` (0→3, ≤2→2, else 1); KHÔNG 1 sao/round; `totalStars += stars`. <!-- audit -->
- "Chữ hay nhầm": ghi cặp **(đáp án, bé chọn)** khi sai → `confusions["target|picked"]`, độc lập `confusableWith`.
- `pool:"learned"` = item cùng type có `lessons[id]`; < 3 → bù item chưa học theo `order`.
- `count_choose` range bắt đầu 1 → không đụng number-0 (`countObject` null). <!-- audit -->
- Idempotency <!-- audit -->: reducer khóa **đồng bộ** ngay lần chọn đầu của round (bỏ qua chọn tiếp tới khi mở khóa), bỏ qua mọi pick khi `done`; kết quả game qua `sessionId` + `appliedSessions`; điều hướng 1 lần (ref guard).

## Requirements
Functional
- `generateListenChooseRounds` / `generateCountChooseRounds` deterministic theo seed.
- Random: ứng viên = learned cùng type trừ đáp án; thiếu → bù unlearned theo `order`; không trùng; trộn vị trí.
- confusableWith (khi đổi hằng): lấy list (lọc id tồn tại, ≠ đáp án), thiếu → bù như random.
- Target random trong pool, tránh trùng round liền kề khi pool > 1.
- 08: vào round → `promptSequence` (resolver mở rộng `prompts.which-letter|which-number|count-and-choose`, `feedback.sets.*`); loa; 3 thẻ; idle 8s (bỏ qua khi voice bận).
- Đúng → `feedback.sets.correct` → round kế; sai → `recordConfusion`, `items[target].mistakes++`, `feedback.sets.encourage`, thẻ lắc nhẹ + mờ, chọn lại.
- Đếm và chọn: N ảnh `countObject.image.png` (≤ 2 hàng × 5), 3 thẻ số, `prompts.count-and-choose`.
- Hết 5 round → `applyGameResult(sessionId, stars, mistakes)` → 09 (`source=game`).
- Hub `games/index.tsx`: 3 thẻ; thẻ Trò chơi ở 03 trỏ hub.

Non-functional
- Generator/reducer thuần TS; file < 200 LOC.

## Architecture
```
src/features/games/
  game-types.ts  learned-pool.ts  distractor-picker.ts  question-generator.ts
  game-session-reducer.ts        # lock đồng bộ, ignore sau done
  use-game-session.ts            # reducer + audio + feedback + progress + điều hướng 1 lần
  components/count-objects-grid.tsx  components/answer-choices-row.tsx
  *.test.ts
src/features/progress/apply-game-result.ts (+test)   # idempotent theo sessionId
src/design-system/components/answer-card.tsx
src/app/(child)/games/index.tsx  listen-choose.tsx (?gameId=)  count-choose.tsx
```
```ts
export const DISTRACTOR_STRATEGY: 'random' | 'confusableWith' = 'random'; // user chốt 2026-12-14
export function pickDistractors(a: { answer: LearnItem; learnedIds: string[]; allOfType: LearnItem[];
  count: number; rng: () => number; strategy?: typeof DISTRACTOR_STRATEGY }): string[] {
  const notAnswer = (id: string) => id !== a.answer.id;
  const learned = shuffle(a.learnedIds.filter(notAnswer), a.rng);
  const topUp = a.allOfType.map(i => i.id).filter(id => notAnswer(id) && !a.learnedIds.includes(id)); // theo order
  const preferred = (a.strategy ?? DISTRACTOR_STRATEGY) === 'confusableWith'
    ? a.answer.confusableWith.filter(id => notAnswer(id) && a.allOfType.some(i => i.id === id)) : [];
  return [...new Set([...preferred, ...learned, ...topUp])].slice(0, a.count);
}
```
Reducer:
```ts
type GameState = { round: number; locked: boolean; wrongThisRound: string[]; mistakes: number; done: boolean };
// pick(id): if (done || locked) return state; locked = true; ... ; unlock() sau feedback (~300ms)
```

## Related Code Files
Create (prefix `d:\QUANLV\NATIVE_APP\abc-app\`)
- `src\features\games\game-types.ts`, `learned-pool.ts`, `distractor-picker.ts`, `question-generator.ts`, `game-session-reducer.ts`, `use-game-session.ts`
- `src\features\games\learned-pool.test.ts`, `distractor-picker.test.ts`, `question-generator.test.ts`, `game-session-reducer.test.ts`
- `src\features\games\components\count-objects-grid.tsx`, `answer-choices-row.tsx`
- `src\features\progress\apply-game-result.ts`, `apply-game-result.test.ts`
- `src\design-system\components\answer-card.tsx`
- `src\app\(child)\games\index.tsx`, `listen-choose.tsx`, `count-choose.tsx`

Modify
- `src\content\content-types.ts`, `content-ref-resolver.ts` (ref game), `src\features\progress\progress-actions.ts` (`recordConfusion`), `src\app\(child)\home.tsx` (Trò chơi → hub), `src\app\(child)\lesson-complete.tsx` (`source=game`)

## Implementation Steps
1. Game types; `getGame(id)`.
2. `learned-pool.ts` + tests (0/1/2/≥3 learned).
3. `distractor-picker.ts` + tests (seeded-random P2): random **không bao giờ chứa đáp án**, **không trùng**, **bù khi learned < 3**, **deterministic cùng seed**; nhánh confusableWith ưu tiên list, id lạ bị lọc.
4. `question-generator.ts` + tests: đủ rounds; target ∈ choices; length = choices; không lặp target liền kề khi pool > 1; count-choose trong `range`, không trùng.
5. `game-session-reducer.ts` + tests: **pick sau done bị bỏ qua**; **pick khi locked bị bỏ qua** (2 tap nhanh = 1); sai → mistakes++; round cuối đúng → done.
6. `apply-game-result.ts` + tests: stars theo `starsFromRule(mistakes, rewards.stars.rule)`; `totalStars += stars`; **apply 2 lần cùng session = 1**.
7. `answer-card.tsx` (wobble/dim/bounce).
8. Màn 08 từ snapshot `7:214`; `count-choose.tsx` tái dùng; hub; thay coming-soon ở 03.
9. QA iPad PWA preview: profile 0 bài đã học + profile nhiều bài; tap dồn dập. Release cập nhật (`deploy:prod`, mở app 2 lần, check BUILD_ID).

## Todo List
- [x] Types + getGame — `game-types.ts`, `content-loader.ts` (`getGame`)
- [x] learned-pool + tests — `learned-pool.ts`
- [x] distractor-picker (hằng random + nhánh confusableWith) + tests — `distractor-picker.ts`
- [x] question-generator + tests — `question-generator.ts` (+ `SAME_SOUND`)
- [x] game-session-reducer (lock/done) + tests — `game-session-reducer.ts`
- [x] apply-game-result (sao theo mistakes, idempotent) + tests — `apply-game-result.ts`, `apply-session-once.ts`
- [x] answer-card, màn 08, Đếm và chọn, hub — code xong; soát mắt trên iPad chưa làm
- [ ] QA iPad + release — mở, chờ deploy Release 1 (P2)
- [ ] (dời từ P2) sfx phát trễ sau `stopAll` — **code xong** cho feedback sfx (`screenBound`, `feedback-player.ts`, test `audio-player-service.test.ts`); tap sfx không bound (chủ đích). **Chưa test iPad** → chưa tick

## Sync 2026-12-15

**Bằng chứng**
- Tester `tester-261215-1127-phase-03-test-report`: jest 29 suite / 460 pass; tsc 0; lint 0 error / 8 warning (có sẵn); `build:web:prod` pass; smoke Chrome 3 game, tap dồn, offline, reload, xuống nền/quay lại pass.
- Review `code-reviewer-261215-1127-phase-03-review`: 9/10; 0 Critical, 0 High; M1 (`SAME_SOUND`), M2 (AppState) đã sửa.
- Chưa test iPad, chưa deploy.

**Lệch plan**
- (a) `applyGameResult({sessionId, stars})`, không nhận `mistakes`: mỗi lần sai ghi ngay qua `recordConfusion`, không đếm đôi. Round đúng ghi 1 attempt.
- (b) Màn 09 dùng `?gameId=` thay `source=game`.
- (c) Thêm `apply-session-once.ts` (dùng chung bài + game), `shuffle.ts`, `game-screen-frame.tsx`, `game-hrefs.ts`.
- (d) Không cần mở rộng resolver: `prompts.*` đã chạy; feedback set phát qua `playFeedbackRef`/`preloadFeedback`.
- (e) `SAME_SOUND`: s/x, d/r không cùng lên thẻ khi nghe (giọng miền Bắc gần âm). Chỉ `listen-choose`.
- (g) Bong bóng câu hỏi không hiện chữ/số cần tìm (lệch Figma `7:214`, user chốt 2026-12-15). Không có tiếng thì không chơi được → QA iPad phải thử công tắc im lặng.
- (h) Đáp án nhiễu lấy từ ít nhất 8 mục (đã học + bù chưa học kế tiếp) thay vì "learned trước, thiếu mới bù": bé mới học không gặp mãi a/ă/â (user chốt 2026-12-15).
- (f) AppState: quay lại app thì đọc lại câu hỏi. Xuống nền giữa lời khen không phát câu kế.

**Checklist QA iPad**
- [ ] Home giữa câu hỏi và giữa lời khen: im lặng khi ẩn; quay lại thì đọc lại câu hỏi đúng 1 lần.
- [ ] Tap dồn: 1 chạm = 1 lựa chọn; sao cộng 1 lần.
- [ ] Profile 0 bài đã học (bù theo `order`) và profile nhiều bài.

**Chặn deploy**: token Cloudflare + Release 1 (P2).

**Câu hỏi mở**
- s/x, d/r nghe có phân biệt được không? Cần người nghe file.
- iPad: quay lại app có phát tiếng mà không cần chạm không?
- Reload giữa ván = ván mới, sai về 0 (tester xác nhận đúng luồng). Chấp nhận?
- Dọn `games.json`: `starsPerRound`, `distractors` không còn code dùng.

**Cập nhật 2026-12-15 (P5)**
- Báo cáo P5 đọc `confusions` (`topConfusedPairs`: gộp hai chiều, ≥ 2 lần, top 3, gồm cả game đếm). Chưa kiểm trên iPad.
- Câu hỏi mở ở trên vẫn mở, chưa có bằng chứng mới.

## Success Criteria
- Tests pass như trên; sai không âm gắt; `confusions` ghi đúng cặp thực tế.
- Game kết thúc 1–3 sao, cộng đúng 1 lần dù tap dồn.

## Risk Assessment
| Rủi ro | Giảm thiểu |
|---|---|
| Pool nhỏ → lặp nhàm | Tránh lặp liền kề; bù theo order |
| Tap nhanh/chồng âm | Lock đồng bộ; voice latest-wins (P1) |
| Double apply khi điều hướng lại | sessionId + appliedSessions |

## Security Considerations
- Không có; dữ liệu local.

## Next Steps
- P4 sticker/streak vào luồng 09; P5 báo cáo dùng `confusions`, `items.mistakes`.

# Phase 04 — Phần thưởng data-driven: sticker unlock, streak, hàng đợi ăn mừng, 12, 13, hoàn thiện 09

## Context Links
- [plan.md](./plan.md) · [phase-02](./phase-02-tracing-engine-and-trace-screen.md) · [phase-03](./phase-03-games-and-question-generator.md)
- Data: `content/rewards.json` (5 categories, 35 stickers, `unlock`, sfx), `feedback.json` sets `lessonDone` (confetti, badges), `stickerUnlock` (`sequence: ["sfx.sticker-unlock","sticker.sticker-moi","sticker.nameAudio"]`), `milestone`; `collection.json` (schema)
- Figma snapshots: 09 `8:193`, 12 `22:223`, 13 `22:345`

## Overview
- Priority: P2 · Status: pending · Effort: **14h** <!-- audit -->
- Rule mở khóa theo `rewards.json` (7 type có trong data), streak ngày, `pendingCelebrations` → 13 (ack theo id), album 12 với chấm "mới", 09 thêm confetti/badge/nút "Mở quà". Không làm bonusSticker, không nextStickerHint (backlog). <!-- audit -->

## Key Insights
- Unlock type trong data: `lesson_completed {lessonId, minStars:2}` ×29, `lessons_completed {count:1}`, `all_numbers_completed`, `all_letters_completed`, `streak_days {count:5}`, `three_star_lessons {count:10}`, `total_stars {count:100}`; cột mốc có `celebrateVoice`. Type lạ → bỏ qua + `diag`.
- `bonusSticker.enabled=false` → **không viết code** (YAGNI); schema không có `starsTowardBonus`. `nextStickerHint` → backlog. <!-- audit -->
- `bestStars` = max; `totalStars` cộng dồn mỗi lần hoàn thành (bài + game).
- Streak cập nhật khi hoàn thành bài/game: hôm qua → +1; hôm nay → giữ; khác → 1.
- Hàng đợi an toàn <!-- audit -->: 13 render **phần tử đầu**, chỉ xóa theo id khi bé bấm xác nhận (idempotent — ack id không còn = no-op); màn 13 `key={stickerId}`; tự mở 13 tối đa **1 lần mỗi phiên app** (cờ in-memory), sau đó chỉ qua nút "Mở quà"/thẻ Sticker.
- `sanitizeProgress` (P1) mở rộng: bỏ id pending/sticker không còn trong `rewards.json`; đếm lessons chỉ tính id có trong content. <!-- audit -->
- Rule chạy **bên trong** `applyLessonResult`/`applyGameResult` (P2/P3) qua 1 hàm `applyRewards()` → vẫn giữ idempotency sessionId. DRY.

## Requirements
Functional
- `evaluateNewStickers(profile, stickers, content) → id[]` (chưa có).
- `applyRewards(profile, content, todayKey, nowIso)`: streak → evaluate → thêm `stickers[{id, unlockedAt, seen:false}]` + push `pendingCelebrations` (theo `order`).
- 09: thêm confetti PNG + badge "Hoàn thành!" + sfx confetti; nếu pending → nút chính "Mở quà" → 13.
- 13: reveal (Reanimated scale/rotate), `stickerUnlock.sequence` (resolver thêm `sticker.nameAudio`, `sticker.*`, `milestone.*`), cột mốc phát thêm `celebrateVoice`; "Tiếp" (còn pending) / "Xem bộ sưu tập" → 12.
- 12: nhóm 5 category, ô mở `image`, ô khóa `lockedImage`, `x/35`, chấm mới khi `seen=false`, chạm → `nameAudio` + bounce, rời màn → mark seen; `sfx.page-flip`.
- 03: thẻ Sticker thay coming-soon + chấm mới; có pending và chưa auto-open phiên này → mở 13.

Non-functional
- Rules thuần TS + tests; lưới 35 PNG expo-image.

## Architecture
```
src/features/rewards/
  star-rules.ts (P2)  streak-rules.ts (+test)  sticker-unlock-rules.ts (+test)  apply-rewards.ts (+test)
  celebration-queue.ts (+test)      # head(), ack(id) idempotent, autoOpenedThisSession flag
src/design-system/components/ confetti-burst.tsx  sticker-cell.tsx
src/app/(child)/stickers/index.tsx (12)  src/app/(child)/stickers/new.tsx (13)
```
```ts
type Ctx = { p: ProfileProgress; letterIds: string[]; numberIds: string[] };
const handlers: Record<StickerUnlock['type'], (u: any, c: Ctx) => boolean> = {   // any → union narrowing trong code thật
  lesson_completed:      (u, c) => (c.p.lessons[u.lessonId]?.bestStars ?? 0) >= (u.minStars ?? 1),
  lessons_completed:     (u, c) => countKnownLessons(c) >= u.count,
  all_numbers_completed: (_, c) => c.numberIds.every(id => c.p.lessons[id]),
  all_letters_completed: (_, c) => c.letterIds.every(id => c.p.lessons[id]),
  streak_days:           (u, c) => c.p.streakDays >= u.count,
  three_star_lessons:    (u, c) => knownLessons(c).filter(l => l.bestStars === 3).length >= u.count,
  total_stars:           (u, c) => c.p.totalStars >= u.count,
};
```

## Related Code Files
Create (prefix `d:\QUANLV\NATIVE_APP\abc-app\`)
- `src\features\rewards\streak-rules.ts`, `sticker-unlock-rules.ts`, `apply-rewards.ts`, `celebration-queue.ts` + `*.test.ts` từng file
- `src\design-system\components\confetti-burst.tsx`, `sticker-cell.tsx`
- `src\app\(child)\stickers\index.tsx`, `src\app\(child)\stickers\new.tsx`

Modify
- `src\features\progress\apply-lesson-result.ts`, `apply-game-result.ts` (gọi `applyRewards`), `sanitize-progress.ts` (sticker/pending), `progress-store.ts` (`ackCelebration`, `markStickersSeen`)
- `src\content\content-types.ts` (`StickerDef`, `StickerUnlock` union), `content-ref-resolver.ts`
- `src\app\(child)\lesson-complete.tsx` (confetti/badge/Mở quà), `src\app\(child)\home.tsx` (thẻ Sticker, auto-open 1 lần)

## Implementation Steps
1. Types rewards (union 7 type).
2. `streak-rules.ts` + tests (hôm nay, hôm qua, cách 2 ngày, null, qua tháng/năm).
3. `sticker-unlock-rules.ts` + tests từng type (đạt/chưa, minStars, type lạ bỏ qua, không trả sticker đã có, lesson id lạ không tính).
4. `apply-rewards.ts` + tests: bài đầu 3★ → huy-chuong + sticker chữ (thứ tự theo `order`); học lại 1★ không hạ bestStars; game cộng sao + streak.
5. `celebration-queue.ts` + tests: **ack 2 lần = 1**, ack id không có = no-op, auto-open 1 lần/phiên.
6. `sanitize-progress` mở rộng + test: **fixture tiến độ cũ vs content mới** (id bị xóa trong content) → không crash, pending sạch.
7. Nối vào apply results; store actions.
8. Màn 09 hoàn thiện, 13 (`key` sticker id), 12 từ snapshots.
9. QA bằng dev action `__DEV__` ("+10 sao", "hoàn thành tất cả số") soát 6 cột mốc; thoát giữa 13 → vào lại vẫn còn pending. Release cập nhật.

## Todo List
- [ ] Types rewards
- [ ] streak-rules + tests
- [ ] sticker-unlock-rules (7 type) + tests
- [ ] apply-rewards + tests; nối apply-lesson/game-result
- [ ] celebration-queue (ack idempotent, auto-open 1 lần) + tests
- [ ] sanitize mở rộng + fixture test
- [ ] 09 hoàn thiện, 13, 12, thẻ Sticker ở 03
- [ ] QA milestone + release

## Success Criteria
- Tests pass mọi type, streak, queue, sanitize.
- Bài ≥ 2★ → 13 phát "sticker mới" + tên; nhiều sticker → lần lượt; không mất/không lặp khi thoát giữa chừng.
- Album 35 ô; chấm mới mất sau khi xem; dữ liệu khớp `collection.json` (trừ field bonus).

## Risk Assessment
| Rủi ro | Giảm thiểu |
|---|---|
| Nhiều sticker cùng lúc | Queue head + "Tiếp" |
| Thoát giữa 13 | Chỉ xóa khi ack; auto-open lại phiên sau |
| Gói data sau đổi/xóa sticker | sanitize + type lạ bỏ qua |

## Security Considerations
- Dev actions chỉ `__DEV__`, không có trong build prod.

## Next Steps
- P5 báo cáo dùng `totalStars`, `lessons`, `stickers`. Backlog: nextStickerHint, bonusSticker.

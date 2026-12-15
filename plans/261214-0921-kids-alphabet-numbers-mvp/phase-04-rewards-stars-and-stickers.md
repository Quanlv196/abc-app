# Phase 04 — Phần thưởng data-driven: sticker unlock, streak, hàng đợi ăn mừng, 12, 13, hoàn thiện 09

## Context Links
- [plan.md](./plan.md) · [phase-02](./phase-02-tracing-engine-and-trace-screen.md) · [phase-03](./phase-03-games-and-question-generator.md)
- Data: `content/rewards.json` (5 categories, 35 stickers, `unlock`, sfx), `feedback.json` sets `lessonDone` (confetti, badges), `stickerUnlock` (`sequence: ["sfx.sticker-unlock","sticker.sticker-moi","sticker.nameAudio"]`), `milestone`; `collection.json` (schema)
- Figma snapshots: 09 `8:193`, 12 `22:223`, 13 `22:345`

## Overview
- Priority: P2 · Status: **Implemented, chờ deploy + QA iPad** · Effort: **14h** <!-- audit -->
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
- [x] Types rewards — `rewards-content-types.ts` (tách khỏi `content-types.ts`, lệch b)
- [x] streak-rules + tests — `streak-rules.ts`, `streak-rules.test.ts`
- [x] sticker-unlock-rules (7 type) + tests — `sticker-unlock-rules.ts`, `sticker-unlock-rules.test.ts`
- [x] apply-rewards + tests; nối apply-lesson/game-result — `apply-rewards.ts`, `apply-rewards.test.ts`; gọi từ `apply-lesson-result.ts`, `apply-game-result.ts`
- [x] celebration-queue (ack idempotent, auto-open 1 lần) + tests — `celebration-queue.ts`, `celebration-queue.test.ts`
- [x] sanitize mở rộng + fixture test — `sanitize-progress.ts`; `normalize-and-sanitize.test.ts` (id sticker đã xóa, pending trùng), `progress-store-hydration.test.ts`
- [x] 09 hoàn thiện, 13, 12, thẻ Sticker ở 03 — code xong (`stickers/index.tsx`, `stickers/new.tsx`, `lesson-complete.tsx`, `home.tsx`); soát bằng smoke Chrome, chưa soát trên iPad
- [ ] QA milestone + release (tách 2 phần, KHÔNG tick trọn):
  - [x] QA milestone trên dev server — 4 nút DEV, cả 6 cột mốc mở đúng lúc; smoke Chrome 33/33
  - [ ] Release — deploy preview → QA iPad → deploy prod. CHƯA làm, chặn bởi token Cloudflare + Release 1 (P2)

## Sync 2026-12-15

**Bằng chứng**
- Tester `tester-261215-1426-phase-04-test-report`: jest 33 suite / 507 pass (508 sau khi thêm "Nhận tất cả"); tsc 0; lint 0 error / 9 warning; `build:web:prod` pass; smoke Chrome headless 33/33, bản cuối 52/52 (3 cỡ màn hình; 03 tự mở 13; tap dồn; reload giữa 13; Để sau; game → 09 → 13 → 12 → 09; bundle prod không có dev action). Bổ sung: offline qua SW cho 03 và 12 pass; đổi hồ sơ không rò queue.
- Dev server: 4 nút DEV, cả 6 cột mốc mở đúng lúc.
- Review `code-reviewer-261215-1426-phase-04-review`: 9/10; 0 Critical, 0 High, 1 Medium, 6 Low. Đã sửa M1, L4, L5 sau review; bản sửa chưa qua review độc lập (đã qua test + smoke).
- Chưa iPad thật, chưa deploy.

**Lệch plan**
- (a) `applyRewards(profile, now, catalog?)`: todayKey suy từ `now`. `GameResult` thêm `now`.
- (b) Type rewards ở `src/content/rewards-content-types.ts` (`content-types.ts` sẽ vượt 200 dòng).
- (c) Resolver nhận scope `lesson.*` ngoài `sticker.*`/`milestone.*` (celebrateVoice của trai-tim là `lesson.ba-sao`); bỏ dạng `feedback.voices.*`.
- (d) Màn 12: tiêu đề nhóm thay tab Figma.
- (e) Màn 13: có nút "Để sau" (theo Figma, plan không ghi), không ack, dùng luôn lượt tự mở; nút khóa 900 ms đầu để double tap không nuốt sticker.
- (f) 09: "Mở quà" mời một lần; quay lại thì nút là Tiếp tục/Chơi lại, không phát lại fanfare.
- (g) sanitize từ P1 đã bỏ id lạ; P4 thêm: pending phải là sticker đang sở hữu, không trùng.
- (h) Thêm `new-dot.tsx`, `dev-reward-actions.tsx` (require sau `__DEV__`).

**Checklist QA iPad**
- [ ] Tô 1 bài → Mở quà → nghe "sticker mới" + tên + câu cột mốc.
- [ ] Double tap "Mở quà" / "Tiếp" / "Để sau": không nuốt sticker, không lặp.
- [ ] Bài tô thật → 09 → 13 (chưa kiểm tay, chỉ unit test + game flow).
- [ ] Đóng hẳn app ở 13 rồi mở lại: vẫn còn pending, không lặp fanfare sai.
- [ ] Chấm "mới" mất sau khi rời album 12.
- [ ] Nghe âm thanh thật (chưa kiểm).
- [ ] Mở 13 và audio khi offline (chưa kiểm).

**Chặn deploy**: token Cloudflare + Release 1 (P2). P4 lên production sau đó là cập nhật SW tại chỗ.

**User chốt 2026-12-15** (đã code)
- (1) Hơn 3 sticker chờ: màn 13 có nút "Nhận tất cả" → album, sticker vẫn giữ chấm "mới".
- (2) Lượt tự mở 13 tính riêng từng bé.
- (3) Màn hẹp: tiêu đề header thu nhỏ khi < 480 px, lưới album đủ 3 cột từ 375 px.

**Review**
- Không còn finding mở từ review. Vòng 2: 9,5/10, 0 Medium. L1 (double tap "Để sau") tái hiện được trên Chrome, đã sửa (`LEAVE_MS`), chưa review lại.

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

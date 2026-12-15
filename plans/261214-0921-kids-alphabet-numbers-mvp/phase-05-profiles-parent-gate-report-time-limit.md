# Phase 05 — Khu phụ huynh: cổng (10), báo cáo + cài đặt (11), sao lưu/khôi phục, trạng thái offline, giới hạn thời gian theo thiết bị + Nghỉ thôi

## Context Links
- [plan.md](./plan.md) · [phase-01](./phase-01-design-system-and-core-learning-screens.md) (store, recovery, standalone guard) · [phase-00](./phase-00-setup-tokens-content-loader-pwa-spike.md) (SW manager, diagnostics)
- Data: prompts `time-up`; `feedback.json` set `bedtime` (mascot-sleep, sfx page-flip)
- Figma snapshots: 10 `8:243`, 11 `8:277`; Nghỉ thôi không có node → dựng từ components + mascot-sleep

## Overview
- Priority: P1 (sao lưu = chống mất dữ liệu) <!-- audit --> · Status: pending · Effort: **18h** <!-- audit -->
- Cổng phụ huynh (cộng 2 chữ số, cooldown), báo cáo **đúng như Figma 8:277**, cài đặt tối thiểu, thêm/xóa hồ sơ, **Sao lưu/Khôi phục JSON**, trạng thái offline + build id + bật diagnostics, giới hạn thời gian **theo thiết bị, mặc định tắt**, màn Nghỉ thôi.

## Key Insights
- Module `progress-backup.ts` + màn ẩn `backup.tsx` đã có từ P2 → P5 chỉ đưa UI vào màn 11 và xóa màn ẩn. <!-- Updated: Validation Session 1 - backup sớm -->
- Dữ liệu chỉ ở localStorage PWA → **Sao lưu** = xuất JSON qua RN `Share` (web → `navigator.share`) + ô text chọn được để copy tay; **Khôi phục** = dán JSON → validate (parse, version ≤ hiện tại, `normalize`+`sanitize`) → xác nhận → thay. Hiện kết quả `navigator.storage.persist()` + ngày sao lưu cuối. <!-- audit -->
- Thời gian dùng **theo thiết bị** (`device.dailySeconds`), mặc định **tắt** (`dailyLimitMinutes: null`). <!-- audit -->
- RN-web `AppState` ↔ `visibilityState` → 1 code path. Delta theo timestamp, cap ≤ 10s.
- Ngày từ **clock tick 1 phút** (`useDateKey()`), không chỉ lúc mount. <!-- audit -->
- Giới hạn mềm: đạt giới hạn giữa bài/game → cho xong (tối đa +3 phút) rồi mới Nghỉ thôi. <!-- audit -->
- `/rest` kiểm lại mỗi 30s + khi app active → qua ngày mới tự về `/home`. <!-- audit -->
- Cổng: phép cộng 2 chữ số (vd 23 + 48), ô nhập cố định 2–3 chữ số + nút OK; sai 3 lần → cooldown 30s, lần sau 2 phút (persist `parentGate`); phiên phụ huynh in-memory 5 phút, **thu hồi khi vào `(child)` hoặc `/rest`**; `next` chỉ nhận `'report'|'extend'|'manage'`. Bỏ nhấn giữ. <!-- audit -->
- Hồ sơ: chỉ thêm (tên, màu tự gán) + xóa (1 xác nhận); bỏ đổi tên/màu/reset. <!-- audit -->
- "Tải lại dữ liệu offline": xóa caches workbox + unregister SW + reload (chỉ khi online, xác nhận).
- Báo cáo (P3 đã code): `items.mistakes` có thể > `attempts`, kể cả `attempts` = 0 (bé sai rồi thoát: `recordConfusion` ghi ngay, round đúng mới ghi attempt). Không chia `mistakes/attempts` khi chưa chặn mẫu 0.

## Requirements
Functional
- 10 Cổng: như Insights; sai → rung nhẹ thẻ, không âm gắt.
- 11 Báo cáo: đúng các khối Figma `8:277` hiển thị (không thêm số liệu ngoài thiết kế); dữ liệu từ `lessons`, `totalStars`, `stickers`, `items.mistakes`, `confusions["target|picked"]`, `device.dailySeconds`.
- 11 Cài đặt: giới hạn/ngày (Tắt/10/15/20/30), âm hiệu ứng, độ khó tô (per profile), thêm/xóa hồ sơ (≤ 3), Sao lưu/Khôi phục, "Sẵn sàng offline ✓/✗" (SW active + `caches.match('/canvaskit.wasm')` + 1 mp3 mẫu) + "Tải lại dữ liệu offline", BUILD_ID, toggle diagnostics ẩn (chạm 5 lần vào BUILD_ID). Gọi `applyUpdateIfSafe()` khi vào khu phụ huynh. <!-- audit -->
- Timer: chỉ khi active + trong `(child)`; flush 15s + khi background.
- Nghỉ thôi: mascot-sleep, `prompts.time-up` + `sfx.page-flip`; nút phụ huynh → `/parent/gate?next=extend` → +10/+20 phút (`device.extraSeconds[today]`).

Non-functional
- Logic thuần + tests; file < 200 LOC.

## Architecture
```
src/features/parent-gate/
  math-challenge-generator.ts (+test)  # 2 chữ số, checkAnswer
  gate-cooldown.ts (+test)             # fails → cooldownUntil (30s → 120s), persist trong root.parentGate
  parent-session-store.ts              # in-memory: until, grant, revoke
  parent-gate-next.ts (+test)          # parseNext(): 'report'|'extend'|'manage'|null
  answer-input-pad.tsx
src/features/session-timer/
  daily-usage-tracker.ts (+test)       # accumulate, isLimitReached, softLimitDeadline
  use-date-key.ts                      # tick 60s
  use-child-session-timer.ts
src/features/backup/
  progress-backup.ts (+test)           # exportJson(root), parseAndValidateBackup(text) → Result
  backup-restore-panel.tsx
src/features/pwa/
  offline-readiness.web.ts / .ts       # checkReady(), reloadOfflineData()
  storage-persist-status.web.ts / .ts
src/features/parent-report/ (component theo khối Figma 8:277)  settings-section.tsx  profile-manager.tsx
src/app/parent/gate.tsx (10)  src/app/parent/report.tsx (11)  src/app/rest.tsx
```
```ts
export const accumulate = (last: number | null, now: number, maxGap = 10_000) =>
  last === null || now <= last ? 0 : Math.min(now - last, maxGap) / 1000;
export const isLimitReached = (used: number, limitMin: number | null, extra: number) =>
  limitMin !== null && used >= limitMin * 60 + extra;
// soft: nếu đang trong bài/game khi chạm limit → deadline = now + min(remainingActivity, 180s)
```
`(child)/_layout.tsx`: `revokeParentSession()` khi mount; `useChildSessionTimer()`; reached && !inActivity → `<Redirect href="/rest" />`.

## Related Code Files
Create (prefix `d:\QUANLV\NATIVE_APP\abc-app\`)
- `src\features\parent-gate\math-challenge-generator.ts`, `gate-cooldown.ts`, `parent-session-store.ts`, `parent-gate-next.ts`, `answer-input-pad.tsx` + tests 3 file pure
- `src\features\session-timer\daily-usage-tracker.ts`, `daily-usage-tracker.test.ts`, `use-date-key.ts`, `use-child-session-timer.ts`
- `src\features\backup\progress-backup.ts`, `progress-backup.test.ts`, `backup-restore-panel.tsx`
- `src\features\pwa\offline-readiness.ts`, `offline-readiness.web.ts`, `storage-persist-status.ts`, `storage-persist-status.web.ts`
- `src\features\parent-report\*.tsx` (theo Figma), `settings-section.tsx`, `profile-manager.tsx`
- `src\app\parent\gate.tsx`, `src\app\parent\report.tsx`, `src\app\rest.tsx`

Modify
- `src\features\progress\progress-actions.ts` (+ `addProfile`, `deleteProfile`, `addUsageSeconds`, `extendToday`, `updateSettings`, `replaceRoot`, `setLastBackup`) + tests
- `src\app\(child)\_layout.tsx` (timer, guard, revoke), `(child)\home.tsx` (nút phụ huynh tap thường → gate), `src\features\progress\progress-recovery-screen.tsx` (dùng `parseAndValidateBackup`)
- `src\features\tracing\trace-rules-for-profile.ts` (`traceDifficulty`), `src\features\diagnostics\diag-overlay.tsx` (toggle ẩn)

## Implementation Steps
1. Reducers hồ sơ (thêm ≤ 3 màu tự gán, xóa active → chọn còn lại/null) + tests.
2. `math-challenge-generator` (2 chữ số, seeded) + `gate-cooldown` + `parent-gate-next` + tests (cooldown leo thang, persist; next lạ → null).
3. Màn 10 từ snapshot `8:243` (ô nhập + OK, hiển thị đếm ngược cooldown thân thiện).
4. `progress-backup.ts` + tests: round-trip export→import; JSON hỏng/version cao/field thiếu → lỗi rõ; normalize+sanitize áp dụng. Panel + dùng lại trong recovery screen P1.
5. `daily-usage-tracker` + tests (cap gap, delta âm, null limit, extra, soft deadline); `use-date-key`; `use-child-session-timer`.
6. Guard `(child)/_layout` + `rest.tsx` (re-check 30s + active, ngày mới → home).
7. Offline readiness + storage persist status + reload offline data; BUILD_ID; toggle diag ẩn.
8. Màn 11 từ snapshot `8:277` (báo cáo + cài đặt), guard parent session → gate.
9. QA iPad PWA: limit 1 phút (dev) — background không tính; giữa bài được xong (≤ +3'); qua ngày (đổi giờ) tự mở; cooldown sau reload vẫn còn; sao lưu → xóa dữ liệu (preview icon) → khôi phục đúng. Release cập nhật.

## Todo List
- [ ] Reducers hồ sơ + tests
- [ ] Math challenge, cooldown, next parser + tests; màn 10
- [ ] Backup/restore + tests + panel — đã có từ P2: `src/features/progress/progress-backup.ts` (+test), `src/app/backup.tsx` (path khác `features/backup/` trong Architecture); còn: panel ở màn 11, xóa màn ẩn
- [ ] Usage tracker + date tick + timer + soft limit
- [ ] Guard khu bé + Nghỉ thôi (re-check) + gia hạn
- [ ] Offline readiness, persist status, BUILD_ID, diag toggle
- [ ] Màn 11 đúng Figma + cài đặt
- [ ] QA iPad + release
- [ ] (dời từ P2) `restoreFromJson`/`startOver` báo ok dù chưa ghi được disk (có banner). Sửa: `await waitForLastWrite()`; quyết cho vào app ở chế độ chưa lưu hay giữ ở recovery (câu hỏi mở)
- [ ] (dời từ P2) `importProgressJson` (`progress-backup.ts`) phải từ chối khi `isStorageReadOnly()`: rollback hiện không trả lại read-only/`newerVersion`

## Success Criteria
- Tests pass: challenge, cooldown, next, backup round-trip, tracker, reducers.
- Sao lưu → khôi phục trên icon preview ra đúng tiến độ.
- Limit tắt mặc định; bật thì chỉ đếm foreground, theo thiết bị; Nghỉ thôi tự hết khi sang ngày.
- Màn 11 hiện "Sẵn sàng offline ✓", BUILD_ID, ngày sao lưu cuối.

## Risk Assessment
| Rủi ro | Giảm thiểu |
|---|---|
| Phụ huynh quên sao lưu | Hiện ngày sao lưu cuối nổi bật; nhắc trong deployment-guide |
| Dán JSON sai/độc | Parse + validate + normalize/sanitize, không eval |
| Web timer dừng khi khóa màn | Flush khi background |
| Bé lớn giải được phép cộng | Chấp nhận (rào trẻ em, không phải bảo mật) |

## Security Considerations
- Cổng chỉ là rào trẻ em; phiên không persist; `next` whitelist.
- Backup JSON chỉ chứa tiến độ + tên bé; chia sẻ qua share sheet do phụ huynh chọn; không gửi tự động.

## Next Steps
- P6: QA toàn luồng, deployment-guide (hướng dẫn sao lưu, Guided Access).

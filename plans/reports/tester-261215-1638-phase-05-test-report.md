# Tester report: phase 05 (profiles, parent gate, report, time limit)

Ngày: 2026-12-15. Phạm vi: working tree chưa commit. Phase: `plans/261214-0921-kids-alphabet-numbers-mvp/phase-05-profiles-parent-gate-report-time-limit.md`.

**Lưu ý:** trong lúc làm, có agent/người khác sửa code trên đĩa (`progress-backup.ts`, `progress-recovery-actions.ts`, `progress-actions.ts`, `parent-session-store.test.ts`; có thêm `plans/reports/code-reviewer-261215-1638-phase-05-review.md`). Số liệu dưới là trạng thái **cuối** (lần chạy jest/tsc/lint cuối). Không đọc code review report đó.

## 1. Đã chạy trực tiếp vs trích dẫn

- **Tự chạy:** `npx tsc --noEmit`, `npm run lint`, `npx jest` (nhiều lần, lần cuối trên working tree hiện tại), `jest --coverage` cho 5 thư mục đích, smoke `node .../smoke.mjs gate,report,manage,rest,newDay,softLimit,counting,offline` (đầy đủ 8 nhóm, exit 0).
- **Không chạy:** build production mới, Chrome headless riêng. Smoke chạy trên build đang serve ở `localhost:3000` (HTTP 200); build này **không** phản ánh các sửa đổi song song, xem open question.
- **Không trích dẫn** số liệu smoke của orchestrator. Số dưới là của tôi.

## 2. Kết quả số liệu

| Kiểm tra | Baseline (trước khi thêm test) | Cuối |
|---|---|---|
| `tsc --noEmit` | exit 0, 0 lỗi | exit 0, 0 lỗi |
| `npm run lint` | 0 error, 13 warning | 0 error, 13 warning (cùng 13 warning cũ, không có warning mới) |
| `npx jest` | 38 suite, 576 test pass | 41 suite, 607 test pass, 0 fail, 0 skip, ~7.3 s |
| Smoke (8 nhóm) | — | 57/57 ok, exit 0 |

Warning lint cũ: `asset-registry.generated.ts` (1), `progress-fixture.test.ts` (1), `progress-store-hydration.test.ts` (10, `require()`), `celebration-queue.test.ts` (1). Không sửa vì ngoài phạm vi.

**Coverage** (`jest --coverage` cho session-timer, parent-gate, parent-report, feedback, progress):

- All files: Stmts 85.8%, Branch 85.6%, Funcs 80.4%, Lines 88.4%.
- Logic thuần đạt 100%: `daily-usage-tracker.ts`, `progress-report.ts`, `gate-cooldown.ts`, `pick-voice-no-repeat.ts`, `progress-backup.ts`, `sanitize-progress.ts`.
- Gap: `use-child-session-timer.ts` 0% và `use-date-key.ts` 0% (hook, không có renderer, xem mục 4). `feedback-player.ts` 70% (`preloadFeedback` 59-64, `playStickerUnlock` 86-88). `progress-recovery-actions.ts` 82% (`findUsableBackups` 63-76, `restoreFromBackup` 125-126). `progress-store.ts` 80% (108, 125-128, 130, 177).

## 3. Test đã thêm (31 test mới, net +31)

Chỉ sửa/tạo file test, không sửa implementation.

- `src/features/session-timer/daily-usage-tracker.test.ts` (+6): fraction qua các lần background ngắn; frozen page nhiều giờ chỉ tính tối đa 10 s; clock lùi không trừ thời gian; pause khi không chạy không flush; gia hạn lặp lại sau khi vượt giới hạn (2 × 10 phút = 20 phút tính từ bây giờ); gia hạn lặp lại khi chưa vượt giới hạn (ghi chú open question).
- `src/features/parent-report/progress-report.test.ts` (+3): xếp hạng theo tổng hai chiều; key sai định dạng (không separator, rỗng, `|x`, `x|`) không throw; tối đa 3 cặp.
- `src/features/feedback/feedback-player.test.ts` (mới, 7): sfxEnabled=false thì set không phát sfx nhưng vẫn đọc voice; bật thì phát đủ sfx và voice trễ `voiceDelayMs`; sfx ref và tap sfx bị tắt đúng; lessonDone và bedtime tắt sfx nhưng vẫn đọc; 40 lần gọi liên tiếp không lặp voice; set không tồn tại không phát gì. Mock duy nhất là `audio-player-service` (I/O phần cứng).
- `src/features/progress/progress-backup.test.ts` (+2): backup có profile không đọc được phải bị từ chối, không lặng lẽ bỏ; import bỏ progress của id nội dung đã không còn.
- `src/features/progress/progress-recovery-actions.test.ts` (mới, 4): `restoreFromJson` JSON sai không ghi gì và không tạo safety copy; restore hợp lệ giữ raw cũ làm backup; `startOver` khi chưa có dữ liệu không tạo backup; `startOver` có dữ liệu thì copy raw cũ trước.
- `src/features/parent-gate/math-challenge-generator.test.ts` (+5 case): khoảng trắng, dấu `+`/`-`, chữ số không phải ASCII bị từ chối.
- `src/features/parent-gate/gate-cooldown.test.ts` (+1): làm tròn lên số giây còn lại.
- `src/features/parent-gate/parent-session-store.test.ts` (mới, 3): phiên 5 phút, touch gia hạn, revoke kết thúc ngay, touch không mở lại phiên đã hết. Nội dung cuối là bản do người khác sửa trên đĩa (có `renewParentSession`); tôi giữ nguyên bản đó, test pass.

Nguyên tắc: không mock logic đang test, không skip, không xóa test. Chỉ mock I/O (AsyncStorage mock của jest, audio service, diag).

## 4. Bug và phát hiện

**B1. Import backup lặng lẽ bỏ profile hỏng (đã được sửa trong working tree bởi thay đổi song song).**
- Bằng chứng: test `progress-backup.test.ts` "refuses a backup with an unreadable profile instead of silently dropping that child" FAIL trên snapshot đầu (`importProgressJson` trả `ok: true`, profile thứ hai bị drop).
- Nguyên nhân: `parseProgressJson` (`progress-recovery-actions.ts:44-45`) dùng `normalizeRoot` lenient và chỉ từ chối khi 0 profile. Hydrate path (`progress-store.ts`, `normalizeOrThrow`) thì từ chối kết quả lossy, nên hai đường không nhất quán.
- Trạng thái hiện tại: `progress-backup.ts:29` đã có guard `damaged-profile`. Test pass trên working tree cuối. Tôi không kiểm chứng thêm fix này ngoài việc test pass.
- Mức: trung bình. Backup gốc vẫn còn trong raw copy, nhưng app báo thành công trong khi mất một bé.

**B2. Thời gian dùng qua nửa đêm bị ghi nhầm ngày (chưa có test, phát hiện qua đọc code).**
- `use-child-session-timer.ts:16`: `localDateKey()` được gọi lúc **flush**, không phải lúc đếm. Flush xảy ra mỗi ~15 s (`daily-usage-tracker.ts:72`), nên tối đa ~14.9 s đếm trước 00:00 có thể bị ghi vào ngày mới.
- Mức: thấp (vài giây một lần qua nửa đêm, không ảnh hưởng giới hạn đáng kể). Không viết được test runtime vì không có renderer (xem mục 5).

**Không phải bug, cần quyết định (open question):** `progress-actions.ts:103-107` (`extendToday`). Khi đã vượt giới hạn, gia hạn tính **từ bây giờ** (còn đúng `minutes`). Khi chưa vượt, gia hạn **cộng vào phần còn lại** (vd dùng 5/10 phút, +10 → còn 15 phút). Hai nhánh không cùng ngữ nghĩa. UI chỉ hiện nút gia hạn ở `/rest` (đã vượt), nên nhánh "chưa vượt" hiện không đạt được từ UI. Test ghi nhận hành vi hiện tại kèm chú thích.

**Đã kiểm chứng, không có bug:** sfx switch (voice vẫn phát khi sfx tắt), no-repeat voice, parse/normalize của envelope, cooldown (ngưỡng 3/6, clock lùi một ngày không khóa), math challenge (không có số tròn chục), `topConfusedPairs` với key sai, `weekUsage` qua cuối năm, `accumulate` (cap 10 s), background không đếm.

## 5. Hạn chế

- `use-child-session-timer.ts` và `use-date-key.ts` (hook) không có test. Repo không cài `react-test-renderer` hay `@testing-library/react-native` (`npm ls` rỗng), nên không test được hook. Muốn có test cho B2 và cho pause/resume khi app vào nền thì phải thêm devDependency: cần quyết định.
- Smoke chạy trên build đang serve, không rebuild từ working tree cuối. Các sửa song song (B1 guard, progress-recovery-actions) có thể chưa có trong build đó.
- Log smoke có 1 page error `ERR_INTERNET_DISCONNECTED`, do nhóm `offline` cố ý tắt mạng. Không phải lỗi.

## 6. Khuyến nghị (ưu tiên)

1. Chốt ngữ nghĩa `extendToday` (open question 1) và thêm test tương ứng.
2. Sửa B2: truyền `dateKey` lúc đếm vào tracker, hoặc flush theo ngày khi qua nửa đêm. Cần test hook nếu có renderer.
3. Rebuild production từ working tree cuối rồi chạy lại smoke để có bằng chứng cho đúng code.
4. Test cho `restoreFromBackup` và `findUsableBackups` (đang 0% nhánh) để đưa `progress-recovery-actions.ts` lên trên 90%.
5. Dọn 10 warning `require()` trong `progress-store-hydration.test.ts` (đổi sang `import`/`jest.requireActual` theo mẫu có sẵn).

## Câu hỏi chưa giải quyết

1. Gia hạn khi chưa vượt giới hạn: cộng vào phần còn lại (hiện tại) hay tính 10 phút từ bây giờ (như khi đã vượt)? Ảnh hưởng `progress-actions.ts:103-107`.
2. B2 (ghi nhầm ngày ≤15 s qua nửa đêm): chấp nhận hay sửa? Sửa cần test hook, tức là thêm devDependency renderer.
3. Build nào đang serve trên `:3000` và có chứa các sửa song song không? Cần rebuild để smoke có ý nghĩa cho bản cuối.
4. Ai đang sửa song song `progress-backup.ts`, `progress-recovery-actions.ts`, `progress-actions.ts` và `parent-session-store.test.ts`? Cần phối hợp để tránh ghi đè test.
5. 10 warning `require()` cũ trong `progress-store-hydration.test.ts` có cần dọn trong phase này không?

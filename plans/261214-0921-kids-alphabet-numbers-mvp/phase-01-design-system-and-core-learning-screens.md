# Phase 01 — Content layer, audio/feedback service, progress store (hydration an toàn), màn 01–05, 07, bản đồ số

## Context Links
- [plan.md](./plan.md) · [phase-00](./phase-00-setup-tokens-content-loader-pwa-spike.md)
- Data: `content/letters.json`, `numbers.json`, `games.json` (prompts), `feedback.json`, `collection.json` (schema lưu)
- Figma snapshots `docs/design-system/figma-snapshots/` (P0): 01 `6:13`, 02 `6:43`, 03 `6:83`, 04 `6:128`, 05 `7:127`, 07 `7:179`, `0:1`

## Overview
- Priority: P1 · Status: **Implemented — chờ QA iPad** · Effort: **34h** <!-- audit -->
- Content types + runtime validator nhẹ, ref resolver (chỉ ref màn 01–07 dùng), audio service 2 kênh có generation token, feedback player, progress store với đường lỗi hydrate/khôi phục, guard "mở từ icon" (web), màn 01, 02 (bản cuối), 03 (đủ 4 lối vào), 04, 05, 07, bản đồ số.

## Key Insights
- `letters.json`/`numbers.json` là array; id telex (`letter-aw`=ă, `letter-dd`=đ…). `example.highlight` = index ký tự trong `word` → `Array.from(word.normalize('NFC'))`.
- **`countObject` có thể `null` (number-0)** → 07 hiển thị "không có gì để đếm" (mascot + đĩa trống), không lưới. <!-- audit -->
- Resolver chỉ làm ref màn 01–07 cần (`prompts.welcome|who-is-learning|home-question|letter-is|number-is|tap-speaker|count-together`, `sfx.tap`, `item.audio`); mở rộng theo phase (P2 tracing feedback, P3 game, P4 sticker). <!-- audit -->
- Audio Safari: 2 kênh — **sfx** fire-and-forget, **voice** độc quyền latest-wins; **generation token** (`stopAll` tăng token, mọi timer/bước sequence check token) chống âm "ma" sau khi rời màn; `play()` reject → đánh dấu `needsUnlock`, unlock lại ở touch kế tiếp. Không LRU cache player. <!-- audit -->
- Impl web chọn theo kết quả spike P0: expo-audio, hoặc `audio-player-service.web.ts` Web Audio (1 `AudioContext`, resume trong gesture + `visibilitychange`/`touchstart`, `decodeAudioData` buffer). <!-- audit -->
- **Mất dữ liệu = rủi ro Critical**: tiến độ chỉ nằm trong localStorage của PWA từ icon. Web không standalone (Safari tab) → màn toàn phần "Mở app từ icon trên màn hình chính" + hướng dẫn cài (miễn: dev server, `?debug=1`). <!-- audit -->
- Hydration <!-- audit -->: lỗi parse/migrate → copy chuỗi raw sang `abc-progress.backup.<ts>`, hiện màn khôi phục; timeout gate ~3s; kiểm lại `hasHydrated()` sau khi subscribe (race); **không bao giờ** tự tạo profile mặc định sau lỗi (chỉ khi storage thật sự trống); version lưu > hiện tại → chế độ chỉ đọc + "Cần cập nhật app". `normalizeProfile()` deep-default mỗi lần hydrate; `sanitizeProgress(content)` bỏ id lạ.
- Không làm migration framework: `migrate` chỉ viết khi có v2; **luật**: đổi shape → bump version + golden fixture test. <!-- audit -->
- Thời gian dùng tính **theo thiết bị** (root), không theo profile; mặc định tắt giới hạn. <!-- audit -->
- Component tách khi lặp lại thực sự (không làm sẵn 10 cái). <!-- audit -->

## Requirements
Functional
- Loader: getters + validator tay (dev: throw; prod: bỏ item lỗi + `diag`). <!-- audit -->
- Audio service + feedback player (sfx → `voiceDelayMs` 250 → voice random_no_repeat).
- Nút: tap sfx + haptic (native) + scale anim.
- 01: mascot-wave, `prompts.welcome`, "Bắt đầu" → unlock audio → `applyUpdateIfSafe()` (P0) → `/profiles`.
- 02 (bản cuối, `6:43`): ≤ 3 hồ sơ (vòng màu + chữ đầu), `prompts.who-is-learning`. Thêm/xóa ở P5 (khu phụ huynh). <!-- audit -->
- 03 (bản cuối, `6:83`): đủ 4 lối vào Chữ cái, Số, Trò chơi, Sticker + nút phụ huynh; lối chưa làm → `(child)/coming-soon.tsx` (mascot "sắp có"). <!-- audit -->
- 04 bản đồ chữ (không khóa, highlight chữ kế tiếp chưa học), bản đồ số cùng component.
- 05: chữ thường + hoa, `letter-is` → `item.audio` → word audio; loa; highlight; ảnh PNG; "Tô chữ" (P2 nối).
- 07: digit, `number-is` → audio; lưới N ảnh `countObject` (chạm đếm, numbers/1..k, `count-together`); number-0 nhánh rỗng.
- Guard standalone (web) ở root layout.

Non-functional
- Cột maxWidth 600, chịu landscape; touch ≥ 64; spacing ≥ 16; file < 200 LOC.

## Architecture
```
src/content/ content-types.ts content-validator.ts content-loader.ts content-ref-resolver.ts (+ tests)
src/features/audio/
  audio-player-service.ts        # native expo-audio: kênh sfx + voice, generation token
  audio-player-service.web.ts    # CHỈ nếu spike chọn Web Audio
  audio-unlock.ts / .web.ts      # unlock trong gesture; re-unlock khi needsUnlock
  use-screen-audio.ts            # useFocusEffect: blur → stopAll()
src/features/feedback/ pick-voice-no-repeat.ts (+test) feedback-player.ts
src/features/progress/
  progress-types.ts progress-defaults.ts normalize-profile.ts sanitize-progress.ts
  progress-actions.ts            # pure reducers (+test)
  progress-store.ts              # persist + AsyncStorage + onRehydrateStorage error path
  hydration-gate.tsx  progress-recovery-screen.tsx  local-date-key.ts (+test)
  fixtures/progress-v1.json      # golden fixture
src/features/pwa/ standalone-guard.tsx  open-from-home-screen-screen.tsx
src/features/learning-map/ learning-map.tsx map-node-layout.ts (+test)
src/design-system/use-press-feedback.ts  components/ (tách khi lặp: app-button, glyph-tile, speaker-button, screen-container…)
src/app/ index.tsx (01) profiles.tsx (02) (child)/_layout.tsx (child)/home.tsx (03) (child)/coming-soon.tsx
  (child)/letters/index.tsx (04) (child)/letters/[id].tsx (05) (child)/numbers/index.tsx (child)/numbers/[id].tsx (07)
```

Progress schema v1 (align `collection.json`, bỏ `starsTowardBonus`) <!-- audit -->:
```ts
export interface ProfileProgress {
  profileId: string; name: string; avatarColor: string; createdAt: string;
  totalStars: number; streakDays: number; lastActiveDate: string | null;
  lessons: Record<string, { bestStars: 1|2|3; completedAt: string }>;
  stickers: { id: string; unlockedAt: string; seen: boolean }[];
  pendingCelebrations: string[];
  items: Record<string, { attempts: number; mistakes: number }>;
  confusions: Record<string, number>;          // "target|picked" thực tế (P3)
  traceDifficulty: 'normal' | 'easy';
}
export interface ProgressRoot {
  activeProfileId: string | null; profiles: ProfileProgress[];
  settings: { dailyLimitMinutes: number | null /* mặc định null = tắt */; sfxEnabled: boolean };
  device: { dailySeconds: Record<string, number>; extraSeconds: Record<string, number> }; // theo thiết bị
  appliedSessions: string[];                   // ring buffer ~20 (P2–P4 idempotency)
  parentGate: { fails: number; cooldownUntil: number | null };  // P5
  lastBackupAt: string | null;                 // P5
}
```
Store + hydrate an toàn:
```ts
persist(creator, {
  name: 'abc-progress', version: 1, storage: guardedStorage,           // setItem no-op khi readOnly
  migrate: (s, v) => { if (v > 1) { markReadOnly(); return s; } return s; }, // v2 viết khi cần
  merge: (persisted, current) => sanitizeProgress(normalizeRoot(persisted, current), content),
  onRehydrateStorage: () => async (_s, err) => {
    if (err) { await backupRaw('abc-progress'); setRecovery(err); }   // KHÔNG tạo profile mặc định
  },
});
// HydrationGate: subscribe onFinishHydration → rồi check hasHydrated() lần nữa; timeout 3s → recovery
// Profile "Bé" mặc định chỉ khi getItem('abc-progress') === null (cài mới) và không lỗi
```
Audio service:
```ts
interface AudioPlayerService {
  playSfx(file: string): void;                          // fire-and-forget, chồng được
  playVoice(clips: AudioClip[], gapMs?: number): Promise<'done'|'cancelled'>; // latest-wins
  isVoiceBusy(): boolean;                               // idle hint bỏ qua khi true
  stopAll(): void;                                      // ++generation
  preload(files: string[]): void;
}
```

## Related Code Files
Create (prefix `d:\QUANLV\NATIVE_APP\abc-app\`)
- `src\content\content-types.ts`, `content-validator.ts`, `content-loader.ts`, `content-ref-resolver.ts`, `content-loader.test.ts`, `content-ref-resolver.test.ts`
- `src\features\audio\audio-player-service.ts`, (`audio-player-service.web.ts` nếu cần), `audio-unlock.ts`, `audio-unlock.web.ts`, `use-screen-audio.ts`, `audio-player-service.test.ts` (token/latest-wins với player giả lập ở mức interface)
- `src\features\feedback\pick-voice-no-repeat.ts`, `pick-voice-no-repeat.test.ts`, `feedback-player.ts`
- `src\features\progress\progress-types.ts`, `progress-defaults.ts`, `normalize-profile.ts`, `sanitize-progress.ts`, `progress-actions.ts`, `progress-store.ts`, `hydration-gate.tsx`, `progress-recovery-screen.tsx`, `local-date-key.ts`, `fixtures\progress-v1.json`, tests: `progress-actions.test.ts`, `normalize-and-sanitize.test.ts`, `progress-fixture.test.ts`, `local-date-key.test.ts`
- `src\features\pwa\standalone-guard.tsx`, `open-from-home-screen-screen.tsx`
- `src\features\learning-map\learning-map.tsx`, `map-node-layout.ts`, `map-node-layout.test.ts`
- `src\design-system\use-press-feedback.ts`, `src\design-system\components\*.tsx` (khi lặp)
- `src\app\profiles.tsx`, `(child)\_layout.tsx`, `(child)\home.tsx`, `(child)\coming-soon.tsx`, `(child)\letters\index.tsx`, `(child)\letters\[id].tsx`, `(child)\numbers\index.tsx`, `(child)\numbers\[id].tsx`

Modify
- `src\app\_layout.tsx` (StandaloneGuard + HydrationGate), `src\app\index.tsx` (01)

## Implementation Steps
1. `content-types.ts` theo schema thật (`countObject: {...} | null`). `content-validator.ts`: check tay field bắt buộc/kiểu; dev throw, prod bỏ item + `diag`. Loader + tests (29/11, id unique, number-0 countObject null hợp lệ).
2. Resolver phạm vi 01–07 + test các ref đó resolve.
3. Audio service theo spike: kênh sfx/voice, token, `needsUnlock`; `use-screen-audio` stopAll khi blur. Test logic token/latest-wins.
4. Feedback player + `pick-voice-no-repeat` test.
5. Progress: types, defaults, `normalizeProfile` (deep default), `sanitizeProgress(content)` (bỏ lesson/sticker/pending id không còn trong content), reducers (`createProfile`, `selectProfile`, `recordItemAttempt`). Tests + golden fixture `progress-v1.json` (hydrate fixture → snapshot ổn định).
6. Store + `guardedStorage` (readOnly) + `onRehydrateStorage` lỗi → backup raw + recovery screen (khôi phục bản `.backup.<ts>` / dán JSON (P5 dùng chung validator) / bắt đầu lại có xác nhận). Gate timeout 3s. Test: chuỗi hỏng → không tạo profile, có backup key.
7. `standalone-guard.tsx`: web + `!(navigator.standalone || matchMedia('(display-mode: standalone)').matches)` + không dev/debug → màn hướng dẫn "Chia sẻ → Thêm vào MH chính", mở từ icon.
8. Màn UI — mỗi màn: đọc snapshot P0 (gọi lại `get_design_context` chỉ khi thiếu chi tiết) → adapt tokens/components → so screenshot. Thứ tự 01, 02, 03 (+coming-soon), 04 + bản đồ số, 05, 07. `generateStaticParams()` cho `[id]`.
9. Test iPad trên PWA (deploy preview); Expo Go không bắt buộc.

## Todo List (cập nhật 2026-12-14)
- [x] Types + validator + loader + tests (countObject null) — `content-loader.test.ts`
- [x] Resolver phạm vi 01–07 + tests — `content-ref-resolver.test.ts`
- [x] Audio service 2 kênh + token + unlock + tests — `audio-player-service.test.ts` (Low N3 còn mở)
- [x] Feedback player + no-repeat test — `pick-voice-no-repeat.test.ts`
- [x] Progress types/normalize/sanitize/reducers + fixture test
- [x] Store guarded + hydrate error path + recovery screen + gate timeout (gate timeout chưa có test riêng)
- [x] Standalone guard (web) — smoke OK; nhánh standalone positive chưa test
- [x] Màn 01, 02, 03 (+coming-soon), 04, bản đồ số, 05, 07 — smoke 38/38; 02–07 dựa snapshot PARTIAL
- [ ] QA iPad PWA preview (chưa làm — việc của user)

## Sync 2026-12-14

**Bằng chứng**
- Tester `tester-261214-1409` (jest 62/62, smoke 22/22) và `tester-261214-1435-phase-01-retest` (jest 12 suite / 67 test, tsc 0, smoke 38/38, 0 CSP violation, 0 console error).
- Review: `code-reviewer-261214-1409` 7.5 → `code-reviewer-261214-1435-phase-01-re-review` 8.7 → `code-reviewer-261214-1453-phase-01-final-review` **9.5 APPROVED** (0 Critical/High/Medium; 3 Low mới).
- Test: jest 12 suite / 72 test pass (reviewer vòng 3 chạy lại xác nhận), tsc 0, lint 0 error.

**Lệch plan**
- Tile bản đồ 64px, gap 16 (thay 62/8 của Figma; theo rule touch ≥ 64, spacing ≥ 16).
- `coming-soon` ở root (`src/app/coming-soon.tsx`), không `(child)/`.
- Thêm `claim/releaseIfOwner` cho audio theo màn (blur → stop đúng owner).
- Recovery chặn ghi khi backup thất bại (không mất dữ liệu cũ).
- Màn 03 có thêm thẻ Sticker (4 lối vào, cuộn).

**Đã fix (verify ở review vòng 3)**
- M-N1: sfx chờ `runningContext()` (resume ≤ 300ms) → chạm đầu có tiếng.
- M-N2: `persisted === undefined` chỉ là fresh install khi `wasLastReadEmpty()`; có test JSON `null`, envelope thiếu `state`, bare root, trùng id.
- N3–N7: `ownerSeq` tách riêng; prune trước khi ghi; cờ `updateApplyAttempted`; sha content JSON khi manifest liệt kê; label "x/y bé đọc được".
- R1 (Low vòng 3): importer báo thiếu cả content JSON có trong manifest.

**Còn mở (không chặn)**
- R2 → P3 (dời từ P2, xem phase-03): sfx đang chờ resume/decode vẫn có thể phát sau `stopAll()`; truyền `isCurrent` cho backend.
- R3 + N8 → P5: `countRawProfiles` parse lặp (DRY); `replaceAll` không chờ persist.
- N9, L6, L9 giữ chủ ý: thiếu test tích hợp router; `needsUnlock` giữ theo plan; native dev only.
- Chưa test trên iPad thật: audio thật, standalone thật, unlock sau idle, chuỗi 04 → 05.

**Cập nhật 2026-12-15** (không chạy lại bằng chứng P1)
- R2 đã xử lý ở P3 (`screenBound`, `feedback-player.ts`), chưa test iPad.
- Recovery: `replaceAllSaved` + `parseProgressJson` (validator dùng chung, tên khác plan) dùng chung với P5. Ghi không được → giữ màn recovery; quyết định chờ user xác nhận (phase-05 Sync).
- Vẫn mở: QA iPad PWA preview, chưa test audio thật, standalone thật, unlock sau idle.

## Success Criteria
- Tests pass: loader/validator, resolver, audio token, no-repeat, normalize/sanitize, fixture, hydrate lỗi không tạo profile.
- Mở URL trong Safari tab → màn "Mở app từ icon"; từ icon → app chạy.
- Rời màn giữa chừng → không còn âm phát muộn; 05 phát đủ chuỗi khi vào.
- 07 số 0 không crash.

## Risk Assessment
| Rủi ro | Giảm thiểu |
|---|---|
| Hydrate lỗi xóa sạch tiến độ | Backup raw + recovery, không auto default sau lỗi |
| Âm "ma" sau khi rời màn | Generation token + stopAll khi blur |
| Safari từ chối play sau idle | `needsUnlock` + unlock touch kế tiếp; diag ghi lỗi |
| Guard standalone chặn QA desktop | Miễn khi `?debug=1`/dev server |

## Security Considerations
- Dữ liệu chỉ local; không eval/HTML động từ JSON. Màn khôi phục không gửi dữ liệu đi đâu.

## Next Steps
- P2: tracing + 09 cơ bản → **Release 1**. P3/P4/P5 thay "sắp có" bằng màn thật.

# Code Review — Phase 01 (+ P0 còn thiếu) "Bé vui học"

Ngày: 2026-12-14 · Reviewer: code-reviewer · Plan: `plans/261214-0921-kids-alphabet-numbers-mvp/phase-01-design-system-and-core-learning-screens.md`

## Tóm tắt

| Mục | Kết quả |
|---|---|
| **Điểm tổng** | **7.5 / 10** |
| Critical / High / Medium / Low | **0 / 3 / 7 / 10** |
| `tsc --noEmit` | 0 error |
| `jest` | 12 suites, 62 tests pass |
| `expo lint` | 6 error, 6 warning. Trong phạm vi P1 có 3 error: `use-press-feedback.ts`, `use-screen-audio.ts`, `standalone-guard.tsx`. 3 error còn lại ở `diag-overlay.tsx` và dev-spike |
| File < 200 LOC | OK. Lớn nhất: `index.tsx` 123, `web-audio-backend.ts` 124 |

### Phạm vi
- Scripts: `import-content-package.mjs`, `generate-asset-registry.mjs`
- `src/content/*`, `src/features/{audio,feedback,progress,pwa,learning-map,learning-item,home}`, `src/design-system/**`, `src/app/{_layout,index,profiles}.tsx`, `src/app/(child)/**`
- Khoảng 2.6k LOC (không tính asset registry)

### Đánh giá chung
Kiến trúc đúng như plan và sạch: backend audio tách khỏi logic kênh/token, reducer thuần, guarded storage, golden fixture, validator viết tay. Phần lớn rủi ro Critical trong plan đã có biện pháp: lỗi parse thì backup raw, chuyển read-only rồi mở màn recovery; version mới hơn thì read-only; chỉ tạo profile mặc định khi storage trống.

Còn 3 lỗ hổng mức High. (1) Thứ tự focus/blur khi push màn khiến `stopAll` của màn cũ có thể hủy luôn intro của màn mới. (2) Normalize âm thầm bỏ dữ liệu rồi lần ghi đầu tiên đè mất, không có backup. (3) Nếu backup thất bại, màn recovery vẫn cho ghi đè, kèm một câu thông báo không đúng sự thật.

---

## Critical
Không có.

---

## High

### H1. Màn cũ blur → `stopAll()` có thể hủy intro của màn MỚI khi push (rất có thể đang vi phạm success criterion "05 phát đủ chuỗi khi vào")
- File: `src/features/audio/use-screen-audio.ts:14-18`. Ảnh hưởng mọi màn push: index→profiles, profiles→home, home→letters, map→`[id]`.
- Cơ chế: khi push, screen mới mount cùng commit với state navigator mới. `useFocusEffect` của screen mới chạy trong `useEffect` của chính nó (`navigation.isFocused()` đã true) nên gọi `speakRefs` ngay. Event `blur` cho screen cũ do navigator (component cha) emit trong `useEffect` của `useFocusEvents`. Passive effect chạy từ con lên cha, nên blur của màn cũ đến **sau** focus của màn mới. Kết quả là `stopAll()` tăng `generation`/`voiceSeq` rồi gọi `stopExclusive()`, intro vừa bắt đầu bị `'cancelled'`.
- Pop (back) thì không bị, vì cleanup khi unmount chạy trước.
- Mức tin cậy: cao nhưng **chưa verify trên device**. Hook scout-block chặn đọc source `@react-navigation` trong `node_modules`. Cách verify: từ 04 chạm 1 chữ, nếu không nghe "Đây là chữ…" thì đúng là lỗi này. Hoặc viết test bằng `renderRouter` (expo-router/testing-library) + fake backend, kiểm tra thứ tự gọi `stopAll`/`playVoice`.
- Fix: dùng token sở hữu theo màn. Màn mới "claim" audio, màn cũ chỉ stop khi vẫn còn là chủ.
```ts
// create-audio-player-service.ts
claim(): number { this.stopAll(); return generation; }      // stopAll() đã ++generation
releaseIfOwner(owner: number) { if (owner === generation) this.stopAll(); }

// use-screen-audio.ts
useFocusEffect(useCallback(() => {
  const owner = audioPlayer.claim();
  runOnFocus();                       // useEffectEvent(onFocus), xem M7
  return () => audioPlayer.releaseIfOwner(owner);
}, []));
```
  Màn mới claim (gen=N+1) trước khi màn cũ release(N), nên màn cũ bỏ qua. Khi pop: màn bị pop release và stop, sau đó màn trước claim lại.

### H2. Normalize "nuốt" dữ liệu hợp lệ về JSON nhưng sai shape → không backup, không recovery → lần ghi đầu tiên đè mất bản gốc
- File: `src/features/progress/progress-store.ts:100` (merge), `normalize-profile.ts:58-60`, `src/app/profiles.tsx:35-39,69`
- Kịch bản: blob parse được nhưng profile bị hỏng (ví dụ `profileId` là số, hoặc `profiles` là object, hoặc `"state": null`). Lúc đó `normalizeRoot` trả 0 profile. `wasLastReadEmpty()` là false nên không tạo profile mặc định, gate chuyển `ready`, màn 02 hiện nút "Bắt đầu". Bé chạm nút → `addProfile()` → `setItem` đè `abc-progress`. Dữ liệu gốc mất, không có `.backup.*`.
- Trường hợp tương tự: profile thứ 2/3 bị drop. Lần `selectProfile` kế tiếp sẽ ghi đè và profile đó mất vĩnh viễn.
- Fix (KISS, tái dùng đường lỗi sẵn có): trong `merge`, phát hiện normalize làm mất dữ liệu thì throw. zustand sẽ đưa lỗi vào `onRehydrateStorage(undefined, err)`, từ đó chạy backup raw, chuyển read-only và mở recovery.
```ts
merge: (persisted, current) => {
  const rawCount = Array.isArray((persisted as any)?.profiles) ? (persisted as any).profiles.length : 0;
  const root = sanitizeProgress(normalizeRoot(persisted));
  if (persisted != null && (typeof persisted !== 'object' || root.profiles.length < rawCount)) {
    throw new Error(`progress shape invalid: ${rawCount - root.profiles.length} profile(s) unreadable`);
  }
  return { ...current, ...root };
},
```
  Kèm test: blob `{"state":{"profiles":[{"profileId":1}]},"version":1}` phải ra `recovery`, có backup key, và `abc-progress` không đổi.

### H3. Backup thất bại → màn recovery vẫn cho "Bắt đầu lại"/"Dán" ghi đè bản duy nhất, và nói sai "Bản sao dữ liệu cũ vẫn được giữ"
- File: `progress-store.ts:56-62` (`backupKey = null` khi lỗi), `progress-recovery-screen.tsx:55,74-77`, `progress-recovery-actions.ts:59-62`, `progress-store.ts:78-80` (`replaceAll` tắt read-only)
- Backup dễ thất bại đúng lúc tệ nhất: localStorage đầy (QuotaExceeded), vì backup nhân đôi dung lượng. Khi đó `startOver()`/`restoreFromJson()` gọi `replaceAll`, `setStorageReadOnly(false)` rồi ghi, và blob gốc mất vĩnh viễn.
- Fix:
  1. Thêm `ensureBackup()` trong `replaceAll` hoặc trong recovery actions: nếu `backupKey === null` và raw còn tồn tại thì backup lại. Nếu vẫn lỗi thì **chặn** startOver/paste và báo phụ huynh "Bộ nhớ đầy — không thể sao lưu".
  2. Có thể thêm nút "Sao chép dữ liệu thô" (Clipboard) để phụ huynh tự giữ chuỗi raw.
  3. Sửa copy UI: chỉ hiện "Bản sao … vẫn được giữ" khi `backupKey != null`, ngược lại hiện cảnh báo.

---

## Medium

### M1. Web Audio: `await ctx.resume()` có thể treo vô hạn trên Safari khi chưa có gesture → promise treo, sfx phát dồn và muộn
- File: `src/features/audio/web-audio-backend.ts:52-57, 68-71`
- Khi context ở trạng thái `suspended` (cold start, sau background), `resume()` ngoài gesture có thể pending đến lần chạm kế tiếp. Voice có token nên an toàn, nhưng `playOneShot` không có token: tất cả sfx tích lũy sẽ phát cùng lúc sau lần unlock, kể cả sfx của màn đã rời.
- Hệ quả phụ: `markRefused` không bao giờ được gọi nên `needsUnlock` không phản ánh đúng thực tế.
- Fix: dùng `Promise.race([c.resume(), timeout(300)])`; nếu vẫn chưa `running` thì throw ngay (service chuyển sang `'failed'`/`needsUnlock`). Riêng sfx: nếu context chưa `running` thì bỏ qua luôn, không await.

### M2. Không dừng audio khi app vào nền → câu dở dang hoặc phần còn lại của sequence phát khi quay lại
- File: `web-audio-backend.ts:28-30` (chỉ resume khi `visible`), `src/features/pwa/web-boot.web.ts:60`
- `useFocusEffect` không blur khi PWA vào background. Source đang phát bị OS suspend rồi phát tiếp khi resume. Timer gap tiếp tục chạy và phát nốt clip sau.
- Fix: thêm `document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && audioPlayer.stopAll())` (và `pagehide`) trong `installAudioUnlock` (web).

### M3. `sanitizeProgress` khi hydrate + validator prod bỏ item lỗi → mất vĩnh viễn sao/tiến độ của item đó ở lần ghi kế
- File: `sanitize-progress.ts:14-19`, `content-validator.ts:91-95`, `progress-store.ts:100`
- Ở prod, chỉ cần 1 letter hỏng là `getLetters()` bỏ nó. `getKnownContentIds()` không còn id đó, sanitize xóa `lessons/items` của id, và lần `selectProfile` kế tiếp persist việc xóa.
- Fix: build `KnownContentIds` từ **id thô** trong JSON (`lettersJson.map(l => l.id)`), không lấy từ danh sách đã validate. Tốt hơn nữa: chỉ filter khi đọc (selector), không xóa khỏi dữ liệu persist. Plan cho phép "bỏ id lạ", nhưng id "lạ" do content lỗi không nên tính là lạ.

### M4. Importer: kiểm tra sha có thể bị bypass, content JSON không được verify, traversal phụ thuộc vào extractor
- File: `scripts/import-content-package.mjs:84,97,90-92,40-52`
- `got.startsWith(want)` với `want = ""` (manifest để trống) luôn trả true. Với `"a"` thì gần như không kiểm tra gì.
  - Fix: `if (!/^[0-9a-f]{16,64}$/.test(want)) fail(...)`.
- `content/*.json` chỉ được `JSON.parse` mà không kiểm sha, kể cả khi manifest có liệt kê.
  - Fix: nếu `expected.has(rel)` thì verify giống asset.
- Kiểm `..`/symlink chạy **sau khi đã giải nén**. Ghi ra ngoài `tmp` (nếu có) đã xảy ra rồi. bsdtar/unzip mặc định chặn `..`, nhưng `Expand-Archive` bản cũ (PS 5.1) thì cần kiểm.
  - Fix: chạy `tar -tf zip` trước, validate từng entry (`isSafeRelative` + prefix `abc-app-data/`) rồi mới extract. Hoặc bỏ fallback PowerShell.

### M5. Đếm số: stale closure khi bé chạm nhanh 2 vật → hai vật cùng số
- File: `src/features/learning-item/counting-objects-grid.tsx:40-47`
- `next = Math.max(...order) + 1` được tính từ `order` của lần render trước. Hai lần chạm trước khi re-render sẽ cho ra cùng `next`.
- Fix: dùng `const counter = useRef(0)` và `const next = ++counter.current;` (vẫn `setOrder` dạng functional, `speakCount(next)`). Hoặc tính `next` bên trong updater rồi speak trong `useEffect`.

### M6. Backup tích lũy không giới hạn: mỗi lần mở app ở trạng thái lỗi lại tạo thêm 1 bản sao giống hệt
- File: `src/features/progress/guarded-progress-storage.ts:44-50`
- Quota localStorage khoảng 5MB. Backup trùng lặp làm đầy quota, dẫn tới H3 (backup kế tiếp thất bại).
- Fix: trước khi ghi, so sánh với backup mới nhất; nếu raw giống hệt thì trả về key cũ. Giữ tối đa N (ví dụ 5) bản.

### M7. Lint error trong file P1, dự án đang bật `reactCompiler: true` (compiler bỏ qua tối ưu những hook này; rule pre-commit "Run linting before commit" đang fail)
- `src/design-system/use-press-feedback.ts:19,24`: `scale.value = …`. Fix: `scale.set(withSpring(...))` (API Reanimated 4 tương thích compiler).
- `src/features/audio/use-screen-audio.ts:12`: ghi ref trong render. Fix: `const runOnFocus = useEffectEvent(() => onFocus?.())` (React 19.2+), gọi bên trong focus callback.
- `src/features/pwa/standalone-guard.tsx:30`: setState trong effect. Fix: `useSyncExternalStore(noopSubscribe, () => computeDecision(), () => 'pending')`. Server snapshot `'pending'` giữ được tính chất không gây hydration mismatch.
- (Ngoài phạm vi: `diag-overlay.tsx:42`, `dev-spike/*`, warning `require()` trong test.)

---

## Low

- **L1** `import-content-package.mjs:30-33,115`: `fail()` gọi `process.exit(1)` bên trong `try`, nên `finally` không chạy và thư mục `abc-import-*` trong tmp bị bỏ lại. Fix: `throw` lỗi, rồi catch ở `main()` (cleanup xong mới `process.exitCode = 1`).
- **L2** DRY: `ASSET_ALLOW_LIST` bị lặp ở 2 script (`import-content-package.mjs:23`, `generate-asset-registry.mjs:15`). `collectAssetPaths` lặp trong `content-integrity.test.ts`. Fix: tách `scripts/content-asset-allow-list.mjs` (importer không import được vì gọi `main()` ngay khi load).
- **L3** `progress-recovery-screen.tsx:22-25`: "Thử lại" gọi `rehydrate()` khi lần hydrate đầu có thể vẫn đang pending. Lần hydrate sau đọc giá trị cũ rồi `set(…, true)` đè state trong bộ nhớ. Fix: chỉ cho retry khi hydrate trước đã settle (lưu promise), hoặc disable nút cho tới lúc đó.
- **L4** `progress-recovery-screen.tsx:64-66`: `restoreFromBackup` trả `false` (newer-version hoặc mất key) nhưng UI không báo gì. Fix: hiển thị lỗi giống paste form.
- **L5** `press-scale-pressable.tsx:24-33`: `style` gắn vào `Animated.View` bên trong, còn `Pressable` bên ngoài stretch theo cột (ví dụ `AppButton` trong `ScreenContainer`), nên vùng chạm rộng hơn nút nhìn thấy (chạm vào chỗ trống bên cạnh vẫn kích hoạt). Fix: chuyển layout/size style (`alignSelf`, `width`) lên `Pressable`, chỉ để visual + transform ở inner.
- **L6** YAGNI: `needsUnlock()` không được dùng ở đâu (unlock đã chạy ở mọi gesture), và vì M1 nên cũng không đúng. `isVoiceBusy`, `recordItemAttempt`, `playFeedback`, `preload` của native chưa được nối. OK nếu thuộc kế hoạch P2/P3; nếu không thì bỏ `needsUnlock` cho gọn.
- **L7** `profiles.tsx:50` + `(child)/_layout.tsx:11`: nút phụ huynh ở màn 02 trỏ tới `/coming-soon`, mà route này nằm trong group `(child)` (cần active profile). Khi chưa chọn bé thì bị Redirect ngược về `/profiles`, trông như nút không hoạt động. Fix: đưa `coming-soon` ra root.
- **L8** `index.tsx:80-84`: nếu SW đang `waiting` thì `applyUpdateIfSafe()` + `router.push('/profiles')` reload trang tại `/profiles`, với AudioContext mới bị khóa nên prompt 02 không phát. Fix: khi `hasWaitingUpdate()` thì chỉ apply (reload về `/`), không push.
- **L9** `expo-audio-backend.ts:59-61` (native, dev-only): event `didJustFinish` đến muộn từ clip trước có thể resolve clip mới ngay sau `replace()`. Fix: gắn token theo clip, hoặc bỏ qua status có `currentTime` gần 0.
- **L10** Vặt: `home.tsx:57,64` chia cho `letters.length` (NaN khi content prod rỗng); `ContentImage` gọi `diag` mỗi lần render khi thiếu asset (spam log); prop `pointerEvents` đã deprecated, nên dùng `style.pointerEvents` (`hydration-gate.tsx:43`, `index.tsx:38`, `screen-container.tsx:32`); manifest `orientation: portrait` mâu thuẫn với yêu cầu "chịu landscape" (iPad Safari bỏ qua thuộc tính này, nhưng nên thống nhất).

---

## Edge cases phát hiện khi scout
1. **Store hydrate chạy trước StandaloneGuard** (store được import ở module level). Ở Safari tab trên iPad, storage tách khỏi PWA nên việc ghi profile "Bé" vào storage của tab là vô hại. Trên Chrome (storage dùng chung), chỉ ghi khi storage trống, nên an toàn. Chỉ ghi nhận, không cần sửa.
2. **Newer version**: `migrate` bật read-only **trước** `setItem()` sau migrate → OK; test đã cover.
3. **SSR/static export**: `skipHydration` khi không có `window`; guard trả `null` cả ở SSR lẫn render đầu phía client; gate `hydrating` hiển thị blank. Không thấy hydration mismatch.
4. **Prompt welcome khi cold start** không bao giờ nghe được: chưa có gesture nên khi bấm "Bắt đầu" thì đã chuyển màn. Đúng như Safari quy định, chỉ nên ghi chú UX.
5. **Timeout 3s rồi hydrate thành công** → `ready` tự chuyển → OK. Timeout rồi lỗi → recovery → OK.
6. **number-0**: `countObject` null nên hiện nhánh rỗng; intro bỏ qua `count-together` → OK.
7. **Hooks order**: các màn `[id]`, home, map đều gọi hook trước early return/Redirect → OK.

## Điểm tốt
- Logic kênh audio thuần, test được bằng fake backend. `stopAll` vừa clear timer vừa resolve waiter (không để promise treo ở tầng service). Web backend check token sau decode.
- Đường lỗi hydrate rất chặt: `setStorageReadOnly(true)` chạy đồng bộ trước mọi `await`. Test xác nhận blob gốc không đổi kể cả khi có action trong bộ nhớ.
- `parseProgressJson` dùng chung cho recovery và restore P5. Golden fixture có comment cảnh báo rõ.
- Validator strict/non-strict hợp lý. Test integrity (counts, cross-ref, registry khớp đĩa) chống re-import hỏng.
- Registry sinh bằng `JSON.stringify`, không ghép chuỗi vào code. Allow-list chặt (chỉ `[a-z0-9-]`, `.png|.mp3`).
- Touch target ≥ 64 (tile 64 / gap 16, ô đếm 76, loa 96, nút 72). `maxWidth` 600. Typed routes + `generateStaticParams` đầy đủ.

## Đề xuất hành động (theo ưu tiên)
1. H1: verify trên iPad. Nếu đúng thì áp claim/releaseIfOwner và thêm test thứ tự focus/blur.
2. H2: throw trong `merge` khi normalize làm mất profile, kèm test.
3. H3 + M6: đảm bảo có backup trước mọi `replaceAll`, dedupe backup, sửa copy UI.
4. M1 + M2: thêm timeout cho resume, bỏ sfx khi context chưa running, `stopAll` khi hidden.
5. M3: lấy known ids từ JSON thô.
6. M5: dùng counter ref.
7. M7: sửa 3 lỗi lint P1 để pre-commit pass.
8. M4: chặt hóa sha/entry listing của importer.
9. Low: dọn dần.

## Metrics
- Type: strict + `noUncheckedIndexedAccess`, 0 lỗi tsc. Có vài `as` ở ranh giới JSON (chấp nhận được).
- Tests: 62/62 pass. Chưa đo coverage. Thiếu test cho: H1 (thứ tự focus/blur), H2 (blob sai shape), web-audio-backend (token khi đang decode).
- Lint: P1 có 3 error, toàn repo có 6 error / 6 warning.

## Câu hỏi chưa giải quyết
1. H1 đã quan sát trên iPad chưa (vào 05 từ 04 có nghe đủ "Đây là chữ → a → cái áo" không)? Nếu có nghe thì giả thuyết về thứ tự effect sai; khi đó hạ H1 xuống mức Low nhưng vẫn nên dùng owner token.
2. `resume()` trên iPadOS (bản đang target) ngoài gesture là pending hay reject? Câu trả lời quyết định mức của M1.
3. Có chấp nhận việc sanitize xóa vĩnh viễn id không còn trong content không, hay chỉ filter khi đọc (M3)?
4. Có cần nút "Sao chép dữ liệu thô" cho phụ huynh ở màn recovery khi backup thất bại (H3)?
5. `coming-soon` nên nằm ở root hay giữ trong `(child)` (L7)? Khu phụ huynh P5 cũng sẽ cần route nằm ngoài group child.

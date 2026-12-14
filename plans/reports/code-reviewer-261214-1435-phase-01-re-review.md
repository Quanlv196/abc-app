# Code Re-review — Phase 01 "Bé vui học" (sau fix review lần 1)

Ngày: 2026-12-14 · Reviewer: code-reviewer · Review lần 1: `plans/reports/code-reviewer-261214-1409-phase-01-review.md`

## Tóm tắt

| Mục | Kết quả |
|---|---|
| **Điểm tổng** | **8.7 / 10** (lần 1: 7.5) |
| Critical / High / Medium / Low (còn lại + mới) | **0 / 0 / 2 / 8** |
| `tsc --noEmit` | 0 error (đã chạy lại) |
| `jest` | 12 suites / 67 tests pass (đã chạy lại) |
| `expo lint` | 0 error, 8 warning `require()` trong test (đúng như báo cáo) |

Cả 3 High đều đã fix đúng hướng. Hai Medium mới: một regression nhỏ do fix M1 gây ra (sfx bị bỏ ở lần chạm đầu sau khi unlock), và một khe hở còn sót trong H2 (`persisted === undefined` vẫn được coi là fresh install).

---

## Verify từng mục đã sửa

| ID | Kết luận | Ghi chú |
|---|---|---|
| H1 | **Đúng** (còn 1 hở Low, N3) | `expo-router` (SDK 58) vendor react-navigation, focus dựa trên context (`IsFocusedContext`, `core/useIsFocused.js`). Khi push, focus của màn cũ và màn mới đổi **trong cùng một commit**. React chạy toàn bộ passive cleanup trước mọi passive setup, nên màn cũ release (vẫn là owner → stop) rồi màn mới mới claim. Nếu thứ tự đảo ngược thì token owner vẫn xử lý được. Code đúng theo cả hai thứ tự. Test unit "screen ownership" đúng nhưng chỉ ở mức service, chưa có test tích hợp hook + router. |
| H1 – static export | **OK** | `StandaloneGuard` trả `null` trên server và ở render hydrate đầu tiên, nên các screen không render ở SSR. Ngay cả khi có render, `useIsFocused` chỉ đọc context, còn effect không chạy trên server. Không có rủi ro mismatch. |
| H2 | **Đúng, còn hở** (M-N2) | Đã cover được: không phải object, không có `profiles[]`, profile bị drop. Còn hở trường hợp `persisted === undefined` mà storage KHÔNG trống (xem M-N2). |
| H2 – profile trùng id | **Có vào recovery. Đánh giá: chấp nhận được, không phải lỗi** | `normalizeRoot` dedupe → length giảm → throw → recovery + backup. App không tự sinh ra id trùng (`newProfileId` random, `replaceAll` có normalize/dedupe), nên trùng id chỉ xảy ra khi dữ liệu hỏng hoặc bị sửa tay. Bản trùng có thể mang tiến độ khác, nên coi là lossy là đúng tinh thần của H2. Lối thoát: `findUsableBackups` dùng parse lenient, nên nút "Khôi phục bản sao (N bé)" hiện ra và chỉ cần 1 chạm. Thiếu test để khóa hành vi này. |
| H3 | **Đúng** | `ensureRawBackup` chạy trước mọi `replaceAll`. Copy UI phân nhánh theo `backupKey`. `actionError` hiển thị được lỗi. Test quota pass. |
| M1 | **Đúng, nhưng gây regression** (M-N1) | Timeout 300ms của resume OK. Phần "sfx bỏ qua khi chưa running" làm mất sfx của lần chạm đầu sau unlock. |
| M2 | **Đúng** | `visibilitychange: hidden` và `pagehide` → `stopAll`. Có tác dụng phụ lên token owner (N3). |
| M3 | **Đúng** | `sanitize-progress.ts:92-97` lấy id từ JSON thô. |
| M4 + L1 + L2 | **Đúng phần lớn** | List entry trước khi extract (cùng tool), regex SHA `{16,64}`, `throw` + `finally`. Còn sót: content JSON có trong manifest vẫn không verify sha; `collectAssetPaths` còn bị lặp (N6). |
| M5 | **Đúng** | `counted`/`countedIndexes` dùng ref. Grid có `key={item.id}` nên ref được reset khi đổi số. |
| M6 | **Đúng** (còn 1 hở Low, N4) | Dedupe so với backup mới nhất, giữ tối đa 5. Logic `slice(MAX-1)` đúng. |
| M7 | **Đúng** | `scale.get/set`. `useSyncExternalStore` với snapshot ổn định (`decided` được memo, `getDiagLines` trả ref ổn định). `useIsClient` là pattern chuẩn: React re-render bằng client snapshot sau khi hydrate. Lint 0 error. |
| L5 | **Đúng, không regression** | Style đặt trên `AnimatedPressable`. `AppButton` có `alignSelf:'center'` nên vùng chạm khớp với nút nhìn thấy. Badge `absolute` trong ô đếm vẫn neo theo ô. |
| L7 | **Đúng** | `/coming-soon` ở root. Push từ màn trong `(child)` → màn nested blur → release → stop (hoạt động đúng vì coming-soon không claim). |
| L8 | **Đúng, còn 1 hở Low** (N5) | — |
| L10 | **Đúng** | `Math.max(1, length)`, `pointerEvents` chuyển vào style, `orientation` default/any. |
| L3 (chưa sửa) | **Có thể đóng** | zustand 5.1 persist có `hydrationVersion` (`middleware.mjs:580-605`): lần hydrate cũ bị bỏ qua khi đã có lần `rehydrate()` mới. Race mà review lần 1 nêu không còn xảy ra. |

---

## Medium

### M-N1. Regression từ M1: sfx của lần chạm đầu sau cold start/background luôn bị bỏ
- File: `src/features/audio/web-audio-backend.ts:73-79`, liên quan `src/features/pwa/web-boot.web.ts:56` (unlock gắn vào `touchend`/`pointerup` capture) và `src/design-system/use-press-feedback.ts:115` (`playTapSfx` trong `onPressIn`).
- Cơ chế: `unlock()` gọi `c.resume()`, nhưng `state` chỉ chuyển sang `'running'` **bất đồng bộ**. `onPress` chạy ngay sau listener capture, trong cùng event, nên `playOneShot` thấy `state === 'suspended'` → throw → sfx bị bỏ.
  - Tap sfx (`onPressIn`, chạy trước cả unlock) cũng luôn mất ở lần chạm đầu.
  - Nặng hơn: sang P2, sfx "đúng/sai" của `playFeedback` chạy trong `onPress`. Câu trả lời đầu tiên sau khi app quay lại từ nền (Safari luôn suspend context) sẽ không có tiếng "ting".
- Hệ phụ: mỗi sfx bị bỏ gọi `markRefused` → `diag()` → ghi localStorage, và set `unlockNeeded` (create-audio-player-service.ts:77).
- Fix: sfx cũng chờ tối đa bằng timeout (vẫn giữ được bảo đảm "không phát dồn", vì sau 300ms mà chưa `running` thì bỏ):
```ts
async playOneShot(file) {
  const c = await runningContext();          // ≤300ms, throws if still not running
  const buffer = await decode(file);
  if (c.state === 'running') start(c, buffer);
},
```
  Có thể bỏ `markRefused` cho sfx (chỉ `diag` ở mức debug) để tránh spam log.

### M-N2. H2 còn hở: `persisted === undefined` nhưng storage có dữ liệu → bị coi là fresh install → lần ghi đầu đè mất
- File: `src/features/progress/progress-store.ts:59`.
- zustand gọi `merge(undefined, …)` khi blob parse được nhưng là falsy (`null`, `0`, `""`), hoặc envelope không có `state` (`{"version":1}`, `{"stat":{…}}`, bare root `{"profiles":[…]}`), hoặc array (`middleware.mjs:575-578`). Trong các trường hợp này `wasLastReadEmpty()` là false, nên không tạo default profile. Gate chuyển `ready` với 0 profile, bé chạm "Bắt đầu" → `addProfile` → ghi đè, không có backup.
- Trigger hẹp (cần hỏng dữ liệu hoặc ghi tay/bare root), nhưng cùng loại lỗi với H2 và fix chỉ 1 dòng:
```ts
if (persisted === undefined) {
  if (wasLastReadEmpty()) return normalizeRoot(undefined);
  throw new Error('stored progress has no readable state');
}
```
- Thêm vào `it.each` ở `progress-store-hydration.test.ts:42-45` các case `'null'`, `'{"version":1}'`, `'{"profiles":[{"profileId":"p1"}]}'`.

---

## Low

- **N3** `create-audio-player-service.ts:107-114` + `audio-unlock.web.ts:19,21`: owner token dùng chung `generation` với `stopAll()`. Sau khi app vào nền rồi quay lại (stopAll → gen+1), màn hiện tại mất quyền owner, nên blur sang màn **không claim** (map `letters/index`, `numbers/index`, `coming-soon`) sẽ không stop. Ví dụ: ở 05 chạm loa rồi bấm "Tô chữ" → câu đang đọc phát tiếp sang coming-soon. Fix: tách thành counter riêng.
  ```ts
  let owner = 0;
  claim() { stopAll(); return ++owner; },
  releaseIfOwner(t) { if (t === owner) stopAll(); },
  ```
  Test: claim → stopAll → playVoice → releaseIfOwner(token) phải ra `'cancelled'`.
- **N4** `guarded-progress-storage.ts:57-60`: prune backup cũ chạy **sau** khi ghi backup mới. Khi quota đầy (đúng kịch bản H3), lần ghi thất bại trước khi kịp giải phóng chỗ. Fix: nếu `existing.length >= MAX_RAW_BACKUPS` thì xóa bớt cho còn `MAX-1` bản trước khi `setItem` (không bao giờ xóa bản mới nhất).
- **N5** `src/app/index.tsx:82-85`: nếu `messageSkipWaiting()` không dẫn tới `controlling`/reload (waiting SW thành redundant, message bị mất), `waiting` sẽ giữ `true` mãi, và mỗi lần chạm "Bắt đầu" chỉ gửi lại message. Bé bị kẹt ở màn 01. Fix: trong `sw-update-manager.web.ts:53-56` set cờ `applying = true` sau lần apply đầu; khi `applying` thì `hasWaitingUpdate()` trả false, để lần chạm sau push bình thường. Hoặc fallback push sau khoảng 1.5s nếu chưa reload.
- **N6** `scripts/import-content-package.mjs:94-96`: content JSON có trong `manifest.files` vẫn chỉ parse, không kiểm sha. Fix: `if (expected.has(rel)) verifySha(rel)`, dùng chung nhánh với asset. DRY: `collectAssetPaths` còn lặp ở `generate-asset-registry.mjs:21` và `src/content/content-integrity.test.ts:18` (chấp nhận được vì test TS/ESM khác môi trường, nhưng có thể export từ `content-asset-allow-list.mjs`).
- **N7** `progress-recovery-actions.ts:42-49`: với kịch bản H2 "1 trong 2 profile hỏng", backup mới nhất chính là blob hỏng đó và parse lenient cho ra "Khôi phục bản sao (1 bé)". Phụ huynh không biết sẽ mất 1 bé. Fix: `findUsableBackups` trả thêm `dropped = rawProfiles.length - root.profiles.length`, và label thành `(1/2 bé đọc được)`.
- **N8** `progress-store.ts:97-101`: `replaceAll` không chờ persist ghi xong (zustand `setItem` bị fire-and-forget). Khi quota đầy, recovery vẫn báo thành công trong khi dữ liệu chưa lưu. Không mất dữ liệu, vì blob gốc còn nên lần mở sau sẽ lại vào recovery, nhưng trải nghiệm gây hiểu nhầm. Fix (P5): sau `replaceAll` gọi `readRawValue(PROGRESS_STORAGE_KEY)` để so sánh, hoặc dùng wrapper ghi có await rồi báo lỗi.
- **N9** Test: H1 chưa có test tích hợp hook + router (`renderRouter` từ `expo-router/testing-library`, push A→B, kiểm tra intro của B không bị `'cancelled'`). H2 chưa có test cho profile trùng id.
- **Giữ nguyên (đồng ý không sửa)**: L6 (`needsUnlock`), L9 (native dev only), `ContentImage` log mỗi render (chỉ ảnh hưởng `?debug=1`).

---

## Edge cases đã scout
1. Thứ tự effect khi push với focus dựa trên context: cleanup chạy trước setup trong cùng commit. Đúng ở cả hai thứ tự nhờ owner token.
2. Màn bị freeze (`freezeOnBlur`, native) làm cleanup đến muộn: `releaseIfOwner(old)` thành no-op → OK.
3. `useIsClient` / `StandaloneGuard`: server snapshot khác client, nhưng React tự re-render sau hydrate (check consistency trong passive effect) → OK.
4. `DiagOverlay` `useSyncExternalStore`: `getDiagLines` trả ref ổn định nên không loop. `diag()` trong `getDecision` (render) chỉ chạy khi `block`, mà khi bật `?debug=1` thì luôn `allow` → không có cảnh báo setState khi đang render.
5. Retry khi timeout: zustand 5.1 bỏ qua kết quả của lần hydrate cũ → L3 không còn.
6. Recovery do throw ở `merge`: `set` chưa được gọi, `hasHydrated` vẫn false, gate giữ `hydrating` cho tới khi backup xong → `recovery` → OK.
7. Version cũ (`{"version":0}`): `migrate` trả nguyên dạng, `merge` throw **trước** `setItem()` sau migrate → OK.

## Điểm tốt
- Fix H1 tổng quát: đúng với cả thứ tự blur→focus lẫn focus→blur, không phụ thuộc vào chi tiết nội bộ của navigator.
- `normalizeOrThrow` tái dùng đúng đường lỗi sẵn có. Lenient khi read-only/newer-version là hợp lý.
- `ensureRawBackup` đặt ở tầng action nên paste/restore/startOver đều đi qua. Test mô phỏng quota thực tế.
- Importer an toàn hơn rõ rệt (list trước khi extract, cùng tool, không dùng PowerShell, `finally` luôn cleanup).

## Đề xuất hành động
1. M-N1: sfx dùng `runningContext()` (timeout 300ms) thay vì bỏ ngay.
2. M-N2: throw khi `persisted === undefined && !wasLastReadEmpty()`, kèm 3 test case.
3. N3: tách counter owner khỏi `generation`, kèm test.
4. N5, N4: chống kẹt "Bắt đầu" và prune backup trước khi ghi.
5. N6–N9: dọn dần, hoặc gộp vào P2/P5.

## Metrics
- Type: strict, 0 lỗi tsc.
- Tests: 67/67 pass. Coverage chưa đo.
- Lint: 0 error / 8 warning (cố ý).

## Câu hỏi chưa giải quyết
1. Trên iPad, sau khi mở lại PWA từ nền, lần chạm đầu có nghe tiếng tap không? Nếu không thì xác nhận M-N1. (Ở review lần 1, câu hỏi về hành vi `resume()` trên iPadOS vẫn chưa có câu trả lời.)
2. Profile trùng id: giữ hành vi vào recovery hiện tại, hay coi các bản trùng giống hệt nhau (deep-equal) là không lossy?
3. H1 đã được nghe thử trên device chưa (04 → 05 nghe đủ "Đây là chữ → a → cái áo")?

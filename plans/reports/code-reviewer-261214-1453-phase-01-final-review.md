# Code Review vòng 3 (final) — Phase 01 "Bé vui học"

Ngày: 2026-12-14 · Reviewer: code-reviewer · Vòng 2: `plans/reports/code-reviewer-261214-1435-phase-01-re-review.md`

## Tóm tắt

| Mục | Kết quả |
|---|---|
| **Điểm** | **9.5 / 10** (v1: 7.5, v2: 8.7) |
| Critical / High / Medium / Low (mở) | **0 / 0 / 0 / 3** (mới, đều nhỏ) + 4 Low giữ chủ ý (N8, N9, L6, L9) |
| `tsc --noEmit` | 0 lỗi (đã chạy lại) |
| `jest` | 12 suites / 72 tests pass (đã chạy lại) |
| `expo lint` | 0 error / 8 warning (`require()` trong test, cố ý) |
| Kết luận | **APPROVED** |

---

## Verify các mục đã sửa

| ID | Kết luận | Ghi chú |
|---|---|---|
| M-N1 | **Đúng** | `web-audio-backend.ts:73-79`: `await runningContext()` (≤300ms) → decode → `start` nếu vẫn `running`. Tap sfx ở `onPressIn` chờ resume do unlock ở `touchend`/`pointerup` → nghe được ở lần chạm đầu (trễ tối đa ~300ms). Long-press > 300ms vẫn bị drop, chấp nhận được. Vẫn đảm bảo "không phát dồn". |
| M-N2 | **Đúng** | `progress-store.ts:59-64`: `undefined` chỉ là fresh khi `wasLastReadEmpty()`. Test cover `null`, `{"version":1}`, bare root, duplicate ids → recovery + backup + blob gốc không bị ghi. Nhánh read-only/newer-version vẫn lenient (không có write) → OK. Bare root có lối thoát: `parseProgressJson` chấp nhận bare root → nút "Khôi phục bản sao" hiện ra. |
| N3 | **Đúng** | `create-audio-player-service.ts:41,108-115`: `ownerSeq` tách khỏi `generation`. Test "ownership survives an unrelated stopAll" đúng kịch bản. Test cũ (focus→blur đảo thứ tự) vẫn pass. |
| N4 | **Đúng** | `guarded-progress-storage.ts:57-61`: dedupe trước, rồi `slice(MAX-1)` xóa trước `setItem`. Bản mới nhất không bao giờ bị xóa (index 0 nằm ngoài slice khi MAX ≥ 2). Nếu `setItem` vẫn fail, chỉ mất backup cũ, blob gốc vẫn còn → chấp nhận. |
| N5 | **Đúng** | `src/app/index.tsx:24,85-90`: cờ module-level, apply tối đa 1 lần/page load. Message bị mất → lần chạm sau push `/profiles`. Không regression với apply lúc mount (`useEffect`). |
| N6 | **Đúng** | `import-content-package.mjs:94-98`: content JSON có trong manifest → kiểm `SHA_PREFIX` + sha. Không có trong manifest (v1.3.0) → chỉ parse. |
| N7 | **Đúng** | `progress-recovery-actions.ts:42-68` + `progress-recovery-screen.tsx:64-68`: label "x/y bé đọc được". `countRawProfiles` nhất quán với `parseProgressJson` trên mọi blob đã parse được (envelope → `state.profiles`; bare → `profiles`). Profile trùng id → "1/2" → phụ huynh biết là lossy. |
| Typed routes | **OK** | `index-route-hrefs.ts` cast `as Href`, dùng ở `home.tsx`, `letters/[id].tsx`, `numbers/[id].tsx`. Runtime URL giống nhau ở cả hai cách generate. tsc pass. |

Không phát hiện regression.

---

## Low (mới, không chặn)

- **R1** `scripts/import-content-package.mjs:110`: `missing` chỉ kiểm asset. Content JSON có trong `manifest.files` nhưng không có trong zip sẽ không bị báo. Fix: bỏ `ASSET_ALLOW_LIST.test(p) &&` khỏi filter, hoặc thêm `|| CONTENT_JSON.test(p)`.
- **R2** `web-audio-backend.ts:76-78`: sfx không gắn `generation`. Một sfx đang chờ resume/decode vẫn có thể phát sau `stopAll()` (≤300ms + thời gian fetch nếu clip chưa cache). Tác động nhỏ (sfx ngắn, có preload). Fix tùy chọn (P2): `playSfx` chụp `generation` và truyền vào backend như một callback `isCurrent` để check trước `start`.
- **R3** DRY: `countRawProfiles` (`progress-recovery-actions.ts:48-56`) parse JSON lần hai và lặp lại logic tách envelope của `parseProgressJson`. Fix: cho `parseProgressJson` trả thêm `rawProfiles` trong kết quả `ok`.

## Giữ chủ ý (đồng ý)
- N8 (`replaceAll` không await ghi): làm ở P5.
- N9 (test tích hợp router): làm khi có harness `renderRouter`.
- L6, L9: giữ nguyên.

---

## Edge cases đã scout
1. Tap sfx `onPressIn` (pointerdown, chưa phải user activation trên Safari): `resume()` ở đây có thể pending, nhưng unlock ở `touchend` resume trong gesture → state `running` trước khi timeout 300ms hết → phát. OK.
2. Nhiều sfx khi context đang suspended: tất cả chờ ≤300ms rồi phát gần như cùng lúc khi vừa unlock. Cửa sổ ngắn nên không có "burst" đáng kể.
3. `getItem` throw (localStorage bị chặn): `lastReadEmpty` giữ giá trị cũ, nhưng đường error → recovery chạy trước `merge` → không tạo default. OK.
4. Retry hydrate: mỗi lần đọc set lại `lastReadEmpty` → không bị stale.
5. Version cũ có `state: null` → `migrate` trả `null` → `normalizeOrThrow(null)` throw "unexpected shape" → recovery. OK.
6. Quay lại màn 01 trong cùng page load: index không remount (stack giữ màn), cờ `updateApplyAttempted` không chặn apply lúc cold start. OK.

## Điểm tốt
- Các fix nhỏ, đúng chỗ, mỗi fix có test khóa hành vi (M-N2: 4 case, N3: 1 case).
- Comment giải thích *vì sao* (zustand truyền `undefined` cho 2 tình huống, Safari `resume()` pending) → dễ bảo trì.
- Label recovery minh bạch về mất mát dữ liệu.

## Đề xuất hành động
1. (Tùy chọn, 1 dòng) R1: kiểm content JSON bị thiếu trong zip.
2. Gộp R2, R3 vào P2 (feedback sfx) / P5 (backup/restore) cùng với N8.

## Metrics
- Type: strict, 0 lỗi tsc.
- Tests: 72/72 pass. Coverage chưa đo.
- Lint: 0 error / 8 warning (cố ý).

## Câu hỏi chưa giải quyết
1. Đã nghe thử trên iPad chưa: lần chạm đầu sau khi mở lại PWA từ nền có tiếng tap không (xác nhận M-N1 trên thiết bị thật)?
2. H1 trên device: 04 → 05 có nghe đủ "Đây là chữ → a → cái áo" không?
3. Khi các package nội dung sau này có liệt kê content JSON trong `manifest.files`, có muốn bắt buộc phải liệt kê không (strict, giống asset)?

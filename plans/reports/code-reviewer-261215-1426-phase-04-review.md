# Code review Phase 04: sticker, streak, hàng đợi ăn mừng, màn 09/12/13

**9/10 · Critical 0 · High 0 · Medium 1 · Low 6.**

Cách kiểm: đọc code + chạy `tsc --noEmit`, `eslint src` (0 error, 9 warning), `jest src/features src/content` (33 suite, 504 test pass, tại thời điểm tester còn đang thêm test). Không chạy app, không chạy iPad, không đọc được source `expo-router` (hook chặn `node_modules`).

Không tìm thấy đường nào làm mất tiến độ, mất sticker, hay vòng lặp redirect.

## Finding

| ID | Mức | File:line | Trạng thái |
|---|---|---|---|
| M1 | Medium | `src/app/(child)/lesson-complete.tsx:79-83` | Đã xác minh trong code |
| L1 | Low | `src/app/(child)/stickers/new.tsx:55-59` + `lesson-complete.tsx:77-84` | Vị trí nút đã xác minh, hành vi runtime là nghi ngờ |
| L2 | Low | `src/app/(child)/home.tsx:92` | Đã xác minh trong code |
| L3 | Low | `src/features/rewards/celebration-queue.ts:24-34` | Đã xác minh trong code |
| L4 | Low | `src/content/content-ref-resolver.ts:60` | Đã xác minh (grep) |
| L5 | Low | `home.tsx:30`, `home.tsx:92`, `lesson-complete.tsx:80` | Đã xác minh |
| L6 | Low | `docs/system-architecture.md:148-157, 305-307`, phase-04 todo | Đã xác minh |

### M1. "Để sau" quay về 09 nhưng 09 không cho đi tiếp
- Kịch bản: học xong bài → 09 → "Mở quà" → 13 → "Để sau" → về 09. Sticker chưa ack nên `giftWaiting` vẫn true, nút chính vẫn là "Mở quà". Không có "Tiếp tục" (bài) hay "Chơi lại" (game).
- Lối ra duy nhất ngoài mở quà: icon nhà. Không kẹt hẳn, nhưng bé 3–6 tuổi dễ lặp 09 ↔ 13, và "Để sau" gần như vô nghĩa.
- Comment đầu file (dòng 3-4, "back from there ... it goes onwards") sai trong trường hợp này.
- Sửa: chỉ mời mở quà một lần mỗi lần vào 09. Sticker vẫn pending, vẫn mở được từ thẻ Sticker ở 03.

```tsx
const [giftOffered, setGiftOffered] = useState(false);
const showGift = giftWaiting && !giftOffered;
// onPress "Mở quà": setGiftOffered(true); router.push('/stickers/new');
```

### L1. Double tap "Để sau" có thể bấm trúng nút của 09
- "Để sau" rộng 160, căn giữa, sát đáy. Ở 09, `AppButton` nằm từ khoảng -80 đến +160 so với tâm, cùng sát đáy, nên phủ trọn vùng đó.
- Kịch bản: tap 1 → back về 09; tap 2 → "Mở quà" → 13 mở lại. Nếu sửa M1 thì tap 2 trúng "Tiếp tục" → nhảy sang bài kế.
- Khóa 900 ms ở 13 không che được, vì tap 2 rơi vào màn khác. Cần thử trên iPad trước; nếu có thật thì cho 09 bỏ qua chạm khoảng 500 ms sau khi focus.

### L2. Còn quà chờ thì không vào được album từ 03
- Thẻ Sticker luôn mở 13 khi `giftWaiting`; "Để sau" quay lại 03. Bé phải ack hết mới xem được 12.
- Nặng nhất với hồ sơ có từ bản P2/P3: chưa có sticker nào, kết quả kế tiếp mở bù tất cả cùng lúc. Ví dụ đã học 29 chữ ≥ 2 sao → ít nhất 31 lần bấm "Tiếp", mỗi lần khóa 900 ms. Không mất dữ liệu.
- Đúng plan ("nhiều sticker → lần lượt"), bản P2/P3 mới deploy preview nên ít người gặp. Có thể chấp nhận; nếu muốn đổi: "Để sau" ở 13 mở từ 03 đi thẳng sang 12.

### L3. Lượt tự mở 13 dùng chung cho mọi bé
- `autoOpened` là biến module. Bé A dùng lượt rồi đổi sang bé B có quà chờ → 03 không tự mở 13 cho B, chỉ còn chấm mới. Khớp chữ "mỗi phiên app" trong plan, ghi lại để xác nhận chủ ý.

### L4. Nhánh `feedback.voices.` thành code chết
- `playLessonDone` nay truyền id trần (`lesson.hoan-thanh`). Chỉ còn `content-ref-resolver.test.ts:53-56` dùng tiền tố này; `content/*.json` không có. Bỏ nhánh + dòng comment, đổi test sang id trần (YAGNI).

### L5. `'/stickers/new'` viết lặp 3 chỗ
- Các route khác đã có hằng trong `index-route-hrefs.ts`. Thêm `NEW_STICKER_HREF` (DRY).

### L6. Docs và plan chưa cập nhật
- `system-architecture.md`: bảng ref thiếu `sticker.*`, `milestone.*`, `lesson.*`; bảng route thiếu `/stickers`, `/stickers/new`, còn ghi sticker ở `/coming-soon`. Phase-04 vẫn "pending", todo chưa tick. Để bước finalize.

## Đã kiểm, không có lỗi

**Rule và lưu dữ liệu**
- 7 loại unlock khớp `rewards.json`; `ids` rỗng không mở nhầm "học hết"; type lạ → `diag`, không throw.
- `applyRewards` chạy trong `applySessionOnce`: cùng `sessionId` trả lại đúng object cũ. Sao, bài, streak, sticker, pending ghi trong một lần `set`, không có trạng thái nửa chừng.
- Cả bài tô và game lưu trước khi chuyển màn. Thoát trong lúc chờ sang 09 → sticker vẫn pending.
- `updateActiveProfile` trả cùng root khi không đổi → `apply` bỏ qua ghi. `recordItemAttempt`/`recordConfusion` luôn tạo object mới nên không bị ảnh hưởng.
- `sanitizeProfile`: pending là tập con của sticker sở hữu, không trùng. Sticker bị normalize loại vẫn được rule cấp lại.
- **Không cần bump version:** `progress-types.ts` không đổi; `stickers`, `pendingCelebrations`, `streakDays`, `lastActiveDate` đã có trong v1, normalize và fixture.

**Điều hướng**
- Ack cuối → queue rỗng → `Redirect` thay 13 bằng 12 → back về 09 (im lặng nhờ `useRef`) hoặc 03. 12 không redirect ngược nên không có vòng lặp.
- Reload `/stickers/new`: hết quà → 12 → back về `/home`; còn quà → "Để sau" → `/home`, không tự mở lại vì lượt đã dùng.
- Double tap "Tiếp"/"Xem bộ sưu tập": ack theo id, cộng khóa 900 ms sau remount → không nuốt sticker.

**Audio**
- `StickerReveal` đổi `key`: cleanup cũ (release) chạy trước effect mới (claim), tiếng sticker mới không bị cắt.
- 03 push 13 ngay trong `onFocus`: 13 claim sau, 03 blur không còn là owner nên không dừng tiếng của 13.
- `celebrate()` dùng `screenBound` sfx và `runLater`, rời màn là hủy.

**Khác:** mọi file code < 200 dòng; phụ thuộc `progress` ↔ `rewards` không tạo vòng import module.

Ghi chú: đồng hồ máy lùi (chỉnh giờ, đổi múi giờ về phía tây) đưa streak về 1. Đã có test chốt hành vi này, sticker đã nhận không mất, nên không tính là finding.

## Đề xuất thứ tự
1. Sửa M1 (kèm comment đầu file).
2. L4, L5 sửa luôn, rất nhỏ.
3. QA iPad: L1, và câu hỏi 1 bên dưới.
4. L6 ở bước finalize.

## Câu hỏi chưa giải quyết
1. Reload thẳng `/home` khi còn quà: `router.push` chạy trong effect đầu tiên của 03, navigator đã sẵn sàng chưa? Chưa xác minh được, cần thử một lần trên bản build.
2. L2, L3: giữ như hiện tại có đúng ý không?

---

# Vòng 2

**9,5/10 · Critical 0 · High 0 · Medium 0 · Low 2** (1 còn lại từ vòng 1, 1 mới). Không có finding chặn commit.

Cách kiểm: đọc code, `tsc --noEmit` pass, `eslint src` 0 error / 9 warning, `jest src/features src/content` 508/508 pass. Không chạy app, không chạy iPad.

## Trạng thái finding vòng 1

| ID | Trạng thái |
|---|---|
| M1 | Đã sửa đúng. `returned` chỉ set khi 09 focus lại; lúc 13 đang mở, 09 bên dưới vẫn giữ "Mở quà" |
| L1 | Còn mở, hậu quả đổi (xem dưới) |
| L2 | Đã xử lý bằng "Nhận tất cả" |
| L3 | Đã sửa: lượt tự mở theo `profileId` |
| L4 | Đã sửa: không còn `feedback.voices.` trong `src` |
| L5 | Đã sửa: `NEW_STICKER_HREF` dùng ở cả 3 chỗ |
| L6 | Đã cập nhật cho bản vòng 1; phần mới thì chưa (L7) |

## Finding còn mở

### L1 (Low, vị trí nút đã xác minh, runtime là nghi ngờ). `src/app/(child)/stickers/new.tsx:66-70` + `lesson-complete.tsx:86-90`
- Double tap "Để sau" khi 13 mở từ 09: tap 1 → về 09; tap 2 rơi vào nút chính của 09, nay là "Tiếp tục"/"Chơi lại" → nhảy thẳng sang bài kế hoặc ván mới.
- Không mất sticker (vẫn pending), chỉ bỏ qua màn 09. Cùng loại lỗi mà comment ở `lesson-complete.tsx:70-71` đã tránh cho "Mở quà", nhưng ở chiều ngược lại.
- Thử trên iPad. Nếu có thật: 09 bỏ qua chạm khoảng 500 ms sau khi focus lại.

### L7 (Low, mới, đã xác minh). Docs chưa theo 3 quyết định mới
- `docs/system-architecture.md:499`: ghi "Hai nút", thiếu "Nhận tất cả" (từ 4 sticker).
- `docs/system-architecture.md:501`: ghi tự mở 13 "một lần mỗi phiên app", nay là một lần mỗi hồ sơ mỗi phiên.
- `docs/system-architecture.md:511`, `docs/project-changelog.md:20,24`: thiếu `ackAllCelebrations`.

## Đã kiểm phần mới, không có lỗi
- **"Nhận tất cả":** chỉ xóa `pendingCelebrations`, `stickers` giữ nguyên tham chiếu nên vẫn "new" trong album. Queue rỗng → `Redirect` sang 12 như đường ack cuối. Nút cũng khóa 900 ms; hàng đợi rỗng thì không ghi.
- **Lượt theo hồ sơ:** 03 và "Để sau" dùng cùng `profileId`. Bé A hết lượt không ảnh hưởng bé B; "Để sau" không làm 03 tự mở lại.
- **Màn hẹp:** tính từ bảng `hmtx` của font Baloo, tiêu đề "Bộ sưu tập" cỡ 28 rộng 138 px. Chỗ trống khi badge "35/35": 149 px ở màn 375, 164 px ở 390. Từ 480 px dùng cỡ 36: cần 177, có 254.
- **Lưới:** 3 ô/hàng ở 375 px (326/327 px), 5 ô/hàng ở cột 600 (554 px).
- Dưới khoảng 365 px (ví dụ Slide Over 320 px) tiêu đề bị cắt "…" khi badge có 2 chữ số. Ngoài mục tiêu iPad, không tính là finding.

## Câu hỏi chưa giải quyết
1. Vẫn còn từ vòng 1: reload thẳng `/home` khi còn quà, `router.push` trong effect đầu tiên có chạy được không? Cần thử trên bản build.

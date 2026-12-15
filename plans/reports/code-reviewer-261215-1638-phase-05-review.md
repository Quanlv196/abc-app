# Code review: Phase 05 (cổng phụ huynh, báo cáo, sao lưu, giới hạn thời gian)

**Điểm: 7.5/10** · Critical 0 · High 2 · Medium 4 · Low 8

## Phạm vi
- Toàn bộ diff chưa commit + file mới trong `src/` (~30 file, không tính test đang viết dở).
- `tsc --noEmit` sạch. `expo lint`: 0 error, 13 warning (`require()`; các dòng xem được đều ở file test).
- Jest: 1 test đỏ do lỗi thật (M2). Lần chạy đầu `feedback-player.test.ts` cũng đỏ, chạy lại thì xanh (tester đang sửa).
- Review bằng đọc code, chưa chạy trên iPad/Safari. Điểm nào dựa vào hành vi trình duyệt có ghi rõ.

## High

### H1. "Tải lại dữ liệu offline" xóa bản offline duy nhất trước khi có bản mới
`src/features/pwa/offline-readiness.web.ts:39-54`
- **Kịch bản:** `/sw.js` (file nhỏ) tải được → `unregister()` + xóa hết caches → Wi-Fi rớt hoặc yếu lúc `location.assign('/')`. App không mở được cho tới khi có mạng. Kể cả khi trang mở được, app chưa offline được cho tới khi SW mới tải xong toàn bộ precache (riêng `canvaskit.wasm` ~8 MB). Tắt app hoặc mang iPad đi trong lúc đó là mất app offline. Tiến độ trong localStorage không mất.
- Câu xác nhận chỉ nói "Cần có mạng", không dặn giữ app mở.
- **Sửa:**
  1. Bỏ vòng `caches.delete`. Sau `unregister`, SW cài lại sẽ dùng lại entry còn trong precache, chỉ tải phần thiếu.
  2. Probe bằng file lớn, vòng qua precache: `fetch('/canvaskit.wasm?probe=' + Date.now(), { cache: 'no-store' })`, có timeout, đọc hết body.
  3. Thêm câu "Giữ app mở tới khi hiện Sẵn sàng offline ✓" và kiểm lại trạng thái định kỳ (`device-status-card.tsx:34` chỉ kiểm 1 lần lúc mount).

### H2. Reload làm mất tiến độ chưa ghi được xuống máy
`src/app/parent/gate.tsx:41-43`, `src/features/parent-report/device-status-card.tsx:44-47`
- **Kịch bản:** bộ nhớ đầy → `writeFailed`, banner "Chưa lưu được tiến độ mới", tiến độ mới chỉ còn trong RAM. Phụ huynh bấm vào khu phụ huynh để sao lưu. Có SW đang `waiting` → `applyUpdateIfSafe()` ở cổng → `location.reload()` → mất tiến độ ngay trước khi kịp sao lưu. Nút "Tải lại dữ liệu offline" cũng vậy, mà không cần SW chờ, trong khi màn hình ghi "tiến độ của bé giữ nguyên".
- Comment đầu `gate.tsx` ("a reload here only asks again") sai trong trường hợp này.
- **Sửa:** khi `writeFailed`, thử ghi lại (`setState({})` + `waitForLastWrite()` như `importProgressJson`); vẫn lỗi thì không reload. Ở cổng: bỏ qua update. Ở nút: báo "Hãy sao lưu trước". `newerVersion` vẫn phải cho update.

## Medium

### M1. Phiên phụ huynh đã hết hạn vẫn được gia hạn bằng một lần chạm
`src/app/parent/report.tsx:34` (kiểm mỗi 5 s ở `:22,29,31`)
- **Kịch bản:** phụ huynh để màn báo cáo mở rồi khóa iPad. Sau hơn 5 phút bé mở máy: màn vẫn hiện báo cáo tới tick kế tiếp (≤ 5 s). Bé chạm vào → `grantParentSession()` chạy không điều kiện → thêm 5 phút, không cần giải toán, xóa được hồ sơ.
- **Sửa:** chỉ gia hạn khi còn hạn: `if (Date.now() < useParentSession.getState().until) grantParentSession();`. Thêm `refresh()` khi AppState `active`.

### M2. Khôi phục âm thầm bỏ hồ sơ không đọc được
`src/features/progress/progress-recovery-actions.ts:44-46`, `progress-backup.ts:26-40`
- **Kịch bản:** bản dán có 2 bé, 1 hồ sơ hỏng (thiếu `profileId`). `normalizeRoot` bỏ hồ sơ đó, import vẫn báo "Đã khôi phục tiến độ" và thay toàn bộ. Hộp xác nhận chỉ liệt kê bé đọc được, không báo thiếu. Đường hydrate coi đúng trường hợp này là lỗi (`normalizeOrThrow`). Raw backup vẫn còn, nhưng ngoài màn recovery không có UI để lấy lại.
- Test đỏ: `progress-backup.test.ts` "refuses a backup with an unreadable profile…".
- **Sửa:** từ chối trong `importProgressJson` khi số profile đọc được < số profile thô (dùng lại `countRawProfiles`). Không đặt trong `parseProgressJson`: màn recovery cần khôi phục một phần ("x/y bé đọc được"). Form dán ở recovery nên hiện "x/y".

### M3. `navigator.storage.persist()` chỉ được gọi khi mở màn báo cáo
`src/features/parent-report/device-status-card.tsx:36` (nơi gọi duy nhất)
- **Kịch bản:** phụ huynh không bao giờ vào khu phụ huynh → app chưa từng xin giữ dữ liệu → khi máy đầy, localStorage thuộc diện có thể bị dọn.
- **Sửa:** gọi `requestPersistentStorage()` trong `bootWeb()`; card chỉ hiển thị kết quả.

### M4. Phiên không bị thu hồi khi quay về "Chọn bé"
`src/app/profiles.tsx:27` (chỉ `(child)/_layout.tsx:25` và `rest.tsx:27` thu hồi)
- **Kịch bản:** `/profiles` → cổng → báo cáo (`manage`) → quay lại → đưa iPad cho bé. Trong 5 phút, vuốt mép phải (history forward) mở lại `/parent/report?view=manage` mà không qua cổng. Phần thiếu `revoke` đã kiểm trong code; phần vuốt forward **cần xác nhận trên iPad**.
- **Sửa:** gọi `revokeParentSession()` trong `useScreenAudio` onFocus của `/profiles` (và `/`).

## Low

1. `src/app/parent/gate.tsx:36,68`: `passed` là state cục bộ, không hết hạn. Để mở bảng "Thêm 10/20 phút" thì bé bấm được bất cứ lúc nào. Sửa: hiện bảng theo `useParentSession.until`.
2. `src/features/parent-report/backup-panel.tsx:45-51`: 0 hồ sơ vẫn sao chép được và hiện "Lần cuối: hôm nay" màu xanh, nhưng bản đó không khôi phục được (`not-progress`), lại ghi đè clipboard. Sửa: ẩn nút khi `profiles.length === 0`.
3. `src/features/session-timer/daily-usage-tracker.ts:38` và `settings-section.tsx:39`: hết giờ ở màn học chữ/số (05/07) thì bị ngắt ngay giữa giọng đọc, trong khi cài đặt hứa "Đang học dở thì bé được làm nốt". Sửa: thêm `letters/.+|numbers/.+` (vẫn bị chặn ở 3 phút), hoặc đổi câu thành "đang tô hoặc chơi dở".
4. Comment/docs cũ: `src/app/_layout.tsx:4` ("only with `?debug=1`"), `screen-header.tsx:2` ("backup"). `docs/deployment-guide.md:137` vẫn dạy phụ huynh chạm mascot 5 lần để sao lưu (đã bỏ), **phải sửa trước release**. Còn `system-architecture.md:269,312-317,407-411`, `codebase-summary.md:17,33,90,124`.
5. `src/features/progress/progress-actions.ts:84-86`: `updateSettings` luôn trả object mới, trái cam kết đầu file ("SAME root when nothing changes"); chạm lại lựa chọn đang chọn vẫn ghi đĩa. Sửa: so sánh trước khi trả.
6. A11y: thông báo sai/cooldown ở cổng (`gate.tsx:79`), kết quả sao lưu và khôi phục không có live region nên VoiceOver không đọc. Sửa: `accessibilityLiveRegion="polite"` / `role="status"`.
7. `src/features/progress/progress-recovery-paste-form.tsx:92`: ô dán 14 px, còn `profile-manager.tsx:106` ghi dưới 16 px thì Safari zoom. Viewport có `maximum-scale=1` nên có thể không zoom; hai chỗ đang mâu thuẫn. Sửa: dùng `parentBody` cho cả hai.
8. `src/features/parent-gate/gate-cooldown.ts:16`: `fails` chỉ về 0 khi giải đúng. Bé bấm bậy 5 lần tuần trước thì phụ huynh sai 1 lần hôm nay bị chờ 2 phút. Sửa: đưa về 0 khi cooldown đã qua lâu, hoặc chấp nhận.

## Đã kiểm, không thấy lỗi
- **`replaceAllSaved`**: ghi lỗi thì trả lại data và cờ read-only, `phase` giữ nguyên. `startOver`/`restoreFromJson` không báo ok giả nữa. Import bị từ chối khi read-only; khi `writeFailed` thì ghi trước rồi mới copy raw.
- **`deleteProfile`**: bé active bị xóa → bé đầu còn lại; xóa hết → `null`, reload không tự tạo "Bé" (chỉ tạo khi storage trống thật), `/profiles` có nút "Bắt đầu".
- **`/rest` ↔ `/home`**: hai bên dùng cùng công thức và cùng `dateKey`, không lặp vô hạn. `Redirect` chỉ chạy khi màn được focus, nên cổng đang mở phía trên không bị thay. Deep link `/rest`, `/parent/report` và reload ở cổng `extend` đều về đúng chỗ.
- **Timer**: `pause` đặt `last = null` nên không đếm đôi; khoảng lặng chặn 10 s; mất < 1 s mỗi lần pause; qua nửa đêm lệch tối đa ~15 s. Grace tính bằng giây dùng nên reload không đặt lại.
- **Clipboard**: gọi ngay trong handler, không có `await` trước, giữ được user gesture.

## Các điểm lệch có chủ đích
| Điểm | Đánh giá |
|---|---|
| Soft limit theo giây dùng | Đồng ý, tốt hơn plan (không cần timer, chịu được reload) |
| Độ khó tô ở card "Các bé" | Đồng ý, vì là cài đặt theo bé |
| `manage` ẩn báo cáo của bé | Đồng ý |
| Bỏ "Nhạc nền", "Giọng đọc" | Đồng ý (YAGNI) |
| Bỏ `/backup`, `/coming-soon` | Đồng ý, nhưng phải sửa docs (Low 4) |
| Ghi lỗi thì ở lại recovery | Đồng ý, an toàn hơn |
| Module backup ở `features/progress` | Đồng ý |

## Thứ tự nên làm
1. H2, H1 · 2. M1, M2 (làm xanh test), M4, M3 · 3. `deployment-guide.md`, rồi các Low còn lại.

Todo trong file phase-05 chưa được tick; tôi không sửa plan.

## Câu hỏi chưa giải quyết
1. Vuốt forward trên PWA iPad có mở lại báo cáo không (M4)?
2. Khôi phục thay luôn `device.dailySeconds`/`extraSeconds` và cài đặt: dán bản cũ sẽ đặt lại giờ đã dùng hôm nay. Có chủ ý không?
3. Có cần UI lấy lại raw backup sau khi khôi phục nhầm không? Hiện chỉ màn recovery đọc được.
4. Màn học chữ/số (05/07) có tính là "đang học dở" không (Low 3)?

---

# Vòng 2: kiểm lại bản sửa

**Điểm: 9/10** · Critical 0 · High 0 · Medium 0 · Low 5. Không còn gì chặn commit.

Tôi tự chạy lại: `tsc` 0 lỗi, lint 0 error (13 warning), jest 607/607. Chrome smoke 62/62 là số liệu của orchestrator, tôi không chạy lại. Chưa có kiểm chứng trên iPad.

## Trạng thái phát hiện vòng 1
| Mã | Kết quả | Ghi chú |
|---|---|---|
| H1 | Đóng | Giữ caches nên cài lại chỉ tải phần thiếu. `checkOfflineReady` đòi SW `active`, nên không báo ✓ sớm khi SW mới chưa cài xong |
| H2 | Đóng | Cổng, nút tải lại và nút "Bắt đầu" đều không reload khi còn `writeFailed`. Read-only vẫn được update |
| M1 | Đóng | Phiên đã hết không gia hạn được; `useNow` đọc lại giờ khi app quay lại |
| M2 | Đóng ở khu phụ huynh | Form dán ở recovery còn im lặng, xem Low 2 |
| M3 | Đóng | Gọi trong `bootWeb` |
| M4 | Đóng | `/` không revoke nhưng không sao: từ `/` muốn tới báo cáo bằng forward phải qua `/profiles`, màn này revoke |
| Low 1, 2, 3, 5, 7 | Đóng | |
| Low 4 | Đóng phần comment trong code | Docs do agent khác làm, không xét |
| Low 6 | Đóng phần code | Không đọc đếm ngược mỗi giây là hợp lý. Xem Low 5 |
| Low 8 | Chấp nhận | |

## Đánh giá lựa chọn probe `/sw.js` (H1)
Đồng ý, không cần probe bằng `canvaskit.wasm`. Lý do tôi đề xuất file lớn là vì bản cũ xóa hết caches; nay caches còn, tải thêm 8 MB mỗi lần bấm không đáng.

Rủi ro còn lại, chấp nhận được: mạng rớt đúng lúc giữa `unregister` và khi trang + SW mới sẵn sàng thì app không mở được tới khi có mạng (cache còn nhưng không có SW phục vụ). Có mạng lại là tự hồi phục, tiến độ không mất. Giới hạn đi kèm: nút này chỉ bù file thiếu, không thay file hỏng còn trong cache.

## Low còn lại
1. `src/app/index.tsx:79-81`: `applyUpdateIfSafe()` lúc mount không kiểm `writeFailed` (chỉ nút "Bắt đầu" có).
   - **Kịch bản (hiếm):** trang được tải lại ở màn khác, sau đó back về `/` làm màn 01 mount lần đầu, đúng lúc có SW chờ và ghi đang lỗi → reload, mất tiến độ trong RAM.
   - **Sửa:** dùng cùng cách với cổng: `savePendingProgress().then((saved) => saved && applyUpdateIfSafe())`.
2. `src/features/progress/progress-recovery-paste-form.tsx:55-60`: ở recovery (không `confirm`), dán bản có 1/2 bé đọc được thì khôi phục luôn và vào app, không báo thiếu bé. Nút "Khôi phục bản sao" thì có ghi "x/y".
   - **Sửa:** khi `countRawProfiles(text)` lớn hơn số bé đọc được, hiện bước xác nhận "Chỉ đọc được x/y bé".
   - Ở khu phụ huynh, lỗi `damaged-profile` chỉ hiện sau khi bấm "Thay bằng bản này"; nên kiểm ngay ở bước đầu.
3. `src/app/parent/gate.tsx:52-58`: giải đúng ở `next=extend` không tạo câu hỏi mới. Bảng hết hạn sau 5 phút thì hiện lại đúng phép tính vừa giải; bé đã nhìn bố mẹ bấm có thể bấm lại.
   - **Sửa:** gọi `setChallenge(createMathChallenge())` cả khi đúng.
4. Comment lệch: `parent-session-store.ts:3` thiếu "Chọn bé" trong các nơi kết thúc phiên; `sw-update-manager.web.ts:6-7` ghi "home screen mount" nhưng code chỉ gọi ở màn 01 và cổng.
5. Live region (`backup-panel.tsx:64`, `device-status-card.tsx:89`, `progress-recovery-paste-form.tsx:76-77`) được mount cùng lúc với nội dung. VoiceOver có thể bỏ qua vùng mới chèn; **chưa kiểm được ở đây**.
   - **Sửa nếu iPad không đọc:** giữ sẵn một `AppText` live region rỗng, chỉ đổi chữ bên trong.

Ngoài phạm vi phase 05: `src/app/(child)/trace/[id].tsx:31` ("Thử lại" khi CanvasKit lỗi) cũng `location.reload()` mà không kiểm `writeFailed`. Có từ P2, nên dùng chung `savePendingProgress()`.

## Câu hỏi còn mở
1. Khôi phục bản cũ đặt lại giờ đã dùng hôm nay và cài đặt: có chủ ý không?
2. Có cần UI lấy lại raw backup sau khi khôi phục nhầm bản đọc được không?
3. QA iPad: vuốt forward sau khi rời báo cáo (Chrome đã đạt), VoiceOver đọc live region, nút tải lại offline khi ngắt mạng giữa chừng.

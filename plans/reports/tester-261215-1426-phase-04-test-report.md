# Phase 04 test report (sticker, streak, hàng đợi, 09/12/13/03)

Ngày: 2026-12-15 · Branch main · Thay đổi chưa commit · Plan: `plans/261214-0921-kids-alphabet-numbers-mvp/phase-04-rewards-stars-and-stickers.md`

## Tóm tắt
- tsc, lint (0 error), jest (507/507), smoke prod (29 check + 9 check bổ sung) đều pass.
- Không tìm thấy bug logic/data. Có 1 lỗi UI mức thấp (header 12 bị cắt ở 390px).
- Không blocking. Có 2 điểm chưa chắc: build :3000 có khớp working tree không; kịch bản đường bài tô chưa kiểm được tự động.

## 1. Kết quả tĩnh và unit
| Hạng mục | Kết quả |
|---|---|
| `npx tsc --noEmit` | PASS, exit 0 |
| `npm run lint` | 0 error, 9 warning (đều có trước đợt này): 6 `no-require-imports` trong `progress-store-hydration.test.ts`, 1 trong `progress-fixture.test.ts`, 1 trong `celebration-queue.test.ts`, 1 unused eslint-disable trong `asset-registry.generated.ts` |
| `npx jest` (full) | 33 suite, 507 test pass, 0 fail, 7.3 s. Trước khi thêm test: 504 |
| Slow test | Không đo riêng từng test. Toàn bộ 7.3 s, không có file nào nổi bật |

Coverage (`src/features/rewards` + `src/features/progress`, không tính `*.test.ts`):

| Phạm vi | Stmt | Branch | Func | Line |
|---|---|---|---|---|
| Tổng | 88.85 | 86.63 | 87.85 | 90.65 |
| `features/rewards/*` | 100 | 100 | 100 | 100 |
| `features/progress/*` | 86.94 | 83.90 | 85.34 | 89.15 |

Điểm yếu coverage:
- `progress-recovery-actions.ts`: stmt 55%, dòng 49-67 và 87-96 chưa phủ (startOver/recovery). Thuộc P1, không phải P4.
- `guarded-progress-storage.ts`: branch 61.5%, dòng 45 và 100.
- `progress-store.ts`: func 66.7%. Dòng 104 (catch raw backup), 121-124 (wrapper record*/apply* qua store, logic đã có test ở tầng pure), 171 (hook `useActiveProfile`).

## 2. Test đã thêm
File sửa: `src/features/progress/progress-store-hydration.test.ts` (+3 test, describe `celebration ack and "new" marks (persisted store)`). Dùng fixture thật `progress-v1.json` + sticker thật từ `rewards.json`. Không mock logic.
- `ackCelebration`: chỉ đụng hồ sơ active. Ack lặp hoặc id đang chờ ở hồ sơ khác → no-op, giữ nguyên reference `profiles`. `stickers` còn nguyên, `seen` còn false (chấm "mới" vẫn giữ cho album).
- `markStickersSeen`: chỉ xóa `seen` của hồ sơ active, không đụng `pendingCelebrations`. Gọi lại → no-op.
- Ack + seen sau persist rồi hydrate lại: pending rỗng, seen giữ, hồ sơ khác vẫn giữ queue.
- Kết quả: file 15/15 pass. tsc sạch. Lint không tăng warning mới (lỗi `Array<T>` do tôi gây ra đã sửa thành `T[]`).

## 3. Đối chiếu Requirements và Success Criteria
| Yêu cầu | Bằng chứng | Trạng thái |
|---|---|---|
| 7 type unlock, type lạ bỏ qua + diag | `sticker-unlock-rules.test.ts` (7 type, "unknown rule type never opens") | PASS |
| Streak: hôm nay giữ, hôm qua +1, khác → 1 | `streak-rules.test.ts`, `apply-rewards.test.ts` ("a missed day starts over"), `local-date-key.test.ts` (qua tháng/năm) | PASS |
| Bài đầu 3★ → huy chương + sticker chữ, theo `order` | `apply-rewards.test.ts` ("in content order") | PASS |
| 1★ không đủ, 2★ đủ; học lại không hạ bestStars, không nhận sticker 2 lần | `apply-rewards.test.ts` | PASS |
| Game cộng sao + streak, không tính là lesson | `apply-rewards.test.ts` | PASS |
| Ack 2 lần = 1, ack id lạ = no-op | `celebration-queue.test.ts` + 3 test mới ở store | PASS |
| Auto-open 13 tối đa 1 lần/phiên | `takeAutoOpenTurn` test; smoke B1, P2 | PASS |
| Sanitize: id bị xóa khỏi content không crash, pending sạch | `normalize-and-sanitize.test.ts` (2 test) | PASS |
| Thoát giữa 13 → vẫn pending | smoke A3 (reload giữ, chỉ còn 1 pending) | PASS |
| Nhiều sticker → lần lượt, không mất/không lặp | smoke A2 (bấm nhanh 4 lần chỉ xác nhận 1); C2→C3 (rocket → crown) | PASS |
| Album 35 ô, chấm mới mất sau khi xem | smoke A4-A6 (2/35; chấm giữ khi ở album; về home thì seen) | PASS |
| Dev actions không vào prod bundle | smoke D (6 script, không có "DEV: ") | PASS |
| Dữ liệu khớp `collection.json` (trừ bonus) | Không kiểm | CHƯA KIỂM |
| QA 6 cột mốc qua dev action | `dev-milestones.mjs` có sẵn, không chạy lại trong đợt này | CHƯA KIỂM |

## 4. Smoke Chrome headless (puppeteer, bản prod ở http://localhost:3000, `?debug=1`)
`smoke.mjs`: ALL PASS, 29/29.
- iPad, iPad landscape, phone (mỗi viewport 7 check): 13 tự mở; 4 lần bấm nhanh chỉ xác nhận 1 sticker; reload giữ sticker đang chờ; album 2/35; chấm mới còn khi ở album; về home thì seen; không page error.
- B1/B2: "Để sau" → về home, không mở lại; thẻ Sticker mở 13.
- C1-C5: game → 09 (streak 5, 100+ sao, 2 sticker chờ) → "Mở quà" → 13 rocket → "Tiếp" → crown → album → quay lại 09, nút "Chơi lại". Không lỗi.
- D: không có dev action trong bundle.

`extra.mjs` (scratchpad, viết mới, không sửa repo): ALL PASS, 9/9.
- P1-P3 đổi hồ sơ: Na active → home không mở 13, không có thẻ "Sticker, có mới" (queue của Bin không rò sang Na). Full load `/profiles` → chọn Bin → home mở 13 đúng `sticker-ao`, pending còn nguyên trước khi bấm.
- O1-O6 offline: SW active, precache 501 entry (`workbox-precache-v2-http://localhost:3000/`). Sau reload, page controlled. Offline: `/home` render, `/stickers` hiện `1/35`, 0 request fail, 0 page error.

Ảnh (`C:\Users\Admin\AppData\Local\Temp\claude\s\509025902846\scratchpad\shots\`):
- `13-phone.png`: đúng layout, tên "Chiếc áo màu xanh", mô tả điều kiện, nút "Tiếp" và "Để sau".
- `09-gift.png`: badge "Hoàn thành!", confetti, nút "Mở quà", 100 sao.
- `12-phone.png`: lưới 5 nhóm, ô mở có màu, ô khóa xám "Chưa mở", chấm hồng ở áo, "2/35".
- Lưu ý: ảnh có badge DBG vì `?debug=1`, không phải lỗi prod.

## 5. Bug
Không có bug logic, data, hay persist nào tái hiện được.

| Mức | Mô tả | Tái hiện |
|---|---|---|
| Thấp (UI) | Tiêu đề màn 12 bị cắt thành "Bộ sưu t..." | Viewport 390x844, `?debug=1`, vào `/stickers`. Xem `12-phone.png` |

## 6. Chưa kiểm được
1. Đường bài tô thật (`/trace/letter-a` → 09 → 13). Không tự động hóa được: điểm hoàn thành cần vẽ nét đúng hình, prod không có nút skip/debug. Logic đã phủ bằng `apply-lesson-result` test (applyRewards nằm trong). Cần test tay trên máy.
2. Đổi hồ sơ trong phiên: không thấy nút đổi hồ sơ trong home. Chỉ kiểm qua full load `/profiles` (đây là phiên mới, không kiểm "trong phiên").
3. Offline: chỉ kiểm home và album. Chưa kiểm mở 13 offline, audio sfx offline, hay luồng cập nhật SW (`skipWaiting` tại safe point).
4. Build: không build lại theo ràng buộc. Smoke chạy trên bản đang serve ở :3000, chưa xác minh bản đó khớp working tree (thay đổi chưa commit).
5. Đối chiếu `collection.json` và chạy lại `dev-milestones.mjs`: chưa làm.
6. Thiết bị thật (iOS/Android, standalone PWA): chưa. Chỉ Chrome desktop với emulate mobile.
7. Git in ra cảnh báo LF→CRLF cho 22 file. Chỉ là noise, không ảnh hưởng test.

## 7. Khuyến nghị (ưu tiên)
1. Rebuild web prod từ working tree, rồi chạy lại `smoke.mjs` và `extra.mjs`. Đây là bước bắt buộc để bằng chứng smoke gắn với code hiện tại.
2. Sửa header màn 12 ở phone (cho wrap hoặc giảm cỡ chữ). Mức thấp.
3. Test tay đường bài tô → 09 → 13 trên thiết bị thật.
4. Chạy `dev-milestones.mjs` và đối chiếu `collection.json` trước khi đóng phase.
5. Backlog: thêm test cho `progress-recovery-actions.ts` (55%). Thay `require()` trong test bằng import để hết 9 warning.

## Câu hỏi chưa giải quyết
- Bản serve ở :3000 có được build từ working tree hiện tại không? Cần rebuild để xác nhận.
- Có nút đổi hồ sơ trong app không? Nếu có, cần test luồng đổi trong phiên.
- `collection.json` có phải nguồn chuẩn để đối chiếu 35 sticker không?

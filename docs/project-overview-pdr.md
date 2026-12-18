# Tổng quan dự án và PDR

> Cập nhật: 2026-12-16 · Phiên bản tài liệu: 0.4 · Trạng thái dự án: **Phase 0 đang làm** (còn test iPad, deploy); P1–P6 code xong (P6 làm trên máy), chờ QA iPad, P2–P6 chưa deploy

## 1. Tổng quan

**Bé vui học** là app dạy chữ cái và số cho bé 3–6 tuổi. Nội dung gồm **29 chữ cái tiếng Việt** và **số 0–10**, học theo âm (bờ, cờ, dờ).

- Bé dùng bản **PWA** (static export của Expo Web) trên iPad: "Thêm vào Màn hình chính", chạy offline nhờ Workbox.
- App chạy từ **URL production cố định** `https://be-vui-hoc-ajbu5m.pages.dev`. Đổi origin làm mất dữ liệu tiến độ (localStorage gắn theo origin).
- **Expo Go chỉ dùng để dev** (best-effort). Không có build iOS native (không có Mac, không có Apple Developer account).
- Không backend, không tài khoản, không quảng cáo, không analytics, không bên thứ ba.

Nguồn chi tiết: [plan MVP](../plans/261214-0921-kids-alphabet-numbers-mvp/plan.md) · [brainstorm kiến trúc](../plans/reports/brainstorm-261214-0921-react-native-kids-alphabet-app-architecture.md).

## 2. Người dùng

| Vai trò | Nhu cầu | Ghi chú |
|---|---|---|
| Bé 3–6 tuổi | Chạm, nghe, tô nét, chơi nhanh; không cần đọc chữ để đi qua màn | Thao tác ≤ 2 chạm từ Trang chủ vào bài |
| Phụ huynh | Cổng vào khu phụ huynh, báo cáo, sao lưu, giới hạn thời gian | Khu phụ huynh có cổng cộng 2 chữ số |
| Developer (1 người) | Build, deploy, debug trên Windows; test trên iPad thật | Claude hỗ trợ phần lớn code |

## 3. Phạm vi MVP

Trạng thái: **Có** = đã code · **Kế hoạch** = chưa code (xem [project-roadmap.md](./project-roadmap.md)).

| Nhóm | Tính năng | Màn | Trạng thái |
|---|---|---|---|
| Nền tảng | PWA static, SW precache, update tại điểm an toàn, CSP, diagnostics `?debug=1` | — | Có (một phần) |
| Nền tảng | Build/serve/tunnel/deploy scripts | — | Có |
| Nội dung | Import gói data `abc-app-data-1612.zip` v1.4.0, allow-list, sha verify, asset registry | — | Có (P0) |
| Học | Chào mừng, chọn bé, Trang chủ | 01, 02, 03 | Có, chờ QA iPad (P1) |
| Học | Bản đồ chữ cái, học một chữ | 04, 05 | Có, chờ QA iPad (P1) |
| Học | Học một số, bản đồ số | 07 | Có, chờ QA iPad (P1) |
| Học | Tô chữ / tô số (engine Skia) | 06 | Code xong (P2), chờ QA iPad |
| Học | Hoàn thành bài (sao, tiếp tục, "Mở quà" khi có sticker) | 09 | Code xong (P2–P4), chờ QA iPad |
| Trò chơi | Nghe và chọn (chữ/số), Đếm và chọn | 08 | Code xong (P3), chờ QA iPad |
| Trò chơi | Ghép hình (tranh từ hình đã học) | 17 | Code xong (hình phase 4), preview đã deploy, chờ QA iPad |
| Phần thưởng | Sticker, streak, bộ sưu tập, nhận sticker mới | 12, 13 | Code xong (P4), chờ QA iPad, chưa nghe âm thật |
| Phụ huynh | Cổng, báo cáo, cài đặt, sao lưu/khôi phục, giới hạn thời gian, Nghỉ thôi | 10, 11, Nghỉ thôi | Code xong (P5), chờ QA iPad |
| Hardening | Content QA, PWA hardening, docs hoàn thiện; QA iPad cuối và Expo Go smoke test | — | Làm trên máy xong (P6), chờ deploy, QA iPad, Expo Go |

**Release 1** = sau P2 (bé học chữ và số hằng ngày, có sao lưu tối thiểu). Các phase sau phát hành bằng cập nhật SW tại chỗ.

## 4. Ngoài phạm vi

- Bonus sticker (cứ 10 sao mở 1 sticker), gợi ý sticker kế tiếp, đổi tên/màu hồ sơ, reset hồ sơ (để backlog).
- Nhiều giọng đọc trong UI (chỉ 1 giọng; thư mục `audio/{voice}/` để mở rộng về sau).
- Backend, đồng bộ đám mây, tài khoản, analytics, quảng cáo.
- E2E test (không có simulator iOS trên Windows). QA thủ công trên iPad.
- Phát hành App Store / TestFlight (cần Apple Developer account, chưa có).
- Android native, bản Expo Go đầy đủ parity (chỉ smoke test best-effort).

## 5. Yêu cầu chức năng (FR)

| ID | Yêu cầu | Trạng thái |
|---|---|---|
| FR-01 | Hiển thị nội dung chữ/số từ bộ JSON đã import; mọi ref âm thanh/ảnh phải có trong asset registry | Có (P0–P1), chờ QA iPad |
| FR-02 | Phát âm chữ, từ ví dụ, số; sfx đúng/sai; không phát âm "ma" sau khi rời màn | Đã implement P1, chờ QA iPad |
| FR-03 | Tô nét chữ/số, 1 ngón, bỏ qua ngón thứ 2, đánh giá theo `tracing.json` | Code xong P2, chờ QA iPad |
| FR-04 | Sao bài tô theo tổng số lần sai của 2 vòng | Code xong P2, chờ QA iPad |
| FR-05 | Trò chơi sinh câu hỏi ngẫu nhiên (nguồn random truyền vào, test dùng seed); sao game theo số lần chọn sai | Code xong P3, chờ QA iPad |
| FR-06 | Mở khóa sticker theo `rewards.json` (7 loại rule); streak theo ngày local; sticker mới vào hàng đợi màn 13, mỗi sticker mở một lần | Code xong P4, chờ QA iPad |
| FR-07 | Tiến độ lưu localStorage (zustand persist + AsyncStorage); lỗi hydrate không tự tạo dữ liệu mặc định | Có (P1), chờ QA iPad |
| FR-08 | Sao lưu/khôi phục tiến độ dạng JSON: sao chép (clipboard hoặc share), dán lại có xác nhận, không ghi đè khi lỗi | Code xong P2 (tối thiểu), P5 (đầy đủ), chờ QA iPad |
| FR-09 | Cổng phụ huynh bằng phép cộng 2 chữ số, có cooldown sau sai (lưu qua tải lại) | Code xong P5, chờ QA iPad |
| FR-10 | Giới hạn thời gian theo thiết bị, mặc định tắt; hết giờ thì màn Nghỉ thôi; thêm 10/20 phút | Code xong P5, chờ QA iPad và thử trên iPad |
| FR-11 | Áp bản cập nhật SW chỉ tại điểm an toàn (màn 01 kể cả cold start, khu phụ huynh), không giữa bài; tải lại chờ khi bé rời màn tô/game | Có (P6), chờ QA iPad |
| FR-12 | Chế độ debug `?debug=1` hiển thị BUILD_ID, cache, SW, log; không hiện cho bé mặc định. Trong khu phụ huynh, 5 lần chạm dòng phiên bản bật overlay (trong bộ nhớ) | Có |
| FR-13 | Báo cáo phụ huynh: chữ/số đã học, thời gian tuần, cặp hay nhầm, cài đặt (giới hạn, âm hiệu ứng), quản lý bé (tối đa 3) | Code xong P5, chờ QA iPad |
| FR-14 | Trạng thái offline "Sẵn sàng offline ✓" và "Tải lại dữ liệu offline" (giữ cache, không đụng tiến độ) trong khu phụ huynh | Code xong P5, chờ QA iPad và mạng thật |

## 6. Yêu cầu phi chức năng (NFR)

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR-01 | Tô mượt cảm nhận 60fps trên iPad PWA | QA iPad thủ công |
| NFR-02 | Offline 100% sau lần mở đầu; khởi động < 3s từ icon | QA iPad, kịch bản máy bay |
| NFR-03 | Precache ≤ 23 MB (đo 2026-12-16: 543 URL / 21,3 MB; mục tiêu cũ < 20 MB, đổi có chờ user xác nhận) | `MAX_PRECACHE_BYTES` trong `workbox-config.cjs`: build fail khi vượt |
| NFR-04 | CSP chặt: `script-src 'self' 'wasm-unsafe-eval'` + hash inline; 0 vi phạm | diagnostics + `curl -I` |
| NFR-05 | 0 request bên thứ ba; noindex, X-Robots-Tag, robots.txt | QA + header check |
| NFR-06 | Không lộ secret trong repo; token Cloudflare chỉ trong env phiên | secret scan trước push |
| NFR-07 | File code < 200 dòng, kebab-case; logic thuần có unit test | review + jest |
| NFR-08 | Giao diện chịu được landscape; cột tối đa 600px | QA iPad |
| NFR-09 | Touch target ≥ 64px, spacing ≥ 16px, ≤ 3 lựa chọn mỗi màn | review thiết kế |
| NFR-10 | Dữ liệu tiến độ không bị mất: sao lưu, backup raw khi lỗi parse, guard "mở từ icon" | QA + unit test |

## 7. Ràng buộc và phụ thuộc

- **Máy dev**: Windows 11, Git Bash + PowerShell, Node 24, npm 11. Không dùng Python trong pipeline (scripts Node `.mjs`).
- **Thiết bị thử**: iPad (Safari, PWA từ icon). Tắt auto-update App Store cho Expo Go để tránh SDK nhảy.
- **Expo**: SDK 58 (`expo@~58.1.3`), `web.output: "static"`, Expo Router, TypeScript strict + `noUncheckedIndexedAccess`.
- **Thư viện**: phải chạy được trên Safari iPad (bắt buộc) và Expo Go (best-effort). Cài bằng `npx expo install`.
- **Hosting**: Cloudflare Pages, project `be-vui-hoc-ajbu5m`, production branch `main`, preview branch `preview`.
- **Nội dung**: gói data v1.4.0 (đã import 2026-12-16). 15 file audio cần người nghe lại (âm ê, ô, "con ong", 12 file khen/tên sticker). Giọng edge-tts không chính thức: chỉ dùng trong gia đình; chuyển Azure TTS trước khi chia sẻ rộng.
- **Phụ thuộc đang chờ**: kết quả test trên iPad (GO/NO-GO), token Cloudflare để deploy preview.

## 8. Quyết định đã chốt (user)

| # | Quyết định | Nguồn |
|---|---|---|
| 1 | Hosting Cloudflare Pages, URL `<tên-khó-đoán>.pages.dev`, không domain riêng | Validation session 1 |
| 2 | Bài chữ = thẻ + tô thường + tô hoa; bài số = thẻ + tô ×2; bản đồ không khóa | Plan |
| 3 | Đáp án nhiễu random (hằng `DISTRACTOR_STRATEGY`); "hay nhầm" = cặp (đáp án, bé chọn) thực tế | Plan |
| 4 | Sao game 1–3 theo số lần sai (`rewards.json`); sao bài tô theo tổng fails 2 vòng (`tracing.json`) | Plan |
| 5 | Giới hạn thời gian mặc định tắt, tính theo thiết bị | Plan |
| 6 | Spike fallback tối đa 4h khi NO-GO; vẫn fail thì dừng và báo user | Validation session 1 |
| 7 | Sao lưu tối thiểu vào P2 (Release 1 có sao lưu) | Validation session 1 |
| 8 | Bỏ: bonusSticker, nextStickerHint, đổi tên/màu hồ sơ | Audit (YAGNI) |
| 9 | Expo Go chưa cài tại thời điểm lập plan; ghi version khi cài | Validation session 1 |

## 9. Tiêu chí thành công

- Mọi GO item (checklist trong README) pass trên PWA mở từ icon iPad (xem [project-roadmap.md](./project-roadmap.md#milestones)).
- Release 1 (sau P2): bé học chữ và số hằng ngày trên URL production; tiến độ sao lưu được.
- Full MVP (sau P6): 40 mục nội dung (29 chữ + 11 số) chạy offline; unit test pass cho evaluator tô, generator, progress store, timer, cổng phụ huynh.
- Bé dùng đều trong 2 tuần (mục tiêu từ brainstorm, chưa đo).

## 10. Rủi ro chính

| Rủi ro | Mức | Giảm thiểu (tóm tắt) |
|---|---|---|
| Safari iPad: Skia wasm, audio, SW | Cao | Spike trước; fallback Web Audio/SVG; xem [system-architecture.md](./system-architecture.md) |
| Mất dữ liệu localStorage (xóa icon, đổi origin) | Cao | Sao lưu JSON; URL cố định; không xóa icon khi chưa sao lưu |
| Hydrate/migrate lỗi | Cao | Backup raw, màn khôi phục, không auto-default sau lỗi |
| Update SW giữa bài | Trung bình | Không skipWaiting; áp update tại điểm an toàn |
| Expo Go nhảy SDK | Trung bình | Tắt auto-update; contingency SDK-bump 6–8h |
| Công nội dung và âm thanh | Trung bình | Allow-list + sha verify; người nghe lại 15 file |

## 11. Lịch sử thay đổi PDR

| Phiên bản | Ngày | Nội dung |
|---|---|---|
| 0.1 | 2026-12-14 | Khởi tạo từ plan MVP và brainstorm; trạng thái P0 đang làm |
| 0.2 | 2026-12-15 | Sau P4 code xong: FR-06, phạm vi (hàng Phần thưởng, Hoàn thành bài), trạng thái |
| 0.3 | 2026-12-15 | Sau P5 code xong: FR-08 đến FR-14, hàng Phụ huynh trong phạm vi, trạng thái |
| 0.4 | 2026-12-16 | Sau P6 làm trên máy: NFR-03 đổi mục tiêu sang ≤ 23 MB (chờ user xác nhận); FR-11 cập nhật cold start và reload; hàng Hardening |

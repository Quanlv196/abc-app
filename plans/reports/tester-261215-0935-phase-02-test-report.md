# Test report — Phase 02 (tracing engine, màn 06/09, sao lưu)

Ngày 2026-12-15. Nguồn: agent tester (343 test) + vòng sửa sau đó (414 test).

## Kết quả

| Kiểm tra | Kết quả |
|---|---|
| `npm test` | 23 suite, 414/414 pass |
| `npm run typecheck` | 0 lỗi |
| `npm run lint` | 0 error, 8 warning có từ trước |
| `npm run build:web:prod` | pass, không còn `dist/dev` |
| Smoke headless: luồng 05 → 06 → 09 → bài kế / bản đồ | pass |
| Smoke headless: 7 chữ có dấu × 2 kiểu, lòng bàn tay, lệch nét, thoát giữa chừng, idle, sao lưu | pass |
| Smoke headless: offline từ SW cache, tô và lưu sao | pass |

Coverage 100% cho logic thuần tại vòng tester (evaluator, session, pointer, idle, star-rules, apply-lesson-result, backup). Chưa đo lại sau vòng sửa. Hook, gesture và Skia không có unit test, chỉ được kiểm bằng smoke (chạm giả lập trên Chrome).

## Lỗi tìm được và đã sửa

| Lỗi | Mức | Sửa |
|---|---|---|
| Tô nhanh (5 sự kiện chạm/nét) bị từ chối ở 69/69 glyph, do `maxSkip` 15% tính theo từng sự kiện | High | Evaluator đi từng bước 2 đơn vị giữa hai vị trí ngón |
| SW cài thất bại trên server local: precache `letters`, `numbers` trả 404 → không có offline (có từ P1, là nguồn của `InvalidStateError`) | High | Precache `letters/`, `numbers/` trong `workbox-config.cjs` |
| Đuôi g, p, q, y bị cắt ở mép dưới canvas | Medium | Thêm lề 4 đơn vị quanh ô 100 |
| Nghỉ tay cuối nét "o" của ơ, Ư bị tính lỗi do auto-continue | Medium | Nét tự nối không bao giờ tính lỗi |
| `getNextItem` với id lạ trả phần tử đầu | Low | Trả `undefined` |

Không sửa: `createIdlePrompter` với `maxPrompts = 0` vẫn gọi 1 lần (app dùng hằng 3).

## Câu hỏi mở

1. Chưa test trên iPad thật: độ mượt, audio, lòng bàn tay thật, ngưỡng `tolerance` với bé.
2. Chưa xác minh SW trên `*.pages.dev`: docs Cloudflare không nói `/letters` (không có `/` cuối) trả gì.

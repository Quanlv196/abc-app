# Lộ trình dự án

> Cập nhật: 2026-12-14 · Nguồn: [plan MVP](../plans/261214-0921-kids-alphabet-numbers-mvp/plan.md). Tổng công ước tính ~191h (gồm contingency 25h).

## Trạng thái các phase

| # | Phase | Trạng thái | Effort | Chi tiết |
|---|---|---|---|---|
| 0 | Repo hygiene, spike PWA (GO/NO-GO), setup, import data, registry, headers/CSP, diagnostics | **Đang làm** | 24h | [phase-00](../plans/261214-0921-kids-alphabet-numbers-mvp/phase-00-setup-tokens-content-loader-pwa-spike.md) |
| 1 | Content layer, audio 2 kênh, progress store, màn 01–05, 07, bản đồ số | Chưa bắt đầu | 34h | [phase-01](../plans/261214-0921-kids-alphabet-numbers-mvp/phase-01-design-system-and-core-learning-screens.md) |
| 2 | Trace engine, màn 06, màn 09 cơ bản, sao lưu tối thiểu → **Release 1** | Chưa bắt đầu | 38h | [phase-02](../plans/261214-0921-kids-alphabet-numbers-mvp/phase-02-tracing-engine-and-trace-screen.md) |
| 3 | Trò chơi và question generator | Chưa bắt đầu | 16h | [phase-03](../plans/261214-0921-kids-alphabet-numbers-mvp/phase-03-games-and-question-generator.md) |
| 4 | Sticker, streak, màn 12, 13 | Chưa bắt đầu | 14h | [phase-04](../plans/261214-0921-kids-alphabet-numbers-mvp/phase-04-rewards-stars-and-stickers.md) |
| 5 | Khu phụ huynh: cổng, báo cáo, cài đặt, sao lưu, giới hạn thời gian | Chưa bắt đầu | 18h | [phase-05](../plans/261214-0921-kids-alphabet-numbers-mvp/phase-05-profiles-parent-gate-report-time-limit.md) |
| 6 | Content QA, QA iPad cuối, hoàn thiện docs | Chưa bắt đầu | 22h | [phase-06](../plans/261214-0921-kids-alphabet-numbers-mvp/phase-06-content-qa-pwa-finalize-ipad-qa.md) |
| — | Contingency 15% (gồm SDK-bump Expo Go 6–8h) | — | 25h | — |

## Phase 0: đã xong và còn lại

**Đã xong**

- `.gitignore` (chặn secret, `dist/`, `data-source/`, `*.zip`).
- Scaffold Expo SDK 58 (expo ~58.1.3, RN 0.88.2, React 19.3, TS strict + `noUncheckedIndexedAccess`, React Compiler bật).
- Spike PWA: route `/dev/spike`, canvas Skia, 2 backend audio.
- Lớp PWA: SW update tại điểm an toàn, boot web, chặn zoom.
- Diagnostics `?debug=1`.
- Script build, serve giả lập CF, tunnel, deploy preview/prod.
- Kiểm trên Chrome headless qua server giả lập CF: hydrate ~0.9s, 0 vi phạm CSP, CanvasKit load, trace 31 event ~18ms, SW ready precache 40 URL, 308/404 đúng.
- `tsc` pass; export iOS bundle OK.

**Còn lại (theo plan)**

- [ ] Test iPad: GO/NO-GO spike (xem bảng [milestones](#milestones)).
- [ ] Token Cloudflare (Pages:Edit) và deploy preview.
- [ ] Ghi version Expo Go và Supported SDK vào README.
- [ ] Setup đầy đủ: fonts, zustand, AsyncStorage, jest-expo, ESLint.
- [ ] Importer gói data: allow-list, sha verify, `content/import-info.json`.
- [ ] Asset registry sinh tự động + `content-integrity.test.ts`.
- [ ] Tokens và fonts từ Figma (`tokens.ts`).
- [ ] Snapshot Figma 13 màn + `0:1` vào `docs/design-system/figma-snapshots/`.
- [ ] Secret scan trước push đầu tiên.
- [ ] Chưa có commit git nào.

## Milestones

| Mốc | Điều kiện | Trạng thái |
|---|---|---|
| M0: Spike GO/NO-GO | Mọi GO item pass trên PWA mở từ icon (tô `c`, audio a–e, máy bay → mở lại, 0 vi phạm CSP, deploy bản 2 chỉ áp tại điểm an toàn) | Chờ iPad |
| M0b: Fallback NO-GO | Nếu M0 fail: đổi render SVG và/hoặc Web Audio, timebox 4h; vẫn fail thì dừng và báo user | Chưa cần |
| M1: Release 1 | Sau P2; URL production; bé học chữ và số; sao lưu tối thiểu | Chưa đến |
| M2: MVP đầy đủ | Sau P6; QA iPad pass; 0 request bên thứ ba | Chưa đến |

### Bảng GO items (trùng README)

| GO item | Kết quả |
|---|---|
| Tô nét `c` mượt, không cuộn/zoom/bounce | Chờ iPad |
| Audio (a) tự phát khi vào route sau `router.push` | Chờ iPad |
| Audio (b) phát từ `setTimeout(6000)` | Chờ iPad |
| Audio (c) chuỗi 3 clip | Chờ iPad |
| Audio (d) sfx và voice chồng nhau | Chờ iPad |
| Audio (e) background → resume → phát được; ghi hành vi công tắc im lặng | Chờ iPad |
| Máy bay → đóng hẳn → mở lại từ icon: canvas và audio chạy | Chờ iPad |
| 0 vi phạm CSP; `curl -I` đủ header; precache `.html` trả 200, không 308 | Chrome headless OK; chờ Safari và CF |
| Deploy bản 2 → chỉ áp khi gọi `applyUpdateIfSafe()` | Chờ iPad |

## Phụ thuộc và rủi ro đang mở

| Mục | Ảnh hưởng | Cách gỡ |
|---|---|---|
| Test iPad chưa có kết quả | Chặn P1 | User test theo checklist GO |
| Token Cloudflare chưa có | Chặn deploy preview | User cấp token (scoped Pages:Edit) qua env phiên |
| Gói data chưa import (zip vẫn ở thư mục gốc) | Chặn P1 | Thực hiện bước importer của P0 |
| Expo Go chưa ghi version | Chỉ ảnh hưởng dev | Ghi README sau khi cài |
| 15 file audio cần người nghe lại | Chặn P6 | User nghe, thay file, chạy `content:registry` |

## Lịch sử thay đổi

| Ngày | Thay đổi |
|---|---|
| 2026-12-14 | Khởi tạo lộ trình từ plan MVP (đã audit và validate ngày 2026-12-14) |

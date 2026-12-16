# Phase 00 — Gate: deploy preview và QA iPad cho MVP

## Context Links
- [plan.md](./plan.md) · [deployment-guide mục 5, 6, 12, 14](../../docs/deployment-guide.md) · [README, bảng GO/NO-GO](../../README.md) · [plan MVP](../261214-0921-kids-alphabet-numbers-mvp/plan.md)

## Overview
- Priority: P1 · Status: **Skipped** (2026-12-16)
- User xác nhận đã self-test MVP và yêu cầu bỏ qua phase này. Chưa có kết quả từng mục, nên bảng GO trong README giữ nguyên. Nội dung dưới đây chỉ để tham khảo, không cần thực hiện.
- MVP P2–P6 chưa deploy, chưa chạy trên iPad. Phần hình dùng lại đúng engine tô, audio, SW. Lỗi engine phải lộ ra và sửa trước.

## Key Insights
- Chặn hiện tại: thiếu `CLOUDFLARE_API_TOKEN`.
- `/letters` trên `*.pages.dev` và SW install chưa kiểm. `/shapes` ở P2 cùng cơ chế.

## Requirements
- Mọi GO item trong README có kết quả thật trên PWA mở từ icon.
- Lỗi tìm thấy được sửa và QA lại, hoặc user chấp nhận (ghi lại trong README).

## Architecture
Không đổi kiến trúc. NO-GO → theo fallback trong plan MVP, dừng plan này.

## Related Code Files
- Modify: `README.md` (bảng GO), `docs/project-roadmap.md` (milestones). File code: chỉ khi có lỗi.

## Implementation Steps
1. User đặt `CLOUDFLARE_API_TOKEN` (Pages: Edit) và `CLOUDFLARE_ACCOUNT_ID` trong env phiên.
2. `npm test`, `npm run typecheck`, `npm run lint`, rồi `npm run deploy:preview` (hỏi user trước khi deploy).
3. `curl -I` preview: header, `/letters`, `sw.js`.
4. User chạy checklist deployment-guide mục 14 trên iPad.
5. Ghi nhận thêm cho phần hình: ngón thứ hai/palm, `BARELY_MOVED`, vuốt trên vùng `touchAction="none"`.
6. Sửa lỗi, deploy lại, QA lại mục lỗi. Ghi kết quả vào README.

## Todo List
- (bỏ qua) Token Cloudflare trong env
- (bỏ qua) Deploy preview + kiểm header
- (bỏ qua) QA iPad theo checklist mục 14
- (bỏ qua) Sửa lỗi phát hiện
- (bỏ qua) Ghi GO vào README và roadmap

## Success Criteria
- Bảng GO không còn "chờ iPad"; user xác nhận GO.

## Risk Assessment
- NO-GO ở engine tô hoặc audio → không bắt đầu P1.

## Security Considerations
- Token chỉ trong env phiên; không ghi file, không log.

## Next Steps
- GO → P1.

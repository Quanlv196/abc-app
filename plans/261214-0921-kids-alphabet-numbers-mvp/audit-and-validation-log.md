# Audit & Validation Log — Bé học chữ cái và số (MVP)

Tách từ `plan.md` (2026-12-14) để giữ plan overview < 80 dòng. Nội dung không đổi.

## Audit Review
| # | Finding | Sev | Disposition | Phases |
|---|---|---|---|---|
| 1 | Mất dữ liệu (localStorage PWA) | Critical | Sao lưu/khôi phục JSON, guard "mở từ icon", URL cố định, hiện persist + ngày sao lưu | P0,P1,P5,P6 |
| 2 | Hydrate/migrate lỗi | Critical | Backup raw, recovery, timeout 3s, không auto-default sau lỗi, read-only khi version cao, normalize | P1 |
| 3 | Audio Safari | Critical | Spike a–e cứng; Web Audio fallback; token, 2 kênh, re-unlock | P0,P1 |
| 4 | Service worker | High | Bỏ skipWaiting; áp update ở điểm an toàn; 404.html; chống 308; trạng thái offline | P0,P5,P6 |
| 5 | Thứ tự P0 | High | Spike trước 4–6h; GO chỉ PWA; tắt auto-update iPad; contingency SDK | P0 |
| 6 | Deploy/release | High | Production alias, preview branch, BUILD_ID, rollback runbook, R1 sau P2 | P0,P2,P6 |
| 7 | Repo/supply chain | High | .gitignore, secret scan, pin exact, lockfile, allow-list + sha verify | P0 |
| 8 | URL public | High (mod) | Không Access; noindex, robots, CSP, headers, token scoped | P0,P6 |
| 9 | Đúng đắn tracing | High | `cancel()`, bỏ qua ngón 2, inkEnabled, auto-continue, 1 loader Skia | P2 |
| 10 | Giới hạn & cổng | High (mod) | Theo thiết bị, tắt mặc định, rest re-check, giới hạn mềm, cổng 2 chữ số + cooldown | P5 |
| 11 | Idempotency/queue | High | sessionId, lock pick, ack theo id, sanitize | P2,P3,P4 |
| 12 | Data/type | Medium | `countObject` null, validator, công thức sao | P1,P2,P3 |
| 13 | YAGNI | Medium | Bỏ overrides, bonus, hint | P0,P3,P4 |
| 14 | Scope/rework | Medium | Resolver dần, 09 ở P2, 02/03 làm 1 lần, P5 gọn, docs tối thiểu | P1–P6 |
| 15 | Debug/Figma | Medium | Diagnostics `?debug=1`, cloudflared tunnel, Figma snapshot 1 lần | P0 |

## Validation Log

### Session 1 — 2026-12-14
**Trigger:** post-audit validation. **Questions asked:** 6 (+ Figma quota tự kiểm: gói Starter, seat Full, docs không ghi giới hạn → giữ snapshot 1 lần).

| # | Category | Câu hỏi | Options | Answer |
|---|---|---|---|---|
| 1 | Risk | R1 sau P2 nhưng sao lưu ở P5? | Sao lưu tối thiểu vào P2 / Chấp nhận rủi ro | **Sao lưu tối thiểu vào P2** |
| 2 | Architecture | URL chính thức PWA? | <tên-khó-đoán>.pages.dev / Domain riêng | **<tên-khó-đoán>.pages.dev** |
| 3 | Risk | Spike NO-GO thì sao? | Fallback ≤4h rồi mới dừng / Dừng ngay | **Fallback ≤4h** |
| 4 | Scope | Ai nghe 15 audio gắn cờ? | User nghe trước R1 / Bỏ qua | **Bỏ qua** |
| 5 | Assumption | Năng lực h/tuần? | 10 / 20 / 40 / Claude làm phần lớn | **Claude làm phần lớn** |
| 6 | Assumption | Expo Go đã cài? | Chưa / Đã cài | **Chưa cài** |

**Impact:** P0 (fallback NO-GO, cài Expo Go, domain), P2 (+2h `progress-backup.ts` + màn ẩn `backup.tsx`), P5 (tái dùng backup module), P6 (audio: chỉ ghi danh sách). Tổng 189h → 191h.

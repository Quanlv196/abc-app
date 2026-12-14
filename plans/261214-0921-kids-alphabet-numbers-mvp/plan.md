---
title: "Bé học chữ cái và số — MVP (Expo + PWA)"
description: "App Expo/RN dạy 29 chữ cái TV + số 0–10 cho bé 3–6 tuổi, chạy PWA offline trên iPad, dev/test qua Expo Go, nội dung từ gói data v1.3.0."
status: pending
priority: P1
effort: 191h
branch: main
tags: [feature, frontend, mobile, pwa]
created: 2026-12-14
---

# Bé học chữ cái và số — MVP

## Overview
Expo app (Expo Router, TS strict). Bé dùng **PWA** (static export, Thêm vào MH chính trên iPad, offline Workbox) từ **URL production cố định**. Expo Go = best-effort dev. 13 màn Figma + Đếm và chọn + Bản đồ số + Nghỉ thôi. Không backend/ads/analytics/account. Nguồn: [brainstorm](../reports/brainstorm-261214-0921-react-native-kids-alphabet-app-architecture.md) + gói data `abc-app-data.zip` v1.3.0 (đủ âm, ảnh, sticker, 137 nét, luật).

## Phases

| # | Phase | Status | Effort | Link |
|---|-------|--------|--------|------|
| 0 | Repo hygiene, **spike PWA trước (GO/NO-GO)**, setup, import data, registry, headers/CSP, diagnostics | Pending | 24h | [phase-00](./phase-00-setup-tokens-content-loader-pwa-spike.md) |
| 1 | Content layer, audio 2 kênh, progress store + hydrate an toàn, màn 01–05, 07 | Pending | 34h | [phase-01](./phase-01-design-system-and-core-learning-screens.md) |
| 2 | Trace engine + 06 + 09 cơ bản + sao lưu tối thiểu → **Release 1** | Pending | 38h | [phase-02](./phase-02-tracing-engine-and-trace-screen.md) |
| 3 | Trò chơi + question generator | Pending | 16h | [phase-03](./phase-03-games-and-question-generator.md) |
| 4 | Sticker rules, streak, 12, 13 | Pending | 14h | [phase-04](./phase-04-rewards-stars-and-stickers.md) |
| 5 | Khu phụ huynh: cổng, báo cáo, cài đặt, sao lưu, giới hạn thời gian | Pending | 18h | [phase-05](./phase-05-profiles-parent-gate-report-time-limit.md) |
| 6 | Content QA, QA iPad cuối, docs | Pending | 22h | [phase-06](./phase-06-content-qa-pwa-finalize-ipad-qa.md) |
| — | Contingency 15% (gồm SDK-bump Expo Go 6–8h) | — | 25h | — |

Tổng ≈ **191h** công code. Claude code phần lớn qua `/cook`; nút thắt = vòng test trên iPad của user → mỗi phase kết thúc bằng 1 checklist iPad gộp cho user. Release: R1 sau P2, mỗi phase sau = cập nhật SW tại chỗ.

## Key Dependencies
- P0 GO/NO-GO (chỉ theo PWA) chặn tất cả; NO-GO → fallback ≤ 4h (SVG render / Web Audio) → vẫn fail thì dừng, báo user.
- URL production chốt ở P0, trước lần cài thật cho bé (đổi origin = mất dữ liệu).
- P2–P5 ghi vào store P1 (idempotent theo `sessionId`); P4 chạy trong apply result của P2/P3.
- Figma: snapshot 1 lần ở P0 (`docs/design-system/figma-snapshots/`), phase sau dùng snapshot.

## Constraints
- Windows, không Mac/Apple acc/**Python** → scripts Node `.mjs`; không chạy script trong gói data.
- Lib phải chạy Safari iPad PWA (bắt buộc) và Expo Go (best-effort); `npx expo install`; `web.output:"static"`.
- Repo **private**, commit assets; tooling ghim exact, `npm ci`; secret scan trước push đầu.
- URL public = kênh phân phối: noindex + robots + tên khó đoán + CSP chặt, 0 bên thứ ba. Giọng edge-tts chỉ OK vì noindex + dùng gia đình; chuyển Azure TTS trước khi chia sẻ rộng.
- Lưu trữ zustand persist + AsyncStorage; schema theo `collection.json`; đổi shape → bump version + golden fixture.
- File code kebab-case < 200 LOC; logic thuần có jest test; không E2E.
- UX bé: touch ≥ 64, spacing ≥ 16, ≤ 3 lựa chọn, nút có âm, sai không gắt.

## Decisions (user)
- Hosting Cloudflare Pages; bài chữ = thẻ + tô thường + tô hoa, bài số = thẻ + tô ×2; bản đồ không khóa.
- Đáp án nhiễu = random (hằng `DISTRACTOR_STRATEGY`); "hay nhầm" = cặp (đáp án, bé chọn) thực tế.
- Sao game 1–3 theo số lần sai (rule `rewards.json`); sao bài tô theo tổng fails 2 round (rule `tracing.json`).
- Giới hạn thời gian **mặc định tắt**, tính **theo thiết bị**.
- Không có: bonusSticker, nextStickerHint, đổi tên/màu hồ sơ (backlog).

## Audit Review <!-- audit -->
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

## Unresolved Questions
- Không còn câu hỏi chặn. Version Expo Go/SDK sẽ ghi ở bước 1 của P0.

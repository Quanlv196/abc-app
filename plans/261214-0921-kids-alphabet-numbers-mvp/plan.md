---
title: "Bé học chữ cái và số — MVP (Expo + PWA)"
description: "App Expo/RN dạy 29 chữ cái TV + số 0–10 cho bé 3–6 tuổi, chạy PWA offline trên iPad, dev/test qua Expo Go, nội dung từ gói data v1.3.0."
status: in-progress
priority: P1
effort: 191h
branch: main
tags: [feature, frontend, mobile, pwa]
created: 2026-12-14
---

# Bé học chữ cái và số — MVP

## Overview
Expo app (Expo Router, TS strict). Bé dùng **PWA** (static export, Thêm vào MH chính trên iPad, offline Workbox) từ **URL production cố định**. Expo Go = best-effort dev. 13 màn Figma + Đếm và chọn + Bản đồ số + Nghỉ thôi. Không backend/ads/analytics/account. Nguồn: [brainstorm](../reports/brainstorm-261214-0921-react-native-kids-alphabet-app-architecture.md) + gói data `abc-app-data.zip` v1.3.0.

## Phases
| # | Phase | Status | Effort | Link |
|---|-------|--------|--------|------|
| 0 | Repo hygiene, **spike PWA (GO/NO-GO)**, setup, import data, registry, headers/CSP, diagnostics | In progress | 24h | [phase-00](./phase-00-setup-tokens-content-loader-pwa-spike.md) |
| 1 | Content layer, audio 2 kênh, progress store + hydrate an toàn, màn 01–05, 07, bản đồ số | Implemented, chờ QA iPad | 34h | [phase-01](./phase-01-design-system-and-core-learning-screens.md) |
| 2 | Trace engine + 06 + 09 cơ bản + sao lưu tối thiểu → **Release 1** | Implemented, chờ deploy + QA iPad | 38h | [phase-02](./phase-02-tracing-engine-and-trace-screen.md) |
| 3 | Trò chơi + question generator | Implemented, chờ deploy + QA iPad | 16h | [phase-03](./phase-03-games-and-question-generator.md) |
| 4 | Sticker rules, streak, 12, 13 | Implemented, chờ deploy + QA iPad | 14h | [phase-04](./phase-04-rewards-stars-and-stickers.md) |
| 5 | Khu phụ huynh: cổng, báo cáo, cài đặt, sao lưu, giới hạn thời gian | Implemented, chờ deploy + QA iPad | 18h | [phase-05](./phase-05-profiles-parent-gate-report-time-limit.md) |
| 6 | Content QA, PWA hardening, QA iPad cuối, docs | Implemented phần trên máy, chờ deploy + QA iPad | 22h | [phase-06](./phase-06-content-qa-pwa-finalize-ipad-qa.md) |
| — | Contingency 15% (gồm SDK-bump Expo Go 6–8h) | — | 25h | — |

Tổng ≈ **191h** công code. Nút thắt = vòng test trên iPad của user → mỗi phase kết thúc bằng checklist iPad gộp. Release: R1 sau P2, mỗi phase sau = cập nhật SW tại chỗ.

**Trạng thái 2026-12-16**
- P6: jest 42 suite / 621 pass, tsc 0, lint 0 error / 14 warning, `build:web:prod` pass, `npm audit --omit=dev` 0, precache 21,9 MB (chờ user xác nhận ngưỡng 23 MB). Chrome headless smoke 40/40. Chưa deploy, chưa iPad, chưa Expo Go. Chi tiết: phase-06 mục Sync.
- P0 còn mở: GO/NO-GO trên iPad (spike route đã xóa ở P2), Expo Go version, token Cloudflare + deploy preview, secret scan + commit đầu, chốt URL production.
- P1: jest 12 suite / 72 test pass, tsc 0 lỗi, smoke headless 38/38, review vòng 3 9.5/10 APPROVED. Còn QA iPad. Lệch plan: xem phase-01 mục Sync.
- P2: code xong. jest 24 suite / 423 test pass, tsc 0, lint 0 error / 8 warning, `build:web:prod` pass, smoke Chrome pass. Chưa chạy iPad, chưa deploy. Chặn Release 1: token CF, deploy preview, QA iPad icon. Chi tiết: phase-02 mục Sync.
- P3: code xong. jest 29 suite / 460 test pass, tsc 0, lint 0 error / 8 warning, `build:web:prod` pass, smoke Chrome 3 game pass. Review 9/10, 2 Medium đã sửa. Chưa iPad, chưa deploy. Chờ Release 1. Chi tiết: phase-03 mục Sync.
- P4: code xong. jest 33 suite / 508 pass, tsc 0, lint 0 error / 9 warning, `build:web:prod` pass, smoke Chrome 52/52, dev server 6 cột mốc OK. Review vòng 2 9,5/10 (0 Critical/High/Medium). Chưa iPad, chưa deploy. Chờ Release 1. Chi tiết: phase-04 mục Sync.
- P5: code xong. jest 41 suite / 607 pass, tsc 0, lint 0 error / 13 warning, `build:web:prod` pass, smoke Chrome 62/62 bản cuối. Review vòng 1 7.5/10: đã sửa 2 High, 4 Medium, 7/8 Low; vòng 2 9/10. Chưa iPad, chưa deploy. Chi tiết: phase-05 mục Sync.
- Figma: `0:1` + màn 01 đầy đủ; 02–13 PARTIAL (hết quota MCP Starter).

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
- Đáp án nhiễu = random (hằng `DISTRACTOR_STRATEGY`), từ ít nhất 8 mục; câu hỏi game nghe không hiện đáp án; "hay nhầm" = cặp (đáp án, bé chọn) thực tế.
- Sao game 1–3 theo số lần sai (rule `rewards.json`); sao bài tô theo tổng fails 2 round (rule `tracing.json`).
- Giới hạn thời gian **mặc định tắt**, tính **theo thiết bị**.
- Audio web = Web Audio (`audio-player-service.web.ts`), chốt trong phiên 2026-12-14 dù spike iPad chưa chạy.
- Sticker: hơn 3 cái chờ thì có "Nhận tất cả"; lượt tự mở màn 13 riêng từng bé.
- Không có: bonusSticker, nextStickerHint, đổi tên/màu hồ sơ (backlog).

## Audit & Validation
Chi tiết 15 finding audit + log validation 6 câu: [audit-and-validation-log.md](./audit-and-validation-log.md).

## Unresolved Questions
- Expo Go version/SDK ghi README ở P0 bước 1 (chưa có).
- Chưa có URL production chính thức (chốt ở P0, trước khi bé cài). `docs/deployment-guide.md` ghi `be-vui-hoc-ajbu5m.pages.dev`, chưa deploy.
- Spike route đã xóa ở P2 nhưng GO/NO-GO iPad chưa chạy: gộp checklist GO vào QA iPad preview Release 1, hay chạy riêng?
- Recovery không ghi được: đã chọn giữ ở màn recovery (P5), chờ user xác nhận.
- P5: `extendToday` giữ ngữ nghĩa hiện tại (P6), chờ user xác nhận. Vuốt forward mở lại báo cáo trên iPad? (M4)
- Ngưỡng precache: 23 MB thay 20 MB, chờ user xác nhận (P6).
- Palm/ngón thứ hai trên iPad thật: `BARELY_MOVED` = 5 đúng không? iPadOS có gửi cancel cho palm không? (P6, iPad)
- URL `/letters` trên `*.pages.dev` và SW cài được: chưa kiểm, gating Release 1. (P6, sau deploy preview)
- Chặn deploy: thiếu `CLOUDFLARE_API_TOKEN` trong env (P0, P2, P6).
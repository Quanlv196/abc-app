---
title: "Mục Hình dạng: 12 hình, 3 trò chơi, 13 sticker"
description: "Thêm mục học hình (bản đồ, học, tô, 3 trò, sticker, báo cáo) từ gói data v1.4.0, dùng lại engine MVP, giữ precache ≤ 23 MB."
status: in-progress
priority: P2
effort: 2h
branch: main
tags: [feature, frontend, mobile, pwa]
created: 2026-12-16
---

# Mục Hình dạng

## Overview
Hình = **learning item thứ ba** (`ShapeItem`, id `shape-*`) bên cạnh chữ và số. Dùng lại map, trace, game, reward, audio; chỉ Ghép hình là cơ chế mới. Nguồn: [brainstorm](../reports/brainstorm-261216-1119-shapes-learning-feature.md), `data-source/abc-app-data-1612.zip` (content v1.4.0).

## Phases
| # | Phase | Status | Effort (agent) | Link |
|---|-------|--------|--------|------|
| 0 | Gate: QA MVP trước khi code | **Skipped** (user đã self-test, 2026-12-16) | — | [phase-00](./phase-00-mvp-ipad-qa-gate.md) |
| 1 | Import v1.4.0, nén PNG, content layer, sanitize, rule sticker | **Done** trên máy (2026-12-16) | 20m | [phase-01](./phase-01-content-import-and-progress-foundation.md) |
| 2 | Bản đồ hình, học hình, tô hình (nhấc tay tô tiếp), 03/09/11 | **Code xong (2026-12-18), chờ QA iPad** (commit `5c2bd47` trên main, có trong preview) | 25m | [phase-02](./phase-02-shape-lessons-and-resumable-tracing.md) |
| 3 | Nghe chọn hình, Tìm đồ vật | **Code xong (2026-12-18), chờ QA iPad** (commit `3ca654d` trên main, có trong preview) | 15m | [phase-03](./phase-03-listen-choose-and-find-object-games.md) |
| 4 | Ghép hình (spike kéo thả trên iPad trước) | **Code xong trên máy + preview (2026-12-18), chờ QA iPad** (commit `29d497a`, `70231f0` trên main; chưa production) | 35m | [phase-04](./phase-04-build-picture-puzzle-game.md) |
| 5 | Hardening, QA iPad, phát hành, docs | Pending | 25m | [phase-05](./phase-05-hardening-ipad-qa-and-docs.md) |

Effort = ước tính thời gian agent code + chạy test/build. **Không** gồm thời gian user QA iPad, đây mới là nút thắt.

## Dependencies
- P0 bỏ qua, P1 bắt đầu được ngay. P1 → P2 → P3. P4 cần P1 + P2 (màn 09, thẻ trên bản đồ). P5 cuối.
- Phát hành được sau P3; P4 trễ không chặn.
- QA iPad ở P2, P4, P5: deploy preview (cần `CLOUDFLARE_API_TOKEN`), hoặc `npm run build:web` + `serve:dist` + `tunnel` (không cần token). Deploy production ở P5 vẫn cần token.

## Decisions (user, 2026-12-16)
1. Phạm vi: bài học, tô, sticker, báo cáo + 3 trò (Nghe chọn hình, Tìm đồ vật, Ghép hình). Backlog: Xếp đồ vật, Đếm cạnh.
2. Không khóa cấp; chỉ chia 3 nhóm. `levels[].unlock` không đọc.
3. Tên mục: **"Hình dạng"**. Sticker "Hộp hình khối" và nhóm "Bạn hình khối" giữ tên trong data.
4. ~~QA iPad MVP trước, rồi mới code.~~ Đổi 2026-12-16: user đã self-test MVP, bỏ qua gate, code ngay.
5. Tô hình: nhấc tay giữ tiến độ. Luật chữ/số không đổi.
6. Luồng: thẻ → tô 1 lần → thưởng. `lessonFlow` không đọc.
7. Nén PNG palette khi import; giữ `MAX_PRECACHE_BYTES` = 23 MB.
8. (2026-12-18) Tô hình giữ viền mờ `guideStroke` (đường để bé tô theo); chỉ ẩn đường kẻ vở.

## Constraints
- Như MVP: chạm ≥ 64, spacing ≥ 16, ≤ 3 lựa chọn, sai không gắt, file < 200 dòng, kebab-case, logic thuần có jest test.
- Không thêm dependency. Không chạy script trong gói data. 0 bên thứ ba, CSP giữ nguyên.
- `PROGRESS_VERSION` giữ 1 (chỉ thêm key trong record có sẵn).

## Rủi ro chính
| Rủi ro | Xử lý ở |
|---|---|
| Quên thêm id hình vào `getKnownContentIds()` → xóa tiến độ mỗi lần mở app | P1 (test bắt buộc) |
| `getChoiceGames()` chỉ loại `trace` → trò lạ hiện thành thẻ lỗi ngay khi import | P1 (allow-list, cùng commit import) |
| Rollback sau khi bé học hình → bản cũ xóa tiến độ và sticker hình | P5 (sao lưu, ghi docs) |
| Kéo thả xung đột với ScrollView/Safari | P4 (spike trước) |

## Unresolved Questions
- Project claude.ai (`chan_018S4jAJVQNupZghd3c28nRd`) chưa đọc được. Có yêu cầu nào ngoài gói 1612 không?
- `completeAt` cho hình (đề xuất 0,95): chốt sau QA iPad P2.
- P3: chi tiết tròn nhỏ trong ảnh (núm cửa, quả châu, cửa sổ mái) khi hỏi hình tròn có cần loại?
- P3: Nghe chọn hình và Tìm đồ vật ghi chung khóa `confusions` (báo cáo gộp 2 kỹ năng) — tách không?
- P3: kiểm PWA cài thật (standalone) offline chưa làm.
- P2: thứ tự audio màn tô hình (câu hướng dẫn trước hay tên hình trước?).
- P2: chấp nhận nhấc tay → dễ đạt 3 sao; giữ hay siết lại sau QA?

**Việc còn lại (bắt buộc hoàn thành để kết thúc plan):** QA iPad P2, P3, P4 (spike kéo thả + 7 tranh, trên preview) và chốt `SHAPE_COMPLETE_AT` → P5 (hardening, QA iPad, phát hành, docs). Phase 2 và 4 chưa xong cho đến khi QA iPad pass.

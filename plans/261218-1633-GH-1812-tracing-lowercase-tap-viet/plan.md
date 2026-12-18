---
title: "Tô chữ thường mẫu Tập viết lớp 1 + râu ơ/ư từ trên xuống (data v1.5.0)"
description: "Import data 1812, chọn khung ô li + tolerance theo trace.guides của từng glyph, co nét/chấm/mũi tên/tay ×0.6 cho chữ thường, khung 9 dòng ô li."
status: in-progress
priority: P1
effort: 4h
issue: 1812
branch: main
tags: [tracing, content, letters, ux]
created: 2026-12-18
---

# Tô chữ thường mẫu Tập viết lớp 1 (data v1.5.0)

## Overview
Data v1.5.0 (`data-source/abc-app-data-1812.zip`) vẽ lại 29 chữ thường theo mẫu Tập viết lớp 1 (ô li riêng `guidesLower`, 48 điểm/nét, `toleranceLower = 8`). Râu ơ/ư/Ơ/Ư đã đảo chiều sẵn trong data, viết từ trên xuống. App hiện vẽ cứng 1 bộ `guides` và dùng 1 `rules` cho cả bài, nên cần chọn khung và luật theo `trace.guides` của từng glyph.
Nguồn: [brainstorm](../reports/brainstorm-261218-1633-GH-1812-tracing-lowercase-tap-viet.md) (quyết định D1–D3).

## Phases
| # | Phase | Status | Effort | Link |
|---|-------|--------|--------|------|
| 1 | Import data + types + guide set theo round + rules theo glyph + tests | Done | 2h | [phase-01](./phase-01-import-data-and-per-glyph-guides-and-rules.md) |
| 2 | Canvas: khung 9 dòng ô li, co ×0.6 nét/chấm/mũi tên/tay + docs + QA máy thật | Code xong, chờ QA máy thật | 2h | [phase-02](./phase-02-lowercase-canvas-guides-and-glyph-scale.md) |

## Quyết định chốt
- D1: `LOWER_GLYPH_SCALE = 0.6` ở app, áp cho glyph có `guides = 'guidesLower'`.
- D2: tolerance chữ thường: normal = `toleranceLower` (8), easy = `round(toleranceLower × toleranceEasy / tolerance)` (11).
- D3: ô li: 7 dòng phụ mảnh màu `guideLines`, `base` + `mid` nét liền đậm màu `#F2B8CC` (thêm token).

## Dependencies
- Plan [261218-1620-trace-round-transition-delay](../261218-1620-trace-round-transition-delay/plan.md) còn in-progress (QA iPad) và cũng sửa `use-trace-lesson.ts` / `trace-board.tsx`. Cần commit hoặc gộp plan đó trước khi bắt đầu phase 1 để tránh conflict.
- Phase 2 phụ thuộc phase 1 (`TraceRound.guides`, `view.guides`).

## Success criteria
- Toàn bộ test xanh (all-glyphs 69 glyph chạy rules theo glyph), typecheck + lint sạch.
- Chữ thường hiện ô li 9 dòng, nét khuyết b/h/k/l/g/y và lòng e/a không bị lấp.
- Râu ơ/ư/Ơ/Ư bắt đầu ở đỉnh; tô ngược không được tính.
- Chữ hoa, số, hình khối hiển thị như trước.

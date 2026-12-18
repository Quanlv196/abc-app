---
title: "Giảm delay chuyển vòng tô và sang màn hoàn thành"
description: "Bỏ timer cố định 2s/3s, chờ theo độ dài lời khen, vòng cuối chỉ sfx, thêm hiệu ứng nảy khi xong vòng, preload ảnh màn 09."
status: in-progress
priority: P2
effort: 40m
branch: main
tags: [fix, ux, tracing, pwa]
created: 2026-12-18
---

# Giảm delay chuyển vòng tô

## Overview
Lỗi: tô xong chữ thường thì phải chờ mới sang chữ in hoa, xong chữ in hoa lại chờ tiếp mới sang màn 09. Trên iPad Safari (PWA) cảm giác như bị lag. Nguyên nhân là timer cứng `ROUND_DONE_MS=2000` và `LESSON_DONE_MS=3000` trong `use-trace-lesson.ts`, trong khi bảng tô đứng yên suốt thời gian chờ. Không phải do load chậm, nên **không dùng spinner**.
Nguồn: [brainstorm](../reports/brainstorm-261218-1620-trace-round-transition-delay.md).

## Phases
| # | Phase | Status | Effort | Link |
|---|-------|--------|--------|------|
| 1 | Timer theo độ dài lời khen + vòng cuối chỉ sfx + test | Done | 20m | [phase-01](./phase-01-adaptive-round-delay-and-sfx-only-last-round.md) |
| 2 | Hiệu ứng nảy khi xong vòng + preload ảnh màn 09 + QA iPad | In progress (code xong, chờ QA iPad) | 20m | [phase-02](./phase-02-round-done-bounce-and-lesson-done-image-preload.md) |

## Kết quả mong đợi
| Chuyển | Trước | Sau |
|---|---|---|
| Thường → in hoa | 2000ms, đứng yên | 1410–2000ms (theo lời khen, đo thực tế), có hiệu ứng nảy |
| Vòng cuối → màn 09 | 3000ms, đứng yên | ~800ms, có hiệu ứng nảy |

## Dependencies
- P1 và P2 độc lập về file (P2 chỉ sửa `trace-board.tsx` cộng thêm 1 lời gọi preload trong hook). Nên làm P1 trước để QA cả hai cùng lúc.
- Không đổi content JSON, không đổi `trace-lesson-session.ts`.

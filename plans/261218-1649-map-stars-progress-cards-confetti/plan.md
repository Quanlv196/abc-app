---
title: "Sao 1–3 trên bản đồ, thẻ tiến độ 2 cột, confetti rơi"
description: "Hiện bestStars (1–3) trên tile chữ/số/hình, thẻ tiến độ PH wrap 2/hàng trên điện thoại, thay ảnh confetti bằng hiệu ứng tung hoa rơi."
status: in-progress
priority: P2
effort: 3h
branch: main
tags: [frontend, ui, mobile, pwa]
created: 2026-12-18
---

# Sao 1–3 · thẻ tiến độ · confetti rơi

## Overview
3 thay đổi UI độc lập, **không đổi schema progress** (`bestStars` đã có sẵn trong `profile.lessons`). Nguồn: [brainstorm](../reports/brainstorm-261218-1649-map-stars-progress-cards-falling-confetti.md).

## Phases
| # | Phase | Status | Effort | Link |
|---|-------|--------|--------|------|
| 1 | Sao 1–3 trên tile chữ/số/hình | done | 1h | [phase-01](./phase-01-star-rating-on-map-tiles.md) |
| 2 | Thẻ tiến độ PH wrap 2/hàng | done | 20m | [phase-02](./phase-02-progress-cards-wrap-on-phone.md) |
| 3 | Confetti rơi màn 09 & 13 | done | 1.5h | [phase-03](./phase-03-falling-confetti-celebration.md) |

Các phase không phụ thuộc nhau → làm tuần tự theo thứ tự hoặc song song (file không chồng lấn).

## Quyết định đã chốt
- Sao = `bestStars` (chỉ tăng), không thêm `lastStars`.
- Thẻ thứ 3 trên điện thoại giãn full width; iPad giữ 3/hàng (không breakpoint).
- Confetti 1–2 đợt ~3–4s rồi dừng, tắt khi Reduce Motion, áp dụng cả 2 màn qua 1 component chung.
- Asset PNG confetti cũ giữ nguyên trong content (follow-up riêng).

## Definition of done
- `npx tsc --noEmit`, `npm run lint`, `npm test` pass.
- Kiểm tra tay: điện thoại 360px + iPad (web PWA và native nếu có).

## Kết quả (2026-12-18)
- Code xong 3 phase; tsc 0 lỗi, eslint 0 lỗi, jest 52 suite / 820 test pass (thêm 6 test confetti).
- Review: không lỗi chặn; đã sửa L1 (`aria-hidden` cho web), L2 (gap tiêu đề cấp hình), L3 (+150 ms trước khi gỡ confetti). [report](./reports/code-reviewer-261218-1700-stars-cards-confetti.md)
- Lệch plan: `STAT_MIN_WIDTH` 128 (không phải 140) để màn 320 px vẫn 2/hàng; bỏ ảnh confetti khỏi preload web.
- Còn chờ: QA tay trên điện thoại + iPad PWA + Reduce Motion; follow-up xoá asset `confetti-burst.png` / field `confetti` khỏi content.

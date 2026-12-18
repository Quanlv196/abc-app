# Phase 02 — Thẻ tiến độ PH wrap 2/hàng trên điện thoại

## Context
- [brainstorm](../reports/brainstorm-261218-1649-map-stars-progress-cards-falling-confetti.md) §2
- `src/features/parent-report/progress-overview.tsx` — `stats` row + `stat { flex: 1 }`

## Overview
Priority P2 · done (QA máy thật còn chờ). 3 thẻ `flex:1` quá hẹp trên điện thoại → label "Hình dạng" xuống dòng.

## Key insights
- Yoga (native) và RN-web đều hỗ trợ `flexWrap` + `flexGrow` + `flexBasis` → tự ra 3/hàng khi rộng, 2+1 khi hẹp; thẻ thứ 3 tự giãn full width. Không cần `useWindowDimensions`.
- `ScreenContainer` giới hạn cột nội dung max 600px → iPad: 3×140 + 2×gap ≤ 600 ✔; điện thoại 360px (trừ padding ~2×24) ≈ 312px: 2×140 + gap ✔, 3 thẻ ✘ → wrap.

## Related files
- Sửa: `src/features/parent-report/progress-overview.tsx`

## Implementation steps
1. `styles.stats`: `{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }`.
2. `styles.stat`: bỏ `flex: 1`, thêm `flexGrow: 1, flexBasis: STAT_MIN_WIDTH` với `const STAT_MIN_WIDTH = 140; // 2 per row on phones, 3 on iPad`.
3. Label `AppText` trong `StatCard`: thêm `numberOfLines={1}`.
4. Đo lại padding thật của `ScreenContainer` (`spacing.*`) để chắc 140 cho đúng 2/hàng ở 360px và 3/hàng ở iPad portrait; chỉnh số nếu cần (ghi comment phép tính).

## Todo
- [x] Wrap + flexBasis
- [x] numberOfLines
- [ ] Kiểm tra 320/360/390px + iPad

## Success criteria
- 360px: Chữ cái | Số trên hàng 1, Hình dạng full width hàng 2; không chữ nào xuống dòng.
- iPad: 3 thẻ/hàng như cũ.
- 320px (iPhone SE 1): vẫn 2/hàng hoặc 1/hàng, không vỡ layout.

## Risks
- Phone ngang (≥ ~470px) sẽ thành 3/hàng — chấp nhận (đủ rộng).

## Security
Không có.

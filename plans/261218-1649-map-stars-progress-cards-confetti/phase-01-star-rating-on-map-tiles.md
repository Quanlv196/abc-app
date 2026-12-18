# Phase 01 — Sao 1–3 trên tile chữ/số/hình

## Context
- [brainstorm](../reports/brainstorm-261218-1649-map-stars-progress-cards-falling-confetti.md) §1
- `src/features/progress/progress-types.ts` — `lessons[id].bestStars: 1|2|3`
- `src/features/learning-map/learning-map.tsx:36` — đang vẽ 1 icon sao cố định
- `src/features/shapes/shape-tile.tsx:37` — đang vẽ tick xanh

## Overview
Priority P2 · done (QA máy thật còn chờ). Chỉ đổi UI: đọc `bestStars` sẵn có, hiện 3 ô sao (đầy/rỗng) cho mục đã học.

## Key insights
- `buildMapNodes` (có test) chỉ cần Set id đã học → **giữ nguyên**; truyền sao qua lookup `starsOf(id)` để không đụng test/logic map.
- Tile chữ/số chỉ 64px (`sizes.touchMin`) → không đủ chỗ 3 sao ở góc; đặt dải sao đè mép dưới tile.
- Dữ liệu cũ đã có `bestStars` đúng → hiện đúng ngay, không migrate.

## Architecture
```
LearningMapScreen ──lessons──▶ starsOf(id) = lessons[id]?.bestStars
   └─ LearningMap(nodes, starsOf) └─ MapTile(node, stars) └─ <StarRating value size=14/>
ShapesMapScreen ──starsOf──▶ ShapeLevelSection ──▶ ShapeTile(stars) └─ <StarRating size=20/>
```

## Related files
- Tạo: `src/design-system/components/star-rating.tsx`
- Sửa: `src/features/learning-map/learning-map.tsx`, `learning-map-screen.tsx`, `src/features/shapes/shape-tile.tsx`, `shape-level-section.tsx`, `src/app/(child)/shapes/index.tsx`

## Implementation steps
1. `star-rating.tsx`:
   ```tsx
   import type { LessonStars } from '@/features/progress/progress-types';
   export function StarRating({ value, size }: { value: LessonStars; size: number }) {
     return (
       <View style={styles.row} accessible={false}>
         {[1, 2, 3].map((n) => (
           <AppIcon key={n} name="star" size={size} color={n <= value ? colors.yellow : colors.lineSoft} />
         ))}
       </View>
     );
   }
   // row: flexDirection 'row', gap 1, nền trắng bo pill + padding nhỏ để nổi trên tile
   ```
   (design-system import `LessonStars` từ features: nếu lint/boundary cấm → dùng `value: 1 | 2 | 3` inline.)
2. `learning-map.tsx`:
   - `LearningMap` thêm prop `starsOf: (id: string) => LessonStars | undefined`.
   - `MapTile` nhận `stars`; khi `node.status === 'learned' && stars` → render `<View style={styles.stars}><StarRating value={stars} size={14} /></View>` thay icon cũ.
   - `styles.stars`: `position: 'absolute', bottom: -10, alignSelf: 'center'`.
   - Grid: tách `rowGap` lớn hơn (vd. `GAP + 8`) để dải sao không chạm hàng dưới; giữ `columnGap: GAP` (công thức `gridColumns` chỉ dùng gap ngang → không đổi).
   - `accessibilityLabel`: learned → `` `${node.label}, ${stars} trên 3 sao` ``.
3. `learning-map-screen.tsx`: truyền `starsOf={(id) => lessons?.[id]?.bestStars}`.
4. Shapes:
   - `ShapeLevelSection` thêm prop `starsOf`, truyền `stars={starsOf(shape.id)}` xuống `ShapeTile`.
   - `ShapeTile`: bỏ khối tick xanh + style `tick`; learned → dải `StarRating size={20}` absolute `top: -12`, căn giữa (hoặc trên phải nếu đẹp hơn). Cập nhật a11y label và comment đầu file ("tick" → "sao").
   - `shapes/index.tsx`: truyền `starsOf={(id) => lessons?.[id]?.bestStars}`.
5. Cập nhật comment đầu `learning-map.tsx` (Figma "Learned white + star" → 1–3 sao).

## Todo
- [x] Tạo `StarRating`
- [x] Map chữ/số hiện 1–3 sao + row gap
- [x] Tile hình thay tick bằng sao
- [x] a11y labels
- [x] tsc + lint + test

## Success criteria
- Mục 1/2/3 sao hiện đúng số sao đầy, ô còn lại màu `lineSoft`; mục chưa học không có sao; tile current vẫn cam.
- Không chồng/cắt dải sao ở màn 360px và iPad.
- `map-node-layout.test.ts` không cần sửa.

## Risks
- Dải sao bị `overflow` cắt nếu cha có `overflow: hidden` → kiểm tra `PressScalePressable`.
- Sao vàng trên nền cam (tile current) không xảy ra vì current = chưa học.

## Security
Không có (chỉ đọc state local).

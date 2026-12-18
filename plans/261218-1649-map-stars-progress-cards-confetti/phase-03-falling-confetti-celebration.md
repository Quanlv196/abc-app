# Phase 03 — Confetti rơi (màn 09 & 13)

## Context
- [brainstorm](../reports/brainstorm-261218-1649-map-stars-progress-cards-falling-confetti.md) §3
- `src/design-system/components/confetti-burst.tsx` — ảnh PNG scale/fade (bỏ)
- `src/app/(child)/lesson-complete.tsx:100`, `src/app/(child)/stickers/new.tsx:103` — 2 chỗ gọi
- `src/design-system/components/screen-container.tsx` — nội dung nằm trong `ScrollView`, max width 600

## Overview
Priority P2 · done (QA máy thật còn chờ). Thay ảnh confetti zoom bằng ~36 mảnh màu rơi từ trên xuống, 1–2 đợt, ~3–4s rồi dừng.

## Key insights
- Layer hiện nằm trong view nội dung (trong ScrollView, cột 600px) → phải phủ **toàn màn hình** → thêm prop `overlay?: ReactNode` cho `ScreenContainer`, render cuối cùng, `absoluteFill`, `pointerEvents: 'none'`.
- Reanimated đã dùng sẵn; ≤40 `Animated.View` ổn cả native và web (web chạy rAF JS). Không dùng Skia/Lottie.
- Random phải tạo 1 lần (`useMemo`) để re-render không nhảy mảnh; tách hàm pure nhận `random` inject để test được.

## Architecture
```
falling-confetti-pieces.ts (pure)  makeConfettiPieces(count, random) → Piece[]
   Piece { x: 0..1, size, shape: 'rect'|'dot', color, delay, duration, rotateTo, drift }
falling-confetti.tsx               <FallingConfetti /> : useReducedMotion → null
   ├ useWindowDimensions → height/width
   ├ pieces.map(<ConfettiPiece/>)  translateY -20→height+20, translateX drift, rotate
   └ setTimeout(maxDelay+maxDuration) → unmount (done state)
ScreenContainer overlay prop  ← lesson-complete / stickers/new truyền <FallingConfetti />
```

## Related files
- Tạo: `src/design-system/components/falling-confetti-pieces.ts`, `falling-confetti-pieces.test.ts`, `falling-confetti.tsx`
- Sửa: `screen-container.tsx`, `lesson-complete.tsx`, `stickers/new.tsx`
- Xoá: `confetti-burst.tsx` (sau khi bỏ 2 chỗ gọi; grep chắc không còn import)

## Implementation steps
1. `falling-confetti-pieces.ts`:
   ```ts
   const PALETTE = [colors.orange, colors.yellow, colors.blue, colors.green, colors.pink] as const;
   export const CONFETTI_COUNT = 36;
   export function makeConfettiPieces(count = CONFETTI_COUNT, random: () => number = Math.random): ConfettiPiece[] {
     return Array.from({ length: count }, (_, i) => ({
       x: random(),                                  // fraction of screen width
       size: 8 + Math.round(random() * 6),
       shape: i % 3 === 0 ? 'dot' : 'rect',
       color: PALETTE[i % PALETTE.length],
       delay: (i % 2) * 600 + Math.round(random() * 600),   // 2 waves: 0–600, 600–1200ms
       duration: 2200 + Math.round(random() * 1000),        // ends ≤ ~4.2s
       rotateTo: (random() < 0.5 ? -1 : 1) * (180 + random() * 360),
       drift: (random() - 0.5) * 80,                 // px sideways
     }));
   }
   export const confettiTotalMs = (p: readonly ConfettiPiece[]) => Math.max(...p.map((x) => x.delay + x.duration));
   ```
2. Test: count đúng; mọi `x∈[0,1]`, `delay≤1200`, `duration∈[2200,3200]`; màu thuộc palette; `random` cố định → output cố định.
3. `falling-confetti.tsx`:
   - `ConfettiPiece`: `useSharedValue(0)` → `withDelay(delay, withTiming(1, { duration, easing: Easing.in(Easing.quad) }))`; style `translateY: -20 + p*(height+40)`, `translateX: x*width + drift*p`, `rotate: ${rotateTo*p}deg`, `opacity` giảm ở 10% cuối. rect = `size×size*1.6`, dot = tròn.
   - `FallingConfetti`: `useReducedMotion()` true → `null`; `pieces = useMemo(makeConfettiPieces, [])`; `done` state + `setTimeout(confettiTotalMs)` (clear khi unmount) → `null`.
   - Container: `StyleSheet.absoluteFill`, `pointerEvents: 'none'`, `overflow: 'hidden'`, `accessibilityElementsHidden`/`importantForAccessibility="no-hide-descendants"`.
4. `ScreenContainer`: thêm `overlay?: ReactNode`; render sau ScrollView + footer: `{overlay}` (component tự absoluteFill). Ghi doc comment.
5. `lesson-complete.tsx`: bỏ `ConfettiBurst` khỏi `center`; truyền `overlay={<FallingConfetti />}`. Giữ điều kiện cũ? Không cần `lessonDone.confetti` nữa — luôn hiện. Khi quay lại từ màn quà (`celebrated.current`) **không** chạy lại: render overlay chỉ khi `!returned` (đã có state).
6. `stickers/new.tsx`: bỏ `ConfettiBurst` trong `stage`, truyền `overlay={<FallingConfetti />}`.
7. Xoá `confetti-burst.tsx`; `grep -r ConfettiBurst src` = 0. Cập nhật comment đầu 2 màn ("confetti" → "confetti rơi").
8. Không động vào content JSON / asset PNG (follow-up).

## Todo
- [x] Hàm pure + test
- [x] FallingConfetti + reduce motion + tự unmount
- [x] ScreenContainer `overlay`
- [x] Gắn vào màn 09 & 13, xoá ConfettiBurst
- [x] tsc + lint + test
- [ ] Test tay: iPad web PWA, điện thoại, Reduce Motion bật

## Success criteria
- Mở màn 09/13: mảnh màu rơi từ mép trên qua toàn màn hình, 2 đợt, dừng ≤ ~4.5s, không còn ảnh confetti zoom.
- Nút "Tiếp tục"/"Mở quà" bấm được trong lúc confetti rơi.
- Quay lại 09 từ màn quà: không rơi lại.
- Reduce Motion bật: không có confetti.
- Không giật trên iPad đời cũ (nếu giật: giảm `CONFETTI_COUNT` xuống 24).

## Risks
- `useReducedMotion` trên web: Reanimated đọc `prefers-reduced-motion` — xác nhận trong docs bản 4.7 (`docs-seeker` nếu cần).
- `overlay` đặt sai thứ tự sẽ che footer cho touch → bắt buộc `pointerEvents: 'none'` trên container.
- Xoay màn hình giữa chừng: dùng `useWindowDimensions` trong style → tự cập nhật.

## Security
Không có.

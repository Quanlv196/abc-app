# Phase 02 — Hiệu ứng nảy khi xong vòng + preload ảnh màn 09

## Context Links
- `src/features/tracing/trace-board.tsx` (66 dòng; `view.roundDone` có sẵn trong `TraceLessonView`)
- `src/design-system/components/confetti-burst.tsx`: mẫu Reanimated `useSharedValue` + `withSpring` đã chạy ổn trên web
- `src/app/(child)/lesson-complete.tsx`: ảnh `lessonDone.confetti.png`, `badges[0].png`, `image.png`, `starImages[stars].png`
- `src/content/asset-registry.generated.ts` (`getAsset(path)` trả về module id); `expo-asset` đã được dùng ở `offline-readiness.web.ts`
- `workbox-config.cjs`: precache `png`, nên trên PWA ảnh đã nằm sẵn trong cache. Preload chủ yếu giúp tải sớm khi chưa có SW và giải mã ảnh trước.

## Overview
Priority P2 · Status In progress (code xong, chờ QA iPad Safari PWA). Làm cho lúc chờ trông như đang ăn mừng chứ không như bị lag, và màn 09 hiện đủ ảnh ngay khi vào.

## Requirements
- Khi `view.roundDone` chuyển từ false sang true: bảng tô nảy scale 1 → 1.08 → 1 (khoảng 400ms). Không chặn input; session đã bỏ qua input khi glyph xong (`evaluator.state.finished`).
- Thực tế (sau review H1): `withTiming` 140ms lên 1.08 + 260ms về 1, thay spring vì spring underdamped ~10s làm lệch toạ độ touch trên web. Khi `roundDone` false: `cancelAnimation` + reset scale = 1.
- Animate `Animated.View` bọc ngoài, **không** animate bên trong Skia canvas. Không đổi kích thước layout (chỉ dùng transform).
- Preload ảnh màn 09 một lần khi vào vòng cuối (`view.round === lastRound`), kể cả bài chỉ có 1 vòng (hình). Lỗi prefetch thì bỏ qua và ghi `diag`.

## Architecture
```tsx
// trace-board.tsx
const bounce = useSharedValue(1);
useEffect(() => {
  if (view.roundDone) bounce.set(withSequence(withSpring(1.08, { damping: 8 }), withSpring(1)));
}, [view.roundDone, bounce]);
const bounceStyle = useAnimatedStyle(() => ({ transform: [{ scale: bounce.get() }] }));
// <Animated.View style={[styles.card, bounceStyle]}> thay <View style={styles.card}>
```
```ts
// src/features/feedback/preload-lesson-done-images.ts (mới)
import { Asset } from 'expo-asset';
import { Image } from 'expo-image';
/** Warm screen 09's pictures while the last glyph is traced, so they appear together. */
export function preloadLessonDoneImages(): void {
  const set = getFeedback().sets.lessonDone;
  const paths = [set?.confetti?.png, set?.badges?.[0]?.png, set?.image?.png, ...Object.values(set?.starImages ?? {}).map((i) => i.png)];
  const uris = paths.flatMap((p) => { const m = p ? getAsset(p) : undefined; return m === undefined ? [] : [Asset.fromModule(m).uri]; });
  Image.prefetch(uris).catch((e: unknown) => diag('lesson-done prefetch failed', e));
}
```
Gọi từ `use-trace-lesson.ts` trong `useEffect` theo dõi `view.round`: `if (session.isLastRound()) preloadLessonDoneImages();` (chạy 1 lần nhờ ref guard).

> Snippet trên là thiết kế ban đầu (spring). Code thật dùng `withTiming` như mục Requirements.

## Related Code Files
- Sửa: `src/features/tracing/trace-board.tsx`, `src/features/tracing/use-trace-lesson.ts`
- Tạo: `src/features/feedback/preload-lesson-done-images.web.ts` (thật, web) + `src/features/feedback/preload-lesson-done-images.ts` (no-op native)
- Xóa: không

## Implementation Steps
1. Kiểm tra kiểu của `lessonDone` (`content-types`/`feedback` types) để lấy đúng field (`confetti`, `badges`, `image`, `starImages`).
2. Viết `preloadLessonDoneImages` (dưới 40 dòng). Kiểm tra `Image.prefetch` của expo-image trên web nhận `string[]` (docs-seeker nếu chưa chắc).
3. Thêm hook gọi preload trong `use-trace-lesson.ts` (dùng ref để chỉ gọi 1 lần).
4. Thêm hiệu ứng nảy vào `trace-board.tsx` (file vẫn dưới 100 dòng).
5. `tsc` / `jest` / `lint`; `npm run build:web:prod` rồi `serve:dist`, smoke trên Chrome: Network tab thấy request ảnh màn 09 (hoặc SW cache hit) khi bắt đầu vòng in hoa.
6. **QA iPad Safari (PWA)**: tô chữ `a` (thường → in hoa), số, hình (1 vòng); cảm nhận thời gian chuyển, hiệu ứng nảy mượt, ảnh màn 09 hiện cùng lúc; rời màn khi đang nảy thì không bị điều hướng muộn.

## Todo List
- [x] `preload-lesson-done-images.web.ts` + `.ts` (no-op native); log khi prefetch resolve false, lỗi 1 asset không làm hỏng lô
- [x] Gọi preload khi vào vòng cuối
- [x] Hiệu ứng nảy trong `trace-board.tsx`
- [x] tsc / jest / lint / build:web pass (precache 22.2 MB, CSP ok). Chưa chạy `build:web:prod` + `serve:dist`; smoke Network tab đã xác nhận prefetch ảnh màn 09
- [ ] QA iPad Safari (PWA): tô `a` (thường → in hoa), số, hình (1 vòng); nét đầu vòng 2 tô ngay ở góc phải dưới; ảnh màn 09 hiện cùng lúc; rời màn khi đang nảy không điều hướng muộn. **Bắt buộc hoàn thành để đóng phase.**
- [ ] Cập nhật `docs/project-changelog.md` (giao docs-manager)

## Success Criteria
- Có phản hồi hình ảnh ngay khi tô xong mỗi vòng (≤ 100ms sau `glyphDone`).
- Màn 09 hiện đủ 4 ảnh cùng lúc trên iPad Safari.
- Không giật khung khi nảy (Skia canvas không bị remount: `TracingCanvasHost` giữ nguyên vị trí trong tree).

## Risk Assessment
- Đổi `View` thành `Animated.View` quanh `WithSkiaWeb`: không làm remount (cùng vị trí trong tree, chỉ đổi type ở lớp card). **Cảnh báo**: đổi type component **sẽ** remount con trong lần render đầu sau khi sửa code; với người dùng thì chỉ là component mới từ đầu, không vấn đề. Phải giữ nguyên type qua các lần render (không render có điều kiện View/Animated.View).
- `Asset.fromModule(m).uri` trên native trả về URI dev server hoặc file nội bộ, nên prefetch vẫn hợp lệ. Nếu lỗi thì chỉ log, không crash.

## Security Considerations
Không ảnh hưởng; chỉ tải asset nội bộ cùng origin, CSP không đổi.

## Next Steps
Commit `fix: shorten trace round transitions and celebrate finished glyph`, cập nhật changelog.

# Phase 02: Khung ô li 9 dòng + co ×0.6 nét/chấm/mũi tên/tay cho chữ thường

## Context Links
- [plan.md](./plan.md) · [phase-01](./phase-01-import-data-and-per-glyph-guides-and-rules.md) · [brainstorm](../reports/brainstorm-261218-1633-GH-1812-tracing-lowercase-tap-viet.md)
- Tham chiếu hình: `preview-strokes.png` trong zip (dòng kẻ base/mid `#F2B8CC` dày 0.7, dòng phụ 0.4)

## Overview
- Priority: P1 · Status: Code xong, chờ QA · Effort: 2h (gồm QA máy thật)
- Chữ thường cao 22 đơn vị, nhưng nét đang dày 9, chấm r 4.5, mũi tên 16, tay ×1.5 → lấp nét khuyết. Phase này co mọi thứ theo `glyphScale` và vẽ khung theo `view.guides`.

## Key Insights
- Các chỗ dùng kích thước cố định: `tracing-canvas.tsx` (width của guideStroke/childStroke/ink, mảnh tiến độ, dot `width*0.6`, arrow `strokeWidth 1.6`), `glyph-paths.ts` (`ARROW`), `hint-hand-animation.ts` (`HAND_SCALE`), `start-dot-overlay.tsx` (`radius`).
- Hiện `showGuides` truyền từ `app/(child)/trace/[id].tsx` → có thể bỏ, dùng `view.guides` (shape = null).
- `const { guides } = getTracing()` ở module scope → đổi sang chọn theo prop.

## Requirements
- Functional: `guidesLower` → 9 dòng (`lines`). `base` và `mid` nét liền màu `#F2B8CC` dày 0.7, 7 dòng còn lại màu `guideLines` nét đứt dày 0.4. `guides` vẽ y như cũ. `null` thì không vẽ dòng.
- Functional: `glyphScale = 0.6` khi `guides === 'guidesLower'`, còn lại 1. Áp cho mọi độ dày nét, bán kính chấm bắt đầu, mũi tên và tay gợi ý.
- Non-functional: 1 hằng số `LOWER_GLYPH_SCALE` (đặt ở `trace-types.ts`) và 1 helper `glyphScaleFor(guides)`. Không nhân hằng số rải rác. Mỗi file < 200 dòng.

## Architecture
```ts
// trace-types.ts
export const LOWER_GLYPH_SCALE = 0.6; // chữ thường Tập viết: nét ~5.4 (preview data dùng 6)
export const glyphScaleFor = (g: GuideSetKey | null) => (g === 'guidesLower' ? LOWER_GLYPH_SCALE : 1);

// tracing-canvas.tsx
props: guides: GuideSetKey | null  (thay showGuides)
const k = glyphScaleFor(guides); width = style.childStroke.width * k …
<GuideLines set={guides} />   // tách ra file skia/guide-lines.tsx nếu canvas vượt 200 dòng
buildStartArrow(current, k)   // ARROW.gap/length/head * k
useHintHand(current, showHint, progress, k)  // HAND_SCALE * k
<StartDotOverlay … scale={k} />
```
Token màu: thêm `colors.guideMainLine = '#F2B8CC'` vào `src/design-system/tokens`.

## Related Code Files
- Modify: `src/features/tracing/trace-types.ts`, `src/features/tracing/skia/tracing-canvas.tsx`, `src/features/tracing/skia/glyph-paths.ts`, `src/features/tracing/skia/hint-hand-animation.ts`, `src/features/tracing/start-dot-overlay.tsx`, `src/features/tracing/trace-board.tsx`, `src/features/tracing/tracing-canvas-host*.tsx` (nếu có forward props), `src/app/(child)/trace/[id].tsx`, `src/design-system/tokens*`, `docs/project-changelog.md`, `docs/system-architecture.md`
- Create: `src/features/tracing/skia/guide-lines.tsx` (chỉ khi canvas > 200 dòng)
- Delete: không

## Implementation Steps
1. Thêm `LOWER_GLYPH_SCALE`, `glyphScaleFor` vào `trace-types.ts` cùng unit test nhỏ.
2. Thêm token `guideMainLine`.
3. `GuideLines({ set })`: với `guidesLower`, lặp `lines`, `y === base || y === mid` thì vẽ nét liền token dày 0.7, còn lại vẽ nét đứt `guideLines` dày 0.4. Với `guides` giữ nguyên code cũ.
4. Canvas: thay `showGuides` bằng `guides`. Nhân `k` cho width ở guideStroke, childStroke, mảnh tiến độ, ink, dot và strokeWidth mũi tên.
5. `buildStartArrow(stroke, k = 1)` nhân `ARROW.*` với k. `useHintHand(…, k = 1)` nhân `HAND_SCALE` với k. Khi tính translate phải dùng HAND_SCALE đã nhân k để đầu ngón tay vẫn trùng điểm.
6. `StartDotOverlay`: nhận `scale` và nhân với `radius`. Font số thứ tự (nếu có) cũng nhân theo.
7. `TraceBoard`: bỏ prop `showGuides`, lấy `view.guides` truyền xuống. Sửa `[id].tsx`. Board size giữ nguyên vì khóa theo round như hiện tại.
8. Kiểm tra web (`tracing-canvas-host.web.tsx`) vẫn forward đủ props.
9. Docs: changelog (content 1.5.0: chữ thường Tập viết lớp 1, râu ơ/ư từ trên xuống, ô li 9 dòng, tolerance chữ thường) và system-architecture mục tracing (guide set theo glyph, glyphScale).
10. QA trên máy thật (phone nhỏ nhất + iPad, PWA Safari):
    - a, e, o, b, l, h, k, g, y: lòng chữ và nét khuyết không bị lấp; chấm bắt đầu không che mất nét.
    - ơ, ư, Ơ, Ư: chấm râu ở đỉnh, mũi tên hướng xuống; tô được, tô ngược không được.
    - a, g, q, h, k, m, n: auto-continue nét 2 (start nét 2 cách 85% nét 1 chỉ 1,6–10 đơn vị ở h, k, m, n) không nháy/reset khó chịu. Nếu có: co `startRadius` riêng cho auto-continue (`trace-evaluator.ts`).
    - Chữ số trên chấm bắt đầu (~9 px ở phone 375 px) đọc được; nếu không: bán kính tối thiểu theo px.
    - Chế độ dễ: chữ thường dễ hơn nhưng không thể tô bừa.
    - Chữ hoa, số, hình khối không đổi.
11. Chạy test, typecheck, lint.

## Todo List
- [x] LOWER_GLYPH_SCALE + glyphScaleFor + test
- [x] Token guideMainLine
- [x] GuideLines theo guide set
- [x] Canvas co nét theo k, bỏ showGuides
- [x] Arrow + hand + start dot theo k
- [x] TraceBoard / [id].tsx / web host
- [x] Docs changelog + architecture
- [ ] QA phone nhỏ + iPad (thêm h, k, m, n: auto-continue; chữ số trên chấm ~9 px)
- [x] test + typecheck + lint xanh

## Success Criteria
- Ảnh chụp chữ thường trên app khớp tinh thần `preview-strokes.png` (ô li, nét không lấp).
- Không regression hiển thị ở chữ hoa, số, hình khối (chụp màn hình trước/sau).

## Risk Assessment
- Chữ nhỏ trên phone (x-height khoảng 65px ở board 320px): không zoom được vì 9 dòng đã phủ 6..94. Nếu bé khó tô, tăng `toleranceLower` qua data, KHÔNG thêm hack trong app.
- Hệ số 0.6 là con số ước lượng: chỉnh sau QA. Đổi 1 hằng số là đủ.
- Tay gợi ý thu nhỏ có thể khó thấy: nếu cần, cho tay dùng hệ số riêng (vd. 0.8). Chỉ quyết sau khi QA.

## Security Considerations
- Không có (chỉ thay đổi UI).

## Next Steps
- Sau QA: cập nhật status plan, chụp màn hình gửi bên data nếu cần chỉnh nét.

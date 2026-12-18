# Brainstorm: 1–3 sao trên bản đồ · thẻ tiến độ 2 cột · confetti rơi

Ngày: 2026-12-18 · Trạng thái: đã chốt, chưa plan

## 1. Số sao 1–3 trên danh sách chữ / số / hình

**Vấn đề:** bé đã học thì luôn hiện 1 sao (chữ/số) hoặc dấu tick xanh (hình) → PH/bé không biết chữ nào chưa thuộc.

**Hiện trạng (điểm mấu chốt):** dữ liệu ĐÃ có. `profile.lessons[id].bestStars` (1|2|3) được tính từ số lỗi tô (`tracing.json` rule: 0 lỗi→3, ≤2→2, còn lại→1) qua `applyLessonResult`. UI chỉ không dùng tới:
- `src/features/learning-map/learning-map.tsx:36` → 1 icon sao cố định
- `src/features/shapes/shape-tile.tsx:37` → tick xanh

**Các hướng đã cân nhắc**
| Hướng | Ưu | Nhược |
|---|---|---|
| **A. bestStars (CHỌN)** | Chỉ đổi UI, 0 đổi schema; dữ liệu cũ hiện đúng ngay; sao chỉ tăng → động lực "chơi lại lấy 3 sao" | Bé quên chữ sau này vẫn giữ sao cao |
| B. lastStars | Phản ánh đúng lần gần nhất | Đổi schema → bump `PROGRESS_VERSION`, migrate, fixture; sao tụt dễ làm bé nản |

**Giải pháp**
- Component mới `src/design-system/components/star-rating.tsx`: 3 ô sao, đầy = `colors.yellow`, rỗng = `colors.lineSoft` (ô rỗng = tín hiệu "còn thiếu sao").
- `LearningMapScreen` / `ShapesMapScreen` lấy `lessons[id]?.bestStars` → truyền xuống tile (giữ `buildMapNodes` như cũ hoặc thêm field `stars?` vào `MapNode`; chọn cách ít đụng test nhất).
- Tile chữ/số 64px: dải 3 sao ~14px nằm đè mép dưới tile (không đặt góc trên phải được vì không đủ chỗ) → có thể cần tăng row gap của grid để sao không chạm hàng dưới.
- Tile hình: thay tick xanh bằng dải sao (~20px/sao, tile rộng nên vừa).
- a11y label: `"a, 2 trên 3 sao"`.
- Tile "new" (chưa học) không hiện sao; tile "current" giữ nền cam.

## 2. Thẻ tiến độ Chữ cái / Số / Hình dạng (màn PH 11)

**Vấn đề:** `progress-overview.tsx` xếp 3 thẻ `flex:1` cùng hàng → trên điện thoại mỗi thẻ ~100px, chữ "Hình dạng" bị xuống dòng.

**Giải pháp (chọn: thẻ thứ 3 full width)**
- `stats`: thêm `flexWrap: 'wrap'`.
- `stat`: bỏ `flex: 1`, dùng `flexGrow: 1` + `flexBasis` ~140px (min width).
- Kết quả tự nhiên, không cần breakpoint: iPad đủ chỗ → 3 thẻ/hàng như cũ; điện thoại → 2 + 1, thẻ thứ 3 giãn full width.
- Thêm `numberOfLines={1}` cho label để chắc chắn không xuống dòng.
- Kiểm tra lại con số 140 với padding thật của `ScreenContainer` trên màn 360px khi implement.

## 3. Màn hoàn thành: confetti rơi từ trên xuống

**Hiện trạng:** `ConfettiBurst` = 1 ảnh PNG scale/fade bằng spring. Dùng ở màn 09 (`lesson-complete.tsx`) và 13 (`stickers/new.tsx`).

**Các hướng**
| Hướng | Đánh giá |
|---|---|
| **A. Reanimated + ~36 `Animated.View` (CHỌN)** | 0 thêm dependency, chạy native + web (PWA), đủ mượt với vài chục mảnh |
| B. Skia particle canvas | Mượt hơn khi >100 mảnh, nhưng phức tạp hơn, trên web phải load CanvasKit; quá mức cần thiết |
| C. Lottie | Thêm lib mới → YAGNI |

**Giải pháp (chọn: 1–2 đợt ~3–4s rồi dừng, áp dụng cả 2 màn)**
- Viết lại `src/design-system/components/confetti-burst.tsx` (giữ tên hoặc đổi `falling-confetti.tsx`, sửa cả 2 chỗ gọi).
- Hàm pure tạo mảnh (tách file để test): x ngẫu nhiên, màu từ tokens (orange/yellow/blue/green/pink…), hình chữ nhật / tròn, delay 0–1200ms (≈2 đợt), duration 2200–3200ms, xoay + trôi ngang nhẹ. Tạo 1 lần bằng `useMemo`.
- Mỗi mảnh: `translateY` từ -20 → chiều cao màn hình (`useWindowDimensions`), `withDelay(withTiming(...))`, không lặp. Hết thời gian → unmount layer.
- Layer `absoluteFill`, `pointerEvents: 'none'`, phải đặt ở cấp màn hình (phủ toàn màn), KHÔNG đặt trong view `center` như ảnh cũ.
- `useReducedMotion()` (Reanimated) → không render.
- Asset PNG confetti trong content (`feedback.json` → `lessonDone.confetti`, sticker `confetti-burst`) không dùng nữa → để nguyên lần này (xoá sẽ đụng content-integrity test); ghi follow-up.

## Rủi ro
- Sao đè mép dưới tile 64px có thể chạm hàng dưới → chỉnh row gap; kiểm tra trên màn hẹp nhất.
- Confetti trên web (PWA iPad cũ): Reanimated web chạy JS rAF → giữ ≤40 mảnh, test máy thật.
- `ScreenContainer` nếu là ScrollView thì layer phải là sibling ngoài cùng, không nằm trong nội dung cuộn.
- Bấm "Tiếp tục" khi confetti đang rơi: layer không nhận touch nên không ảnh hưởng.

## Kiểm chứng
- Bé có lessons 1/2/3 sao → bản đồ chữ, số, hình hiện đúng số sao đầy; chưa học → không sao.
- Dữ liệu cũ (đã chơi trước khi sửa) hiện đúng sao, không cần migrate.
- Màn PH trên điện thoại 360px: 2 thẻ + 1 thẻ full width, không chữ nào xuống dòng; iPad vẫn 3 thẻ/hàng.
- Màn 09 & 13: confetti rơi ~3–4s rồi dừng; bật Reduce Motion → không có confetti.
- Unit test: hàm tạo mảnh confetti (số lượng, khoảng giá trị); `yarn`/`npm test` + typecheck pass.

## File dự kiến đụng
- Mới: `src/design-system/components/star-rating.tsx`, file hàm tạo mảnh confetti + test
- Sửa: `learning-map.tsx`, `learning-map-screen.tsx`, (có thể) `map-node-layout.ts`, `shape-tile.tsx`, `shape-level-section.tsx`, `shapes/index.tsx`, `progress-overview.tsx`, `confetti-burst.tsx`, `lesson-complete.tsx`, `stickers/new.tsx`

## Câu hỏi còn mở
- Có muốn thêm ở màn PH danh sách "Cần ôn lại" (các mục ≤2 sao) không? Hiện coi là ngoài phạm vi (YAGNI).
- Xoá asset PNG confetti cũ ở lần sau?

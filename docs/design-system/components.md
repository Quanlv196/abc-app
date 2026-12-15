# Component catalog

> Cập nhật: 2026-12-15 · Nguồn: `src/design-system/components/` và `src/design-system/` · Token: [tokens.md](./tokens.md)

Component dùng chung cho màn học. Quy tắc: component chỉ nhận props cần thiết (YAGNI). Logic phát âm và rung nằm trong `usePressFeedback`, không lặp ở từng nút.

## 1. Bảng tổng hợp

| Component | File | Props chính | Dùng ở | Ghi chú |
|---|---|---|---|---|
| `AppButton` | `components/app-button.tsx` | `label`, `onPress`, `swatch?`, `icon?`, `silent?` | 01, 02, 04, 05, 07 | Nút pill, `minWidth` 280 × 72, bóng đặc 6 |
| `IconButton` | `components/icon-button.tsx` | `icon`, `onPress`, `accessibilityLabel`, `size?` (mặc định 64) | 02, 03 (nút phụ huynh), 04/05/07 | Nút tròn, icon từ `AppIcon` |
| `StarCounter` | `components/star-counter.tsx` | `stars?` | Header 04/05/07; màn 02, 03 | Pill hiển thị sao |
| `ScreenContainer` | `components/screen-container.tsx` | `children`, `footer?`, `background?`, `decorated?` (true) | Mọi màn | Nền cream, decor, `ScrollView`, cột max 600, footer ghim dưới |
| `ScreenHeader` | `components/screen-header.tsx` | `title` | 04, 05, 07 | Back + tiêu đề + `StarCounter`. Thiếu history thì về `/home` |
| `SpeakerButton` | `components/speaker-button.tsx` | `onPress`, `size?` (96) | 05, 07 (qua `ItemGlyphCard`) | Nút loa đọc lại |
| `ContentImage` | `components/content-image.tsx` | `path`, `size`, `style?`, `accessibilityLabel?` | 01, 02, 03, 05, `/coming-soon`, màn recovery | Ảnh theo path nội dung qua registry. Path lạ: log `diag`, không crash |
| `ProfileAvatar` | `components/profile-avatar.tsx` | `name`, `color`, `size?` (96) | 03 | Vòng màu và chữ cái đầu tên |
| `AppIcon` | `components/app-icon.tsx` | `name`, `size?` (32), `color?` | Nút, header | Icon vector: `back`, `home`, `sound`, `star`, `lock`, `parent`, `pencil`, `plus`, `play`, `check` |
| `PressScalePressable` | `components/press-scale-pressable.tsx` | `onPress?`, `style?`, `accessibilityLabel`, `disabled?`, `silent?`, `children` | Thẻ 02, ô chữ 05, ô map | Pressable animated (scale), vùng chạm = vùng nhìn thấy |
| `AnswerCard` | `components/answer-card.tsx` | `label`, `accessibilityLabel`, `state` (`idle` \| `correct` \| `wrong`), `onPress` | 08 (qua `AnswerChoicesRow`) | Thẻ đáp án cao 124, rộng tối đa 140, viền 5, bóng đặc. Đúng: viền xanh, dấu check, nảy. Sai: viền vàng, mờ, lắc; không đỏ. `silent` (game tự phát âm) |

Ngoài bảng:

| Thành phần | File | Vai trò |
|---|---|---|
| `AppText` | `typography.tsx` | `variant` (theo `typeScale`), `color?`, `align?`. Không cho chọn chữ |
| `usePressFeedback` | `use-press-feedback.ts` | Khi nhấn: `playTapSfx()` (trừ khi `silent`) và haptic `Light` (chỉ native) |

## 2. Hành vi chung

- **Âm khi chạm:** mọi control dùng `PressScalePressable` hoặc `AppButton` đều phát `APP_SOUNDS.tap` (`assets/audio/ui/tap-soft.wav`, tiếng gõ phím mềm do app tự sinh bằng `npm run sounds:ui`; không dùng `sfx.tap` của gói nội dung) qua `usePressFeedback`. Đặt `silent` để tắt âm cho một nút cụ thể.
- **Haptic:** `expo-haptics` chỉ trên native (`Platform.OS !== 'web'`). Web không rung.
- **Accessibility:** `accessibilityLabel` bắt buộc ở nút chỉ có icon. Nhãn là tiếng Việt, ngắn.
- **Kích thước chạm:** nút chính 72 px cao, icon button 64 px. Khoảng cách tối thiểu 16 px ([code-standards.md](../code-standards.md#10-chuẩn-giao-diện-bé-ux)).
- **Phần tử nội dung:** `ContentImage` và `ItemGlyphCard` đọc từ `content/`, không hardcode đường dẫn trong màn. Mascot dùng hằng `MASCOT` (`wave`, `happy`, `thinking`, `encourage`).

## 3. Component ngoài design-system

| Component | File | Ghi chú |
|---|---|---|
| `LearningMapScreen` | `features/learning-map/learning-map-screen.tsx` | Khung màn 04 và bản đồ số, dùng `LearningMap` và `buildMapNodes` |
| `HomeEntryCard` | `features/home/home-entry-card.tsx` | 4 thẻ trang chủ |
| `ItemGlyphCard` | `features/learning-item/item-glyph-card.tsx` | Thẻ glyph chữ/số ở 05, 07 |
| `CountingObjectsGrid` | `features/learning-item/counting-objects-grid.tsx` | Lưới đếm vật cho số (07), bấm từng vật để đếm, `counted` theo ref |
| `CountObjectsGrid` | `features/games/components/count-objects-grid.tsx` | Lưới vật cho game Đếm và chọn (08): chỉ hiển thị, tối đa 2 hàng × 5 |
| `GameScreenFrame` | `features/games/components/game-screen-frame.tsx` | Khung chung của game 08: nút back, thanh tiến độ `N/5`, mascot + câu hỏi, nội dung, hàng thẻ, dòng khen |
| `AnswerChoicesRow` | `features/games/components/answer-choices-row.tsx` | Hàng `AnswerCard` của một câu, tính `state` từ `GameState` |
| `HighlightedWord` | `features/learning-item/highlighted-word.tsx` | Tô sáng ký tự theo chỉ số trong một từ (05) |
| `StandaloneGuard`, `OpenFromHomeScreenScreen` | `features/pwa/` | Chặn chạy ngoài icon Màn hình chính |
| `HydrationGate`, `ProgressRecoveryScreen` | `features/progress/` | Chặn khi tiến độ chưa đọc xong hoặc lỗi |
| `DiagOverlay` | `features/diagnostics/diag-overlay.tsx` | Chỉ với `?debug=1` |

## 4. Thêm component mới

1. Kiểm tra đã có component tương tự chưa. Chỉ tách khi lặp thật sự (DRY, không làm sẵn).
2. Đặt trong `src/design-system/components/` (nếu dùng chung) hoặc `src/features/<feature>/` (nếu chỉ một tính năng).
3. Dùng token, không hardcode. Bóng đặc qua `solidShadow`.
4. Thêm dòng vào bảng mục 1 của file này.

# Design tokens

> Cập nhật: 2026-12-14 · Nguồn: Figma `0:1` (Design System), snapshot [0-1-design-system.md](./figma-snapshots/0-1-design-system.md) · Code: [`src/design-system/tokens.ts`](../../src/design-system/tokens.ts)

Tất cả giá trị giao diện đi qua `tokens.ts`. Không hardcode màu, cỡ chữ, bo góc trong màn. Ngoại lệ đã biết: màu nền trang trí và kích thước decor trong `screen-container.tsx` (xem mục 6).

## 1. Màu

| Token | Giá trị | Dùng cho |
|---|---|---|
| `colors.orange` / `orangeShadow` | `#FF8A3D` / `#E0691B` | Nút chính, ô Current |
| `colors.blue` / `blueShadow` | `#4DA3FF` / `#2B7FD9` | Nút, decor |
| `colors.green` / `greenShadow` | `#5CC46E` / `#3E9E50` | Nút, ô Learned |
| `colors.pink` / `pinkShadow` | `#FF7AA8` / `#E0517F` | Nút, decor |
| `colors.yellow` / `yellowShadow` | `#FFD447` / `#E5B520` | Decor, sao (shadow lấy từ mascot, xem mục 6) |
| `colors.bgCream` | `#FFF8EC` | Nền màn |
| `colors.surface` / `white` | `#FFFFFF` | Thẻ, chữ trên nút màu |
| `colors.textPrimary` | `#3B2F4A` | Chữ chính |
| `colors.textMuted` | `#8A7F96` | Chữ phụ |
| `colors.lineSoft` | `#F1E4CF` | Viền và bóng của thẻ trắng |
| `colors.gray300` | `#E6E1EA` | Ô chữ khóa |
| `colors.dashedOutline` | `#B8AEC6` | Viền nét đứt của ô trống tranh ghép (màn 17) |
| `colors.welcomeTop` / `welcomeBottom` | `#FFE08A` / `#FFF6DC` | Gradient nền màn 01 |

`swatches` ghép màu nền và bóng cho nút/ô: `swatches.orange = { fill, shadow }`. Các tên hợp lệ: `orange`, `blue`, `green`, `pink`, `yellow`, `white`.

## 2. Font và cỡ chữ

| Font | Nguồn | Dùng cho |
|---|---|---|
| `fonts.display` = `Baloo2_800ExtraBold` | `assets/fonts/` | Tiêu đề, nút, chữ lớn |
| `fonts.bodyBold` = `Nunito_700Bold` | `assets/fonts/` | Nội dung cho bé |
| `fonts.body` = `Nunito_400Regular` | như trên | Chữ cho phụ huynh |

`typeScale` (dùng qua `AppText variant="..."`):

| Variant | Font | Cỡ / line-height |
|---|---|---|
| `letter` | display | 160 / 200 |
| `hero` | display | 52 / 72 |
| `title` | display | 36 / 54 |
| `button` | display | 28 / 40 |
| `tile` | display | 34 / 44 |
| `counter` | display | 24 / 32 |
| `body` | bodyBold | 18 / 25 |
| `parentBody` | body | 16 / 22 |
| `caption` | body | 14 / 19 |

Line-height là giá trị chọn trong code. Figma để `auto`.

## 3. Bo góc, bóng, khoảng cách

| Token | Giá trị |
|---|---|
| `radius.button` | 36 (pill nút) |
| `radius.iconButton` | 32 |
| `radius.card` | 28 |
| `radius.decoTile` | 22 |
| `radius.letterTile` | 20 |
| `radius.badge` | 16 |
| `radius.pill` | 999 |

**Bóng đặc** (blur 0, chỉ lệch Y). Hàm `solidShadow(offsetY, color)` trả chuỗi `0px <Y>px 0px <color>` cho style `boxShadow`:

```ts
<View style={{ backgroundColor: swatch.fill, boxShadow: solidShadow(6, swatch.shadow) }} />
```

Offset theo Figma: nút 6, thẻ trả lời 6, ô chữ 5, ô decor 5, icon button 4, bộ đếm sao 4.

| Token | Giá trị |
|---|---|
| `spacing.xs` / `sm` / `md` / `lg` / `xl` | 8 / 12 / 16 / 24 / 32 |
| `spacing.md` | 16 là khoảng cách tối thiểu giữa vùng chạm |
| `spacing.lg` | 24 là lề màn |

## 4. Kích thước

| Token | Giá trị | Ghi chú |
|---|---|---|
| `sizes.contentMaxWidth` | 600 | Cột nội dung, căn giữa trên iPad |
| `sizes.touchMin` | 64 | Vùng chạm tối thiểu |
| `sizes.button` | 280 × 72 | `minWidth` của `AppButton`, có thể rộng hơn |
| `sizes.iconButton` | 64 | |
| `sizes.iconButtonSmall` | 48 | Chưa dùng trong code |
| `sizes.icon` | 32 | |
| `sizes.letterTile` | 62 | Figma; xem mục 6 về ô thực tế |
| `sizes.speaker` | 96 | Nút loa |

## 5. Cách dùng

- Màu nút: `AppButton swatch="green"` dùng `swatches.green`. Chữ trên nút màu là `white`; nút `white` và `yellow` có chữ `textPrimary`.
- Chữ: luôn `AppText variant=...`, không đặt `fontFamily` trực tiếp.
- Bóng: luôn qua `solidShadow`, không `shadowOffset`/`elevation`.
- Thêm token: sửa `tokens.ts` và cập nhật file này. Không thêm token "để dành" (YAGNI).

## 6. Lệch so với Figma

| Hạng mục | Figma (snapshot) | Code | Lý do / trạng thái |
|---|---|---|---|
| Ô chữ (map 04) | Letter tile 62, gap X 8 / Y 12 | Ô 64, gap 16 | Quy tắc chạm 64 px và gap 16 px của `code-standards.md`. Chờ quyết định design |
| Icon trong nút | `iconInButton` 32 | Icon 28 trong `AppButton` | Chọn 28 để vừa chữ 28. Chưa đối chiếu lại |
| Icon thường | `icon` 24 | `sizes.icon` 32 | Chưa đối chiếu, giữ 32 cho dễ chạm |
| Nút có icon | 240 × 72 | `minWidth` 280 | Nút tự co theo nội dung; chưa có màn dùng cỡ 240 |
| Icon button ở màn 03 | 48 × 48 | 64 (mặc định) | Figma lệch chuẩn 64; code theo chuẩn 64 |
| Shadow vàng | Không có | `#E5B520` | Lấy từ màu viền mascot vàng; chưa có trong Figma |
| Màu nền trang trí (màn 02–11) | Không rõ (snapshot partial) | Decor: vàng, hồng, xanh dương, xanh lá với opacity 0.16; dải sóng | **Đoán** để đủ layout. Đối chiếu khi có Figma đầy đủ |
| Trạng thái pressed/disabled | Không có | Pressable scale + tap sfx + haptic | Không có trong Figma nên dùng hành vi chung |
| Answer card, keypad, sticker grid | Có size | Chưa có token | Thuộc P2–P4, chưa dùng |
| Sound button lớn 140 | Có | Chưa có | Chưa có màn dùng |
| Variable spacing/radius/shadow | Không có (hardcode trong component) | Đặt trong `tokens.ts` | Token do code định nghĩa, không phải Figma variable |

Nguồn đầy đủ: [figma-snapshots/](./figma-snapshots/README.md). Snapshot chụp ngày 2026-12-14 khi Figma MCP còn quota; màn 02–13 chưa có màu và font.

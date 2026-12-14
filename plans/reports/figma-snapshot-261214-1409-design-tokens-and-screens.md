# Report — Figma snapshot: design tokens & screens (2026-12-14)

## Trạng thái: PARTIAL — hết quota Figma MCP

- `create_session` OK; skill `figma-design-to-code` đọc qua `get_figma_skill` (không có ReadMcpResourceTool).
- Lấy đủ: metadata 2 page, variable defs, design context 7 component set DS + 3 illustration + màn 01 (`6:13`).
- Lỗi tại call `get_design_context(6:43)`:
  `You've reached the Figma MCP tool call limit on the Starter plan. Upgrade your plan for more tool calls` (whoami: plan tier `starter`).
- Dừng gọi Figma. Màn 02–13 ghi từ `get_metadata` (layout/size/text thật), đánh dấu PARTIAL, không bịa màu/font.
- `get_variable_defs(0:1)` lỗi "nothing selected" (page canvas) → gọi trên frame `2:64`, `3:39` thay thế.

## File đã tạo

`docs/design-system/figma-snapshots/`
- `README.md` — index node → file
- `0-1-design-system.md` — đầy đủ
- `6-13-chao-mung.md` — đầy đủ
- Partial: `6-43-chon-be.md`, `6-83-trang-chu.md`, `6-128-ban-do-chu-cai.md`, `7-127-hoc-mot-chu.md`, `7-155-to-chu.md`, `7-179-hoc-mot-so.md`, `7-214-tro-choi-nghe-va-chon.md`, `8-193-hoan-thanh-bai.md`, `8-243-cong-phu-huynh.md`, `8-277-bao-cao-phu-huynh.md`, `22-223-bo-suu-tap-sticker.md`, `22-345-nhan-sticker-moi.md`
- `screenshots/` 10 PNG (2-20-icons, 2-64-button, 2-81-icon-button, 3-21-letter-tile, 3-31-answer-card, 3-32-star-counter, 4-27-mascot, 4-36-fish, 4-42-apple, 6-13-chao-mung)
- `assets/` 21 SVG (11 icon, 4 icon biến thể màu, 3 illustration, 3 ellipse màn 01) — URL Figma hết hạn sau 7 ngày nên đã tải về

## Token (copy vào `tokens.ts`)

```ts
export const colors = {
  orange500: '#FF8A3D', orangeShadow: '#E0691B',
  blue500: '#4DA3FF',   blueShadow: '#2B7FD9',
  green500: '#5CC46E',  greenShadow: '#3E9E50',
  pink500: '#FF7AA8',   pinkShadow: '#E0517F',
  yellow500: '#FFD447', // shadow: không định nghĩa (mascot dùng #E5B520)
  bgCream: '#FFF8EC',
  bgSurface: '#FFFFFF',
  textPrimary: '#3B2F4A',
  textMuted: '#8A7F96',
  lineSoft: '#F1E4CF',  // = shadow của surface trắng
  gray300: '#E6E1EA',   // nền Letter tile Locked
  welcomeGradientTop: '#FFE08A', welcomeGradientBottom: '#FFF6DC',
};

export const fonts = {
  display: 'Baloo2_800ExtraBold', // Baloo 2 ExtraBold
  bodyBold: 'Nunito_700Bold',
  body: 'Nunito_400Regular',
};

// line-height Figma = auto; đề xuất Baloo ≈1.6×, Nunito ≈1.36× (đo từ box)
export const typography = {
  letter:     { fontFamily: fonts.display,  fontSize: 160 },
  title:      { fontFamily: fonts.display,  fontSize: 36 },
  button:     { fontFamily: fonts.display,  fontSize: 28 },
  body:       { fontFamily: fonts.bodyBold, fontSize: 18 },
  parentBody: { fontFamily: fonts.body,     fontSize: 16 },
  caption:    { fontFamily: fonts.body,     fontSize: 14 },
  // size phụ (Baloo 800): heroTitle 52, answerCard 64, decoTile 40, letterTile 34, starCounter 24
};

export const radius = {
  button: 36, iconButton: 32, answerCard: 28, decoTile: 22,
  letterTile: 20, badge: 16, pill: 999,
};

// bóng đặc, blur 0, offset Y
export const shadows = {
  button: 6,      // 0 6px 0 <colorShadow>
  answerCard: 6,  // 0 6px 0 #F1E4CF
  letterTile: 5,  // 0 5px 0 #E0691B (Current) | #F1E4CF (Learned/New) | none (Locked)
  decoTile: 5,
  iconButton: 4,  // 0 4px 0 #F1E4CF
  starCounter: 4, // 0 4px 0 #F1E4CF
};

export const spacing = {
  screenX: 24,           // lề màn (content width 342 / frame 390)
  buttonPaddingX: 36,
  starCounter: { top: 8, right: 16, bottom: 8, left: 12, gap: 6 },
  gridGapX: 8, gridGapY: 12, // Letter tile grid
  stickerGridGap: 18,
  keypadGap: 12,
};

export const sizes = {
  screen: { width: 390, height: 844 },
  button: { width: 280, height: 72 }, buttonWithIcon: { width: 240, height: 72 },
  iconButton: 64, iconButtonSmall: 48, iconInButton: 32, icon: 24,
  letterTile: 62, answerCard: { width: 100, height: 124 }, answerCardBorder: 5,
  soundButton: 96, soundButtonLarge: 140, keypadKey: { width: 96, height: 64 },
};
```

## Figma thiếu / mơ hồ

- Không có variable cho spacing/radius/shadow — chỉ hardcode trong component.
- Không có state pressed/disabled/focus cho Button / Icon button.
- Line-height `normal` (auto) — phải tự chọn.
- `gray/300` chỉ xuất hiện trong Letter tile, không có swatch trong bảng màu.
- Shadow cho yellow không có.
- Màn 03 dùng Icon button 48×48 (lệch chuẩn 64).
- Màn 11: bar chart TB tính ra ≈9.7 phút (7 ngày) vs text "TB 11 phút" (≈11.3 nếu bỏ ngày 0).
- Màn 12/13: sticker art là vector frame riêng, không phải component DS; nền 12/13 không có "Nền trang trí".
- Prototype interaction màn 01 có nhưng chưa lấy (`get_interaction_context`).

## Unresolved questions

1. Có nâng plan Figma (hoặc đợi reset quota) để chụp lại màn 02–13 không? Hiện thiếu màu/font/variant/screenshot cho 12 màn.
2. Variant Icon button ở từng màn (back/parent/refresh/home) và label/màu Button ở 04/05/06/07/09/13 — cần Figma hoặc user xác nhận.
3. Màu "Nền trang trí" (ellipse + sóng) dùng chung màn 02–11 chưa biết.
4. Sticker art (6 con vật + huy chương) — cần export riêng hay dùng placeholder?

# Figma Snapshot — Design System (`0:1`)

- File: `YuWMy5dsJVIoZXElc0LuBL` · page `🎨 Design System` · chụp 2026-12-14
- Nguồn: `get_metadata(0:1)`, `get_variable_defs(2:64, 3:39)`, `get_design_context` cho từng component set (page canvas không gọi trực tiếp được)
- Header Figma: "Bé học chữ cái và số – Design System" · "Màu, chữ và component dùng chung. Khung màn hình: 390×844."
- Screenshot: `screenshots/2-64-button.png`, `2-81-icon-button.png`, `3-21-letter-tile.png`, `3-31-answer-card.png`, `3-32-star-counter.png`, `2-20-icons.png`, `4-27-mascot.png`, `4-36-fish.png`, `4-42-apple.png`
- SVG asset gốc: `assets/` (icon + illustration, tải từ Figma MCP asset URL)

## 1. Màu (Figma variables)

| Token | Hex | Ghi chú |
|---|---|---|
| `orange/500` | `#FF8A3D` | Primary, nút chính, tile Current |
| `blue/500` | `#4DA3FF` | |
| `green/500` | `#5CC46E` | Đúng / correct |
| `yellow/500` | `#FFD447` | Sao, viền Hint |
| `pink/500` | `#FF7AA8` | |
| `bg/cream` | `#FFF8EC` | Nền app |
| `bg/surface` | `#FFFFFF` | Card, icon button, chữ trên nút màu |
| `text/primary` | `#3B2F4A` | Chữ chính, icon |
| `text/muted` | `#8A7F96` | Chữ phụ |
| `line/soft` | `#F1E4CF` | Bóng đặc của surface (card/tile trắng) |
| `gray/300` | `#E6E1EA` | Nền tile Locked (variable chỉ thấy trong Letter tile, không có swatch) |

Màu bóng đặc (hardcode trong component, KHÔNG phải variable):

| Màu gốc | Shadow (dark) |
|---|---|
| orange `#FF8A3D` | `#E0691B` |
| blue `#4DA3FF` | `#2B7FD9` |
| green `#5CC46E` | `#3E9E50` |
| pink `#FF7AA8` | `#E0517F` |
| surface `#FFFFFF` | `#F1E4CF` (= `line/soft`) |
| yellow `#FFD447` | (không định nghĩa) — mascot dùng `#E5B520` |

Màu phụ trong illustration SVG: mascot `#FFD447`, `#FFE89A`, `#E5B520`, `#FF8A3D`, `#FF7AA8`, `#3B2F4A`, white; cá `#4DA3FF`, `#2B7FD9`, `#3B2F4A`; táo `#FF6B6B`, `#5CC46E`, cuống `#7A4E2D`.

## 2. Typography

Font: **Baloo 2 ExtraBold (800)** cho tiêu đề/chữ to; **Nunito** Bold (700) / Regular (400) cho body. Line-height Figma = `normal` (auto); chiều cao box đo được ghi bên dưới.

| Style | Font | Size | Weight | Line-height (box đo) | Mẫu |
|---|---|---|---|---|---|
| Letter | Baloo 2 | 160 | 800 | auto (~256px, ≈1.6) | "Ăă" |
| Title | Baloo 2 | 36 | 800 | auto (~58px) | "Chữ cái" |
| Button | Baloo 2 | 28 | 800 | auto (~45px) | "Bắt đầu" |
| Body | Nunito | 18 | 700 | auto (~25px, ≈1.36) | "Con bò, con cá" |
| Parent body | Nunito | 16 | 400 | auto (~22px) | "Bé đã học 12 / 29 chữ cái" |
| Caption (label DS) | Nunito | 14 | 400 | auto (~19px) | màu `text/muted` |

Size khác dùng trong component/màn: 64 (Answer card), 52 (title màn Chào mừng), 40 (tile trang trí), 34 (Letter tile), 24 (Star counter) — đều Baloo 2 800.

## 3. Radius

| Phần tử | Radius |
|---|---|
| Button (h72) | 36 (pill) |
| Icon button 64 | 32 (tròn) |
| Answer card | 28 |
| Tile trang trí 72 (màn 01) | 22 |
| Letter tile 62 | 20 |
| Badge check (Answer card) | 16 |
| Star counter | 999 (pill) |

## 4. Shadow (bóng đặc kiểu đồ chơi, blur 0)

| Phần tử | Shadow |
|---|---|
| Button | `0 6px 0 <dark>` (orange `#E0691B`, blue `#2B7FD9`, green `#3E9E50`, pink `#E0517F`) |
| Answer card | `0 6px 0 #F1E4CF` |
| Letter tile Current | `0 5px 0 #E0691B` |
| Letter tile Learned/New | `0 5px 0 #F1E4CF` |
| Letter tile Locked | không bóng |
| Tile trang trí màn 01 | `0 5px 0 <dark>` |
| Icon button | `0 4px 0 #F1E4CF` |
| Star counter | `0 4px 0 #F1E4CF` |

Figma dùng `drop-shadow` (component) / `box-shadow` (tile màn 01), cùng tham số.

## 5. Spacing & kích thước

- Frame màn hình: **390×844**; lề màn phổ biến **24px** (x=24, width 342).
- Button: 280×72, padding-x 36, căn giữa.
- Star counter: padding `8 16 8 12`, gap 6, icon star 28, chữ 24 → ~89×54 (2 chữ số).
- Letter tile grid (màn 04): tile 62, gap ngang 8, gap dọc 12, 5 cột → width 342.
- Typography frame: gap dọc 12, gap label–mẫu 32.
- Icons frame: gap 16.

## 6. Touch target

| Phần tử | Kích thước |
|---|---|
| Button | 280×72 (240×72 khi đi kèm Icon button) |
| Icon button | 64×64 (màn 03 có instance 48×48) |
| Answer card | 100×124 |
| Letter tile | 62×62 |
| Nút nghe (sound) | 96×96 / 140×140 (màn 08) |
| Phím số cổng phụ huynh | 96×64 |

## 7. Component

**Button** (`2:64`) — "Nút chính cho bé: cao 72px, bo tròn, bóng đặc lệch 6px như đồ chơi." Variant `Color=Orange|Blue|Green|Pink` (2:56/58/60/62). Nền = màu/500, label Baloo 28/800 trắng, default "Bắt đầu". Không có state pressed/disabled trong Figma.

**Icon button** (`2:81`) — "Nút tròn 64px cho điều hướng và nghe âm." Variant `Icon=back|sound|home|parent|refresh`. Nền trắng, radius 32, icon 32px `#3B2F4A`, shadow `0 4px 0 #F1E4CF`.

**Letter tile** (`3:21`) — "Ô chữ/số trong lưới. Current = đang học, Learned = đã có sao, New = chưa học, Locked = khóa." 62×62, radius 20, chữ Baloo 34/800.
- Current: nền `#FF8A3D`, chữ trắng, shadow `0 5px 0 #E0691B`
- Learned: nền trắng, chữ `#3B2F4A`, shadow `0 5px 0 #F1E4CF`, icon star 18px vàng `#FFD447` tại (left 40, top 4)
- New: như Learned nhưng không sao
- Locked: nền `#E6E1EA`, chữ `#8A7F96`, không bóng, icon lock 18px `#8A7F96` tại (40, 4)

**Answer card** (`3:31`) — "Thẻ đáp án trong trò chơi. Hint = viền vàng gợi ý khi bé chọn sai (không báo lỗi đỏ)." 100×124, radius 28, nền trắng, shadow `0 6px 0 #F1E4CF`, chữ Baloo 64/800 `#3B2F4A`.
- Default: không viền
- Correct: viền 5px `#5CC46E` + badge xanh lá h32 radius 16 (≈32×32) tại (left 71, top -13) chứa icon check 20px trắng (stroke 3.5)
- Hint: viền 5px `#FFD447`

**Star counter** (`3:32`) — pill trắng, shadow `0 4px 0 #F1E4CF`, icon star 28 `#FFD447` + số Baloo 24/800 `#3B2F4A`, default "24".

**Icons** (`2:20`) — 24×24, màu `#3B2F4A`: `back` (stroke 3), `sound`, `home` (fill), `parent` (sliders, stroke 2.5, viewBox 24.5×24), `refresh` (stroke 2.5), `star` (fill), `lock`, `play` (fill), `check` (stroke 3.5), `plus` (stroke 3), `pencil` (fill). File: `assets/icon-*.svg`.

**Illustrations** — `Illustration/Mascot` (`4:27`, 120×120): "Mascot Gà Bông: dẫn dắt bé bằng giọng nói. Có thể thay bằng minh họa chính thức sau." Gà con vàng, má hồng, mỏ cam. `Illustration/Fish` (`4:36`, 120×80) cá xanh. `Illustration/Apple` (`4:42`, 80×80) táo đỏ lá xanh. File: `assets/illustration-*.svg`.

## 8. Thiếu / mơ hồ

- Không có token spacing/radius dạng variable — chỉ hardcode trong component.
- Không có state pressed/disabled/focus cho Button, Icon button.
- Line-height để `normal`; phải tự chọn (đề xuất Baloo ≈1.6×, Nunito ≈1.36×).
- Shadow dark cho yellow không định nghĩa.
- Sticker art (màn 12/13) không có trong Design System page.

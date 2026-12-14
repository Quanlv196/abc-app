# Figma Snapshots — Bé Vui Học

Snapshot Figma lưu trong repo để các phase sau không cần gọi lại Figma MCP.

- Figma fileKey: `YuWMy5dsJVIoZXElc0LuBL` (page `🎨 Design System` = `0:1`, page `📱 Screens` = `2:2`)
- Ngày chụp: **2026-12-14**
- Khung màn hình: 390×844
- Trạng thái: **chưa đầy đủ** — Figma MCP hết quota (Starter plan) sau màn 01. Màn 02–13 chỉ có `get_metadata` (layout/kích thước/text), thiếu màu/font/variant/screenshot.

## Index

| Node | File | Tên | Mức độ |
|---|---|---|---|
| `0:1` | [0-1-design-system.md](0-1-design-system.md) | Design System (màu, font, radius, shadow, component) | Đầy đủ |
| `6:13` | [6-13-chao-mung.md](6-13-chao-mung.md) | 01 Chào mừng | Đầy đủ + PNG |
| `6:43` | [6-43-chon-be.md](6-43-chon-be.md) | 02 Chọn bé (chọn hồ sơ) | Partial (metadata) |
| `6:83` | [6-83-trang-chu.md](6-83-trang-chu.md) | 03 Trang chủ | Partial |
| `6:128` | [6-128-ban-do-chu-cai.md](6-128-ban-do-chu-cai.md) | 04 Bản đồ chữ cái | Partial |
| `7:127` | [7-127-hoc-mot-chu.md](7-127-hoc-mot-chu.md) | 05 Học một chữ | Partial |
| `7:155` | [7-155-to-chu.md](7-155-to-chu.md) | 06 Tô chữ | Partial |
| `7:179` | [7-179-hoc-mot-so.md](7-179-hoc-mot-so.md) | 07 Học một số | Partial |
| `7:214` | [7-214-tro-choi-nghe-va-chon.md](7-214-tro-choi-nghe-va-chon.md) | 08 Trò chơi Nghe và chọn | Partial |
| `8:193` | [8-193-hoan-thanh-bai.md](8-193-hoan-thanh-bai.md) | 09 Hoàn thành bài | Partial |
| `8:243` | [8-243-cong-phu-huynh.md](8-243-cong-phu-huynh.md) | 10 Cổng phụ huynh | Partial |
| `8:277` | [8-277-bao-cao-phu-huynh.md](8-277-bao-cao-phu-huynh.md) | 11 Báo cáo phụ huynh | Partial |
| `22:223` | [22-223-bo-suu-tap-sticker.md](22-223-bo-suu-tap-sticker.md) | 12 Bộ sưu tập sticker | Partial |
| `22:345` | [22-345-nhan-sticker-moi.md](22-345-nhan-sticker-moi.md) | 13 Nhận sticker mới | Partial |

## Thư mục phụ

- `screenshots/` — PNG từ `get_design_context` (component set DS + màn 01).
- `assets/` — SVG gốc tải từ Figma: `icon-*.svg` (11 icon 24px, màu `#3B2F4A`), biến thể icon màu (`icon-star-counter`, `icon-star-letter-tile`, `icon-lock-letter-tile`, `icon-check-answer-card`), `illustration-mascot|fish|apple.svg`, `welcome-ellipse-1..3.svg`.

## Việc còn lại

Khi có quota Figma MCP: chạy `get_design_context` cho 12 màn Partial (02–13) và `get_interaction_context` cho `6:13`, cập nhật file tương ứng (bỏ banner PARTIAL).

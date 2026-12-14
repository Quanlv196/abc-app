# Màn 01 — Chào mừng (`6:13`)

- Frame: 390×844 · chụp 2026-12-14 · nguồn `get_design_context` (đầy đủ) + `get_metadata`
- Screenshot: `screenshots/6-13-chao-mung.png`
- Nền: linear-gradient dọc `#FFE08A` (trên) → `#FFF6DC` (dưới). Không dùng "Nền trang trí" chung như màn 02–11.

## Cây layout (trên → dưới, toạ độ tuyệt đối trong frame)

1. **Ellipse trang trí** (solid, không opacity):
   - (-60, -50) 220×220 `#FFD447` — `assets/welcome-ellipse-1.svg`
   - (300, 120) 90×90 `#FF7AA8` — `assets/welcome-ellipse-3.svg`
   - (280, 650) 160×160 `#4DA3FF` — `assets/welcome-ellipse-2.svg`
2. **4 tile chữ/số xoay** — mỗi tile 72×72, radius 22, chữ Baloo 2 ExtraBold 40 trắng, shadow `0 5px 0 <dark>`:
   | Chữ | Vị trí bounding (x,y) | Nền | Shadow | Xoay |
   |---|---|---|---|---|
   | "A" | (40, 127.5) box 83.4 | `#FF8A3D` | `#E0691B` | -10° |
   | "1" | (270, 210) box 81.3 | `#4DA3FF` | `#2B7FD9` | +8° |
   | "Ă" | (26.5, 600) box 79.1 | `#FF7AA8` | `#E0517F` | +6° |
   | "5" | (290, 580) box 81.3 | `#5CC46E` | `#3E9E50` | -8° |
   (bounding box lớn hơn 72 do xoay; tâm tile = tâm box)
3. **Mascot** `Illustration/Mascot` instance: (95, 250) 200×200.
4. **Tiêu đề** "Bé Vui Học": y=470, full width 390, căn giữa, Baloo 2 ExtraBold **52**, `#3B2F4A`, box cao 83.
5. **Phụ đề** "Chữ cái & Số cho bé 3–6 tuổi": y=566, căn giữa, Nunito Bold 18, `#8A7F96`.
6. **Button** Orange: (55, 700) 280×72, label "Bắt đầu" (Baloo 28 trắng), shadow `0 6px 0 #E0691B`.

## Tương tác

- Figma báo có prototype interaction trên màn này (chưa lấy được `get_interaction_context` do hết quota). Giả định: nút "Bắt đầu" → màn 02 Chọn bé.

## Ghi chú implement

- Thứ tự z: ellipse < tile < mascot < text < button (theo thứ tự layer).
- Tile màn này khác Letter tile component (72 vs 62, radius 22 vs 20, chữ 40 vs 34) — là trang trí, không tương tác.

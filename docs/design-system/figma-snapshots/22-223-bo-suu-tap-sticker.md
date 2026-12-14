# Màn 12 — Bộ sưu tập sticker (`22:223`)

> **PARTIAL — chỉ có `get_metadata`.** `get_design_context` bị chặn do hết quota Figma MCP (Starter plan) ngày 2026-12-14.
> Có: vị trí/kích thước (px, toạ độ trong frame), loại layer, tên instance component, text (= tên layer text, Figma tự đặt theo nội dung — cần verify).
> CHƯA có: màu, font/size, radius, shadow, variant của instance, screenshot, interaction. Cần chụp lại khi có quota.

- Frame: 390×844 · chụp 2026-12-14
- Không có "Nền trang trí" chung trong metadata (nền chưa rõ).

## Cây layout
1. Header: Icon button (24, 56) 64×64; text "Bộ sưu tập" (104, 64) h48; badge (290, 66) 75×44 chứa "12/35" (14, 6) h32.
2. Tab nhóm sticker (24, 140) w392 (tràn phải → cuộn ngang), chip h42, padding-x 14, gap 8: "Động vật" 93 · "Đồ vật" 75 · "Thiên nhiên" 113 · "Cột mốc" 87.
3. Lưới sticker (24, 200) 342×420: ô 102×128, cột x = 0/120/240 (gap 18), hàng y = 0/146/292 (gap 18).
   - Ô mở: art frame 76×76 tại (13, 15) + tên (y95, h18): Cá xanh (`con-ca`), Mèo cam (`con-meo`), Ếch xanh (`con-ech`), Gà con (`con-ga`), Ong vàng (`con-ong`), Rùa con (`con-rua`).
   - Ô khóa (hàng 3, ×3): icon/lock 30×30 tại (36, 38) + "Chưa mở" (y72).
   - Art sticker là frame vector (không phải component DS) — chưa tải được.
4. Tiến độ sticker tiếp theo (24, 660) 342×110: icon/star 44 (20,20); "Còn 4 ngôi sao nữa" (76,16) h35; "là mở sticker mới!" (76,48) h20; track (20,80) 302×14, fill 181 (≈60%).

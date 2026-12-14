# Màn 04 — Bản đồ chữ cái (`6:128`)

> **PARTIAL — chỉ có `get_metadata`.** `get_design_context` bị chặn do hết quota Figma MCP (Starter plan) ngày 2026-12-14.
> Có: vị trí/kích thước (px, toạ độ trong frame), loại layer, tên instance component, text (= tên layer text, Figma tự đặt theo nội dung — cần verify).
> CHƯA có: màu, font/size, radius, shadow, variant của instance, screenshot, interaction. Cần chụp lại khi có quota.

- Frame: 390×844 · chụp 2026-12-14
- Nền trang trí chung (`Nền trang trí` 390×844): ellipse (-110,-90) 260 · (250,300) 200 · (-140,640) 320 · (320,160) 70; "Sóng nền" vector (0,724) 390×120 (path y≈736.7, h≈107.3). Màu chưa rõ.

## Cây layout
1. Header: Icon button (24, 56) 64×64 (có thể `back`); text "Chữ cái" (104, 62) h54; Star counter (272, 60) 89×54.
2. Lưới chữ cái (24, 150) 342×432: **29 Letter tile** 62×62, 5 cột (x = 0/70/140/210/280), 6 hàng (y = 0/74/148/222/296/370); hàng cuối 4 tile. Gap ngang 8, dọc 12.
   - Variant/chữ từng ô chưa lấy được. Theo text dưới: 12 ô Learned, ô "k" Current, còn lại New/Locked.
   - 29 chữ cái TV: a ă â b c d đ e ê g h i k l m n o ô ơ p q r s t u ư v x y (k = ô thứ 13 → Current, khớp "12 đã có sao").
3. Text "12 chữ đã có sao · đang học chữ k" (0, 600) w390 h22.
4. Button (55, 700) 280×72 — label/màu chưa rõ.

# Màn 02 — Chọn bé (Chọn hồ sơ) (`6:43`)

> **PARTIAL — chỉ có `get_metadata`.** `get_design_context` bị chặn do hết quota Figma MCP (Starter plan) ngày 2026-12-14.
> Có: vị trí/kích thước (px, toạ độ trong frame), loại layer, tên instance component, text (= tên layer text, Figma tự đặt theo nội dung — cần verify).
> CHƯA có: màu, font/size, radius, shadow, variant của instance, screenshot, interaction. Cần chụp lại khi có quota.

- Frame: 390×844 · chụp 2026-12-14
- Nền trang trí chung (`Nền trang trí` 390×844): ellipse (-110,-90) 260 · (250,300) 200 · (-140,640) 320 · (320,160) 70; "Sóng nền" vector (0,724) 390×120 (path y≈736.7, h≈107.3). Màu chưa rõ.

## Cây layout
1. Icon button (302, 56) 64×64 — variant chưa rõ (vị trí góc phải trên, có thể `parent`).
2. Mascot instance (140, 120) 110×110.
3. Text "Ai đang học nhỉ?" (0, 250) w390 h58 — full width, có thể căn giữa (h58 ≈ Baloo 36).
4. Card "Bé Bin" (27, 330) 156×200:
   - Avatar frame (30, -7.5) 96×96 chứa text "B" (h77)
   - Text "Bin" (57, 98.5) h45 (≈ Baloo 28)
   - Star counter instance (33.5, 153.5) 89×54
5. Card "Bé Na" (207, 330) 156×200: avatar 96 chữ "N"; text "Na"; Star counter (40, 153.5) 76×54 (1 chữ số).
6. Nút "Thêm bé" (27, 560) 336×80: icon/plus 28×28 tại (101.5, 26) + text "Thêm bé" (141.5, 21) h38.
7. Text "Mỗi bé có tiến độ và phần thưởng riêng" (0, 770) w390 h22 (≈ Nunito 16).

## Tương tác (suy luận, chưa xác nhận)
- Chạm card bé → màn 03 Trang chủ. "Thêm bé" → tạo hồ sơ (chưa có màn).

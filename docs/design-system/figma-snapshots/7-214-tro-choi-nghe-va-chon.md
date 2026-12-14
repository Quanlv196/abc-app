# Màn 08 — Trò chơi Nghe và chọn (`7:214`)

> **PARTIAL — chỉ có `get_metadata`.** `get_design_context` bị chặn do hết quota Figma MCP (Starter plan) ngày 2026-12-14.
> Có: vị trí/kích thước (px, toạ độ trong frame), loại layer, tên instance component, text (= tên layer text, Figma tự đặt theo nội dung — cần verify).
> CHƯA có: màu, font/size, radius, shadow, variant của instance, screenshot, interaction. Cần chụp lại khi có quota.

- Frame: 390×844 · chụp 2026-12-14
- Nền trang trí chung (`Nền trang trí` 390×844): ellipse (-110,-90) 260 · (250,300) 200 · (-140,640) 320 · (320,160) 70; "Sóng nền" vector (0,724) 390×120 (path y≈736.7, h≈107.3). Màu chưa rõ.

## Cây layout
1. Header: Icon button (24, 56) 64×64; progress track (104, 79) 200×18, fill 120×18 (= 3/5); text "3/5" (318, 70) h38.
2. Mascot (24, 150) 96×96 + bong bóng (130, 166) 219×70 chứa "Chữ nào là “đ”?" (20, 14) h42.
3. Nút nghe lớn (125, 290) **140×140** chứa icon/sound 70×70.
4. Đáp án (24, 520) 342×124: 3× Answer card 100×124 tại x = 0 / 121 / 242 (gap 21). Variant/giá trị chưa rõ.
5. Text feedback "Đúng rồi! Giỏi quá!" (0, 690) w390 h51.

## Tương tác (từ mô tả component)
- Chọn đúng → Answer card Correct + text khen; chọn sai → Hint (viền vàng, không báo đỏ).

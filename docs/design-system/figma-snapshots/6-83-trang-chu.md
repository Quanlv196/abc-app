# Màn 03 — Trang chủ (Home) (`6:83`)

> **PARTIAL — chỉ có `get_metadata`.** `get_design_context` bị chặn do hết quota Figma MCP (Starter plan) ngày 2026-12-14.
> Có: vị trí/kích thước (px, toạ độ trong frame), loại layer, tên instance component, text (= tên layer text, Figma tự đặt theo nội dung — cần verify).
> CHƯA có: màu, font/size, radius, shadow, variant của instance, screenshot, interaction. Cần chụp lại khi có quota.

- Frame: 390×844 · chụp 2026-12-14
- Nền trang trí chung (`Nền trang trí` 390×844): ellipse (-110,-90) 260 · (250,300) 200 · (-140,640) 320 · (320,160) 70; "Sóng nền" vector (0,724) 390×120 (path y≈736.7, h≈107.3). Màu chưa rõ.

## Cây layout
1. Header y=56:
   - Avatar frame (24, 56) 56×56, chữ "B" (h45)
   - Text "Chào Bin!" (92, 62) 120×45
   - Star counter (220, 58) 89×54
   - Icon button (318, 60) **48×48** (nhỏ hơn chuẩn 64) — variant chưa rõ (có thể `parent`)
2. Mascot (24, 140) 96×96 + bong bóng thoại frame (130, 160) 260×53 chứa text "Hôm nay mình học gì nào?" (20, 14) h25 (≈ Nunito 18).
3. Thẻ "Chữ cái" (24, 290) 342×150:
   - "Aa" (28, 26) 76×103 (chữ lớn)
   - "Chữ cái" (170, 26) h54 · "12 / 29 chữ" (170, 74) h22
   - Progress track (170, 108) 148×12, fill 61.24 (= 12/29)
4. Thẻ "Số" (24, 470) 342×150: "123" (28, 26) 93×103; "Số"; "4 / 11 số"; progress 148×12 fill 53.82 (= 4/11).
5. Thẻ "Trò chơi" (24, 650) 342×150: "Trò chơi"; "2 trò mới"; khối icon (32, 27) 96×96 chứa icon/play 48×48.

## Tương tác (suy luận)
- Thẻ Chữ cái → 04; Thẻ Số → danh sách số (không có màn riêng; 07 là học 1 số); Thẻ Trò chơi → 08.
- Progress width = 148 × learned/total.

# Màn 11 — Báo cáo phụ huynh (`8:277`)

> **PARTIAL — chỉ có `get_metadata`.** `get_design_context` bị chặn do hết quota Figma MCP (Starter plan) ngày 2026-12-14.
> Có: vị trí/kích thước (px, toạ độ trong frame), loại layer, tên instance component, text (= tên layer text, Figma tự đặt theo nội dung — cần verify).
> CHƯA có: màu, font/size, radius, shadow, variant của instance, screenshot, interaction. Cần chụp lại khi có quota.

- Frame: 390×844 · chụp 2026-12-14
- Nền trang trí chung (`Nền trang trí` 390×844): ellipse (-110,-90) 260 · (250,300) 200 · (-140,640) 320 · (320,160) 70; "Sóng nền" vector (0,724) 390×120 (path y≈736.7, h≈107.3). Màu chưa rõ.

## Cây layout
1. Header: Icon button (24, **48**) 64×64; text "Tiến độ của Bin" (104, 56) h45.
2. Thống kê Chữ cái (24, 128) 165×110: label "Chữ cái" (18,16) h19; "12/29" (18,34) h51; track (18,84) 129×10, fill 53.38.
3. Thống kê Số (201, 128) 165×110: "Số"; "4/11"; track 129×10 fill 46.91.
4. Thời gian học tuần này (24, 254) 342×200:
   - Title "Thời gian học tuần này" (18,16) h22; sub "TB 11 phút/ngày · giới hạn 15 phút" (18,38) h18
   - Line (18,72) w306 (đường giới hạn 15 phút?)
   - 7 cột w24, đáy y=172, label h16 tại y=178:
     T2 h66.7 (x26) · T3 h93.3 (x70) · T4 h53.3 (x114) · T5 h100 (x158) · T6 h80 (x202) · T7 h4 (x246) · CN h60 (x290)
     (tỉ lệ 100px = 15 phút → 10/14/8/15/12/0/9 phút, TB ≈ 9.7 — lệch "TB 11", có thể tính trên ngày có học: 68/6 ≈ 11.3)
5. Chữ bé hay nhầm (24, 470) 342×110: title (18,16); chip row (18,52): "b – d" 79×47 · "ô – ơ" 80×47 · "u – ư" 82×47 (gap 10, padding 16/6).
6. Cài đặt (24, 596) 342×200: title "Cài đặt"; hàng "Giới hạn mỗi ngày" / "15 phút" (căn phải, x≤324) y58; line y94; "Nhạc nền" + toggle frame (272,104) 52×30 y108; line y144; "Giọng đọc" / "Miền Bắc" y158.

## Triển khai (code P5, chưa QA iPad)

- Khối "Cài đặt": không có "Nhạc nền" và "Giọng đọc" (app không có nhạc, chỉ một giọng). Thay bằng "Âm hiệu ứng" (switch). Giới hạn: Tắt, 10, 15, 20, 30 phút. Mức 1 phút chỉ có ở dev server.
- "Thời gian học tuần này": TB chỉ tính các ngày có học. Đường nét đứt là giới hạn (khi bật).
- "Chữ bé hay nhầm": tối đa 3 cặp, mỗi cặp sai ≥ 2 lần, hai chiều gộp chung.
- Khối "Các bé", "Sao lưu", "Ứng dụng" không có trong snapshot partial này. Đối chiếu lại khi có quota Figma MCP.
- Tiêu đề: "Tiến độ của <tên bé>"; vào từ "Chọn bé" thì là "Khu phụ huynh" và không có khối tiến độ.

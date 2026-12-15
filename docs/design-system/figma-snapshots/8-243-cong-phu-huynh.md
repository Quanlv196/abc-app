# Màn 10 — Cổng phụ huynh (`8:243`)

> **PARTIAL — chỉ có `get_metadata`.** `get_design_context` bị chặn do hết quota Figma MCP (Starter plan) ngày 2026-12-14.
> Có: vị trí/kích thước (px, toạ độ trong frame), loại layer, tên instance component, text (= tên layer text, Figma tự đặt theo nội dung — cần verify).
> CHƯA có: màu, font/size, radius, shadow, variant của instance, screenshot, interaction. Cần chụp lại khi có quota.

- Frame: 390×844 · chụp 2026-12-14
- Nền trang trí chung (`Nền trang trí` 390×844): ellipse (-110,-90) 260 · (250,300) 200 · (-140,640) 320 · (320,160) 70; "Sóng nền" vector (0,724) 390×120 (path y≈736.7, h≈107.3). Màu chưa rõ.

## Cây layout
1. Icon button (24, 56) 64×64 (có thể `back`).
2. Text "Dành cho bố mẹ" (0, 140) w390 h51; "Trả lời phép tính để vào khu phụ huynh" (0, 190) h22.
3. Phép tính "7 + 5 = ?" (0, 240) w390 h90.
4. Ô trả lời (115, 340) 160×72 chứa "12" (0, 6) 160×64.
5. Bàn phím số (39, 450) 312×292: phím 96×64, gap 12 ngang / 12 dọc, 4 hàng:
   `1 2 3` / `4 5 6` / `7 8 9` / `Xóa 0 OK` (chữ phím h45; "Xóa" h35 — nhỏ hơn).

## Tương tác (suy luận)
- Nhập đúng → màn 11. Sai → reset (chưa có spec).

## Triển khai (code P5, chưa QA iPad)

- Ô trả lời không có text field: chỉ bàn phím 1–9, Xóa, 0, OK (bàn phím iPad sẽ che câu hỏi). Tối đa 3 chữ số.
- Đề: hai số 12–89, số tròn chục được +1 (không có "20 + 30").
- Sai: đề mới, câu hỏi rung ngang. Mỗi 3 lần sai thì chờ 30 s, các lần sau 2 phút (`gate-cooldown.ts`).

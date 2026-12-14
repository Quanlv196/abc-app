# Màn 06 — Tô chữ (`7:155`)

> **PARTIAL — chỉ có `get_metadata`.** `get_design_context` bị chặn do hết quota Figma MCP (Starter plan) ngày 2026-12-14.
> Có: vị trí/kích thước (px, toạ độ trong frame), loại layer, tên instance component, text (= tên layer text, Figma tự đặt theo nội dung — cần verify).
> CHƯA có: màu, font/size, radius, shadow, variant của instance, screenshot, interaction. Cần chụp lại khi có quota.

- Frame: 390×844 · chụp 2026-12-14
- Nền trang trí chung (`Nền trang trí` 390×844): ellipse (-110,-90) 260 · (250,300) 200 · (-140,640) 320 · (320,160) 70; "Sóng nền" vector (0,724) 390×120 (path y≈736.7, h≈107.3). Màu chưa rõ.

## Cây layout
1. Header: Icon button (24, 56) 64×64; text "Tô chữ c" (104, 64) h51; Star counter (272, 60) 89×54.
2. Khung tô (24, 140) 342×460:
   - "Nét tô chữ c" (21, 60) 300×300, 5 vector:
     - 7:166, 7:167: (50.08, 50) 170.67×200 — 2 lớp nét chữ c (nền nét + nét dẫn/nét đứt?)
     - 7:168: (79.25, 49.92) 141.5×29.33 — đoạn nét trên
     - 7:169: (204.5, 63) 32.5×32.5 — chấm (có thể điểm bắt đầu "chấm xanh")
     - 7:170: (54.25, 54.25) 50×50 — chấm/vòng
   - Text "Kéo ngón tay từ chấm xanh theo nét chữ" (0, 400) w342 h22.
3. Hành động (47, 700) 320×72: Icon button (0, 4) 64×64 (có thể `refresh`) + Button (80, 0) **240×72**.

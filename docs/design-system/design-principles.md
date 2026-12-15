# Nguyên tắc thiết kế (cho bé 3–6 tuổi)

> Cập nhật: 2026-12-15 · Trạng thái: nguyên tắc từ plan, áp dụng cho P1–P4 (code xong, chưa QA iPad). Token màu, font, shadow lấy từ Figma `0:1`; snapshot Figma partial (xem [figma-snapshots/](./figma-snapshots/README.md)).

## 1. Nguyên tắc cốt lõi

| Nguyên tắc | Cách áp dụng |
|---|---|
| Nghe trước, đọc sau | Mỗi nút và mỗi chữ có âm hoặc hình; bé không cần đọc để đi qua màn |
| Chạm dễ, sai không đau | Vùng chạm lớn; sai thì rung nhẹ và cho thử lại, không có âm báo lỗi gắt |
| Ít lựa chọn | Tối đa 3 lựa chọn trên một màn |
| Một việc mỗi màn | Mỗi màn có một hành động chính; hành động phụ thu nhỏ |
| Không bắt buộc đăng nhập | Không tài khoản; chọn bé bằng hình và chữ đầu tên |

## 2. Thông số bắt buộc

| Thành phần | Giá trị |
|---|---|
| Vùng chạm tối thiểu | 64px |
| Khoảng cách tối thiểu | 16px |
| Bo góc | 24px cho thẻ; pill cho nút |
| Cột nội dung tối đa | 600px, căn giữa trên iPad |
| Hướng | Dọc là chính; layout chịu được ngang (iOS PWA không khóa xoay) |
| Vùng tô chữ | `min(width, height × 0.55)` |
| Nền | Kem nhạt (`colors.bgCream`) |

Giá trị màu, font và kích thước lấy từ Figma `0:1` qua `src/design-system/tokens.ts`. Snapshot Figma còn partial, có chỗ lệch: xem [tokens.md](./tokens.md).

## 3. Phản hồi và âm thanh

| Tình huống | Phản hồi |
|---|---|
| Chạm nút | Âm sfx ngắn, co nhẹ (scale), haptic trên native |
| Đúng | Âm khen `feedback.correct`; thẻ sáng |
| Sai | Thẻ rung nhẹ và mờ, chọn lại; âm `wrong-soft` có giới hạn tần suất |
| Bé im lâu | Sau vài giây, gợi ý bằng giọng `thinking` (bỏ qua khi đang có giọng khác) |
| Hoàn thành bài | Confetti, badge, số sao, lời khen; khi có sticker mới, nút "Mở quà" (code P2–P4, chưa QA iPad) |
| Nhận sticker | Màn 13: sticker nảy và có confetti, tên được đọc. Nút chính khóa 900 ms đầu để chạm đôi không bỏ qua quà |

Âm thanh phải phát được khi công tắc im lặng bật (GO item audio e trong [README](../../README.md)).

## 4. Tô chữ

- Chỉ một ngón. Ngón thứ hai bị bỏ qua.
- Không cuộn, không zoom, không bounce (`touch-action: none`, chặn `gesturestart`).
- Có vệt mực, nét đã tô đổi màu, chấm bắt đầu, mũi tên hướng nét.
- Gợi ý bàn tay sau 2 lần sai (`hintAfterFails`).
- Nét tự chuyển sang nét kế nếu ngón vẫn ở điểm bắt đầu nét kế.

## 5. Trò chơi và khen thưởng

- Đáp án nhiễu lấy ngẫu nhiên từ mục đã học; chưa đủ 8 mục thì bù mục chưa học kế tiếp, để bé mới học không gặp mãi a/ă/â.
- Sao game: 1–3 theo số lần chọn sai (quy tắc trong `rewards.json`).
- Sticker mở theo mốc; khi mở có âm và animation ngắn. Mỗi sticker chỉ mở một lần. Quà chờ không mất khi bé thoát app: vẫn hiện ở lần sau.
- Không ép bé nhận quà ngay: trang chủ tự mở màn 13 tối đa một lần mỗi phiên app cho từng bé, và "Để sau" luôn có sẵn. Hơn 3 sticker chờ thì có "Nhận tất cả".
- Không có điểm trừ và không có bảng xếp hạng.

## 6. Khu phụ huynh

- Cổng bằng phép cộng 2 chữ số để bé không tự vào được. Không dùng nhấn giữ.
- Sai thì chờ 30 giây, sau đó 2 phút.
- Giới hạn thời gian mặc định tắt. Khi bật, hết giờ thì vào màn "Nghỉ thôi".

## 7. Nội dung hình ảnh

- Hình minh họa dùng mascot thống nhất (vui, chào, ngủ, cổ vũ).
- Hình từ ví dụ là PNG từ gói data. Không dùng ảnh bên thứ ba.
- Chữ trên màn: font Baloo 2 cho tiêu đề và Nunito cho nội dung (kế hoạch, chưa cài).

## 8. Kiểm tra thiết kế trước khi merge

- [ ] Vùng chạm ≥ 64px.
- [ ] Khoảng cách ≥ 16px.
- [ ] ≤ 3 lựa chọn.
- [ ] Mỗi nút có âm hoặc hình.
- [ ] Không có chữ bắt buộc để đi qua màn.
- [ ] Hiển thị đúng ở iPad dọc và ngang.
- [ ] Sai không có âm gắt và không có chữ "sai" to.

## 9. Liên quan

- [Chuẩn mã nguồn](../code-standards.md#10-chuẩn-giao-diện-bé-ux)
- [Tổng quan và PDR](../project-overview-pdr.md)

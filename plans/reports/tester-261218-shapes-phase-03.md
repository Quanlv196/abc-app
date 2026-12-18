# Tester report: Phase 3 "Hình dạng" (Nghe chọn hình, Tìm đồ vật)
Ngày 2026-12-18. Branch feat/shapes. Server serve:dist :3000 (dist sau sửa). Không sửa source. Ảnh: scratchpad/ui (C:/Users/Admin/AppData/Local/Temp/claude/s/861690745806/scratchpad/ui).

## Lần 1 (trước sửa): tổng PASS
- Jest 47/47 suite, 764/764 test. Diff test cũ: chỉ thêm trò shape và describe; kỳ vọng chữ/số không đổi.
- /games 5 thẻ; Nghe chọn hình: thẻ là ảnh, không chữ; 5 câu -> lesson-complete; sai 1 lần -> reload -> confusions `shape-vuong|shape-thoi` (target|picked).
- Tìm đồ vật: vào từ /games, /shapes khối, /shapes/shape-tron "Chơi nào". 5 round; mỗi câu đúng 1 thẻ thuộc hình hỏi; thẻ sai là distractor hợp lệ; thẻ = ảnh + tên; đúng -> "X có hình Y."; sai -> dim, câu giữ nguyên.
- Tap dồn (double tap đúng; đúng+sai cùng tick): không nhảy câu. Chuyển câu ~2,4 s sau khi chọn.
- Nền rồi quay lại: không lỗi, tiếp tục được.
- Offline (SW controller, `debug=1`): render và chơi được. Plain tab không debug=1 bị standalone guard (thiết kế).
- Redirect find-object?gameId=game-count-choose và không gameId -> /games: PASS.
- Trò chữ/số/đếm cũ mở được. Console không error/warning.
- 390×844 /shapes/shape-tron: 2 nút trong viewport, không overflow ngang.
- Findings lần 1: (1) thẻ đồ vật ở shape-tron 390 bị footer che đáy, chưa rõ scroll hay clip; (2) "Quả bóng bầu dục" bị ellipsis; (3) subtitle hub trùng title; (4) plain tab không test được offline; (5) double tap thẻ sai chưa đọc confusion count; (6) chưa kiểm thứ tự sfx -> voice.

## Lần 2 (sau sửa: ảnh co theo màn, caption 3 dòng, thẻ flexGrow, subtitle mới, ALSO_LOOKS_LIKE thêm cai-xo)

| # | Mục | Kết quả | Chi tiết |
|---|---|---|---|
| 1a | Find-object 360×740: ảnh không đè viền, caption đủ, 3 thẻ bằng nhau, không tràn | PASS | 12 load, 36 thẻ; "Quả bóng bầu dục" xuất hiện 3 lần, không clip |
| 1b | Find-object 320×640: cùng tiêu chí | PASS (ảnh/tràn/cao bằng) / FAIL (caption) | 12 load: ảnh và cao bằng OK. "Quả bóng bầu dục" xuất hiện 3/40 load, cả 3 đều bị clip |
| 2 | Nghe chọn hình 360×740: ảnh trọn trong thẻ | PASS | 2 load, 6 thẻ |
| 3a | Thẻ chữ 390: cao 124 | PASS | 124,124,124 |
| 3b | Thẻ chữ desktop 1194×834: cao 124 | PASS | 124,124,124 |
| 4 | Hub subtitle "Chạm đồ vật có hình đúng" | PASS | |
| - | Console error/warning | PASS | không có |

### FAIL chi tiết: caption tên dài ở 320×640
- "Quả bóng bầu dục" hiển thị 3 dòng: "Quả / bóng / bầu ..." (đo: font 18px, line-height 25px, clamp 3 dòng, clientWidth 58px, scrollHeight 100 > clientHeight 75). Dòng cuối bị cắt thành "bầu ..." và mất chữ "dục". Vi phạm yêu cầu "caption không bị …".
- Thẻ cao 155 px ở 320, ba thẻ bằng nhau, không tràn ngang. Ảnh: `K-find-320-longcard.png`.
- Ở 360 px, tên này không bị clip (3 lần).
- Đề xuất fix (không tự sửa): ở màn hẹp giảm font caption (ví dụ 16px), hoặc cho phép 4 dòng ở thẻ, hoặc giảm padding ngang của thẻ/caption để tăng clientWidth.

## Ảnh (scratchpad/ui)
- K-hub-subtitle.png; K-find-360.png; K-find-360-long.png (nếu có); K-find-320.png; K-find-320-long-1.png (đầu trang, thẻ chưa thấy); K-find-320-longcard.png (thẻ bị clip); K-listen-shape-360.png; K-letter-390.png; K-letter-desktop.png.

## Lưu ý kiểm thử
- Script: smokeD.cjs (viewport/layout), smokeE.cjs và smokeF.cjs (load tới khi gặp tên dài ở 320).
- Các nhãn "times" của tên dài là số lần ngẫu nhiên gặp trong load test, không đảm bảo đủ mẫu.

## Câu hỏi chưa giải quyết
- Thẻ đồ vật ở shape-tron 390 bị footer che: scroll hay lỗi layout?
- Chấp nhận caption tên dài ở 320 bị cắt, hay yêu cầu fix trước khi merge?
- Offline PWA đã cài thật (standalone) chưa được test, chỉ test bằng `debug=1`.

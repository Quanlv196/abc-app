# Code review — Phase 04 Ghép hình

Ngày: 2026-12-18 · Commit review: `29d497a` · Điểm: **8.5/10** · Critical: 0

## Kết quả & xử lý (commit `70231f0`)
| # | Mức | Vấn đề | Xử lý |
|---|---|---|---|
| H1 | High | Khóa layout khi mở màn → xoay iPad dọc→ngang giữa ván, khay tràn dưới nút "Gợi ý", không cuộn được (vùng chơi nuốt touch) | **Sửa**: tính lại layout khi đổi kích thước màn, chỉ khi không có mảnh đang nhấc (tiến độ lưu theo đơn vị tranh 0–100). E2E xoay giữa ván 2 chiều pass |
| M1 | Medium | Mảnh nhỏ hơn tolerance (cửa sổ 12, mắt cá 9, cherry 10) thả hụt ~9 đơn vị lên ô lớn trống → tính lỗi oan | **Sửa**: thả trong 2 × tolerance quanh ô khớp còn trống → `outside`, không lỗi. Có test |
| M2 | Medium | Ô sai xét theo bounding box, kể cả góc trống của tam giác/tròn | **Chưa sửa**: quyết định sản phẩm, chờ QA iPad |
| M3 | Medium | Bấm loa lúc ăn mừng cắt lời khen | **Sửa**: `repeatPrompt` bỏ qua khi `done` |
| L1 | Low | Thả theo tọa độ move cuối, bỏ tọa độ touch up | **Sửa** |
| L2 | Low | Điện thoại ngang: vùng chơi phải cuộn nhưng nuốt touch | Ghi nhận, không phải thiết bị mục tiêu |
| L3 | Low | `SCREEN_CHROME_HEIGHT = 300` ước lượng (thực ≈ 276 + insets) | Ghi nhận |
| L4 | Low | Trùng `saveGame` / learned ids với `use-game-session` | **Sửa**: `features/games/active-profile-game-progress.ts` |
| L5 | Low | Màu hex cứng outline | **Sửa**: token `colors.dashedOutline` |
| L6 | Low | `as ListenChooseGame` trong test | **Sửa**: thu hẹp kiểu bằng `type` |
| L7 | Low | Test layout so mảnh i với ô i (đúng vì ô cùng cỡ) | Ghi nhận |

## Đã kiểm đúng
Ô chồng nhau (cửa trong tường), mảnh đổi chỗ (bánh xe, vây tên lửa), kem/cherry không đổi; đa chạm (ngón 2 không nhấc thêm, palm trước vẫn nhấc được); mất sự kiện up → `onFinalize` trả mảnh về khay; sao lưu 1 lần; rời màn hủy timer + audio; `react-native-svg` web (`vectorEffect`, viewBox có lề).

## Câu hỏi chưa giải quyết
1. M2: có thu hẹp vùng "ô sai" (bỏ góc trống) cho trẻ 3–6 tuổi không? Chốt sau QA iPad.
2. Trên iPad thật, `GestureStateManager.activate` có giành touch trước `ScrollView` không? Cần spike (bước 1 phase 04).

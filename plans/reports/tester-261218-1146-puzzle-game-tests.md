# Tester report: Phase 04 "Ghép hình" (puzzle) tests
Date: 2026-12-18 | Work context: d:\QUANLV\NATIVE_APP\abc-app

## Kết quả chạy lệnh
| Lệnh | Kết quả |
|---|---|
| `npm run typecheck` (tsc --noEmit) | PASS, exit 0, 0 lỗi |
| `npx expo lint` | PASS, exit 0, 0 error, 14 warning (ngoài `src/features/puzzle`) |
| `npx eslint src/features/puzzle` | PASS, 0 warning |
| `npx jest` (lần 1, trước khi sửa test) | PASS: 50 suite, 796 test |
| `npx jest src/features/puzzle` (sau sửa) | PASS: 3 suite, 33 test |
| `npx jest` (lần 2, sau sửa) | PASS: 50 suite, 799 test, 0 fail |

Warning lint: `asset-registry.generated.ts` (unused eslint-disable), nhiều `no-require-imports` trong test progress/pwa/rewards. Không liên quan puzzle.

## Đối chiếu spec step 3/4 (phase-04)
| Yêu cầu | Test hiện có | Trạng thái |
|---|---|---|
| 7 tranh, 3–6 mảnh | session.test: count 7, 3–6 | Đủ |
| 7 tranh ghép đúng nhiều thứ tự ngẫu nhiên → done, 0 lỗi | session.test: 7 tranh × 20 seed, dùng content thật | Đủ |
| Bánh xe đổi chỗ | session.test `puzzle-o-to` (index 2↔3) | Đủ |
| Kem/cherry không đổi | session.test `puzzle-que-kem` (1↔2 → wrong, 2 lỗi) | Đủ |
| 2 tam giác tên lửa đổi chỗ | session.test `puzzle-ten-lua` (2↔3) | Đủ |
| Vùng chạm ≥ 64 px | layout.test: cells ≥ `sizes.touchMin` (64) ở 6 màn hình | Đủ |
| Khay không tràn 768×1024, 1024×768 | layout.test: board/tray/cells nằm trong available | Đủ |
| Picker: không lặp tranh vừa chơi trừ khi chỉ có một | picker.test | Đủ |
| Picker: không có tranh học được → cấp 1 | picker.test chỉ test learned rỗng | **Thiếu** (đã thêm) |

## Gap đã bổ sung (chỉ sửa 3 file test)
1. `puzzle-session.test.ts`: snap tại đúng ngưỡng `distance == snapTolerance` (8) → snapped.
2. `puzzle-session.test.ts`: mảnh cùng hình, cùng kích thước nhưng khác `rotation` không khớp (`fits` = false), dùng thuyền buồm thật, `rotation` đổi 180→0.
3. `puzzle-picker.test.ts`: đã học vài hình nhưng không tranh nào đủ hình (`shape-tron`) → rơi về cấp 1.
4. `puzzle-layout.test.ts`: assertion vừa mảnh trong ô dùng kích thước pre-turn (`max(width,height)`). Sửa thành bounding box sau xoay (`turnedSize`) × scale × shrink ≤ cell. Hiện content chỉ xoay 0/90/180 nên kết quả không đổi, nhưng assertion cũ yếu hơn đúng.

Không có mock, không dữ liệu giả. Không sửa file source non-test.

## Bug
Không phát hiện bug trong logic puzzle (session, picker, layout) qua test này.

## Rủi ro chưa được test
- `use-puzzle-game.ts`, `use-piece-drag-gesture.ts`, `build-picture.tsx`: hook, gesture, cancel → không thuộc scope 3 file, chưa có test (spec step 5).
- `useLockedLayout` dùng `insets` thật; test layout dùng `INSETS = 44` cố định, không phải inset thực trên iPad.
- Spike kéo thả trên iPad (step 1) và QA 7 tranh (step 7): chưa chạy, không có thiết bị.

## Câu hỏi chưa giải quyết
1. Có cần test hook (`use-puzzle-game`, gesture cancel) ở phase này hay để phase 05? Spec step 5 không nói rõ.
2. Ai chạy QA 7 tranh trên iPad và khi nào? Cần để đóng Success Criteria.
3. Có nên dùng inset thực (top/bottom) trong test layout thay vì 44 cố định?

# Test report: Shapes phase 02 (resumable tracing, học hình, tô hình)

Ngày: 2026-12-18 · Branch: feat/shapes (thay đổi chưa commit) · Plan: `plans/261216-1119-shapes-learning-feature/phase-02-shape-lessons-and-resumable-tracing.md`
Môi trường: Windows 11, Git Bash, Node 24.20, Chrome (system), serve:dist localhost:3000.

## Kết quả tổng

| # | Mục | Kết quả |
|---|-----|---------|
| 1a | `npx jest` toàn bộ | PASS · 46/46 suite, 750/750 test |
| 1b | Test tracing cũ không bị sửa (`git diff --stat -- src/features/tracing/*.test.ts`) | PASS · rỗng |
| 2 | Mutation test test mới | PASS · 3/3 mutation bị bắt, source đã restore (sha256 khớp) |
| 3a | /home thẻ "Hình dạng" "0 / 12 hình" | PASS |
| 3b | /shapes 3 nhóm, 12 ô, không lỗi console | PASS |
| 3c | /shapes/shape-tron không chip cạnh/góc | PASS |
| 3d | /shapes/shape-vuong chip "4 cạnh", "4 góc" | PASS |
| 3e | /shapes/shape-khong-co → /shapes | PASS |
| 3f | /trace/shape-vuong canvas render, không đường kẻ dashed | PASS |
| 3g | Tô, nhấc tay giữa chừng, giữ tiến độ, chấm dời tới chỗ dừng, đặt lại, tô tiếp | PASS |
| 3h | Hoàn thành → /lesson-complete "Bé đã tô xong hình vuông", 3 sao | PASS |
| 3i | /shapes ✓ Hình vuông; /home "1 / 12 hình" | PASS |
| 3j | Console error nghiêm trọng (CSP, uncaught) | PASS · không có error/warning/pageerror |
| 4 | Các mục chưa kiểm (xem phần dưới) | NOT TESTED |

## 1. Jest

- `npx jest`: 46 suite, 750 test, 0 fail (5.3 s).
- `git diff --stat -- 'src/features/tracing/*.test.ts'`: rỗng. Các file cũ `trace-evaluator.test.ts`, `-all-glyphs`, `-auto-continue`, `trace-lesson-session.test.ts`, `trace-rules-for-profile.test.ts` không đổi.
- Lưu ý: `src/content/content-loader.test.ts` bị sửa (không phải test tracing). Chỉ thêm `describe('getShapeLevels')` và import hàm mới. Không đổi kỳ vọng test cũ.

## 2. Mutation test (source tạm sửa, đã restore)

Sửa in-place, backup trong scratchpad, chạy `jest src/features/tracing src/content`, rồi `cp` lại. `sha256sum` trước/sau khớp, `git diff --stat` giữ nguyên.

| Mutation | File | Kết quả |
|----------|------|---------|
| M1: shape rule `resumeOnLift: false` | trace-rules-for-profile.ts | 12 fail (`all-shapes`: "lifting 3 times... 0 fails") |
| M2: `down()` bỏ `resumePoint()`, dùng `stroke.start` | trace-evaluator.ts | 16 fail (`all-shapes` 12 + `resume` 4) |
| M3: `SHAPE_COMPLETE_AT` 0.95 → 0.85 | trace-rules-for-profile.ts | 1 fail ("does not close by itself before last 5%") |

Test mới bắt được lỗi logic chính.

## 3. Smoke test UI (Chrome headless, puppeteer-core cài trong scratchpad, không đụng package.json)

- Vào app qua `/?debug=1` (lối QA của standalone guard). Tạo profile qua `/profiles` (profile "Bé" mặc định).
- Tô hình vuông bằng CDP touch thật (`page.touchscreen`, viewport `hasTouch`). Ánh xạ box→màn hình: `x = canvasLeft + (4 + bx) * canvasW/108`, canvas 458 px tại (368,112). Đường đi: `M12 12 L88 12 L88 88 L12 88 L12 12`, lấy từ `content/shapes.json` `trace.strokes[0]`.
- Bước 1: tô ~45% (tới box (88,72)), nhấc tay. Ảnh cho thấy phần cạnh trên + cạnh phải đã tô màu cam, chấm "1" xanh dời tới (88,72).
- Bước 2: đặt lại đúng chấm, tô tiếp tới (12,12). Kết quả `/lesson-complete?id=shape-vuong&stars=3`.
- 3 sao yêu cầu `failsMax: 0` (content/tracing.json `stars.rule`), nên lần nhấc tay không bị tính lỗi.
- Sau đó qua 2 màn sticker (thưởng "Huy chương đầu tiên", "Bạn hình vuông"). /home: "1 / 12 hình", "2 / 48 sticker". /shapes: ✓ trên Hình vuông, viền cam ở Hình tròn (học tiếp), nút "Học hình tròn".
- Console (puppeteer `console` error/warning, `pageerror`): không có log nào trong các lần chạy.

Ảnh chụp (scratchpad, đường dẫn tuyệt đối):
- Lúc đã nhấc tay: `C:/Users/Admin/AppData/Local/Temp/claude/s/861690745806/scratchpad/ui/07-trace-after-lift.png`
- Trang hoàn thành: `C:/Users/Admin/AppData/Local/Temp/claude/s/861690745806/scratchpad/ui/08-lesson-complete.png`
- /shapes sau khi xong: `C:/Users/Admin/AppData/Local/Temp/claude/s/861690745806/scratchpad/ui/09-shapes-after.png`
- Khác: `00-welcome.png`, `02-profiles.png`, `03-home.png`, `04-shapes.png`, `05-shape-*.png`, `06-trace-initial.png` cùng thư mục.

Script: `C:/Users/Admin/AppData/Local/Temp/claude/s/861690745806/scratchpad/ui/s4full.cjs` (luồng đầy đủ).

## Quan sát (không phải lỗi đã xác nhận)

- Lớp lavender dưới phần chưa tô là `guideStroke` của chính viền hình (skia/tracing-canvas.tsx, `shapes.map`). `showGuides` chỉ ẩn các dòng kẻ dashed/base. Có vẻ đúng ý "viền để bé bám theo", nhưng plan viết "không đường kẻ". Cần xác nhận với design.
- Sau lesson-complete luôn có màn sticker (chờ bấm "Xem bộ sưu tập"/"Tiếp") trước khi về /home. Hành vi có sẵn của app, không liên quan phase 02 nhưng đáng biết khi QA.
- Thời gian chuyển màn sau khi tô xong là 3 s (`LESSON_DONE_MS`).

## Chưa kiểm được / chưa làm

- Touch thật trên iPad/iPhone: chỉ mô phỏng bằng CDP touch trên Chrome desktop. Plan bước 10 (QA iPad) vẫn cần.
- Nhấc tay nhiều lần (3 lần) và đi lệch >400 ms trong UI: chỉ có unit test (`trace-evaluator-resume.test.ts`), không kiểm trong UI.
- Nút "Tô lại từ đầu" (xóa hết): chưa kiểm.
- Ngoài danh sách 3a–3j: 12 hình (chỉ kiểm 2 hình trong UI), audio (`prompts.shapes-intro`, `shape-is`), `/shapes/[id]` nghe lại, báo cáo phụ huynh cột "Hình dạng"/"Bé hay nhầm", kiểm cuộn thẻ trang chủ.
- Plan bước 9 (`serve:dist`: 308/200 cho `/shapes`, SW install đủ): chưa kiểm riêng. Chỉ thấy `/shapes/` trả 200.
- Không chạy lại `tsc`/`lint`/`build:web` (main agent đã chạy).

## Đề xuất

1. Xác nhận với design về lớp viền lavender trên hình (giữ hay ẩn). Nếu ẩn thì chỉnh `shapes.map` cho hình, không đổi evaluator.
2. QA trên iPad thật (plan bước 10), đặc biệt nhấc tay và đặt lại tại chỗ dừng bằng ngón thật.
3. Thêm e2e nhỏ (Playwright/puppeteer) cho luồng nhấc tay trong UI nếu sẽ lặp lại thường xuyên. Hiện chỉ làm thủ công trong scratchpad, không đưa vào repo.

## Câu hỏi chưa giải quyết

1. Viền lavender trên hình có phải là "đường kẻ" cần ẩn không? Plan và code đang khác nhau về ý nghĩa "không đường kẻ".
2. Plan có chốt `SHAPE_COMPLETE_AT = 0.95` sau QA iPad không? Hiện là giá trị tạm (comment trong code: "To be settled on the iPad").
3. Ngưỡng 3 sao với nhấc tay nhiều lần đã được chấp nhận ("Resume khiến bé dễ đạt 3 sao hơn") chưa, hay cần theo dõi sau QA?

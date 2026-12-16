# Code review: Phase 01 "Hình dạng" (diff chưa commit, `feat/shapes`)

**Điểm: 9/10.** Không có Critical/High. 1 Medium, 4 Low. Commit được; nên xử lý M1 trong P2.

## Scope
- 35 file code/JSON đã sửa (+751/−83, không tính asset, manifest, registry), thêm 7 file mới: compress-content-png, shape types, shape validator + test, item-labels + test, `shapes.json`.
- Đã tự chạy: `tsc` sạch; jest 44 suite, 670/670 pass; lint 0 error, 14 warning (không warning nào ở file viết tay của phase).
- Không chạy lại `build:web`; chỉ đọc `dist/` có sẵn (build 11:40 hôm nay, đã có asset hình).

## Critical / High
Không có.

## Medium
**M1. `itemHref` mất kiểm tra typed routes cho cả chữ và số** (`src/features/navigation/learning-item-hrefs.ts:16-24`)
- Trước đây pathname là literal, `tsc` đối chiếu với typed routes. Giờ `ITEM_PATHS` là `Record<…, string>` và cả object bị `as Href`.
- Tình huống: gõ sai hoặc đổi tên route `/letters/[id]` thì `tsc` vẫn pass, file này cũng không có test; bé bấm "Tiếp tục" ở màn 09 ra trang không tồn tại. Giá trị hiện tại vẫn đúng, chưa có lỗi runtime.
- Trái `docs/code-standards.md:43` (ngoại lệ `as Href` chỉ dành cho `index-route-hrefs.ts`).
- Sửa: chỉ cast dòng `shape`, hoặc bỏ cast ngay khi P2 tạo `/shapes/[id]` (`ITEM_PATHS` dùng `as const satisfies Record<LearningItem['type'], string>`). Nên ghi thành todo trong phase 02.

## Low
- **L1. Plan lệch code.** Phase 02 (mục Create và bước 5) vẫn yêu cầu tạo `src/content/learning-item-label.ts`, trong khi P1 đã có `src/features/learning-item/item-labels.ts` cùng chức năng. Làm theo plan sẽ ra helper trùng. Sửa lại phase 02.
- **L2. Nhãn theo type còn rải rác.** `KIND` (`trace/[id].tsx:57`) và `spokenLabel` (`answer-choices-row.tsx:21`) nằm ngoài `item-labels.ts`. Không sai; gom lại khi P2/P3 chạm tới.
- **L3. Phase 01 chưa cập nhật.** Todo chưa tick, status còn Pending, chưa ghi số precache (bước 12). Số đo từ `dist/` hiện có: **21,35 MB / 23 MB**, 543 URL. Còn 1,65 MB cho P2–P4.
- **L4. Docs còn trỏ zip v1.3.0**: `README.md:57`, `docs/codebase-summary.md:160`, `docs/system-architecture.md:139`; số "35 sticker" ở `codebase-summary.md:175`, `system-architecture.md:508,519`. P5 đã có đầu việc docs; chỉ cần không bỏ sót.

## Đã kiểm, không thấy lỗi
**Hồi quy chữ/số**
- `itemHref`, `mapHref`, `getNextItem`, pool câu hỏi, nhãn thẻ, accessibility label, câu ở màn 09, prompt và số vòng tô: cùng kết quả như trước.
- Resolver: nhánh hình return riêng; nhánh chữ/số giữ nguyên.
- Hub: `getChoiceGames()` là allow-list, cả 6 trò `game-shape-*` bị loại (có test).

**Tiến độ**
- `getKnownContentIds()` đọc `shapes.json` raw, phủ `lessons`, `items`, `confusions`, sticker.
- Hydrate và khôi phục backup (`replaceAllSaved`) đều qua `normalizeRoot` → `sanitizeProgress`, nên dùng chung tập id này. Không tìm thấy nơi nào khác xóa tiến độ theo id. Fixture v1 không đổi.

**Sticker**
- 48 id không trùng. 35 sticker cũ không đổi rule nên profile cũ không mất hay nhận lại sticker.
- Hình tính vào `three_star_lessons`/`lessons_completed`: chỉ làm mốc mở sớm hơn, khớp yêu cầu phase.
- `all_shapes_completed` không mở khi danh sách rỗng. `prompts.shapes-done` phát được qua `playStickerUnlock`.

**Rẽ nhánh theo type**
- Đã tìm khắp `src`. Chỗ còn chỉ xử lý chữ/số: `home.tsx`, thẻ thống kê và tiêu đề "Chữ và số bé hay nhầm" ở `progress-overview.tsx`, `generateStaticParams` của trace. Cả ba đã nằm trong P2.

**Importer**
- Zip-slip, symlink, sha, allow-list giữ nguyên độ chặt. Regex chỉ mở đúng thư mục mới, không wildcard.
- Nén chạy xong trong bộ nhớ rồi mới ghi, nên PNG hỏng không để lại repo ghi dở.
- Đối chiếu độc lập với zip 1612: 409/409 asset khớp (MP3 đúng byte, PNG đúng kết quả nén lại), 9/9 JSON khớp. `letters.json`, `numbers.json` không đổi.
- 114 PNG cũ: 3,36 → 0,61 MB, kích thước pixel không đổi. Xem bằng mắt 8 cặp trước/sau (gồm 2 ảnh lệch alpha nhiều nhất): không thấy khác biệt.
- Có sẵn từ trước, không phải hồi quy: manifest v1.4.0 cũng không liệt kê JSON, nên `shapes.json` chỉ được kiểm parse + validator, không có sha.

**Kích thước file**: mọi file viết tay của phase < 200 dòng (lớn nhất `content-types.ts`, 180).

## Việc nên làm
1. M1: thu hẹp cast, hoặc thêm todo vào phase 02.
2. L1, L3: sửa phase 02, cập nhật phase 01 kèm số precache.
3. L2, L4: làm cùng P2/P3 và P5.

## Câu hỏi còn mở
- Không có câu nào chặn commit.

# Brainstorm: mục "Hình dạng" (gói data v1.4.0)

> 2026-12-16 · Trạng thái: đã chốt hướng với user, chưa implement
> Nguồn: `data-source/abc-app-data-1612.zip` (content v1.4.0), [plan MVP](../261214-0921-kids-alphabet-numbers-mvp/plan.md), source hiện tại
> Chưa đọc được: link project claude.ai (`chan_018S4jAJVQNupZghd3c28nRd`), tool trong phiên không mở được loại link này

## 1. Yêu cầu

Thêm mục học hình cho bé 3–6 tuổi, dùng data gói 1612. Giữ ràng buộc MVP: PWA offline trên iPad, không backend, chạm ≥ 64, tối đa 3 lựa chọn, file < 200 dòng.

Gói 1612 so với v1.3.0:

| Phần | Nội dung |
|---|---|
| `shapes.json` (mới) | 12 hình / 3 cấp, 19 đồ vật ví dụ, 13 nét tô, 7 tranh ghép |
| `games.json` | Thêm 6 trò hình, 10 câu dẫn |
| `rewards.json` | 35 → 48 sticker; nhóm `hinh-khoi`; rule mới `all_shapes_completed` |
| `feedback.json` | Thêm set `puzzleDone` |
| Audio | 66 file mới, 1,84 MB |
| `letters.json`, `numbers.json`, asset cũ | Không đổi |
| Mockup | 4 màn 14–17 (ảnh) + script Figma |

## 2. Quyết định (user chốt 2026-12-16)

| # | Vấn đề | Chọn | Phương án bị loại |
|---|---|---|---|
| 1 | Phạm vi | Bài học, tô hình, sticker, báo cáo + 3 trò: Nghe chọn hình, Tìm đồ vật, Ghép hình | Đủ 6 trò; chỉ bài học |
| 2 | Khóa cấp | Không khóa, chỉ chia 3 nhóm | Khóa theo `shapes.json`; chỉ khóa cấp 3 |
| 3 | Tên mục | "Hình dạng" (12 hình là hình phẳng) | "Hình khối"; "Các hình" |
| 4 | Thứ tự | Deploy preview + QA iPad MVP **trước**, rồi mới code hình | Song song; gộp một lần |
| 5 | Luật tô hình | Nhấc tay giữ tiến độ, tô tiếp từ chỗ dừng | Giữ luật chữ; tách theo cạnh |
| 6 | Luồng bài | Thẻ → tô 1 lần → thưởng | 5 bước theo `lessonFlow` |
| 7 | Precache | Nén PNG palette khi import, giữ giới hạn 23 MB | Nâng lên 27 MB |

Backlog: "Xếp đồ vật vào hình" (gần trùng Tìm đồ vật), "Đếm cạnh" (chỉ 7/12 hình, 4 lựa chọn).

## 3. Giải pháp

Hướng chung: hình là **loại learning item thứ ba** (`ShapeItem`, id `shape-*`), dùng lại map, trace, game, reward. Không dựng module song song.

### 3.1 Import và asset
- `ASSET_ALLOW_LIST` đang chặn thư mục mới → thêm `audio/shapes/{names,descriptions,examples}`, `images/shapes/{,objects,puzzles}`. Regex tên file hiện không cho `/` lồng nhau; tên đã có `--` thì hợp lệ.
- Importer: verify sha256 trên file gốc → nén PNG bằng `sharp` → ghi ra `assets/`.
- Số đo (`palette`, quality 90):

| Nhóm | Trước | Sau |
|---|---|---|
| Shapes, gồm puzzles (40) | 926 KB | 140 KB |
| Sticker, cả 48 (96) | 3.020 KB | 527 KB |
| Words (29) | 654 KB | 113 KB |
| Feedback (10) | 290 KB | 55 KB |

- Precache ước tính: không nén ~26 MB (build fail); có nén ~22 MB. Gồm ~27 trang HTML mới × 25,6 KB. Phải đo lại bằng build thật.
- Đổi đường dẫn zip trong script `content:import`.

### 3.2 Content layer
- Thêm `ShapeItem`, `Puzzle`, validator, `getShapes()`, `getShape()`, `getPuzzles()`; mở rộng `getLearningItem`, `getNextItem`.
- Hình dùng `nameAudio`, chữ/số dùng `audio` → resolver hỗ trợ `item.nameAudio`, `item.description.audio`.
- `tracing.json.prompts` **không có key `shape`** → dùng `prompts.trace-shape`.
- `celebrateVoice: "prompts.shapes-done"` dùng scope `prompts`, khác các sticker cũ → test resolve ở màn 13.

### 3.3 Màn hình

| Màn | Route | Dùng lại / mới |
|---|---|---|
| 03 Trang chủ | `/home` | Thêm thẻ thứ 5 "Hình dạng"; kiểm cuộn trên iPad |
| 14 Bản đồ hình | `/shapes` | Màn mới: 3 nhóm, viền hình nên học tiếp, 2 thẻ trò chơi |
| 15 Học một hình | `/shapes/[id]` | Màn mới theo mẫu `/letters/[id]` |
| Tô hình | `/trace/[id]` | Dùng lại, 1 vòng, không đường kẻ |
| Nghe chọn hình | `/games/listen-choose` | Dùng lại; `answer-choices-row` vẽ ảnh thay chữ |
| 16 Tìm đồ vật | `/games/find-object` | Màn mới, dùng lại `use-game-session` |
| 17 Ghép hình | `/games/build-picture` | Mới hoàn toàn |
| 09, 12, 13, 11 | — | Thêm nhánh hình; 48 sticker; cột hình trong báo cáo |

- Chip "cạnh / góc" chỉ hiện khi `countable`. Data ghi ngôi sao 10 cạnh, bán nguyệt 1 cạnh 2 góc: đúng hình học nhưng rối với bé.
- Hub `/games` hiện cả 3 trò hình; bản đồ hình có lối tắt như mockup.

### 3.4 Tô hình
- Nét dài nhất 304 (hình vuông), nét chữ dài nhất 170.
- Đã chạy `code/test-shapes.mjs` của gói (engine JS gốc): 12/12 pass. Evaluator TypeScript của app **chưa** test với hình.
- Cờ `resumeOnLift` (chỉ hình): `up()` giữ `progress`; `down()` nhận trong `startRadius` quanh điểm đang dừng; lệch quá 400 ms vẫn tính sai. Chấm bắt đầu phải dời tới điểm dừng.
- `completeAt` 0,85 làm hình tự khép khi còn hở 18–45 đơn vị (hình vuông: hơn nửa cạnh cuối) → nâng cho hình, thử 0,95 trên iPad.
- Luật chữ/số không đổi; test evaluator hiện có phải giữ nguyên kết quả.

### 3.5 Tìm đồ vật: tránh câu hỏi sai
- `distractorsFrom: examples_of_other_shapes` chưa đủ. Ngôi nhà được xếp vào ngũ giác nhưng có tam giác, vuông, chữ nhật trong hình; tổ ong trông gần tròn.
- Loại đồ vật có hình nằm trong `confusableWith` của đáp án, xét **hai chiều** (data không đối xứng: lục giác → tròn có, tròn → lục giác không).
- Thêm hằng nhỏ cho ngoại lệ: `ngoi-nha` không làm đáp án nhiễu của tam giác, vuông, chữ nhật.
- Chọn sai: ghi `confusions` bằng id **hình** của đồ vật, không ghi id đồ vật (sanitize sẽ xóa).

### 3.6 Ghép hình (phần rủi ro nhất)
- Vẽ bằng `react-native-svg` từ `geometry.unitPath`, kéo bằng gesture-handler + reanimated. Cả ba đã có sẵn, không thêm lib, không cần Skia.
- `unitPath` phủ 0–100 cả hai trục → scale `width/100`, `height/100`. Không chia theo `geometry.width/height`.
- Logic khớp mảnh là module thuần có test: cùng hình **và** cùng kích thước thì đổi chỗ được (2 bánh xe); khác kích thước thì không (viên kem và quả cherry đều là hình tròn).
- Không cho bé xoay mảnh: mảnh luôn đúng góc, bỏ `rotationTolerance`.
- Mảnh nhỏ: mắt cá 9×9 ≈ 49 px, cột buồm rộng 4 ≈ 22 px trên khung 540 px → vùng chạm tối thiểu 64 px.
- Khay thu nhỏ mảnh lớn (tường nhà ≈ 300 px), phóng về cỡ thật khi nhấc. Vẽ theo `order` để cửa luôn nằm trên tường.
- Thả ra ngoài: về khay, không tính sai. Thả vào ô sai hình: tính 1 lần sai, âm nhẹ.
- Chọn tranh: ngẫu nhiên trong tranh có đủ hình đã học, chưa có thì lấy cấp 1. Chỉ lưu sao, không lưu từng tranh.

### 3.7 Tiến độ và sticker
- Schema giữ v1: chỉ thêm key mới trong `lessons`, `items`, `confusions`.
- `getKnownContentIds()` **bắt buộc** thêm id hình. Thiếu thì tiến độ hình bị xóa mỗi lần mở app.
- `RewardsCatalog` thêm `shapeIds` + rule `all_shapes_completed`. Hiện rule lạ chỉ ghi log và không bao giờ mở.
- Hình tính vào `lessons_completed` và `three_star_lessons` (mô tả rule chỉ nói "bài").

## 4. Rủi ro

| Rủi ro | Mức | Giảm thiểu |
|---|---|---|
| Engine tô, audio, SW chưa chạy trên iPad | Cao | Gate: QA iPad MVP đạt GO mới code hình |
| Import v1.4.0 riêng lẻ làm hỏng hub: `getChoiceGames()` chỉ loại `trace`, 4 loại trò lạ sẽ hiện thành thẻ lỗi | Cao | Đổi sang allow-list loại trò; cùng commit với import |
| Rollback về bản cũ → sanitize xóa tiến độ hình | Cao | Sao lưu trước; hướng xử lý là sửa tiếp, không rollback sau khi bé đã học hình |
| Kéo thả xung đột cuộn/zoom Safari | Trung bình | Spike ghép hình trên iPad trước khi làm đủ 7 tranh |
| Precache thực tế > 23 MB | Trung bình | Đo ngay sau import; build tự fail khi vượt |
| Audio sai dấu | Thấp | Người nghe 3 file: mô tả hình thang, "Nón lá có hình tam giác", tên sticker "Bạn hình thoi" |

## 5. Thứ tự làm

| Bước | Nội dung | Cỡ |
|---|---|---|
| Gate | Deploy preview, QA iPad MVP, sửa lỗi | Phụ thuộc user |
| A | Import + nén PNG, allow-list, content layer, sanitize, rule sticker, lọc loại trò | M |
| B | Bản đồ, học hình, tô hình (`resumeOnLift`), màn 09, thẻ trang chủ, báo cáo | M |
| C | Nghe chọn hình, Tìm đồ vật | S |
| D | Spike kéo thả trên iPad → Ghép hình | L |
| E | Đo precache, smoke, QA iPad, docs | S |

Phát hành được sau B hoặc C; D không chặn phần trước.

## 6. Tiêu chí thành công
- 12 bài hình, 3 trò chạy offline trên PWA iPad, mở từ icon.
- Precache ≤ 23 MB; 0 vi phạm CSP; 0 request bên thứ ba.
- Test cho mọi hình: tô đúng thì xong với 3 sao, tô ngược không tính, nhấc tay tô tiếp được.
- Test sinh câu: 0 câu Tìm đồ vật có đáp án nhiễu nhập nhằng theo mục 3.5.
- Tiến độ chữ/số cũ nguyên vẹn sau khi cập nhật; test fixture v1 pass.
- 13 sticker mở đúng rule, gồm "Hộp hình khối".

## 7. Câu hỏi còn mở
- Link project claude.ai có yêu cầu nào **ngoài** gói 1612 không? Nếu có, cần user dán nội dung vào.
- `CLOUDFLARE_API_TOKEN` chưa có → đang chặn gate QA iPad.
- Ngưỡng `completeAt` cho hình và kích thước vùng chạm mảnh ghép: chốt sau khi thử iPad.

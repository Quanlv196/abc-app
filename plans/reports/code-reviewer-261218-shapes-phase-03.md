# Code review: phase 03 Hình dạng (Nghe chọn hình, Tìm đồ vật)

Ngày 2026-12-18, nhánh `feat/shapes`, chưa commit (18 file sửa, 5 file mới).

## Điểm: 8.5/10

Không có lỗi Critical hay High. Generator đúng với thiết kế và test kỹ; luồng audio và khóa khi tap dồn đúng; 3 trò cũ không đổi hành vi. Bị trừ điểm vì thẻ ảnh bị chật trên điện thoại hẹp (Medium), vì chiều cao thẻ không đều, và vì vài vật có chi tiết nhỏ cùng hình với câu hỏi mà test chưa bắt.

## Phạm vi
- Mới: `find-object-rounds.ts` (+test), `pick-round-targets.ts`, `game-card-look.tsx`, `app/(child)/games/find-object.tsx`
- Sửa: question-generator, learned-pool, use-game-session, feedback-player (+test), answer-card, answer-choices-row, game-types, content-loader (+test), content-types, content-ref-resolver.test, game-hrefs, item-labels, shape-example-card, games/index, shapes/index, shapes/[id]
- Tất cả file < 200 dòng (lớn nhất là use-game-session.ts với 164 dòng). Không thêm dependency. Tên file kebab-case. PROGRESS_VERSION không đổi.

## Critical
Không có.

## High
Không có.

## Medium

**M1. Ảnh 88px bị chật trong thẻ trên điện thoại hẹp và tên 2 dòng có thể bị cắt**
- Vị trí: `answer-choices-row.tsx:19` (ART_SIZE 88) và `answer-card.tsx:75-76` (thêm padding 6).
- Phép tính: màn 360dp trừ 2×24 lề còn 312. Trừ 2 khe 16 còn 280. Mỗi slot ≈ 93px. Trừ border 5×2 và padding 6×2, chỗ trong thẻ còn ≈ 71px. Ảnh 88px tràn ≈ 8px mỗi bên, đè lên border.
- PNG có lề trong suốt khoảng 15% nên trên 360dp có thể chưa lộ. Trên 320dp thì lộ.
- Caption dùng body 18px bold. Ở 71px, "Quả bóng bầu dục" có thể cần 3 dòng, mà `numberOfLines={2}` sẽ cắt thành "Quả / bóng bầu…".
- Plan chỉ ghi kiểm trên iPad (thẻ 140).
- Fix: cho ảnh co theo thẻ, ví dụ truyền `style={{ width: '100%', height: undefined, aspectRatio: 1, maxWidth: 88 }}` hoặc tính size từ `useWindowDimensions`. Có thể giảm padding xuống 4. Kiểm ở 360×640 và 320×568.

**M2. Thẻ Tìm đồ vật cao không đều**
- Vị trí: `answer-card.tsx:73-83`.
- Slot (`flex:1`) được kéo giãn theo hàng, nhưng thẻ bên trong không có `flexGrow`. Thẻ "Nón lá" (1 dòng) vì vậy thấp hơn thẻ "Quả bóng bầu dục" (2 dòng) khoảng 25px, nên đáy các thẻ lệch nhau.
- Fix: thêm `flexGrow: 1` vào `styles.card`. Thẻ chữ/số không đổi vì cùng 124. Cách khác: cho caption `minHeight: 50` (2 × lineHeight 25).

## Low

**L1. Một số đồ vật có chi tiết nhỏ cùng hình với câu hỏi** (đã xem ảnh)
- Cái xô (hình thang) có miệng hình elip khá rõ. Khi hỏi "hình elip", cái xô là nhiễu hợp lệ theo luật hiện tại.
- Khi hỏi "hình tròn": cây thông có quả châu tròn, cánh cửa có núm tròn, ngôi nhà có cửa sổ tròn trên mái. Các chi tiết này nhỏ, trẻ thường nhìn theo đường viền.
- Fix (nếu cần chặt): thêm `'cai-xo': ['shape-elip']` vào `ALSO_LOOKS_LIKE` (`find-object-rounds.ts:21`). Câu hỏi elip vẫn còn 7 hình nhiễu. Đây là quyết định nội dung, xem câu hỏi Q1.
- Những chỗ đã đúng: con diều (thực chất là hình vuông xoay), cây thông có sao trên ngọn, quả bóng/quả bóng bầu dục, ngôi sao/sao biển, hộp quà (cao hơn rộng). Tất cả đều được `isFairDistractor` hai chiều loại bỏ.

**L2. Switch trong `game-card-look.tsx` không bắt được loại trò mới**
- Vị trí: `game-card-look.tsx:30-31`, nhánh `case 'listen_choose': break;`.
- Thêm loại trò mới thì nó rơi xuống giao diện của trò Nghe chọn mà tsc không báo, ngược với lý do dùng switch trong `game-hrefs.ts`.
- Fix: đưa logic Nghe chọn vào nhánh `case 'listen_choose': return listenLook(game.itemType);`.

**L3. `playFeedbackWithVoice` lặp code của `playFeedback`**
- Vị trí: `feedback-player.ts:62-71`. Lặp lại sfx, delay và runLater+playVoice của `playFeedback`.
- `setRef` sai hoặc thiếu prefix thì bỏ qua im lặng, không có `diag` như `playFeedback`.
- Fix: tách helper `playSetSfx(set): number` (trả delay) dùng cho cả hai hàm, hoặc cho `playFeedback` nhận tham số voice tùy chọn.

**L4. Lặp `rounds[after.round]!`**
- Vị trí: `use-game-session.ts:123,138`.
- Fix: `const round = rounds[after.round]!;` rồi dùng `round.target` và `round.objects`.

**L5. Thiếu test cố định theo seed cho find_object**
- `question-generator.test.ts:35` chỉ kiểm chữ và đếm. Thêm `expect(gen(5)).toEqual(gen(5))` (so id target, choices, objects) vào `find-object-rounds.test.ts`.

**L6. Comment trong `shapes/[id].tsx:109` chưa đúng**
- Comment ghi "one above the other on a phone". Ở 375dp, chỗ có 327px, còn hai nút cần 150+16+150 = 316px, nên vẫn nằm cạnh nhau. Chỉ xuống dòng khi màn < ~364dp. Sửa comment, hoặc giữ nguyên vì hành vi đã ổn.

**L7. Tiêu đề "Trò chơi hình" thiếu role header**
- Vị trí: `shapes/index.tsx:154`. Dùng variant `counter` cho tiêu đề mục, chưa có `accessibilityRole="header"`.

**L8. Hai thẻ cùng màu cam trong hub**
- Màu `find_object` (`game-card-look.tsx:29`) trùng màu trò Nghe chọn chữ. Cần đối chiếu mockup.

## Đối chiếu các trọng tâm

1. **`find-object-rounds.ts`**:
   - `isFairDistractor` loại hình trùng và look-alike theo cả hai chiều. `fairObjects` áp `ALSO_LOOKS_LIKE` theo id đồ vật (id đồ vật duy nhất trong 19 ví dụ).
   - `allowed` chỉ giữ hình có ít nhất 1 đồ vật hợp lệ. Ngũ giác bị loại khi hỏi tam giác/vuông/chữ nhật. `pickDistractors` dùng `allowed` (đã có mức sàn MIN_CANDIDATES 8).
   - Mỗi hình còn ít nhất 6 hình nhiễu; ít nhất là tam giác: trừ hình thang, ngôi sao, thoi, rồi trừ ngũ giác. Không bao giờ thiếu 2 nhiễu.
   - Đồ vật đáp án chọn ngẫu nhiên bằng `pickOne`. Thứ tự gọi rng cố định: targets, rồi mỗi vòng gọi shuffle nhiễu, shuffle thẻ, pickOne theo thứ tự choices.
   - Test 500 seed × 4 tập đã học, phủ đủ 19 đồ vật làm đáp án: tốt.
   - Hai thẻ trông giống nhau không thể xuất hiện cùng lúc: mỗi thẻ thuộc một hình, và các cặp tròn/elip, sao/ngũ giác bị loại hai chiều.
2. **question-generator, pick-round-targets, learned-pool**:
   - `pickTargets` chuyển nguyên văn, chỉ thêm generic `T`. `buildLearnedPool` chỉ đổi kiểu.
   - Switch map đúng 3 loại. Thứ tự gọi rng của chữ/số giữ nguyên.
   - Test vòng `getChoiceGames()` giờ phủ cả 2 trò hình qua `generateRounds`.
3. **use-game-session**:
   - Đáp án đúng có `objects` thì gọi `playFeedbackWithVoice`. Thời gian chờ = max(1400, 250 + duration×1000 + 300). Câu dài nhất 2.27s cho 2820ms.
   - Preload 5 câu đáp án.
   - `recordConfusion(target.id, id)` ghi `shape-x|shape-y`.
   - Tap dồn bị chặn ở reducer (`locked`). `repeatPrompt` bị chặn khi đã trả lời.
4. **Giao diện**:
   - Thẻ chữ/số không đổi giao diện: nội dung cao 72+12+10 = 94 < 124 nên thẻ vẫn cao 124; glyph rộng nhất "10" ≈ 55px < 71px; nhãn a11y giữ nguyên.
   - Thẻ ảnh: xem M1, M2.
   - `game-card-look` tách nguyên văn từ hub (cùng subtitle, màu, ảnh).
   - `find-object.tsx`: `gameId` sai loại thì Redirect về hub; sau khi trả lời đúng hiện câu của đồ vật.
   - `/shapes/[id]` có 2 nút, minWidth 150, chiều cao chạm ≥ 64 (AppButton), khoảng cách 16.
5. **content-loader, kiểu, href**:
   - Allow-list có thêm `find_object` và bỏ điều kiện chặn shape.
   - `FindObjectGame` có `minPool?` (mặc định 3) và `OtherGame` đã bỏ `find_object`.
   - `gameHref` dùng switch đủ nhánh nên tsc bắt được nhánh thiếu.
6. **Các test cũ đã sửa**: hợp lý.
   - `content-loader.test`: danh sách đúng thứ tự trong games.json; mục "hidden" giờ kiểm 2 trò hình đã hiện.
   - `content-ref-resolver.test` dùng `[1]` vì number-0 không có ảnh đếm. Chữ đổi từ a sang ă vẫn hợp lệ, hơi phụ thuộc chỉ số.
   - `feedback-player.test` có thêm test trường hợp tắt sfx.
   - Audio và ảnh của đồ vật đã được `content-integrity.test` kiểm có trong registry.
7. **Sonar audit: PASS.** eslint-plugin-sonarjs chạy trên 23 file đổi/mới, cả bản HEAD lẫn bản đang sửa, với cognitive-complexity 15, expression-complexity 3, max-depth 3, nested-control-flow 3, no-nested-conditional: 0 lỗi.

## Bám plan
- Requirements và Architecture: đạt.
- Plan có ghi sửa `games/listen-choose.tsx` và `question-generator.test.ts`, nhưng không cần: P2 đã có câu hỏi cho hình, và test generator lặp qua mọi trò.
- Todo trong phase-03 vẫn ghi Pending. Bước 7 (smoke: chơi hết, tap dồn, xuống nền, offline) chưa có bằng chứng chạy trên thiết bị.

## Việc nên làm
1. M1: cho ảnh co theo thẻ, kiểm ở 360dp và 320dp.
2. M2: thêm `flexGrow: 1` vào thẻ.
3. L2 + L4 + L5 (nhanh). L3 khi có dịp refactor feedback.
4. Chốt Q1. Nếu chặt thì thêm `cai-xo` vào ALSO_LOOKS_LIKE kèm test.

## Câu hỏi chưa giải quyết
- Q1: Miệng cái xô (elip) và các chi tiết tròn nhỏ (núm cửa, quả châu, cửa sổ mái) có tính là "hai đáp án hợp lý" không? Cần người phụ trách nội dung quyết định.
- Q2: Sai trong Tìm đồ vật và sai trong Nghe chọn hình cùng ghi vào khóa `shape-x|shape-y`, nên báo cáo phụ huynh gộp hai kỹ năng khác nhau. Có chấp nhận không?
- Q3: Đã smoke trên điện thoại 360dp chưa, hay mới kiểm trên iPad/web rộng?

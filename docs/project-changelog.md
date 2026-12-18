# Nhật ký thay đổi

Định dạng: theo ngày, nhóm Added / Changed / Fixed / Security. Mốc phát hành chưa có tag git.
Repo có một commit nền `f78e06a feat: init base`; mọi thay đổi Phase 0–2 bên dưới chưa commit.

## 2026-12-18

### Ghép hình: vào màn hoàn thành nhanh hơn, mảnh trắng đổi màu (chưa QA máy thật)

#### Changed
- `use-puzzle-game.ts`: mảnh cuối chỉ phát tiếng tap (không đọc tên hình), giữ tranh hoàn chỉnh 1 s rồi sang 09 (trước ~4,2 s: tên hình + "Bé ghép xong rồi, đẹp quá!" + fanfare, trùng fanfare của 09). Game không còn phát `feedback.correct` (`puzzleDone`).

#### Fixed
- Mảnh trắng trên bảng trắng (cánh buồm "Thuyền", thân "Tên lửa"): `visible-piece-color.ts` đổi màu có độ sáng > 0,85 thành `colors.puzzleLightPiece` #C3B1E1 khi tạo session; làm trong code để lần import content sau không làm mất.

### Confetti màn 09/13: bắn từ 2 góc dưới như pháo hoa, mượt hơn (chưa QA máy thật)

#### Changed
- `falling-confetti-pieces.ts`: thay rơi thẳng từ trên bằng 2 ống pháo ở góc dưới; quỹ đạo vật lý (drag 2.2/s, vận tốc rơi giới hạn 0,42 H/s) trong worklet `confettiPose`, mảnh chữ nhật lật (scaleY), đung đưa khi rơi. 40 mảnh, 2 đợt. Phủ toàn màn: đỉnh bay 30–96 % chiều cao, mỗi ống bắn xa 6–100 % chiều ngang (rải đều bằng dãy Halton cơ số 3/5 + jitter).
- `falling-confetti.tsx`: một clock `withTiming` tuyến tính chung cho mọi mảnh (thay 36 animation `withDelay` riêng), chỉ animate `transform` (bỏ `opacity`) để mượt trên iPad PWA.

### Sao 1–3 trên bản đồ, thẻ tiến độ 2 cột, confetti rơi (chưa commit; chưa QA máy thật)

Plan: `plans/261218-1649-map-stars-progress-cards-confetti/`. Không đổi schema progress (dùng `bestStars` sẵn có).

#### Added
- `StarRating` (3 ô sao đầy/rỗng); `FallingConfetti` + `falling-confetti-pieces.ts` (pure, có test); prop `overlay` của `ScreenContainer`.

#### Changed
- Map chữ/số (04) và map hình (14): mục đã học hiện 1–3 sao theo `lessons[id].bestStars` (trước: luôn 1 sao / dấu tick). Map chữ/số tăng row gap thêm 8 px cho dải sao; a11y label "x, n trên 3 sao".
- Màn PH 11: thẻ Chữ cái / Số / Hình dạng `flexWrap` + `flexBasis` 128 → điện thoại 2 + 1 (thẻ 3 full width), iPad 3/hàng; label 1 dòng.
- Màn 09 và 13: ảnh confetti nở (spring) thay bằng confetti rơi; 09 không rơi lại khi quay về từ màn quà.

#### Removed
- `confetti-burst.tsx`; preload web bỏ ảnh `lessonDone.confetti` (asset vẫn còn trong content, follow-up xoá).

### Tô chữ thường mẫu Tập viết lớp 1, content 1.5.0 (chưa commit; chưa QA máy thật)

Import `data-source/abc-app-data-1812.zip`: 29 chữ thường vẽ lại theo mẫu Tập viết lớp 1 trên ô li 9 dòng; râu ơ, ư, Ơ, Ư viết từ trên xuống. Chỉ `letters.json`, `tracing.json`, `manifest.json` đổi; tổng nét chữ/số 137 → 135 (b, r còn 1 nét).

#### Changed
- Khung và luật theo glyph: `TraceRound.guides` / `view.guides` lấy từ `trace.<case>.guides`; session nhận `rulesFor(round)`; `traceRulesFor(difficulty, itemType, guides)`: chữ thường tolerance 8, easy 11.
- Canvas: bỏ prop `showGuides` (`TraceBoard`, `TracingCanvas`), thay bằng `guides`; `skia/guide-lines.tsx` vẽ 4 dòng in hoặc 9 dòng ô li (base + mid màu `colors.guideMainLine` #F2B8CC).
- `LOWER_GLYPH_SCALE` 0.6 cho nét, mũi tên, tay gợi ý, chấm bắt đầu của chữ thường.
- Validator: `trace.<case>.guides` phải là `guides` | `guidesLower`.

#### Lưu ý
- Chưa QA máy thật: chữ thường nhỏ trên phone (board ~320 px); auto-continue ở h, k, m, n (start nét 2 cách 85% nét 1 chỉ 1,6–10 đơn vị, `startRadius` 10 không co); chữ số trên chấm bắt đầu ~9 px.
- Kiểm trên máy: jest 51 suite pass; `tsc` 0 lỗi; eslint 0 lỗi.

### Tô chữ, nhịp chuyển vòng và màn 09 (commit `97069fb`, có trong preview; chưa QA iPad)

Chuyển vòng tô không còn chờ cố định 2 s; vòng cuối vào màn 09 sau 0,8 s thay vì 3 s. Lời khen phát đủ rồi mới sang vòng kế.

#### Changed
- Chuyển vòng (thường → hoa): chờ `roundAdvanceDelayMs(spokenMs)` = clamp(độ dài lời khen + 300, 900, 2000) ms (`src/features/tracing/round-advance-delay.ts`). Thực tế 1410–2000 ms khi có lời khen.
- Vòng cuối: chỉ phát sfx của set traceDone (`playFeedbackSfxOnly`, `feedback-player.ts`), không đọc lời khen (màn 09 có fanfare riêng). Sang màn 09 sau 800 ms (trước 3000 ms). Kết quả vẫn lưu trước khi đặt timer.
- Preload: `use-trace-lesson.ts` nạp voice traceDone lúc mount; ảnh màn 09 nạp khi vào vòng cuối qua `src/features/feedback/preload-lesson-done-images.web.ts` (`Image.prefetch`; bản `.ts` native là no-op).
- `trace-board.tsx`: card nảy scale 1 → 1,08 → 1 (140 + 260 ms) khi xong vòng; reset về 1 khi vòng chưa xong.

#### Lưu ý
- Card chỉ nảy scale lúc xong vòng, không lúc tô. Web RNGH đọc toạ độ chạm qua `getBoundingClientRect` của tổ tiên đã transform; nếu card scale khi đang tô, điểm chạm lệch.
- Chưa QA iPad (nhịp chuyển vòng, cảm giác nảy, âm vòng cuối).
- Kiểm trên máy: jest 51 suite / 808 test pass; `tsc` 0 lỗi; `build:web` pass.

### Hình dạng, phase 4 — Ghép hình (commit `29d497a`, `70231f0` trên main; preview đã deploy, chưa QA iPad)

Bé ghép hình: kéo từng mảnh từ khay vào viền nét đứt của tranh. Tranh chọn ngẫu nhiên từ các hình đã học.

#### Added
- Màn 17 `/games/build-picture` (`src/app/(child)/games/build-picture.tsx`, `?gameId=`); trò `game-shape-build` (`type: build_picture`).
- `src/features/puzzle/`: `puzzle-session.ts` (luật thả: snapped / wrong / outside), `puzzle-picker.ts`, `puzzle-layout.ts` (bảng và khay, ô chạm ≥ 64 px), `shape-svg.tsx` (react-native-svg), `puzzle-board.tsx`, `puzzle-tray.tsx`, `draggable-piece.tsx`, `hint-blink.tsx`, `use-piece-drag-gesture.ts`, `use-puzzle-game.ts`; có test.
- `src/features/games/active-profile-game-progress.ts` (`learnedIdsOfActiveProfile`, `saveGameStars`) dùng chung cho hai hook game.
- Token `colors.dashedOutline`.

#### Changed
- `content-loader.ts`: `getPlayableGames()` (allow-list, hub và `/shapes`), `getGame()` trả `PlayableGame`, `getPuzzleSnapTolerance()` đọc `puzzleRules.snapTolerance` (mặc định 8).
- Hub `/games` có 6 thẻ; `/shapes` có Ghép hình trong khối "Trò chơi hình".
- Màn 09 "Chơi lại" mở một tranh khác.

#### Fixed
- Xoay màn: layout tính lại, trừ lúc đang giữ mảnh; sao không bị khen che bởi nút loa.
- Mảnh nhỏ thả gần ô trống của chính nó (trong 2 × `snapTolerance`) không tính lỗi.

#### Lưu ý
- Chưa QA iPad thật (kéo một ngón, xoay màn, âm). Jest 50 suite / 799 test pass (báo cáo tester 2026-12-18).

### Hình dạng, phase 3 — nghe chọn hình và tìm đồ vật (commit `3ca654d` trên main, có trong preview, chưa phát hành)

Bé chơi hai trò hình: nghe rồi chọn hình, và xem hình rồi chạm đồ vật có hình đó. Hub trò chơi có 5 thẻ; `/shapes` có khối "Trò chơi hình".

#### Added
- Trò chơi `game-shape-listen-choose` (Nghe và chọn hình, `listen_choose` với `itemType: shape`): thẻ là ảnh hình không chữ, câu hỏi đọc tên hình.
- Trò chơi `game-shape-find-object` (Tìm đồ vật cùng hình): type mới `find_object` (`FindObjectGame` trong `content-types.ts`); màn 16 `/games/find-object` (`src/app/(child)/games/find-object.tsx`, `?gameId=`).
- `find-object-rounds.ts`: mỗi thẻ là đồ vật của một hình khác nhau; id thẻ = id hình, nên không cần id đồ vật. Nhiễu loại look-alike hai chiều (`confusableWith`) và `ALSO_LOOKS_LIKE` (ngôi nhà không làm tam giác/vuông/chữ nhật; cái xô không làm elip).
- `pick-round-targets.ts`: chọn đích từng câu, dùng chung cho mọi game (tách khỏi `question-generator.ts`).
- `game-card-look.tsx`: phụ đề, màu và ảnh của thẻ trò chơi; hub và `/shapes` dùng chung.
- `playFeedbackWithVoice()` (`feedback-player.ts`): sfx đúng, rồi đọc câu đồ vật thay cho lời khen.
- `AnswerCard` nhận `art` và `caption`; `sentenceCase()` (`item-labels.ts`); `GameRound.objects` (`game-types.ts`).

#### Changed
- `getChoiceGames()` nhận thêm `find_object` và game hình (bỏ lọc `itemType !== shape`).
- Hub `/games`: 5 thẻ; logic thẻ chuyển sang `game-card-look.tsx`.
- `gameHref()` và `generateRounds()` dùng `switch` theo type: thiếu nhánh thì `tsc` báo.
- Thẻ đáp án: chữ và số giữ nguyên; hình hiện ảnh co theo bề ngang màn, không chữ; "Tìm đồ vật" hiện ảnh đồ vật kèm tên.
- Màn 15 `/shapes/[id]`: nút "Chơi nào" mở "Tìm đồ vật" (hai nút xuống dòng khi màn hẹp).
- `/shapes`: khối "Trò chơi hình" ở cuối màn.

#### Lưu ý
- Thẻ sai phải sai rõ. Trường `examples_of_other_shapes` của gói data chưa đủ, nên app loại thêm look-alike và đồ vật nhiều hình; bảng `ALSO_LOOKS_LIKE` viết tay trong code, chưa có trong data.
- `games.json` của game Tìm đồ vật không có `minPool`; app dùng 3 (`DEFAULT_MIN_POOL`). `answerFrom`, `distractorsFrom`, `onCorrectPlay` không được code đọc.

#### Verified (trên máy)
- jest 47 suite / 766 test pass; `tsc` 0 lỗi; lint 0 error / 14 warning; `build:web` pass; precache 22,1 MB (573 URL).
- Smoke Chrome headless 2 trò hình: offline, tap dồn, ghi confusions (pass).

#### Chưa kiểm
- QA iPad (âm thật, ảnh đồ vật trên màn nhỏ). Chưa deploy. Chưa commit.
- Phase 4 (ghép hình) và 5 (hardening, QA, phát hành) chưa làm.

### Hình dạng, phase 2 — học hình và tô hình (commit `5c2bd47` trên main, có trong preview, chưa phát hành)

Bé có bản đồ hình, màn học từng hình và tô hình. Tô hình không còn mất hết nét khi nhấc tay: nét giữ tiến độ và đi tiếp từ chỗ dừng. Chữ và số không đổi.

#### Added
- Màn 14 `/shapes` (`src/app/(child)/shapes/index.tsx`): 12 hình chia 3 cấp, không khóa; hình đã học có dấu tick, hình kế tiếp có viền.
- Màn 15 `/shapes/[id]` (`src/app/(child)/shapes/[id].tsx`): tên, mô tả, chip "4 cạnh"/"4 góc" (hình có đếm), đồ vật ví dụ (chạm để nghe), nút "Tô hình".
- `src/features/shapes/`: `shape-tile.tsx`, `shape-level-section.tsx`, `shape-example-card.tsx`.
- `getShapeLevels()` (`content-loader.ts`): nhóm hình theo `level`, bỏ nhóm rỗng.
- `speakClips()` (`speak-content-refs.ts`): phát clip có sẵn trên kênh voice (câu ví dụ của hình không có ref riêng).
- `trace-stroke-geometry.ts`: hình học nét thuần (khoảng cách, điểm gần nhất phía trước), tách khỏi evaluator.
- `TraceRules.resumeOnLift?` (chỉ hình). Test mới: `trace-evaluator-resume.test.ts`, `trace-evaluator-all-shapes.test.ts`.

#### Changed
- `traceRulesFor(difficulty, itemType)`: hình có `completeAt` = `SHAPE_COMPLETE_AT` 0,95 và `resumeOnLift` = true. Chữ và số giữ luật từ `content/tracing.json` (0,85).
- Tô hình: nhấc tay, fail hoặc hủy đều giữ phần đã tô, đi tiếp từ `resumePoint()`. Lệch quá 400 ms vẫn tính 1 lỗi nhưng không xóa phần đã tô. "Tô lại từ đầu" xóa hết.
- Canvas: phần đã tô vẽ bằng `<Path end={progress}>`; prop `showGuides` ẩn dòng kẻ vở (hình không có); chấm xanh dời tới chỗ dừng; mũi tên ẩn khi đã tô dở; bàn tay gợi ý chạy từ chỗ dừng.
- Trang chủ: 5 thẻ, thêm "Hình dạng" sau "Số", hiện `x / 12 hình`.
- Báo cáo phụ huynh (màn 11): thêm "Hình dạng" vào tổng quan; khối "Chữ và số bé hay nhầm" đổi tên thành "Bé hay nhầm".
- `/trace/[id]` export tĩnh cả `shape-*` (`generateStaticParams`).

#### Lưu ý
- Với hình, nhấc tay không tính lỗi (chỉ lệch quá 400 ms mới tính 1 lỗi), nên hình dễ đạt 3 sao hơn chữ. Chưa chốt có cần chỉnh sau QA iPad.
- `SHAPE_COMPLETE_AT` 0,95 là giá trị tạm, chờ QA iPad (ghi trong comment code).

#### Verified (trên máy)
- jest 46 suite / 752 test pass; `tsc` 0 lỗi; lint 0 error / 14 warning (như trước); `build:web` pass; precache 22,1 MB (571 URL).
- Mutation test của tester: 3/3 mutation bị test mới bắt.
- Smoke Chrome headless (touch qua CDP) luồng hình vuông: tô ~45%, nhấc tay, chấm dời tới chỗ dừng, đặt lại và tô tiếp, hoàn thành 3 sao; /home "1 / 12 hình"; /shapes có tick. 0 lỗi console.

#### Chưa kiểm
- QA iPad (touch thật, nhấc tay bằng ngón thật). Chưa deploy. Chưa commit.
- Chưa kiểm trong UI: "Tô lại từ đầu", audio thật, 10 hình còn lại (smoke chỉ 2 hình).
- Phase 3 (nghe chọn hình, tìm đồ vật), 4 (ghép hình), 5 (hardening, QA, phát hành) chưa làm.

## 2026-12-16

### Hình dạng, phase 1 — data v1.4.0 và nền tiến độ (commit `d9abb3d` trên main, chưa phát hành)

Bé chỉ thấy một thay đổi: album có 48 ô, 13 sticker mới còn khóa vì chưa có màn học hình.

#### Added
- `content/shapes.json` (12 hình, 7 tranh ghép) và 66 audio, 40 ảnh; `getShapes()`, `getShape()`, `getPuzzles()`, `getItemsOfType()`.
- Hình là `LearningItem` thứ ba: tiến độ, nhãn (`item-labels.ts`), href, audio, câu hỏi game đã có nhánh hình.
- Rule sticker `all_shapes_completed`; hình tính vào `lessons_completed` và `three_star_lessons`.
- `scripts/compress-content-png.mjs`: importer nén 180 PNG, 4,99 → 0,86 MB.

#### Changed
- Precache 411 URL / 21,9 MB → 543 URL / 21,3 MB.
- `getChoiceGames()` thành allow-list loại trò, nên trò mới trong data không hiện thành thẻ lỗi.

#### Lưu ý
- Bản app cũ không biết id hình: rollback sau khi bé đã học hình sẽ xóa tiến độ và sticker hình.

#### Verified
- jest 44 suite / 679 test, `tsc` 0 lỗi, lint 0 error, `build:web` pass. Chrome headless: hub 3 thẻ, album 15/48 với tiến độ hình giả lập, 0 lỗi console. Chưa kiểm trên iPad.

### Kiểm tra cập nhật trong app

Lý do: sau khi deploy, app trên điện thoại vẫn chạy bản cũ. iOS đưa lại trang cũ từ nền nên không có page load, và không ai kiểm bản mới.

#### Added
- Khu phụ huynh, khối Ứng dụng: "Kiểm tra cập nhật" → "Cập nhật ngay" (`app-update-row.tsx`, `checkForUpdate()`).
- App tự kiểm bản mới mỗi lần quay lại từ nền; áp bản đã tải khi quay lại ở màn không có việc dở.

#### Changed
- `sw-update-manager.web.ts` viết lại trên API Service Worker của trình duyệt; gỡ `workbox-window`.
- `workbox-config.cjs`: thêm `clientsClaim` (chỉ tác dụng ở lần cài đầu).

#### Fixed
- Deploy trong lần mở đầu sau khi cài: trang không bao giờ biết có bản mới.
- Bản tải xong khi đang ở màn 01 phải chờ bấm "Bắt đầu" mới áp.
- Lần cài đầu bị đứt không tự cài lại khi quay lại từ nền.

#### Verified
- jest 42 suite / 642 test pass; `tsc` 0 lỗi. Smoke Chrome headless với mô phỏng deploy (mọi hash JS đổi, file cũ trả 404): cập nhật 19/19, deploy khi đang chơi 7/7, smoke tổng 40/40. Chưa kiểm trên iPhone/iPad.

### Phase 6 — PWA hardening, audio, docs (làm trên máy xong; chưa deploy, chưa QA iPad)

#### Added
- Test `src/features/pwa/sw-update-manager.test.ts` (14 test): cold start áp bản chờ, race khi gọi trước `register()`, reload đợi màn tô/game và tiến độ chưa ghi.
- `deployment-guide.md` mục 13 (15 file audio cần lưu ý, cách thay file) và mục 14 (checklist QA iPad gộp từ phase-06).

#### Changed
- Precache: `globIgnores` thêm `(child)/**` (Expo export mỗi trang route group hai lần). 503 URL / 24,3 MB → 411 URL / 21,9 MB.
- Giới hạn precache `MAX_PRECACHE_BYTES` = 23 MB trong `workbox-config.cjs`; build fail khi vượt. NFR-03 đổi mục tiêu từ < 20 MB sang ≤ 23 MB (quyết định phiên, chờ user xác nhận).
- SW: `applyUpdateIfSafe()` xét `registration.waiting` sau `register()`. Cold start ở màn 01 áp bản chờ, không cần bấm "Bắt đầu" hai lần.
- SW: reload chuyển sang `reloadWhenSafe()`. Đang tô hoặc đang chơi thì chờ tới khi rời màn; còn chờ khi tiến độ chưa ghi được. Chrome có thể hoãn kích hoạt SW mới ~30 s (đo headless).
- `extendToday`: chốt ngữ nghĩa (còn giờ: cộng vào phần thêm đã có; hết giờ: tính từ lúc bấm). Chờ user xác nhận.
- `deployment-guide.md`: cập nhật SW cho bé, giới hạn precache, xử lý sự cố (hai dòng mới), sao lưu định kỳ.

#### Fixed
- `npm audit --omit=dev` báo 6 lỗ hổng moderate, làm `deploy:prod` dừng. Vá bằng `overrides` trong `package.json`: `css-what` ^8.1.0 (cho `css-select`, qua `react-native-svg`), `minimatch` ^11.0.13 (cho `@expo/fingerprint`, qua `expo`). Hiện 0 lỗ hổng.

#### Security
- `npm audit --omit=dev`: 0 lỗ hổng sau override. Gỡ override khi upstream tự nâng dependency.

#### Verified
- jest 42 suite / 621 test pass; `tsc` 0 lỗi; lint 0 error / 14 warning (13 `require()` trong test, 1 `eslint-disable` thừa); `build:web:prod` pass.
- Smoke Chrome headless qua `serve:dist` 40/40 (chạy 5 lần): offline 20 route; cài lần đầu bị cắt mạng giữa chừng (134 file đã tải được dùng lại) rồi tự hoàn tất khi mở lại; bản SW mới khi đang tô không reload; 0 request bên thứ ba; 0 CSP violation; 404 và header đúng qua `serve:dist`.

#### Chưa làm
- Deploy preview và production (không có `CLOUDFLARE_API_TOKEN`); `curl` trên `*.pages.dev`.
- QA iPad/Safari (mọi mục), Expo Go smoke, rollback thử, Guided Access, nghe audio thật.

## 2026-12-15

### Phase 5 — khu phụ huynh, giới hạn thời gian, Nghỉ thôi (code xong; chưa deploy, chưa QA iPad)

#### Added
- Cổng `/parent/gate` (10): phép cộng hai chữ số, bàn phím số, cooldown 30 s rồi 2 phút (`features/parent-gate/`). Cooldown lưu trong `root.parentGate`.
- Phiên phụ huynh trong bộ nhớ, 5 phút, gia hạn khi chạm (`parent-session-store.ts`).
- Báo cáo `/parent/report` (11) (`features/parent-report/`): tiến độ theo bé, thời gian tuần, cặp hay nhầm, cài đặt, quản lý bé, sao lưu/khôi phục, trạng thái app.
- Giới hạn thời gian theo thiết bị (`features/session-timer/`): đếm trong `(child)/_layout.tsx`, grace 180 s cho bài/game đang làm, màn `/rest` "Nghỉ thôi", thêm 10/20 phút. `device.extraSeconds`, `settings.dailyLimitMinutes`.
- Âm hiệu ứng bật/tắt (`settings.sfxEnabled`); mọi sfx qua `feedback-player.ts`.
- PWA: `offline-readiness.ts` ("Sẵn sàng offline ✓", "Tải lại dữ liệu offline"), `storage-persist-status.ts` (xin `storage.persist` khi boot). Mỗi file có bản `.web.ts`.
- `src/lib/use-now.ts`, `use-multi-tap.ts`, `build-id.ts`.
- Tests: parent-gate (phép cộng, cooldown, `next`, phiên), session-timer (bộ đếm, giới hạn), parent-report (tuần, cặp), recovery-actions, feedback-player.

#### Changed
- `(child)/_layout.tsx`: đếm giờ, thu phiên phụ huynh, chuyển sang `/rest` khi hết giờ.
- Nút "Khu phụ huynh" ở 02 và 03 đi `/parent/gate?next=…` (trước là `/coming-soon`); "Nghỉ thôi" đi `?next=extend`.
- `progress-recovery-actions.ts`: `replaceAllSaved` (giữ màn recovery khi ghi lỗi, trả state cũ), `savePendingProgress` (chặn tải lại khi tiến độ chỉ còn trong bộ nhớ). Khôi phục và bắt đầu lại đi qua đó.
- `progress-backup.ts`: `exportProgressJson(backedUpAt)`, `importProgressJson` (raw backup, rollback).
- `diag-overlay`: bật thêm bằng 5 lần chạm dòng phiên bản trong màn 11 (trong bộ nhớ).
- Schema tiến độ vẫn v1 (`normalizeRoot` điền mặc định cho field mới).

#### Removed
- `src/app/backup.tsx` (màn ẩn; vào bằng chạm mascot 5 lần ở 01) và `src/app/coming-soon.tsx`. Sao lưu nay ở màn 11.

#### Decisions
- Cổng là rào cản cho bé nhỏ, không phải bảo mật.
- Phiên phụ huynh không lưu xuống đĩa: tải lại app thì phải qua cổng lại.
- Giới hạn đo bằng giây học, không đo đồng hồ; nên tải lại trang không làm mất hay reset giờ.
- Nút sao chép không hiện khi chưa có bé (bản rỗng không khôi phục được).
- Cài đặt không có "Nhạc nền", "Giọng đọc" (app không có nhạc, chỉ một giọng). Mức "1 phút" chỉ có ở dev server để QA "Nghỉ thôi".
- Không tải lại trang khi tiến độ còn trong bộ nhớ (ghi lỗi).

#### Verified (2026-12-15)
- `npm test` (jest): 41 suite, 607 test pass.
- `npm run lint`: 0 error, 13 warning (12 `require()` trong test, 1 eslint-disable thừa ở `asset-registry.generated.ts`).
- `tsc` 0 lỗi; `build:web:prod` pass; smoke Chrome headless qua `serve:dist` 62/62.
- Review và test: `plans/reports/code-reviewer-261215-1638-phase-05-review.md`, `plans/reports/tester-261215-1638-phase-05-test-report.md`.

#### Pending
- QA iPad: cổng, sao chép/dán khôi phục, "Tải lại dữ liệu offline", giới hạn thời gian và "Nghỉ thôi".
- Nghe âm thật (bedtime, khen).
- Đo lại precache sau P5.
- Deploy preview (chờ token Cloudflare).

### Fixed — lỗi font và mất offline trên bản deploy preview đầu tiên (mức cao)
- **Triệu chứng:** mọi chữ rơi về font hệ thống; service worker không cài được nên app không chạy offline.
- **Nguyên nhân:** `wrangler pages deploy` không upload thư mục tên `node_modules`, mà Expo xuất asset của package npm vào `assets/node_modules/`. Font trả 404; 39/531 URL precache trả 404 làm hỏng cả lần cài SW. Server giả lập trước đây không mô phỏng điều này.
- **Sửa:** 3 font chuyển vào `assets/fonts/` (bỏ 2 package `@expo-google-fonts/*`); `workbox-config.cjs` bỏ qua `node_modules`. Precache còn 495 URL, 23,8 MB (trước 27,4 MB).
- **Chặn tái phát:** `build-web.mjs` fail nếu còn asset cần dùng nằm trong `node_modules`; `serve:dist` trả 404 cho đường dẫn đó như Cloudflare.
- Đã kiểm trên server giả lập (495/495 URL 200, font tải được, chạy offline). Chưa kiểm lại trên Cloudflare và iPad.

### Phase 4 — sticker, streak, màn 12–13, "Mở quà" ở 09 (code xong; chưa deploy, chưa QA iPad)

#### Added
- Streak theo ngày local: `features/rewards/streak-rules.ts`. Bước thưởng `apply-rewards.ts` chạy trong `applySessionOnce`, dùng chung cho bài và game.
- Luật mở sticker `sticker-unlock-rules.ts` (7 loại `unlock.type` của `rewards.json`); hàng đợi và lượt tự mở `celebration-queue.ts`.
- Màn 12 `/stickers` (bộ sưu tập theo nhóm, `x/35`, chấm mới, chạm đọc tên) và màn 13 `/stickers/new` (nhận sticker, "Tiếp", "Nhận tất cả" khi hơn 3 sticker chờ, "Để sau").
- Màn 09: confetti, huy hiệu, nút "Mở quà" khi có quà chờ. Thẻ Sticker ở 03: `x / 35`, chấm "có mới".
- Component: `sticker-cell.tsx`, `new-dot.tsx`, `confetti-burst.tsx`. `ScreenHeader` nhận `right`; `HomeEntryCard` nhận `hasNew`.
- Content: `content/rewards-content-types.ts` (kiểu), `getStickers`, `getSticker`; ref `sticker.nameAudio` và voice `lesson.*`, `sticker.*`, `milestone.*`.
- Store: `ackCelebration(id)`, `ackAllCelebrations()`, `markStickersSeen()`.
- Nút QA "DEV: …" trên màn 12 (`dev-reward-actions.tsx`, chỉ dev server).
- Test: apply-rewards, celebration-queue, sticker-unlock-rules, streak-rules; bổ sung local-date-key, normalize-and-sanitize, progress-store-hydration.

#### Changed
- `applyLessonResult` và `applyGameResult` gọi `applyRewards`; `applyGameResult` nhận thêm `now`.
- `sanitizeProfile`: `pendingCelebrations` bỏ trùng và chỉ giữ sticker đang sở hữu.
- `content-ref-resolver`: bỏ ref `feedback.voices.*`; `feedback-player` dùng chung `celebrate()` cho màn 09 và 13.
- `/coming-soon`: bỏ mục sticker, chỉ còn khu phụ huynh.
- Schema tiến độ không đổi (v1, không bump version).

#### Decisions
- Hàng đợi ack theo id: bé thoát app giữa chừng vẫn còn quà chờ lần sau.
- Nút màn 13 khóa 900 ms đầu, chống chạm đôi bỏ qua quà. "Để sau" chờ 350 ms rồi mới rời màn, chống chạm đôi trúng nút màn dưới.
- Trang chủ tự mở màn 13 tối đa một lần mỗi phiên app **cho từng bé** (biến trong bộ nhớ, không lưu).
- Hơn 3 sticker chờ: thêm nút "Nhận tất cả" (user chốt). Sticker vẫn có chấm "mới" trong bộ sưu tập.
- Màn hẹp (< 480 px): tiêu đề `ScreenHeader` dùng cỡ 28 thay 36 để không bị cắt.
- `bonusSticker`, `nextStickerHint` không đọc (backlog).

#### Verified (2026-12-15)
- `npm test` (jest): 33 suite, 508 test pass.
- `npm run lint`: 0 error, 9 warning (8 `require()` trong test; 1 eslint-disable thừa ở `asset-registry.generated.ts`).
- `tsc` 0 lỗi; `build:web:prod` pass (precache 501 URL, 24 MB).
- Smoke headless Chrome qua `serve:dist` 52/52 pass; bundle prod không có nút DEV.

#### Pending
- QA iPad Safari: cảm giác nhận quà, chấm mới, animation, âm mở sticker.
- Người nghe lại 12 file audio khen/tên sticker (thay file nếu đọc sai).
- Deploy preview (chờ token Cloudflare).

### Phase 3 — trò chơi 08, hub `/games` (code xong; chưa deploy, chưa QA iPad)

#### Added
- Hub `/games` (`src/app/(child)/games/index.tsx`) và màn 08: `/games/listen-choose`, `/games/count-choose` (`?gameId=`). Thẻ trang chủ "Trò chơi" mở hub.
- Engine game `src/features/games/`: `question-generator.ts` (thuần, nhận `Rng`), `distractor-picker.ts` (`DISTRACTOR_STRATEGY = 'random'`), `learned-pool.ts`, `game-session-reducer.ts` (khóa đồng bộ), `use-game-session.ts`, components khung/lưới/hàng thẻ.
- `design-system/components/answer-card.tsx`: thẻ đáp án (đúng: xanh, check; sai: vàng, mờ, lắc; không đỏ).
- `progress/apply-game-result.ts`, `progress/apply-session-once.ts` (idempotent theo `sessionId`, dùng chung bài và game).
- `progress-actions.recordConfusion`: lưu cặp (đáp án, bé chọn) vào `confusions`, tăng `mistakes` của đáp án đúng.
- Màn 09 nhận `?gameId=`: "Chơi lại" hoặc "Về trò chơi".
- Test: question-generator, distractor-picker, learned-pool, game-session-reducer, apply-game-result, recordConfusion, sfx `screenBound`.

#### Changed
- `playSfx(file, { screenBound })` và `playOneShot(file, isCurrent)`: sfx đúng/sai/sao không phát sau khi rời màn lúc đang tải. Tap không bị ảnh hưởng.
- `playFeedback` trả độ dài tiếng nói (ms); `preloadFeedback` nạp trước sfx và voice của câu hỏi.
- `applyLessonResult` dùng `applySessionOnce` (hành vi không đổi).
- Hỏi lại câu hỏi khi app quay lại từ nền (`AppState`).
- `content-loader`: `getChoiceGames`, `getGame`, `getRewards`.
- `coming-soon`: bỏ mục game (còn sticker, phụ huynh).

#### Decisions
- Đáp án nhiễu: random (`DISTRACTOR_STRATEGY`) trong ít nhất 8 mục (`MIN_CANDIDATES`): mục đã học, thiếu thì bù mục chưa học kế tiếp (user chốt 2026-12-15). Trường `distractors: "confusableWith"` trong `games.json` không được đọc.
- Sao game: `rewards.json` `stars.rule` (0 sai → 3, ≤ 2 → 2, còn lại → 1). `starsPerRound` trong `games.json` không được đọc.
- Nghe và chọn không hiện chữ/số cần tìm trong câu hỏi (lệch Figma `7:214`, user chốt 2026-12-15).
- Cặp dễ nhầm khi nghe: s/x, d/r (không đứng chung một câu).
- `items[id].mistakes` có thể lớn hơn `attempts`: sai trong game tăng `mistakes`, không tăng `attempts`.

#### Verified (2026-12-15)
- `npm test` (jest): 29 suite, 462 test pass.
- `npm run typecheck`: 0 lỗi. `npm run lint`: 0 error, 8 warning (`require()` trong test).
- `npm run build:web:prod`: pass.
- Smoke headless Chrome qua `serve:dist`: 3 game, tap dồn, offline, reload, xuống nền rồi quay lại.

#### Pending
- QA iPad Safari: âm đúng/sai, hỏi lại khi quay lại từ nền, công tắc im lặng.
- Deploy preview (chờ token Cloudflare).

### Phase 2 — tô chữ, màn 09, sao lưu tối thiểu (code xong; chưa deploy, chưa QA iPad)

#### Added
- Engine tô nét `src/features/tracing/`: `trace-evaluator.ts` (thuần, port `trace-engine.js`), `trace-lesson-session.ts` (nhiều vòng, hint), `primary-pointer.ts` (một ngón), `idle-prompter.ts`, `use-trace-lesson.ts`.
- Canvas Skia `skia/` và host `tracing-canvas-host*.tsx`: web tải CanvasKit lazy qua `WithSkiaWeb`; màn 06 có `ErrorBoundary` ("Thử lại").
- Màn 06 `/trace/[id]` (chữ: thường → hoa; số: ×2) và màn 09 `/lesson-complete` (sao, tiếp theo hoặc bản đồ).
- `features/rewards/star-rules.ts`: bảng sao dùng chung (tô; game ở P3).
- `features/progress/apply-lesson-result.ts`: ghi kết quả bài, idempotent theo `sessionId` (giữ 20), giữ sao cao nhất.
- Sao lưu tối thiểu: `/backup` (ẩn, chạm mascot 5 lần ở màn 01), `progress-backup.ts`: copy JSON; nhập có raw backup trước và rollback khi ghi lỗi.
- Banner "Chưa lưu được tiến độ mới" khi `writeFailed`.
- Nút "Tô chữ" (05) và "Tô số" (07).
- Test: tracing (evaluator, session, pointer, idle, rules), star-rules, apply-lesson-result, progress-backup.

#### Changed
- Xóa spike: `src/app/dev/spike.tsx` và `src/dev-spike/` (route `/dev/spike` không còn).
- `features/navigation/learning-item-hrefs.ts`: `itemHref`, `traceHref`, `mapHref`.

#### Fixed
- SW install thất bại, nên offline không chạy từ Phase 1: precache URL `letters` và `numbers` thiếu `/` cuối (regex cũ đổi `letters/index.html` thành `letters`). Nay là `letters/`, `numbers/` (`workbox-config.cjs`).

#### Verified (2026-12-15)
- `npm test` (jest): 423 test pass.
- `npm run typecheck`: 0 lỗi.
- `npm run build:web:prod`: pass.
- Smoke headless Chrome qua `serve:dist`: pass.

#### Pending
- Deploy preview (chờ token Cloudflare qua env phiên).
- QA iPad Safari: tô nét, audio trong bài, offline, mở từ icon.
- Chưa deploy production.

## 2026-12-14

### Phase 0 — setup, importer, registry, tokens, snapshot (còn: test iPad, deploy)

#### Added
- Scaffold Expo SDK 58 (expo ~58.1.3, RN 0.88.2, React 19.3, TS 6, `strict` + `noUncheckedIndexedAccess`, React Compiler bật).
- Setup: fonts Baloo 2 / Nunito, zustand, AsyncStorage, jest-expo (`npm test`), ESLint (`expo lint`: 0 error).
- Importer gói data `scripts/import-content-package.mjs` (`npm run content:import`): kiểm sha256 zip, allow-list, ghi `content/import-info.json` (contentVersion 1.3.0).
- Asset registry sinh tự động `scripts/generate-asset-registry.mjs` (`npm run content:registry`) → `src/content/asset-registry.generated.ts`; test `content-integrity.test.ts`.
- `src/design-system/tokens.ts` lấy từ Figma `0:1`; component dùng chung (xem [design-system/components.md](./design-system/components.md)).
- Snapshot Figma trong `docs/design-system/figma-snapshots/` (trạng thái partial, xem README của thư mục).
- Spike PWA tại `/dev/spike`: canvas Skia tô nét, 2 backend audio, bảng GO items.
- Lớp PWA: `web-boot` (chặn gesturestart, `audioSession.type = playback`, unlock audio mỗi gesture), `sw-update-manager` (update tại điểm an toàn, không `skipWaiting`).
- Diagnostics: ring buffer 200 dòng, overlay `?debug=1`, bắt CSP violation.
- `public/`: `_headers` (CSP, noindex, cache), `robots.txt`, `404.html`, `manifest.webmanifest`, icon PWA.
- `scripts/build-web.mjs`, `scripts/serve-dist-like-cloudflare-pages.mjs`, `scripts/generate-pwa-icons.mjs`; npm scripts build, serve, tunnel, deploy preview/prod (có `npm audit` trước prod).
- `.gitignore`: chặn secret, `dist/`, `data-source/`, `*.zip`, native folders.

#### Changed (lệch so với plan)
- `+html.tsx` dùng `useServerDocumentContext()` để render `headNodes`/`bodyNodes` (yêu cầu SDK 58).
- Hash inline script được thêm vào CSP tự động lúc build.
- `navigateFallback` đổi từ `/index.html` sang `/`.
- Thay gói `serve` bằng script giả lập Cloudflare Pages của dự án.

#### Security
- Importer chống zip-slip: liệt kê entry trước khi giải nén, từ chối đường dẫn tuyệt đối, drive letter, `..`, backslash; từ chối symlink sau giải nén; asset phải có sha256 trong `manifest.json`; `finally` luôn dọn thư mục tạm.

### Phase 1 — Implemented, chờ QA iPad

#### Added
- **Content layer**: `content-loader`, `content-validator` (kiểm tay, không schema lib), `content-ref-resolver` (`prompts.*`, `sfx.*`, `item.audio`, `item.example.audio`).
- **Audio 2 kênh** (`src/features/audio/`): sfx (chồng lên nhau) và voice (latest-wins, chuỗi clip cách 200 ms); generation token; `claim()` / `releaseIfOwner()` theo màn; backend `expo-audio` (native) và Web Audio (web, một `AudioContext` + buffer cache).
- **Feedback** (`feedback-player.ts`): sfx của set, voice chọn `random_no_repeat`, trễ `voiceDelayMs` = 250 ms, hủy khi rời màn.
- **Progress store v1** (`src/features/progress/`): zustand persist, key `abc-progress`; chuẩn hóa và sanitize; action `addProfile`, `selectProfile`, `recordItemAttempt`, `replaceAll`.
- **Guarded storage read-only**: khi lỗi hydrate hoặc version mới hơn, ghi bị chặn; backup raw `abc-progress.backup.<ts>` (tối đa 5, không trùng bản mới nhất).
- **Recovery screen**: khôi phục từ backup, dán JSON, "Bắt đầu lại" (từ chối nếu không có backup).
- **Hydration gate**: timeout 3 s → màn recovery; banner "Cần cập nhật app" khi dữ liệu từ version mới.
- **Golden fixture** `fixtures/progress-v1.json` + test lossless.
- **Standalone guard** (web): chỉ cho chạy từ icon Màn hình chính; ngoài ra hiện "Mở app từ biểu tượng nhé!". Cho qua khi `__DEV__` hoặc `?debug=1`.
- **Màn**: 01 Chào mừng (`/`), 02 Chọn bé (`/profiles`), 03 Trang chủ (`/home`), 04 Bản đồ chữ (`/letters`), 05 Học một chữ (`/letters/[id]`), bản đồ số (`/numbers`), 07 Học một số (`/numbers/[id]`), `/coming-soon` (placeholder cho màn chưa làm).
- Test: 12 suite, 72 test (đo khi cập nhật docs, xem mục Verified).

#### Fixed (từ code review lần 1 và re-review)
- H1: focus màn dựa trên context router; màn mới push không bị màn cũ blur làm mất intro (claim/release theo token).
- H2: parse/migrate lỗi không tạo profile mặc định; JSON hợp lệ nhưng sai shape vào recovery thay vì ghi đè.
- H3: backup raw trước mọi `replaceAll`; lỗi quota hiện thông báo thay vì im lặng.
- M1: chờ `resume()` tối đa 300 ms; không xếp hàng sfx để phát dồn sau này.
- M2: `visibilitychange: hidden` và `pagehide` dừng toàn bộ audio.
- M3: sanitize id lấy từ JSON thô trước khi chuẩn hóa.
- M4: importer kiểm entry trước khi giải nén; regex sha256 16–64 hex; `finally` dọn tạm.
- M5: đếm đối tượng dùng ref theo màn; grid có `key` theo item để reset đúng.
- M6: dedupe backup so với bản mới nhất, giữ tối đa 5.
- M7: trạng thái diag và hydration đọc bằng `useSyncExternalStore`; `useIsClient` cho UI chỉ client.
- Re-review M-N1, M-N2, N3–N7: đã fix; review vòng 3 (`code-reviewer-261214-1453-phase-01-final-review`) xác nhận, 9.5/10 APPROVED.
- R1 (review vòng 3): importer báo thiếu cả content JSON được manifest liệt kê.

#### Known open
- H1 chưa có test tích hợp hook + router; N8: `replaceAll` không chờ persist ghi xong (quota đầy có thể báo thành công).
- R2 (→ P2): sfx đang chờ resume/decode có thể phát sau `stopAll()`. R3 (→ P5): `countRawProfiles` parse JSON lặp.
- Ca voice bị cancel chưa có log `cancelled`, nên chưa kiểm tự động được.
- Chưa test trên iPad Safari thật, chưa test PWA standalone thật, chưa có audio thật (smoke chỉ headless Chrome).

### Changed — âm tap của nút
- Thay tiếng click `sfx.tap` của gói nội dung bằng tiếng gõ phím mềm (90ms, peak 0.5) do app tự sinh: `assets/audio/ui/tap-soft.wav`, script `npm run sounds:ui`. Lookup chung `getAudioModule`; tải sẵn khi khởi động web; SW precache thêm `.wav`. Review 8.5/10; đã sửa docs + kiểm tham số script.

### Verified (2026-12-14)
- `npm test` (jest): 12 suite, 72/72 test pass. (retest 14:35 ghi 67, sau đó thêm test cho M-N2/N3; reviewer vòng 3 chạy lại xác nhận 72).
- `npm run typecheck`: 0 lỗi.
- `npm run lint` (expo lint): 0 error, 8 warning `require()` trong test (có chủ ý).
- Smoke headless Chrome qua `serve:dist`: 38/38 check pass; 0 console error, 0 CSP violation (báo cáo tester retest 14:35).

### Pending
- Test Safari iPad (GO/NO-GO spike và QA Phase 1): chưa có kết quả.
- Deploy preview: chờ token Cloudflare.
- Figma MCP hết quota: màn 02–13 trong snapshot thiếu màu, font, variant.
- Secret scan trước push đầu tiên.

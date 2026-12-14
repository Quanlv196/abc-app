# Brainstorm: Kiến trúc app RN "Bé học chữ cái và số"

Ngày: 2026-12-14 · Nguồn: [Plan doc](https://claude.ai/artifact/V7z7tya3BBN1UGbr8b9CCr) · [Figma](https://www.figma.com/design/YuWMy5dsJVIoZXElc0LuBL)

## 1. Bài toán & ràng buộc đã chốt

| Hạng mục | Quyết định |
|---|---|
| Người dùng | Bé 3–6 tuổi, gia đình dùng nội bộ, không lên store |
| Nội dung | 29 chữ cái TV + số 0–10, đọc theo **âm** (bờ, cờ, dờ) |
| Thiết bị | **Chỉ iPhone/iPad**, dọc, iPad căn giữa max-width |
| Máy dev | Windows, **không Mac, không Apple Developer account** |
| Phân phối | **Bé dùng: PWA** (Expo web export, "Thêm vào MH chính" trên iPad, offline). **Dev/test native: Expo Go** qua LAN. Sau này mua Apple acc → EAS Build, không đổi code |
| Phạm vi MVP | **13 màn** theo Figma (11 màn plan + Bộ sưu tập sticker + Nhận sticker mới) |
| Giọng đọc | 1 giọng, ẩn mục "Giọng đọc" trong Cài đặt; thư mục `audio/{voice}/` để mở rộng |
| Âm thanh + nội dung | **Đã có**: `abc-app-data.zip` v1.3.0. Gồm 29 chữ, 11 số, 163 audio (edge-tts HoaiMy), 29 hình từ ví dụ, 35 sticker + luật mở khóa, feedback/sfx, **137 nét tô sẵn** (100×100, 32 điểm/nét), trace engine JS mẫu kèm test |
| Backend | Không. Không tài khoản, không quảng cáo, không analytics |

**Ràng buộc then chốt:** không Mac + không Apple acc ⇒ không dev build iOS ⇒ **mọi thư viện phải chạy được trong Expo Go VÀ trên web (Safari iPad)**.

**Đính chính (verify 2026-12-14):** EAS Update KHÔNG load được trong Expo Go (chỉ dev build/preview build) ⇒ Expo Go không dùng hằng ngày được (cần PC chạy dev server). Expo Go App Store trễ SDK (SDK 55 kẹt duyệt 05/2026; SDK 58 ra 15/10/2026) ⇒ ghim SDK theo bản Expo Go trên iPad. `eas go` cũng cần Apple acc.

## 2. Các phương án đã đánh giá

### Framework
- **Expo + Expo Router (chọn)**: audio/font/haptics sẵn, EAS Update, đường nâng cấp lên build thật không đổi code.
- RN CLI thuần: loại, không có nhu cầu native đặc thù và không build iOS được trên Windows.

### Engine tô chữ (rủi ro kỹ thuật lớn nhất)
- **Skia + Gesture Handler + Reanimated (chọn)**: vẽ trên UI thread, 60fps, dùng thẳng path SVG từ Figma, có trong Expo Go.
- react-native-svg: loại, re-render qua JS dễ giật khi vẽ liên tục.

### Lưu trữ
- Zustand + MMKV: **loại vì MMKV không có trong Expo Go**.
- Zustand persist + `expo-sqlite/kv-store`: loại sau khi chọn PWA (expo-sqlite web cần WASM + header COOP/COEP).
- **Zustand persist + AsyncStorage (chọn)**: chạy Expo Go + web (localStorage), 1 dependency. Hydration async → cần màn chờ hydrate.
- expo-sqlite + Drizzle: thừa (YAGNI).

### Phân phối iOS
| Cách | Chi phí | Nhược điểm | Kết luận |
|---|---|---|---|
| Expo Go + EAS Update | 0 | **EAS Update không chạy trong Expo Go** → cần PC bật dev server | Chỉ để dev |
| Apple acc + EAS Build ad hoc | $99/năm | Phải đăng ký UDID | Tương lai |
| PWA (Expo web) | 0 | Skia web (CanvasKit ~3MB), audio policy Safari, test riêng | **Chọn cho bé dùng** |
| SideStore sideload | 0 | Refresh 7 ngày, hacky | Loại |

## 3. Giải pháp đề xuất

### Stack
- Expo SDK stable mới nhất **mà Expo Go trên App Store đang hỗ trợ**, TypeScript strict, Expo Router
- `@shopify/react-native-skia`, `react-native-gesture-handler`, `react-native-reanimated`
- `expo-audio`, `expo-font` + `@expo-google-fonts/baloo-2`, `@expo-google-fonts/nunito`, `expo-haptics`, `expo-image`, `react-native-svg` (mascot/minh họa từ Figma)
- `zustand` (persist) + `@react-native-async-storage/async-storage`
- Web/PWA: `web.output: "static"` (SDK 58 mặc định server), Skia web (CanvasKit wasm trong `public/`), `app/+html.tsx` (manifest, apple-touch-icon, viewport no-zoom), Workbox generateSW precache toàn bộ `dist/`, host static HTTPS miễn phí (Cloudflare Pages/Netlify)
- Test: `jest-expo` + RNTL cho logic thuần. Không E2E (không có simulator trên Windows), QA thủ công trên iPad

### Cấu trúc thư mục (feature-based, file kebab-case < 200 LOC)
```
src/
  app/                         # Expo Router: routes
    index.tsx                  # 01 Chào mừng
    profiles.tsx               # 02 Chọn bé
    (child)/home.tsx           # 03 Trang chủ
    (child)/letters/index.tsx  # 04 Bản đồ chữ cái
    (child)/letters/[id].tsx   # 05 Học một chữ
    (child)/trace/[id].tsx     # 06 Tô chữ / Tô số (dùng chung)
    (child)/numbers/...        # 07 Học một số (+ bản đồ số)
    (child)/games/...          # 08 Nghe và chọn, Đếm và chọn
    (child)/lesson-complete.tsx# 09
    (child)/stickers/...       # 12, 13
    parent/gate.tsx            # 10
    parent/report.tsx          # 11 (+ cài đặt)
    rest.tsx                   # "Nghỉ thôi"
  features/
    tracing/      # stroke-sampler, stroke-progress-evaluator, tracing-canvas
    audio/        # audio-player-service (singleton, preload, queue)
    games/        # question-generator (seedable), distractor-picker
    progress/     # progress-store (zustand), selectors cho báo cáo
    rewards/      # star-rules, sticker-unlock-rules
    session-timer/# daily-usage-tracker (AppState-aware)
    parent-gate/  # math-challenge-generator
  content/        # letters.json, numbers.json, games.json, stickers.json, content-loader.ts
  design-system/  # tokens.ts (màu/font/radius/shadow từ Figma), components (Button, IconButton, LetterTile, StarCounter, AnswerCard...)
assets/ audio/{voice}/letters|words|numbers|sfx, images/, strokes/
scripts/          # sheet-to-json, figma-svg-to-strokes
```

### Thiết kế các phần lõi
- **Tô chữ**: stroke JSON = danh sách nét `{ d: "<SVG path, viewBox 300×300>", start: [x,y] }`. Khi load, lấy mẫu N điểm kiểm tra dọc path (Skia `ContourMeasure`). Trong gesture worklet, ngón tay phải bắt đầu gần `start`. Mỗi điểm chạm nằm trong ngưỡng (≈10% khung, nới rộng cho bé 3 tuổi) quanh checkpoint kế tiếp thì tiến 1 bước. Đạt ≥ 90% checkpoint thì xong nét, sang nét sau. Sao tính theo độ lệch trung bình. Chỉ nhận 1 ngón (`maxPointers(1)`) để chống lòng bàn tay. Hàm đánh giá viết thuần TS để unit test.
- **Chữ có dấu, DRY**: ă/â = nét `a` + nét dấu, ê = `e` + mũ, ô/ơ = `o` + mũ/móc, ư = `u` + móc, đ = `d` + gạch. Ghép từ nét gốc và nét dấu, không vẽ lại 7 chữ.
- **Nguồn nét**: vẽ centerline từng glyph trong Figma (như frame "Nét tô chữ c"), export SVG, chạy script ra `strokes/*.json`.
- **Audio**: 1 service bọc `expo-audio`, preload âm của bài hiện tại, phát tuần tự (âm chữ → từ ví dụ), SFX đúng/sai. File m4a/mp3 mono.
- **Trò chơi**: không lưu câu hỏi; sinh từ các mục đã học, đáp án nhiễu lấy từ `confusableWith`, random có seed để test.
- **Tiến độ**: `profiles[]` → mỗi bé `{ items[id]: {stars, attempts, mistakes}, confusions["b|d"]: n, dailySeconds["YYYY-MM-DD"], stickers[], totalStars }`, có `schemaVersion` để migrate.
- **Giới hạn thời gian**: chỉ đếm khi app foreground và ở khu bé. Đạt giới hạn thì chuyển màn "Nghỉ thôi" đến hết ngày; phụ huynh qua cổng để gia hạn.
- **iPad**: container `maxWidth ≈ 600`, khung tô chiếm `min(width, height × 0.55)`.
- **Mẹo cho bố mẹ**: bật iOS **Guided Access** để khóa iPad trong PWA.

## 4. Rủi ro & giảm thiểu

| Rủi ro | Mức | Giảm thiểu |
|---|---|---|
| Chưa có file âm thanh | **Chặn nội dung** | User gửi lại; trong lúc chờ dùng placeholder để code UI/flow |
| Công vẽ nét tô 29 chữ + 10 số | Cao | Ghép nét dấu; làm 5 chữ mẫu trước để chốt format + ngưỡng |
| Expo Go App Store trễ/nhảy SDK | Trung bình | Ghim SDK = bản Expo Go trên iPad; chỉ ảnh hưởng dev, bé dùng PWA |
| Skia web / gesture / audio trên Safari iPad | **Cao** | Spike phase 0: tô 1 nét + phát 1 âm + offline trên PWA iPad trước khi làm tiếp |
| Safari: audio cần gesture đầu, công tắc im lặng, độ trễ HTMLAudio | Trung bình | Unlock audio ở chạm "Bắt đầu"; test với công tắc im lặng |
| iOS PWA không khóa được xoay màn | Thấp | Layout cột giữa max-width chịu được ngang |
| Safari cuộn/zoom/bounce khi tô | Trung bình | `touch-action:none`, viewport `user-scalable=no`, `overscroll-behavior:none` |
| Mất dữ liệu localStorage | Thấp | PWA home-screen không bị xóa sau 7 ngày; export/import tiến độ để sau (YAGNI) |
| Ngưỡng tô quá khó cho bé 3 tuổi | Trung bình | Ngưỡng cấu hình theo tuổi; thử với bé thật |
| Không có iOS simulator | Thấp | Test trực tiếp iPad qua Expo Go (LAN/tunnel) |

## 5. Tiêu chí thành công
- Tô chữ mượt 60fps trên iPad, độ trễ nét không cảm nhận được
- Từ Trang chủ vào bài học ≤ 2 chạm; không màn nào bắt bé đọc chữ
- Đủ 40 mục nội dung (âm, từ ví dụ, hình, nét) chạy offline sau lần tải đầu
- Unit test pass cho evaluator tô, question generator, progress store, timer, parent gate
- Bé dùng ≥ 5 ngày/tuần trong 2 tuần, khi đó mua Apple acc và chuyển sang build thật

## 6. Phân pha gợi ý
0. Khởi tạo Expo (SDK khớp Expo Go trên iPad) + Router + design tokens/fonts, content loader, **spike PWA trên iPad: Skia tô 1 nét + audio + offline**
1. Design-system components + màn 01–05, 07 (thẻ chữ/số + audio)
2. Engine tô (Skia) + màn 06 + script stroke, làm 5 chữ mẫu
3. Trò chơi (08) + question generator
4. Phần thưởng: 09, 12, 13 + sticker rules
5. Hồ sơ bé, progress store, cổng phụ huynh (10), báo cáo + cài đặt (11), giới hạn thời gian
6. Sản xuất nội dung đầy đủ (song song từ phase 2), PWA hoàn chỉnh (service worker, manifest, hosting), QA trên iPad

## Cập nhật sau khi có data (abc-app-data.zip)
- Không cần script trích nét từ Figma, cũng không cần ghép dấu: data đã có nét riêng cho chữ thường, chữ hoa, số; dấu phụ là nét riêng.
- Port `code/trace-engine.js` sang TS + port test mô phỏng 69 glyph sang Jest. Luật tô lấy từ `tracing.json`: tolerance 12, completeAt 0.85, không cho tô ngược.
- Metro cần `require()` tĩnh: thêm script node sinh `asset-registry.generated.ts` (đường dẫn trong JSON → require). Chỉ bundle PNG, bỏ SVG trùng.
- Store tiến độ theo schema `collection.json` (lessons.bestStars, stickers.seen, pendingCelebrations, streakDays) + các trường riêng (dailySeconds, confusions).
- Cần người nghe lại: âm ê, ô, "con ong" + 12 file lời khen/tên sticker (theo README của data).
- Bản quyền: edge-tts không chính thức, ổn cho dùng trong gia đình; trước khi phát hành công khai phải đổi sang Azure TTS.

## Câu hỏi chưa giải quyết
1. ~~Âm thanh~~, ~~từ ví dụ + hình~~, ~~sticker + luật~~: đã có trong data.
2. Bật `bonusSticker` (cứ 10 sao mở 1 sticker) không? Mặc định tắt.
3. Một bài chữ = thẻ chữ + tô chữ thường + tô chữ hoa (games.json trace rounds 2)? Đề xuất làm mặc định.
4. Hosting PWA chưa chốt (Cloudflare Pages vs Netlify), mặc định Cloudflare Pages.
5. Bản đồ số 0–10 có trong user flow nhưng Figma chưa có màn riêng: tái dùng layout Bản đồ chữ cái?

## Nguồn verify
- [Expo Go & App Store (05/2026)](https://expo.dev/changelog/expo-go-and-app-store-may-2026)
- [SDK 58](https://expo.dev/changelog/sdk-58)
- [EAS Update preview](https://docs.expo.dev/eas-update/preview/) · [EAS Build + updates](https://docs.expo.dev/eas/build/updates/)
- [expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/)

# Hướng dẫn build và deploy

> Cập nhật: 2026-12-16 · Trạng thái: build, serve, tunnel, deploy scripts đã có. P1–P6 code xong (P6 làm trên máy), chưa deploy lần nào (chờ token Cloudflare, QA iPad, Expo Go). Quy trình: [mục 12](#12-release-1-phase-2-quy-trình). Checklist QA iPad: [mục 14](#14-checklist-qa-ipad-p6).

## 1. Môi trường

| Mục | Giá trị |
|---|---|
| Cloudflare Pages project | `be-vui-hoc-ajbu5m` |
| Production (cố định) | `https://be-vui-hoc-ajbu5m.pages.dev`, branch `main` |
| Preview | `https://preview.be-vui-hoc-ajbu5m.pages.dev`, branch `preview` |
| Node / npm | 24.x / 11.x (`npm ci`) |

**Không đổi URL production.** Đổi origin làm mất toàn bộ tiến độ của bé (localStorage gắn origin). Không dùng URL hash của từng deployment để cài icon cho bé.

Cần xác nhận trong dashboard Cloudflare: production branch của project là `main` (lệnh `deploy:prod` đẩy vào `main`).

## 2. Token và bảo mật

| Biến môi trường | Ghi chú |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Token scoped **Cloudflare Pages: Edit** duy nhất. Chỉ set trong env phiên, không lưu vào repo |
| `CLOUDFLARE_ACCOUNT_ID` | Set trong env phiên |

- Bật 2FA cho tài khoản Cloudflare.
- Tắt Web Analytics của project.
- Không commit `.env*`, `.wrangler/`, token. Trước push đầu: secret scan.

## 3. Build

```bash
npm ci
npm run typecheck
npm run build:web          # dev/preview: BUILD_ID, expo export, workbox, hash CSP
npm run build:web:prod     # prod: như trên + fail nếu còn dist/dev
```

`BUILD_ID` có dạng `<git short sha | nogit>-<yyyymmdd>`, hiển thị trong badge DBG (`?debug=1`).

Các file bắt buộc trong `dist/`: `index.html`, `_headers`, `robots.txt`, `404.html`, `manifest.webmanifest`, `canvaskit.wasm`, `sw.js`. Thiếu file thì build fail.

**Giới hạn precache:** `MAX_PRECACHE_BYTES` = 23 MB trong `workbox-config.cjs`, build fail khi vượt. Đo 2026-12-16 sau khi thêm data hình và nén PNG: 543 URL / 21,3 MB. Trước đó: 411 URL / 21,9 MB (trước khi thêm `(child)/**` vào `globIgnores`: 503 URL / 24,3 MB). Lớn nhất: `canvaskit.wasm` 8,1 MB, audio 3,8 MB, JS 3,3 MB, sticker 2,3 MB. Mục tiêu đổi từ < 20 MB sang ≤ 23 MB là quyết định của phiên 2026-12-16, **chờ user xác nhận**.

`globIgnores` bỏ `(child)/**`: Expo export mỗi trang của route group `(child)` hai lần (`/home` và `/(child)/home`), app chỉ link bản đầu.

## 4. Chạy thử local và trên iPad

```bash
npm run serve:dist         # http://localhost:3000, giả lập Cloudflare Pages
npm run tunnel             # cloudflared quick tunnel → URL https://*.trycloudflare.com
```

- Mỗi lần chạy `tunnel` URL thay đổi. Mở URL trên Safari iPad, sau đó Chia sẻ → Thêm vào Màn hình chính để thử như PWA.
- Icon thử từ tunnel là icon riêng, không trùng icon production.
- Dev server cho Expo Go: `npm run start:lan`. Windows Firewall: rule Private, chỉ mở TCP 8081. Ưu tiên `--lan`, không dùng `--tunnel`.

## 5. Deploy

### Preview (thử trên iPad trước)

```bash
npm run deploy:preview     # build (không prod) + wrangler pages deploy --branch preview
```

Cài icon **preview** riêng trên iPad để QA. Không dùng icon preview làm icon chính cho bé.

### Production

```bash
npm audit --omit=dev       # chạy trong deploy:prod, dừng nếu có lỗ hổng prod
npm run deploy:prod        # build:web:prod + wrangler pages deploy --branch main
```

`deploy:prod` chạy `npm audit --omit=dev` trước và dừng nếu có lỗ hổng prod (exit 1).

Ngày 2026-12-16, audit báo 6 lỗ hổng moderate (5 advisory GHSA: `css-what` 3, `minimatch` 2) và chặn deploy. Đã vá bằng `overrides` trong `package.json`:

| Package | Override | Qua |
|---|---|---|
| `css-what` | `^8.1.0` (cho `css-select`) | `react-native-svg` |
| `minimatch` | `^11.0.13` (cho `@expo/fingerprint`) | `expo` |

Hiện `npm audit --omit=dev`: 0 lỗ hổng. `css-what` 8 là ESM-only; app không import `react-native-svg/css`. Gỡ override khi `react-native-svg`/`css-select` và `@expo/fingerprint` tự nâng dependency, rồi chạy lại audit.

Trước khi deploy production: QA đủ checklist trên PWA preview, không còn `dist/dev`, `npm run typecheck` pass.

### Cập nhật SW cho bé

Chi tiết: [system-architecture mục 3.2](./system-architecture.md#32-cập-nhật-an-toàn).

- **Không cần làm gì:** app tự kiểm bản mới mỗi lần mở hoặc quay lại từ nền, rồi tải nền. Đang ở màn 01 thì áp ngay khi tải xong; ở màn khác thì áp ở lần quay lại kế tiếp, hoặc khi mở lại app.
- **Muốn có ngay:** khu phụ huynh → khối **Ứng dụng** → **Kiểm tra cập nhật** → **Cập nhật ngay**. App mở lại ở màn 01; so dòng "build …" với `BUILD_ID` vừa deploy.
- App không đổi bản khi bé đang tô, đang chơi, đang ở màn khen, hoặc khi tiến độ chưa ghi được vào máy.
- **Bản trên máy chưa có nút "Kiểm tra cập nhật"** (build `b4ffb0f` trở về trước): đóng hẳn app (vuốt khỏi danh sách app), mở lại khi có mạng, đợi khoảng nửa phút ở màn 01 rồi bấm "Bắt đầu". Chưa đổi thì làm lại lần nữa, hoặc dùng "Tải lại dữ liệu offline". Không xóa icon.

## 6. Kiểm tra sau deploy

```bash
curl -I https://preview.be-vui-hoc-ajbu5m.pages.dev/
curl -I https://preview.be-vui-hoc-ajbu5m.pages.dev/sw.js
curl -I https://preview.be-vui-hoc-ajbu5m.pages.dev/_expo/static/
```

Kỳ vọng:

| Kiểm tra | Kết quả mong đợi |
|---|---|
| `/` | 200, có `Content-Security-Policy` với `script-src 'self' 'wasm-unsafe-eval'` và hash |
| `X-Robots-Tag` | `noindex, nofollow` |
| `Referrer-Policy` | `no-referrer` |
| `/sw.js` | `Cache-Control: no-cache` |
| File dưới `/_expo/static/*` | `Cache-Control: public, max-age=31536000, immutable` |
| `/x.html` | 308 về `/x` (chỉ để biết, không được precache) |
| URL không tồn tại | 404 với nội dung `404.html` |

Trên iPad: mở từ icon, bật `?debug=1` và xem badge DBG (BUILD_ID, caches, SW controller). Không có dòng `securitypolicyviolation`.

## 7. Rollback cơ bản

1. Vào dashboard Cloudflare Pages, project `be-vui-hoc-ajbu5m`, tab Deployments.
2. Chọn deployment trước đó đang ổn định và chọn rollback cho branch production (thao tác có trên dashboard; xác nhận lại giao diện khi dùng).
3. Mở app hai lần khi có mạng, rồi kiểm tra `curl -I` và BUILD_ID trên `?debug=1`. (Hành vi SW khi rollback chưa kiểm trên iPad.)

Quy tắc khi rollback:

- Không rollback qua mốc đổi `PROGRESS_VERSION`. Bản cũ hơn dữ liệu sẽ chỉ đọc (banner "Cần cập nhật app") và không ghi được tiến độ.
- Không bao giờ xóa icon app khi chưa sao lưu (xem mục 10). Xóa icon làm mất dữ liệu localStorage của origin.
- Không rollback giữa lúc bé đang học nếu không cần.
- Trước release đầu: thử rollback trên preview theo 3 bước trên (chưa làm). Ghi kết quả vào [nhật ký thay đổi](./project-changelog.md).

## 8. Xử lý sự cố

| Triệu chứng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| `npm run build:web` báo thiếu file | Export lỗi hoặc `workbox` lỗi | Chạy lại, xem log `expo export` |
| `build:web` báo không tìm thấy `script-src` | `_headers` bị sửa sai | Khôi phục dòng `script-src` trong `public/_headers` |
| `build:web:prod` báo có `dist/dev` | Còn route dev | Xóa `src/app/dev/` nếu còn tồn tại, trước khi release |
| Precache có redirect 308 | Thiếu `manifestTransforms` hoặc bản precache cũ | Kiểm `workbox-config.cjs`, build lại |
| `build:web` báo `precache is … MB, the limit is 23 MB` | Precache vượt `MAX_PRECACHE_BYTES` (asset mới lớn, hoặc trùng bản `(child)/`) | Xem file lớn trong `dist/`, bỏ asset thừa. Nếu phải tăng giới hạn thì ghi lý do vào docs |
| `npm audit --omit=dev` báo lỗ hổng, `deploy:prod` dừng | Lỗ hổng trong dependency prod | Xem `npm audit --omit=dev`, nâng package hoặc thêm `overrides` trong `package.json` (mục 5). Không bỏ qua audit |
| Build báo "Cloudflare Pages will not upload these files" | Asset của package npm được xuất vào `assets/node_modules/`, Wrangler không upload thư mục này | Chép asset vào `assets/` rồi import từ `@/assets/` |
| Chữ sai font hoặc không chạy offline sau deploy | Có URL trả 404, SW không cài được | Mở `?debug=1` xem trạng thái SW; kiểm URL font trả 200 |
| CSP violation trên iPad | Script hoặc style ngoài whitelist | Xem log `securitypolicyviolation` trên `?debug=1` |
| SW báo `waiting` mãi | Chưa tới điểm an toàn, tiến độ chưa ghi được, hoặc bé đang ở màn tô/game | Mở màn 01 (cold start tự áp). Nếu bé đang làm bài thì đợi rời màn đó. Hoặc vào khu phụ huynh. Nếu có banner "Chưa lưu được tiến độ mới", xử lý bộ nhớ trước |
| Deploy báo lỗi token | Thiếu `CLOUDFLARE_API_TOKEN` hoặc thiếu quyền | Đặt lại env phiên; kiểm scope Pages:Edit |

## 9. Checklist phát hành bản cho bé

- [ ] `npm ci` và `npm run typecheck` pass.
- [ ] `npm run build:web:prod` pass.
- [ ] Đã deploy preview và QA trên icon preview.
- [ ] `curl -I` đúng header (mục 6).
- [ ] Không có request bên thứ ba (kiểm bằng `?debug=1` hoặc DevTools trên máy).
- [ ] `npm test` pass; `npm run lint` 0 error.
- [ ] `npm audit --omit=dev` không có lỗ hổng.
- [ ] 15 file audio (mục 13) đã được nghe, hoặc chấp nhận có chủ ý.
- [ ] Phụ huynh đã sao chép tiến độ trước khi cập nhật (khu phụ huynh → Sao lưu → Sao chép tiến độ).
- [ ] Không xóa icon trên iPad khi chưa sao lưu.

## 10. Hướng dẫn phụ huynh

- Cài từ Safari: mở URL production, Chia sẻ → Thêm vào Màn hình chính. Chỉ mở app từ icon.
- Vào khu phụ huynh: nút biểu tượng phụ huynh ở Chọn bé (02), Trang chủ (03) hoặc màn "Nghỉ thôi". Trả lời phép cộng hai chữ số để vào. Sai 3 lần thì chờ 30 giây; các lần sai sau, cứ 3 lần lại chờ 2 phút.
- **Sao lưu**: khu phụ huynh → khối Sao lưu → **Sao chép tiến độ**. Nội dung vào clipboard (hoặc mở share sheet). Nếu không copy được, màn hiện ô text để chép tay. Dán vào Ghi chú hoặc tin nhắn cho chính mình để giữ. Nút chỉ hiện khi đã có bé.
- **Khôi phục**: khu phụ huynh → "Khôi phục từ bản đã giữ": dán nội dung đã sao chép, app hỏi xác nhận kèm tên các bé trong bản đó. Khôi phục **thay toàn bộ** tiến độ hiện có. Trước khi thay, app giữ dữ liệu cũ thành một bản backup. Bản từ app mới hơn, hoặc bản có bé bị hỏng một phần, bị từ chối và app không đổi gì.
- **Sẵn sàng offline ✓**: khối Ứng dụng báo app đã tải đủ file để chạy không cần mạng. Nếu còn "Chưa sẵn sàng offline ✗", mở app khi có mạng và đợi.
- **Kiểm tra cập nhật**: khối Ứng dụng → "Kiểm tra cập nhật". Có bản mới thì app tải về rồi hiện "Cập nhật ngay"; tiến độ giữ nguyên.
- **Tải lại dữ liệu offline** (khi app thiếu file hoặc không chạy được lúc mất mạng): tải lại bộ file offline, tiến độ giữ nguyên. Giữ mạng và để app mở tới khi dòng "Sẵn sàng offline ✓" hiện lại. Nút không chạy khi có tiến độ chưa ghi được vào máy.
- **Giới hạn mỗi ngày**: khu phụ huynh → Cài đặt → Giới hạn mỗi ngày (Tắt, 10, 15, 20, 30 phút). Tính chung cho cả iPad. Hết giờ: bài tô hoặc game đang làm được làm nốt, tối đa 3 phút học, rồi màn "Nghỉ thôi" hiện. Ở "Nghỉ thôi", bấm nút phụ huynh để thêm 10 hoặc 20 phút cho hôm nay. Ngày mới thì tự hết giới hạn.
- Không xóa icon khi chưa sao chép tiến độ. Xóa icon làm mất toàn bộ dữ liệu của bé.
- **Sao lưu định kỳ** (ví dụ mỗi tuần, và trước khi xóa icon hoặc rollback): khu phụ huynh → Sao chép tiến độ, dán vào Ghi chú hoặc tin nhắn cho chính mình.
- Nên bật iOS Guided Access để khóa iPad trong app.
- Giọng đọc edge-tts chỉ dùng trong gia đình; đổi sang Azure TTS trước khi chia sẻ rộng.

### Mẹo QA giới hạn thời gian

- Mức "1" phút trong Cài đặt chỉ có trên dev server (`__DEV__`). Preview và production không có.
- Thử "Nghỉ thôi" trên preview: sao chép tiến độ, sửa `state.settings.dailyLimitMinutes` thành `1` trong JSON, khôi phục bản đó, rồi học khoảng một phút.

## 11. Import gói data mới (kế hoạch P0–P6)

```bash
node scripts/import-content-package.mjs data-source/abc-app-data-vX.zip
npm run content:registry
npm test
```

Importer chỉ nhận `content/*.json` và asset khớp allow-list, verify sha256. Không chạy script trong gói data.

## 12. Release 1 (Phase 2): quy trình

Thứ tự: token → preview → kiểm trên `*.pages.dev` → QA iPad → production. Không bỏ bước.

| Bước | Việc | Ghi chú |
|---|---|---|
| 1. Token | User tự tạo token Cloudflare (scope **Cloudflare Pages: Edit**), đặt `CLOUDFLARE_API_TOKEN` và `CLOUDFLARE_ACCOUNT_ID` trong env của phiên | Không ghi giá trị vào docs, code, log, `.env` trong repo hoặc commit |
| 2. Preview | `npm run deploy:preview` | Branch `preview`: `https://preview.be-vui-hoc-ajbu5m.pages.dev` |
| 3. Kiểm trên `*.pages.dev` | Bảng dưới | Bắt buộc trước QA iPad |
| 4. QA iPad | Cài icon **preview** riêng, QA theo [mục 14](#14-checklist-qa-ipad-p6) | Không dùng icon preview làm icon chính |
| 5. Production | `npm run deploy:prod` | Chỉ sau khi bước 3 và 4 pass. Lệnh chạy `npm audit --omit=dev` trước |

Kiểm trên `*.pages.dev` (chưa có kết quả, ghi kết quả thực tế vào changelog khi làm):

| Kiểm tra | Cách | Kỳ vọng |
|---|---|---|
| SW cài được | Mở preview lần đầu khi có mạng, bật `?debug=1` | Log có `sw installed`, không có lỗi SW |
| `/letters` (không `/` cuối) | `curl -I https://preview.be-vui-hoc-ajbu5m.pages.dev/letters` | Ghi mã và `Location` thực tế. Kỳ vọng: redirect về `/letters/` (Pages clean URL). Precache dùng `/letters/` |
| `/letters/`, `/numbers/` | `curl -I` tương tự | 200 |
| Offline | Mở từ icon khi có mạng, bật chế độ máy bay, đóng hẳn app, mở lại từ icon, vào Bản đồ chữ rồi mở một chữ | Vào được và tô được. Chưa kiểm trên iPad |

Ghi chú: bản precache sửa ngày 2026-12-15 là lý do bước "SW cài được" và "offline" phải kiểm riêng, vì trước đó SW không cài được nên không có offline từ P1.

## 13. Audio cần lưu ý

Chưa có người nghe soát 15 file dưới đây (user chọn bỏ qua). Phát hiện sai khi dùng thì thay file theo cách ở cuối mục. Đường dẫn đều dưới `assets/audio/`, đuôi `.mp3`.

Báo cáo `bao-cao-kiem-tra-audio.json` (máy nghe khác chữ đúng):

| File | Đúng | Máy nghe |
|---|---|---|
| `letters/ee.mp3` | ê | "E" |
| `letters/oo.mp3` | ô | "O" |
| `words/con-ong.mp3` | con ong | con ông |

Báo cáo này có 7 mismatch; 4 file còn lại (d, i, x, y) chỉ lệch cách viết hoặc đồng âm giọng Bắc, không nằm trong danh sách.

Báo cáo `bao-cao-kiem-tra-audio-phan-thuong.json` (câu đúng → máy nghe):

| File | Đúng | Máy nghe |
|---|---|---|
| `feedback/hoan-ho.mp3` | Hoan hô! Bé giỏi quá! | Hoàng hô |
| `feedback/nghe-ky.mp3` | Bé nghe lại thật kỹ nào! | Bế |
| `feedback/hai-sao.mp3` | Bé được hai ngôi sao! | Bế |
| `feedback/ca-bang-chu.mp3` | cả bảng chữ cái | cả bản |
| `stickers/mat-trang.mp3` | Mặt trăng tròn | Mạch trăng |
| `stickers/que-kem.mp3` | Que kem mát lạnh | Quê tên |
| `stickers/con-ong.mp3` | Chú ong vàng | Chú ông |
| `stickers/cuc-pin.mp3` | Cục pin | Cục binh |
| `stickers/con-voi.mp3` | Chú voi tai to | Chú vòi tay to |
| `stickers/cau-vong.mp3` | Cầu vồng | Cầu vòng |
| `stickers/cup-vang.mp3` | Cúp vàng | Cúc vàng |
| `stickers/vuong-mien.mp3` | Vương miện | Vương miệng |

**Cách thay file sai:**

1. User gửi file mới (cùng tên, đuôi `.mp3`).
2. Copy đè vào `assets/audio/<đường dẫn>`.
3. `npm run content:registry` (sinh lại `src/content/asset-registry.generated.ts`).
4. `npm test`, rồi `npm run build:web:prod` trước khi deploy.

## 14. Checklist QA iPad (P6)

Chạy trên PWA mở từ icon (icon preview cho bản thử, icon production cho bản chính). Gộp mục QA của [phase-06](../plans/261214-0921-kids-alphabet-numbers-mvp/phase-06-content-qa-pwa-finalize-ipad-qa.md) và các mục dời từ P2, P5. Ghi kết quả vào [nhật ký thay đổi](./project-changelog.md).

**Offline và cài đặt**
- [ ] Online lần đầu → chế độ máy bay → đóng hẳn app → mở lại: mọi màn, ảnh, âm, canvas chạy; "Sẵn sàng offline ✓" hiện trong khu phụ huynh.
- [ ] Gián đoạn lần cài đầu (khóa iPad giữa lúc tải) → mở lại → tự hoàn tất, "Sẵn sàng offline ✓".
- [ ] "Tải lại dữ liệu offline": mất mạng giữa chừng app vẫn mở; reload khi còn tiến độ chưa ghi không mất dữ liệu.
- [ ] Mở URL trong Safari tab → màn "Mở app từ icon".

**Luồng học**
- [ ] 01 → 02 → 03 → 04 → 05 → 06 (thường và hoa) → 09 → 13 → 12.
- [ ] 07 và tô số (gồm số 0); 3 trò chơi (08).
- [ ] Audio: công tắc im lặng on/off; bấm nhanh không chồng, không âm muộn; sau 6 s idle vẫn phát.
- [ ] Xoay ngang: layout cột giữa không vỡ.

**Tô chữ và số (06)**
- [ ] Không cuộn, không zoom khi tô; ngón thứ hai không phá nét.
- [ ] Chốt `BARELY_MOVED` = 5 trên iPad: palm trôi bao nhiêu; iPadOS có gửi `pointercancel`/`touchcancel` cho palm không.
- [ ] Ngón thứ hai chạm gần start dot không cướp nét đang vẽ.
- [ ] Hint sau 2 lần sai; idle 6 s.

**Cập nhật SW**
- [ ] Deploy bản mới → khu phụ huynh → "Kiểm tra cập nhật" → "Cập nhật ngay" → app mở ở 01 với build mới, tiến độ còn.
- [ ] Deploy bản mới khi app treo nền ở trang chủ → mở lại (tải) → xuống nền, mở lại lần nữa → build mới. Không bấm gì.
- [ ] Cài icon mới, deploy ngay trong lần mở đầu tiên → app vẫn nhận bản mới.
- [ ] Deploy bản mới khi PWA đang treo nền → resume → màn tô vẫn chạy.
- [ ] Bản mới áp ở màn 01 (cold start) hoặc cổng 10; BUILD_ID đổi; không reload giữa bài.

**Khu phụ huynh và giới hạn thời gian**
- [ ] Sao lưu → khôi phục (trên icon preview) đúng dữ liệu.
- [ ] Vuốt forward từ "Chọn bé" sau khi thoát khu phụ huynh: báo cáo có mở lại không (M4).
- [ ] Giới hạn thời gian (bật thử): hết giờ → "Nghỉ thôi" → gia hạn qua cổng; cooldown sau 3 lần sai.
- [ ] Khởi động lại iPad: tiến độ còn; 3 hồ sơ độc lập; báo cáo đúng với Figma.

**Bảo mật và khóa**
- [ ] Safari Web Inspector hoặc `?debug=1`: 0 request bên thứ ba; không có `securitypolicyviolation`.
- [ ] Guided Access khóa được app.
- [ ] Rollback thử trên preview (mục 7).

Expo Go (LAN, `npm run start:lan`): smoke 01 → 05 → 06 → 09, ghi kết quả. Lỗi chỉ có trên native thì đưa vào backlog nếu PWA không bị ảnh hưởng.

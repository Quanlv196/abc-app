# Hướng dẫn build và deploy

> Cập nhật: 2026-12-15 · Trạng thái: build, serve, tunnel, deploy scripts đã có. Release 1 (Phase 2) và các phase sau đến P5 code xong, chưa deploy lần nào (chờ token Cloudflare, QA iPad). Quy trình: [mục 12](#12-release-1-phase-2-quy-trình).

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

Trước khi deploy production: QA đủ checklist trên PWA preview, không còn `dist/dev`, `npm run typecheck` pass.

### Cập nhật SW cho bé

Bản mới chỉ kích hoạt tại điểm an toàn: màn 01 (lúc mở app, và khi bấm "Bắt đầu") và khu phụ huynh. Không ép bé tải lại giữa bài. Nút "Bắt đầu" và khu phụ huynh chỉ tải lại khi tiến độ đã ghi được vào máy. Sau deploy production, mở app và bấm "Bắt đầu" ở màn 01 (hoặc vào khu phụ huynh) để SW áp bản mới. Trang chủ không còn là điểm an toàn.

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

## 8. Xử lý sự cố

| Triệu chứng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| `npm run build:web` báo thiếu file | Export lỗi hoặc `workbox` lỗi | Chạy lại, xem log `expo export` |
| `build:web` báo không tìm thấy `script-src` | `_headers` bị sửa sai | Khôi phục dòng `script-src` trong `public/_headers` |
| `build:web:prod` báo có `dist/dev` | Còn route dev | Xóa `src/app/dev/` nếu còn tồn tại, trước khi release |
| Precache có redirect 308 | Thiếu `manifestTransforms` hoặc bản precache cũ | Kiểm `workbox-config.cjs`, build lại |
| Build báo "Cloudflare Pages will not upload these files" | Asset của package npm được xuất vào `assets/node_modules/`, Wrangler không upload thư mục này | Chép asset vào `assets/` rồi import từ `@/assets/` |
| Chữ sai font hoặc không chạy offline sau deploy | Có URL trả 404, SW không cài được | Mở `?debug=1` xem trạng thái SW; kiểm URL font trả 200 |
| CSP violation trên iPad | Script hoặc style ngoài whitelist | Xem log `securitypolicyviolation` trên `?debug=1` |
| SW báo `waiting` mãi | Chưa tới điểm an toàn, hoặc tiến độ chưa ghi được nên app không tải lại | Mở màn 01 rồi bấm "Bắt đầu", hoặc vào khu phụ huynh. Nếu có banner "Chưa lưu được tiến độ mới", xử lý bộ nhớ trước |
| Deploy báo lỗi token | Thiếu `CLOUDFLARE_API_TOKEN` hoặc thiếu quyền | Đặt lại env phiên; kiểm scope Pages:Edit |

## 9. Checklist phát hành bản cho bé

- [ ] `npm ci` và `npm run typecheck` pass.
- [ ] `npm run build:web:prod` pass.
- [ ] Đã deploy preview và QA trên icon preview.
- [ ] `curl -I` đúng header (mục 6).
- [ ] Không có request bên thứ ba (kiểm bằng `?debug=1` hoặc DevTools trên máy).
- [ ] Phụ huynh đã sao chép tiến độ trước khi cập nhật (khu phụ huynh → Sao lưu → Sao chép tiến độ).
- [ ] Không xóa icon trên iPad khi chưa sao lưu.

## 10. Hướng dẫn phụ huynh

- Cài từ Safari: mở URL production, Chia sẻ → Thêm vào Màn hình chính. Chỉ mở app từ icon.
- Vào khu phụ huynh: nút biểu tượng phụ huynh ở Chọn bé (02), Trang chủ (03) hoặc màn "Nghỉ thôi". Trả lời phép cộng hai chữ số để vào. Sai 3 lần thì chờ 30 giây; các lần sai sau, cứ 3 lần lại chờ 2 phút.
- **Sao lưu**: khu phụ huynh → khối Sao lưu → **Sao chép tiến độ**. Nội dung vào clipboard (hoặc mở share sheet). Nếu không copy được, màn hiện ô text để chép tay. Dán vào Ghi chú hoặc tin nhắn cho chính mình để giữ. Nút chỉ hiện khi đã có bé.
- **Khôi phục**: khu phụ huynh → "Khôi phục từ bản đã giữ": dán nội dung đã sao chép, app hỏi xác nhận kèm tên các bé trong bản đó. Khôi phục **thay toàn bộ** tiến độ hiện có. Trước khi thay, app giữ dữ liệu cũ thành một bản backup. Bản từ app mới hơn, hoặc bản có bé bị hỏng một phần, bị từ chối và app không đổi gì.
- **Sẵn sàng offline ✓**: khối Ứng dụng báo app đã tải đủ file để chạy không cần mạng. Nếu còn "Chưa sẵn sàng offline ✗", mở app khi có mạng và đợi.
- **Tải lại dữ liệu offline**: tải lại bộ file offline, tiến độ giữ nguyên. Giữ mạng và để app mở tới khi dòng "Sẵn sàng offline ✓" hiện lại. Nút không chạy khi có tiến độ chưa ghi được vào máy.
- **Giới hạn mỗi ngày**: khu phụ huynh → Cài đặt → Giới hạn mỗi ngày (Tắt, 10, 15, 20, 30 phút). Tính chung cho cả iPad. Hết giờ: bài tô hoặc game đang làm được làm nốt, tối đa 3 phút học, rồi màn "Nghỉ thôi" hiện. Ở "Nghỉ thôi", bấm nút phụ huynh để thêm 10 hoặc 20 phút cho hôm nay. Ngày mới thì tự hết giới hạn.
- Không xóa icon khi chưa sao chép tiến độ. Xóa icon làm mất toàn bộ dữ liệu của bé.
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
| 4. QA iPad | Cài icon **preview** riêng, QA theo mục 9 | Không dùng icon preview làm icon chính |
| 5. Production | `npm run deploy:prod` | Chỉ sau khi bước 3 và 4 pass. Lệnh chạy `npm audit --omit=dev` trước |

Kiểm trên `*.pages.dev` (chưa có kết quả, ghi kết quả thực tế vào changelog khi làm):

| Kiểm tra | Cách | Kỳ vọng |
|---|---|---|
| SW cài được | Mở preview lần đầu khi có mạng, bật `?debug=1` | Log có `sw installed`, không có lỗi SW |
| `/letters` (không `/` cuối) | `curl -I https://preview.be-vui-hoc-ajbu5m.pages.dev/letters` | Ghi mã và `Location` thực tế. Kỳ vọng: redirect về `/letters/` (Pages clean URL). Precache dùng `/letters/` |
| `/letters/`, `/numbers/` | `curl -I` tương tự | 200 |
| Offline | Mở từ icon khi có mạng, bật chế độ máy bay, đóng hẳn app, mở lại từ icon, vào Bản đồ chữ rồi mở một chữ | Vào được và tô được. Chưa kiểm trên iPad |

Ghi chú: bản precache sửa ngày 2026-12-15 là lý do bước "SW cài được" và "offline" phải kiểm riêng, vì trước đó SW không cài được nên không có offline từ P1.

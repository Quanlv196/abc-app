# Hướng dẫn build và deploy

> Cập nhật: 2026-12-15 · Trạng thái: build, serve, tunnel, deploy scripts đã có. Release 1 (Phase 2) code xong, chưa deploy lần nào (chờ token Cloudflare, QA iPad). Quy trình: [mục 12](#12-release-1-phase-2-quy-trình).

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

Bản mới chỉ kích hoạt tại điểm an toàn (Trang chủ, cold start, khu phụ huynh). Không ép bé tải lại giữa bài. Sau deploy production, mở app và vào Trang chủ để SW áp bản mới.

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
| SW báo `waiting` mãi | Chưa tới điểm an toàn | Vào Trang chủ hoặc mở khu phụ huynh |
| Deploy báo lỗi token | Thiếu `CLOUDFLARE_API_TOKEN` hoặc thiếu quyền | Đặt lại env phiên; kiểm scope Pages:Edit |

## 9. Checklist phát hành bản cho bé

- [ ] `npm ci` và `npm run typecheck` pass.
- [ ] `npm run build:web:prod` pass.
- [ ] Đã deploy preview và QA trên icon preview.
- [ ] `curl -I` đúng header (mục 6).
- [ ] Không có request bên thứ ba (kiểm bằng `?debug=1` hoặc DevTools trên máy).
- [ ] Phụ huynh đã sao lưu tiến độ trước khi cập nhật (từ P2 trở đi).
- [ ] Không xóa icon trên iPad khi chưa sao lưu.

## 10. Hướng dẫn phụ huynh (kế hoạch P6)

- Cài từ Safari: mở URL production, Chia sẻ → Thêm vào Màn hình chính. Chỉ mở app từ icon.
- Sao lưu tiến độ (có từ P2): ở màn đầu, chạm mascot 5 lần → **Sao lưu** → **Sao chép tiến độ**. Nếu không copy được, màn hiện ô text để chép tay.
- Không xóa icon khi chưa sao lưu tiến độ (UI sao lưu đầy đủ ở P5).
- Nên bật iOS Guided Access để khóa iPad trong app.
- Giọng đọc edge-tts chỉ dùng trong gia đình; đổi sang Azure TTS trước khi chia sẻ rộng.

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

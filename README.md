# Bé vui học — chữ cái & số (MVP)

Expo (SDK 58, Expo Router, TS strict) app dạy 29 chữ cái tiếng Việt + số 0–10 cho bé 3–6 tuổi.
Bé dùng bản **PWA** (static export, "Thêm vào MH chính" trên iPad, offline bằng Workbox).
Expo Go chỉ dùng để dev (best-effort). Kế hoạch: [plans/261214-0921-kids-alphabet-numbers-mvp/plan.md](plans/261214-0921-kids-alphabet-numbers-mvp/plan.md).

## Môi trường

| Mục | Giá trị |
|---|---|
| Node / npm | 24.x / 11.x (cài bằng `npm ci`, lockfile commit) |
| Expo SDK | 58 (`expo@~58.1.3`) |
| Expo Go trên iPad | _(ghi version + "Supported SDK" sau khi cài; tắt App Store auto-update)_ |
| Cloudflare Pages project | `be-vui-hoc-ajbu5m` |
| URL production (chính thức) | `https://be-vui-hoc-ajbu5m.pages.dev` — **không đổi** (đổi origin = mất dữ liệu bé) |
| URL preview | `https://preview.be-vui-hoc-ajbu5m.pages.dev` (icon "preview" riêng trên iPad) |

## Lệnh

```bash
npm ci                   # cài đúng lockfile
npm run start:lan        # dev server cho Expo Go (ưu tiên --lan, không --tunnel)
npm run web              # dev web
npm run typecheck        # tsc --noEmit
npm run lint             # expo lint

npm run build:web        # BUILD_ID → expo export (static) → workbox SW → hash inline script vào CSP
npm run serve:dist       # phục vụ dist/ giống Cloudflare Pages (_headers, clean URL 308, 404) ở :3000
npm run tunnel           # HTTPS quick tunnel (cloudflared) tới :3000 → mở trên iPad

npm run deploy:preview   # build + wrangler pages deploy --branch preview
npm run deploy:prod      # npm audit --omit=dev + build --prod (fail nếu còn route dev) + deploy main
npm run icons:pwa        # sinh public/icons/* từ mascot
```

Deploy cần `CLOUDFLARE_API_TOKEN` (quyền **Cloudflare Pages: Edit** duy nhất) + `CLOUDFLARE_ACCOUNT_ID` trong env của phiên —
không lưu vào repo. Bật 2FA tài khoản Cloudflare, tắt Web Analytics.

Firewall Windows (Expo Go qua LAN): rule profile Private, chỉ mở TCP 8081.

## Debug

- Thêm `?debug=1` vào URL → badge **DBG** góc phải dưới: BUILD_ID, Cache Storage, dung lượng, trạng thái SW, log 200 dòng
  (lỗi JS, CSP violation, SW lifecycle, audio). Log lưu ở `localStorage['abc-diag']`.
- Không bao giờ hiện cho bé nếu không có `?debug=1`.

## Spike PWA (P0) — GO/NO-GO

Route tạm `/dev/spike` (xóa cuối P2). Kiểm trên **PWA preview mở từ icon** trên iPad.

| GO item | Kết quả |
|---|---|
| Tô nét `c` mượt, không cuộn/zoom/bounce | _chờ iPad_ |
| Audio (a) tự phát khi vào route sau `router.push` | _chờ iPad_ |
| Audio (b) phát từ `setTimeout(6000)` | _chờ iPad_ |
| Audio (c) chuỗi 3 clip | _chờ iPad_ |
| Audio (d) sfx + giọng chồng nhau | _chờ iPad_ |
| Audio (e) background → resume → phát được; công tắc im lặng | _chờ iPad_ |
| Máy bay → đóng hẳn → mở lại từ icon: canvas + audio chạy | _chờ iPad_ |
| 0 vi phạm CSP; `curl -I` đủ headers; precache `.html` 200 không 308 | Headless Chrome qua `serve:dist`: OK — _chờ Safari + CF_ |
| Deploy bản 2 → chỉ áp khi gọi `applyUpdateIfSafe()` | _chờ iPad_ |

**Impl audio thắng:** _chờ kết quả_ → quyết định `audio-player-service.web.ts` ở P1.

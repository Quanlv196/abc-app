# Bé vui học — chữ cái & số (MVP)

Expo (SDK 58, Expo Router, TS strict) app dạy 29 chữ cái tiếng Việt + số 0–10 cho bé 3–6 tuổi.
Bé dùng bản **PWA** (static export, "Thêm vào MH chính" trên iPad, offline bằng Workbox).
Expo Go chỉ dùng để dev (best-effort). Kế hoạch: [plans/261214-0921-kids-alphabet-numbers-mvp/plan.md](plans/261214-0921-kids-alphabet-numbers-mvp/plan.md).

**Trạng thái (2026-12-18):**

| Phase | Trạng thái |
|---|---|
| P0 Setup, importer, registry, tokens, spike PWA | Đang làm: còn test iPad (GO/NO-GO) và deploy preview (chờ token Cloudflare) |
| P1 Content, audio, tiến độ, màn 01–05, 07, bản đồ số | Implemented, chờ QA iPad |
| P2 Tô chữ/số (06), màn 09, sao lưu tối thiểu (Release 1) | Code xong, chưa deploy, chưa QA iPad |
| P3 Trò chơi (08): nghe và chọn chữ/số, đếm và chọn | Code xong, chưa deploy, chưa QA iPad |
| P4 Sticker, streak, màn 12 (bộ sưu tập), 13 (nhận sticker), 09 "Mở quà" | Code xong, chưa deploy, chưa QA iPad, chưa nghe âm thanh thật |
| P5 Khu phụ huynh: cổng, báo cáo, cài đặt, sao lưu/khôi phục, giới hạn thời gian, "Nghỉ thôi" | Code xong, chưa deploy, chưa test trên iPad, chưa nghe âm thật |
| P6 Content QA, PWA hardening, docs | Làm trên máy xong: precache 21,9 MB, SW cập nhật ở cold start, audit 0 lỗ hổng. Chưa deploy, chưa QA iPad, chưa Expo Go, chưa nghe audio thật |

Mục **Hình dạng** (12 hình, branch `feat/shapes`, chưa commit): phase 1–3 xong trên máy. Phase 1: data v1.4.0, nén PNG, content layer, tiến độ, 13 sticker mới. Phase 2: màn 14 `/shapes` (3 cấp), màn 15 `/shapes/[id]`, tô hình có nhấc tay giữ tiến độ (`SHAPE_COMPLETE_AT` 0,95). Phase 3: trò chơi "Nghe và chọn hình" và "Tìm đồ vật" (màn 16 `/games/find-object`); hub `/games` có 5 thẻ. Chưa QA iPad, chưa deploy; phase 4–5 chưa làm. [Plan](plans/261216-1119-shapes-learning-feature/plan.md).

Đã kiểm (Hình phase 3, 2026-12-18, trên máy): jest 47 suite / 766 test pass, `tsc` 0 lỗi, lint 0 error / 14 warning, `build:web` pass, precache 22,1 MB (573 URL), smoke Chrome headless 2 trò hình pass (offline, tap dồn, confusions). Chưa QA iPad, chưa deploy.

Đã kiểm (P6, trên máy): jest 42 suite / 642 test pass, `tsc` 0 lỗi, lint 0 error / 14 warning (13 `require()` trong test, 1 `eslint-disable` thừa ở `asset-registry.generated.ts`), `build:web:prod` pass, smoke Chrome headless qua `serve:dist` 40/40 (chạy 5 lần). Chưa có kết quả trên Safari iPad, chưa có audio thật, chưa deploy bản P2–P6. Audio có 15 file cần người nghe (không nghe soát theo lựa chọn của user): [deployment-guide mục 13](docs/deployment-guide.md#13-audio-cần-lưu-ý).
Snapshot Figma chỉ partial (Figma MCP hết quota sau màn 01): xem [docs/design-system/figma-snapshots/](docs/design-system/figma-snapshots/README.md).

## Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [Tổng quan và PDR](docs/project-overview-pdr.md) | Mục tiêu, phạm vi MVP, FR/NFR, quyết định đã chốt |
| [Tóm tắt codebase](docs/codebase-summary.md) | Cấu trúc thư mục hiện tại, vai trò module, scripts |
| [Chuẩn mã nguồn](docs/code-standards.md) | Đặt tên, TypeScript, schema tiến độ, CSP, kiểm thử, commit |
| [Kiến trúc hệ thống](docs/system-architecture.md) | PWA, Service Worker, CSP, nội dung, audio, tiến độ và recovery, deploy |
| [Design tokens](docs/design-system/tokens.md) | Màu, font, bóng, kích thước từ Figma `0:1`, lệch so với Figma |
| [Component catalog](docs/design-system/components.md) | Component dùng chung và hành vi chung |
| [Lộ trình](docs/project-roadmap.md) | 7 phase P0–P6, milestones, GO/NO-GO |
| [Build và deploy](docs/deployment-guide.md) | Lệnh build, tunnel iPad, deploy preview/prod, rollback |
| [Nhật ký thay đổi](docs/project-changelog.md) | Thay đổi theo ngày |
| [Nguyên tắc thiết kế](docs/design-system/design-principles.md) | Chuẩn UX cho bé |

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
npm run lint             # expo lint (0 error; 14 warning: 13 require() trong test, có chủ ý; 1 eslint-disable thừa ở asset-registry.generated.ts)
npm test                 # jest (jest-expo), quét src/**/*.test.ts(x)
npm run content:import   # giải nén data-source/abc-app-data-1612.zip (v1.4.0) → content/ + assets/ (kiểm sha256, chống zip-slip, nén PNG)
npm run content:registry # sinh src/content/asset-registry.generated.ts (chạy sau khi đổi content/ hoặc assets/audio)
npm run sounds:ui        # sinh assets/audio/ui/tap-soft.wav (tiếng tap nút; --variant pop|wood, --preview <dir>)

npm run build:web        # BUILD_ID → expo export (static) → workbox SW → hash inline script vào CSP
npm run serve:dist       # phục vụ dist/ giống Cloudflare Pages (_headers, clean URL 308, 404) ở :3000
npm run tunnel           # HTTPS quick tunnel (cloudflared) tới :3000 → mở trên iPad

npm run deploy:preview   # build + wrangler pages deploy --branch preview
npm run deploy:prod      # npm audit --omit=dev + build --prod (fail nếu còn route dev) + deploy main
npm run icons:pwa        # sinh public/icons/* từ mascot
```

Chi tiết deploy, header kiểm tra và rollback: [docs/deployment-guide.md](docs/deployment-guide.md).

Deploy cần `CLOUDFLARE_API_TOKEN` (quyền **Cloudflare Pages: Edit** duy nhất) + `CLOUDFLARE_ACCOUNT_ID` trong env của phiên —
không lưu vào repo. Bật 2FA tài khoản Cloudflare, tắt Web Analytics.

Firewall Windows (Expo Go qua LAN): rule profile Private, chỉ mở TCP 8081.

## Debug

- Thêm `?debug=1` vào URL → badge **DBG** góc phải dưới: BUILD_ID, Cache Storage, dung lượng, trạng thái SW, log 200 dòng
  (lỗi JS, CSP violation, SW lifecycle, audio). Log lưu ở `localStorage['abc-diag']`.
- Trong khu phụ huynh (màn 11, khối **Ứng dụng**): chạm dòng "Phiên bản …" 5 lần để bật overlay. Chỉ nằm trong bộ nhớ: tải lại app là tắt.
- Không hiện cho bé nếu không có `?debug=1` hoặc lần chạm đó.

## Checklist QA iPad (GO/NO-GO, từ spike P0)

Route spike `/dev/spike` đã xóa ở P2, nên kiểm lại trên màn thật: tô `c` ở `/trace/[id]`, audio ở `/letters/[id]`. Kiểm trên **PWA preview mở từ icon** trên iPad. Quy trình release: [deployment-guide mục 12](docs/deployment-guide.md#12-release-1-phase-2-quy-trình). Checklist QA iPad đầy đủ (P6): [deployment-guide mục 14](docs/deployment-guide.md#14-checklist-qa-ipad-p6).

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
| Khu phụ huynh (P5): cổng phép cộng, sai 3 lần thì chờ 30 s; báo cáo đúng bé; "Thêm 10 phút" và "Nghỉ thôi" | _chờ iPad_ |
| P5: "Sao chép tiến độ" rồi dán lại (khôi phục); "Tải lại dữ liệu offline" giữ mạng tới khi hiện lại "Sẵn sàng offline ✓" | _chờ iPad_ |

**Impl audio thắng:** _chờ kết quả_ → quyết định `audio-player-service.web.ts` ở P1.

# Test report — Phase 01 (+ P0 còn thiếu) — "Bé vui học"

Ngày: 2026-12-14 · Môi trường: Windows 11, Node 24.20.0, Expo SDK 58, TS 6, jest-expo 58
Phạm vi: typecheck, unit test, build web, smoke runtime (headless Chrome) màn 01–05, 07, coming-soon, standalone guard, hydrate error path.
Không sửa `src/`, không commit, không thêm test mới, không mock/cheat.

## 1. Tổng quan kết quả

| Hạng mục | Kết quả |
|---|---|
| `npx tsc --noEmit` | PASS (exit 0, 0 error) |
| `npx jest` | PASS — 12/12 suites, 62/62 tests, ~2.9s |
| `npm run build:web` | PASS (exit 0) — 433 URL precache (~25.2 MB), CSP hash inline script OK |
| `npm run serve:dist` (port 3000) | PASS — CSP header đúng `_headers`, 200 `/` |
| Smoke runtime headless Chrome (23 check) | **22/22 PASS** (bản chạy cuối; 1 check sai selector ở lần đầu đã sửa, xem mục 5) |
| Console error / pageerror | 0 |
| CSP violation (`securitypolicyviolation` + diag) | 0 |

Tổng: không có blocker. Phase 01 đạt các tiêu chí smoke đã định trong plan.

## 2. Smoke runtime — chi tiết

Browser: Chrome 159 system (`C:/Program Files/Google/Chrome/...`) qua `puppeteer` 24.43 (cài từ deps của skill `chrome-devtools`). Viewport 820×1180. Profile sạch (`userDataDir` tạm).

| # | Kiểm | Kết quả | Ghi chú |
|---|---|---|---|
| 1 | `/?debug=1` → "Bé Vui Học" + nút "Bắt đầu" | PASS | |
| 2 | "Bắt đầu" → `/profiles`, đúng 1 hồ sơ "Bé" | PASS | fresh install tạo default profile (diag: `progress fresh install: default profile created`) |
| 3 | Chọn hồ sơ → `/home`, 4 thẻ Chữ cái / Số / Trò chơi / Sticker | PASS | |
| 4 | `/letters` → 29 ô | PASS | đếm aria-label khớp 29 `char` trong `content/letters.json` |
| 5 | `/letters/letter-a` → "Aa", "cái áo" | PASS | |
| 6 | `/numbers/number-0` → "Không có gì để đếm cả!", không crash | PASS | |
| 7 | `/numbers/number-3` → 3 đối tượng đếm | PASS | 3 cell button (aria-label `táo N`); ảnh render (xem 07-number-3.png) |
| 8 | Trò chơi → `/coming-soon`, mascot hiển thị | PASS | img alt "Bạn linh vật đang suy nghĩ" 200 OK |
| 9 | `/` không debug → "Mở app từ biểu tượng nhé!" | PASS | diag: `standalone guard: opened in a browser tab` |
| 10 | `localStorage['abc-progress']='{broken'` + reload → "Không đọc được dữ liệu học" | PASS | |
| 11 | Key `abc-progress.backup.<ts>` tồn tại, nội dung = `{broken` | PASS | ts = 1797233695900 (lần chạy cuối) |
| 12 | `abc-progress` vẫn là `{broken` (không ghi đè, không tạo profile) | PASS | |
| 13 | Audio: diag không có `audio refused` sau gesture | PASS | diag có `webaudio unlocked` ngay sau "Bắt đầu" |
| 14 | CSP violation = 0 | PASS | |

Diag log (`abc-diag`) đáng chú ý:
- `progress hydrate failed Expected property name or '}' ...` — đúng kỳ vọng ở case 10.
- `sw update check failed InvalidStateError: ... script ('Unknown')` — xuất hiện 1 lần khi boot trên localhost. Không chặn, xem mục 6.

Screenshot (`plans/reports/screenshots-phase-01/`, 820×1180):
`01-welcome`, `02-profiles`, `03-home`, `04-letters-map`, `05-letter-a`, `06-number-0`, `07-number-3`, `08-coming-soon`, `09-standalone-guard`, `10-recovery`.
Đã xem trực quan `07-number-3.png`: layout đúng, đếm 3 táo, nút loa đè lên mép thẻ (có thể là chủ ý). Các ảnh còn lại chỉ xác nhận bằng assert text, chưa review mắt.

## 3. Unit test

- 12 suite / 62 test PASS. Danh sách suite gồm progress-actions, normalize-and-sanitize, progress-fixture, local-date-key, progress-store-hydration, highlighted-word, ... (theo `find src -name "*.test.ts*"`).
- Chưa đo coverage (`jest --coverage` không nằm trong yêu cầu). Chưa đối chiếu từng test với checklist "Tests pass" trong phase-01 (audio token/latest-wins, pick-voice-no-repeat, content-ref-resolver, standalone-guard, map-node-layout). Cần kiểm tra thủ công nếu các file đó có test.

## 4. Build

- `build:web` exit 0. Service worker generated (workbox), `dist/` có `_headers`, `sw.js`, `manifest.webmanifest`.
- Warning: `npm warn install-scripts` từ skill deps (puppeteer/sharp postinstall chưa được approve) — chỉ thuộc `.claude/skills/chrome-devtools/scripts`, không ảnh hưởng app.

## 5. Lỗi / lưu ý

Không có FAIL thực sự trên app. Các điểm ghi nhận:

1. **Lần chạy đầu 1 FAIL do selector của test script** (không phải app): mascot là `<img alt>`, script tìm `aria-label`. Đã sửa script, chạy lại 22/22.
2. **Assert no-op đã bỏ**: script ban đầu có check `"no default profile"` luôn true (`|| true`). Đã xóa. Việc không tạo profile được suy ra từ case 12 (storage không bị ghi).
3. **Mascot path lặp** (cosmetic, low): `src="/assets/assets/images/feedback/mascot-thinking.<hash>.png"`. Vẫn 200 nên không lỗi. Có thể do cấu hình `assetPrefix`/export Expo web. Không chặn. Liên quan `src/content/asset-registry.generated.ts:174` và `scripts/build-web.mjs`.
4. **SW update check fail trên localhost** (low): `InvalidStateError` ở `sw update check`. Thường gặp khi dev/localhost không có SW script phù hợp. Cần theo dõi trên preview thật (`*.pages.dev`).
5. **Speaker button đè mép thẻ số** (design, low): quan sát ở 07. Kiểm đối chiếu Figma `7:127` nếu có chủ đích.

## 6. Hạn chế của lần test

- **Audio không kiểm chứng được âm thanh thật.** Headless không có output; chỉ xác nhận `webaudio unlocked` và không có `audio refused`. Cần test trên iPad Safari PWA thật.
- **Standalone positive path chưa test**: chưa giả lập `display-mode: standalone` (hoặc `navigator.standalone`). Chỉ test được nhánh chặn và nhánh `?debug=1`.
- **Gate timeout 3s chưa test** riêng (chỉ test nhánh parse error).
- **Recovery screen**: chỉ kiểm hiển thị text + backup. Các nút "khôi phục từ backup", "dán JSON", "Bắt đầu lại" chưa bấm.
- **Chưa kiểm** Safari/iOS, landscape, touch ≥ 64px, resize; chỉ 1 viewport iPad portrait.
- Chạy 1 lần (+1 lần sau sửa script); chưa đo flaky qua nhiều lần.

## 7. Khuyến nghị (ưu tiên)

1. (P1) Test trên iPad Safari qua PWA preview: audio thật, standalone thật, `needsUnlock` sau idle. Đây là rủi ro lớn nhất của phase.
2. (P1) Thêm Playwright/puppeteer E2E cho luồng 01→profile→home→letters/numbers + case hydrate broken; đưa vào `npm run test:e2e` (không mock progress store).
3. (P2) Thêm test cho nút recovery (restore backup, paste JSON, reset có xác nhận) và gate timeout 3s.
4. (P2) Chạy `jest --coverage` và kiểm checklist "Tests pass" của phase-01 (audio token, pick-voice, resolver, map-node-layout).
5. (P3) Điều tra double `/assets/assets/` và SW `InvalidStateError` trên localhost.

## 8. Đã dọn dẹp

- Server `serve:dist` (port 3000) đã dừng (PID 7240), kiểm tra không còn listen.
- `puppeteer` cài vào `.claude/skills/chrome-devtools/scripts/node_modules` (theo hướng dẫn skill, không thuộc app).
- Script QA nằm ở scratchpad, không đưa vào repo. Không có file `src/` nào bị đổi bởi lần test này.

## Câu hỏi chưa giải quyết

1. Có chạy test trên iPad Safari thật (PWA từ icon) được không, và ai làm? Cần để xác nhận audio + standalone.
2. Chữ "Trò chơi" và các ref audio/prompt `games.json` còn lại: P3 sẽ thay coming-soon, có cần test ngay phase này không?
3. Danh sách test bắt buộc trong phase-01 (audio token, pick-voice, resolver, map layout) đã có đủ file test chưa? Phase file liệt kê nhưng chưa đối chiếu.
4. Mascot path `/assets/assets/...` có phải cấu hình chủ đích của `scripts/build-web.mjs` không?

# Chuẩn mã nguồn

> Cập nhật: 2026-12-15 · Áp dụng cho mọi code trong `src/`, `scripts/`. Nguyên tắc chung: **YAGNI · KISS · DRY**.

## 1. Nguyên tắc chung

| Nguyên tắc | Áp dụng cụ thể |
|---|---|
| YAGNI | Không viết nhánh cho tính năng chưa chốt (ví dụ `bonusSticker`, `nextStickerHint`, `distractorsOriginal`). Component tách khi lặp thực sự, không làm sẵn |
| KISS | Ưu tiên hàm thuần, state đơn giản, không framework migration khi chưa cần |
| DRY | Quy tắc sao dùng chung (`star-rules.ts`) cho cả bài tô và game; một loader Skia duy nhất |
| Không mock giả | Code thật, dữ liệu thật từ `content/`; không test pass bằng dữ liệu giả |
| Không tạo bản sao | Sửa file hiện có, không tạo `*-enhanced.ts`, `*-v2.ts` |

## 2. Cấu trúc và đặt tên

| Đối tượng | Quy ước | Ví dụ |
|---|---|---|
| File code (`.ts`, `.tsx`, `.mjs`, `.cjs`) | kebab-case, tên mô tả đủ nghĩa | `sw-update-manager.web.ts`, `build-web.mjs` |
| Thư mục | kebab-case | `src/features/diagnostics/` |
| Route Expo Router | theo tên màn/URL, đúng quy ước file-based | `src/app/(child)/trace/[id].tsx` |
| Component React | PascalCase export | `DiagOverlay`, `TracingCanvasHost` |
| Hàm, biến | camelCase | `applyUpdateIfSafe`, `buildId` |
| Hằng số | UPPER_SNAKE_CASE | `MAX_LINES`, `DISTRACTOR_STRATEGY` |
| Type, interface | PascalCase | Ví dụ kế hoạch: `ProfileProgress`, `TraceEvaluator` (chưa có trong code) |
| Id nội dung | giữ nguyên từ data (telex, lowercase) | `letter-aw`, `number-0` |
| Key JSON nội dung | giữ nguyên từ data, không đổi tên khi đưa vào code | `countObject`, `confusableWith` |

- Kiểu file theo hậu tố nền tảng: `*.web.ts(x)` chỉ chạy trên web; file không có `.web` là bản native hoặc no-op (xem mục 5).
- Thư mục theo feature (`src/features/<feature>/`). Code không phải route nằm ngoài `src/app/`.

## 3. Kích thước file

- Mỗi file code **< 200 dòng**. Vượt ngưỡng thì tách theo trách nhiệm (hàm, hook, component con).
- Tài liệu Markdown: tối đa **800 dòng** (`docs.maxLoc`). Vượt thì tách thư mục có `index.md`.
- Tách theo ranh giới: logic thuần, hook, component, cấu hình platform.

## 4. TypeScript

- `strict: true` và `noUncheckedIndexedAccess: true` (đã bật trong `tsconfig.json`). Không dùng `any`; khi cần, dùng `unknown` + type guard.
- Validate dữ liệu ngoài (JSON nội dung, localStorage, backup) bằng hàm kiểm tra tay (`content-validator.ts`, `normalize-profile.ts`), không thêm schema lib khi chưa cần.
- Dữ liệu nội dung (`content/*.json`) lỗi: `diag` và bỏ item. Dữ liệu **tiến độ** lỗi shape: không bỏ im lặng, vào recovery (xem mục 4a).
- Không dùng `as` để ép kiểu dữ liệu ngoài; dùng type guard. Ngoại lệ đã có chủ ý: `as Href` ở `index-route-hrefs.ts` (typed routes).
- Sau khi thêm hoặc đổi route trong `src/app/`: chạy `npx expo customize tsconfig.json` để sinh lại `.expo/types`. `expo export` không làm việc này; thiếu bước này `tsc` báo lỗi `Href`. Chi tiết: [system-architecture.md](./system-architecture.md#typed-routes).
- Import alias `@/` cho `src/`, `@/assets/` cho `assets/`.
- **TypeScript 6:** `tsconfig.json` khai báo `types` tường minh (hiện `["jest", "node"]`). TS 6 không tự nạp mọi `@types/*`; thêm `@types/*` mới thì thêm vào đây, nếu không `tsc` báo thiếu tên toàn cục.
- Kiểm tra: `npm run typecheck` phải pass trước khi commit.

### 4a. Schema tiến độ (`abc-progress`)

| Việc | Quy tắc |
|---|---|
| Đổi shape `ProgressRoot` / `ProfileProgress` | Bump `PROGRESS_VERSION` trong `progress-types.ts` |
| Cùng lúc | Viết `migrate` trong `progress-store.ts` (hiện là nhánh trả nguyên dạng cho v2+) |
| Cùng lúc | Thêm golden fixture `fixtures/progress-v<N>.json` và cập nhật `progress-fixture.test.ts` |
| Lưu dữ liệu | Không ghi thẳng `localStorage`/AsyncStorage; đi qua `progress-store` và `guarded-progress-storage` |
| Thao tác phá dữ liệu (restore, bắt đầu lại, thay toàn bộ) | Gọi `ensureRawBackup()` trước |
| Thêm id nội dung mới vào tiến độ | `sanitizeProgress` phải biết id đó (`getKnownContentIds`), nếu không sẽ bị bỏ khi hydrate |
| Đổi tiến độ từ UI (kể cả khu phụ huynh, đồng hồ giờ học) | `useProgressStore.getState().update(reducer)`, reducer thuần trong `progress-actions.ts` hoặc `daily-usage-tracker.ts`. Không `set` thẳng từ component |
| Tải lại trang (đổi SW, "Tải lại dữ liệu offline") | Gọi `savePendingProgress()` trước. `false` (tiến độ còn trong bộ nhớ, ghi lỗi) thì **không** tải lại |

## 5. Nền tảng (native và web)

| Quy tắc | Lý do |
|---|---|
| Code riêng web: đặt trong file `*.web.ts(x)`; file base là no-op hoặc bản native | Metro chọn file theo platform; tránh `if (Platform.OS)` rải rác |
| Chỉ `src/features/tracing/skia/` và `tracing-canvas-host*.tsx` được import Skia | Skia web phải lazy load `canvaskit.wasm` qua `WithSkiaWeb` |
| Không `import` trực tiếp Skia ở đầu file root hoặc route không cần vẽ | Static export chạy trong Node; tránh chạm Skia lúc render server |
| Không dùng `require()` động | Metro cần import tĩnh; asset registry được sinh bằng script. Ngoại lệ: code chỉ dev (dưới) |
| Code chỉ dev: `const X = __DEV__ ? (require('@/…') as typeof import('@/…')).X : null` | Không import ở đầu file. Có `eslint-disable-next-line @typescript-eslint/no-require-imports` ngay trên dòng `require`. Ví dụ: `src/app/(child)/stickers/index.tsx` + `features/rewards/dev-reward-actions.tsx`. Đã kiểm: module không vào bundle prod |
| Lưu trữ: AsyncStorage (zustand persist), không MMKV | MMKV không có trong Expo Go |
| Mọi sfx (kể cả tiếng tap) đi qua `feedback-player.ts` (`playSfx`, `playFeedback`, `playTapSfx`). Chỉ đó kiểm `settings.sfxEnabled` | Màn không gọi `audioPlayer.playSfx` trực tiếp; tắt âm hiệu ứng phải tắt mọi sfx |
| Ô nhập (`TextInput`) có font ≥ 16 px | Safari phóng to khi chữ nhỏ hơn 16 px (`typeScale.parentBody`) |

## 6. Expo và React Native

- Thêm thư viện bằng `npx expo install <pkg>` (đúng phiên bản theo SDK). Không dùng `npm install` cho package Expo.
- Route Expo Router: chỉ trong `src/app/`. `_layout.tsx` định nghĩa navigator.
- Chạm (touch) và phản hồi: `touch-action: none` ở vùng tô; `overscroll-behavior: none`; không scroll/zoom bằng cử chỉ trong bài học.
- Hiệu ứng: Reanimated trên UI thread cho tô chữ; web không có UI thread thật nên giữ tiến độ trong ref/shared value, không React state mỗi `move`.
- Không tự sửa `ios/`, `android/` (native generated). Cấu hình qua `app.json`.
- **Lint React Compiler:** không gọi `setState` đồng bộ trong `useEffect` (rule `react-hooks/set-state-in-effect`, eslint-plugin-react-hooks 7.x đi kèm `expo lint`). Thay bằng:
  - `useSyncExternalStore` cho trạng thái từ store/ngoài React (ví dụ `diag-overlay.tsx`, `standalone-guard.tsx`);
  - `useIsClient()` (`src/lib/use-is-client.ts`) cho UI chỉ chạy ở client, tránh hydration mismatch.
- Đăng ký listener DOM/AudioContext ở module hoặc effect có cleanup; không để listener chồng khi remount.
- Không đổi `useScreenAudio` thành blur → `stopAll()` đơn thuần: sẽ giết intro của màn vừa push (xem [system-architecture.md](./system-architecture.md#62-generation-token-và-ownership-theo-màn)).

## 7. Bảo mật và CSP

- **Không inline script** trong `+html.tsx`. Hành vi web đặt trong `web-boot.web.ts`. Script inline sinh ra bởi Expo export được hash vào CSP bởi `build-web.mjs`.
- Không thêm nguồn bên thứ ba (CDN, font từ Google Fonts runtime, analytics). Font và âm thanh đóng gói trong bundle.
- Không dùng `eval`, `new Function`. CanvasKit dùng `'wasm-unsafe-eval'`.
- Không log secret, token, hay nội dung tiến độ đầy đủ ra `diag`.
- Không commit `.env*`, token Cloudflare, file `*.zip`, `data-source/`. Trước push đầu: secret scan.
- Bắt lỗi: mọi hàm I/O (localStorage, Cache, Workbox, audio) có `try/catch`; lỗi phải đi qua `diag()` hoặc state lỗi có màn xử lý, không nuốt im lặng (trừ quota/private mode, đã ghi chú).

## 8. Dependencies và lockfile

- Tooling (workbox-cli, wrangler, cloudflared, sharp, và các devDeps khác) **ghim exact** (`-E`, không `^`/`~`).
- Commit `package-lock.json`. Cài bằng `npm ci`.
- Không chạy script cài đặt không cần thiết (install scripts của esbuild/workerd chưa approve là chủ đích, không cần cho Pages deploy).
- Trước khi thêm dependency: kiểm tra có chạy trên Safari iPad (PWA) và Expo Go không; nếu thư viện có native code không có trong Expo Go thì loại.

## 9. Kiểm thử

| Loại | Công cụ | Phạm vi |
|---|---|---|
| Unit (logic thuần) | jest + jest-expo (`npm test`) | Service audio, feedback, progress (normalize/sanitize/actions/hydrate/apply-result/backup/recovery), tracing (evaluator, session, pointer, rules), sao, streak và luật sticker (rewards), layout bản đồ, ngày local, cổng phụ huynh (phép cộng, cooldown, phiên), giờ học (giới hạn, grace), báo cáo tuần |
| Integrity dữ liệu | `src/content/content-integrity.test.ts` | Mọi asset trong registry tồn tại; số lượng 29 chữ, 11 số, 12 hình, 48 sticker, 135 + 13 nét; chữ thường dùng `guidesLower`, râu ơ/ư/Ơ/Ư viết từ trên xuống; `confusableWith` và `unlock.lessonId` trỏ đúng |
| Golden fixture | `src/features/progress/fixtures/progress-v1.json` | Đổi shape tiến độ phải bump version + thêm fixture |
| Hệ thống | Giả lập CF local + Chrome headless (`serve:dist`) | Header, CSP, 308/404, hydrate, SW |
| QA thủ công | iPad Safari (PWA từ icon) | Audio, tô, offline, update, kịch bản gián đoạn |

- Không E2E (không có simulator iOS trên Windows).
- Logic thuần có unit test; UI không có test tự động trong MVP trừ khi cần.
- **Vị trí:** test đặt cạnh file nguồn, tên `<ten>.test.ts(x)` trong cùng thư mục. Jest chỉ quét `src/**/*.test.ts(x)` (cấu hình `package.json` → `jest`).
- Mock chỉ cho I/O hệ thống (AsyncStorage, AudioContext, expo-audio). Không mock chính logic đang test.
- Test không được skip hoặc xóa để build pass. Test fail phải sửa nguyên nhân.
- Không xóa hoặc skip test để build pass. Test fail phải sửa nguyên nhân.

## 10. Chuẩn giao diện bé (UX)

| Quy tắc | Giá trị |
|---|---|
| Vùng chạm tối thiểu | 64px |
| Khoảng cách tối thiểu giữa phần tử | 16px |
| Bóng nút và thẻ | Bóng đặc (blur 0) qua `solidShadow(offsetY, color)` trong `tokens.ts`, truyền vào style `boxShadow`. Không dùng `shadowOffset`/`elevation` (sai look Figma, lệch giữa iOS và web) |
| Số lựa chọn trên một màn | ≤ 3 |
| Bo góc | 24px, nút dạng pill |
| Cột nội dung tối đa | 600px (iPad căn giữa) |
| Phản hồi | Mỗi nút có âm; sai không gắt (rung nhẹ, không âm báo lỗi lớn) |
| Chữ | Bé không cần đọc chữ để đi qua màn; luôn có âm và hình |

Chi tiết nguyên tắc thiết kế: [design-system/design-principles.md](./design-system/design-principles.md).

## 11. Commit và quy trình

- Conventional commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`. Không nhắc AI trong message.
- Mỗi commit tập trung một thay đổi. Chạy lint, typecheck, test trước commit/push.
- Không push khi test fail.
- Sau mỗi tính năng: cập nhật [project-roadmap.md](./project-roadmap.md) và [project-changelog.md](./project-changelog.md).

## 12. Ghi chú comment

- Comment giải thích **vì sao** (ràng buộc Safari, CSP, CF Pages, SDK), không lặp lại code.
- Mỗi file có một comment đầu nêu vai trò và ràng buộc chính nếu có.
- Đánh dấu rõ code spike bằng `SPIKE`; code tạm có ngày và điều kiện xóa.

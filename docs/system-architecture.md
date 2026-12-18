# Kiến trúc hệ thống

> Cập nhật: 2026-12-18 · Trạng thái: Phase 0–1 xong (chờ QA iPad). Phase 2 code xong: tô chữ/số, màn 09, sao lưu. Phase 3 code xong: trò chơi 08 và hub `/games`. Hình dạng phase 3 code xong trên máy: trò chơi hình, màn 16 (mục 14). Hình dạng phase 4 code xong: Ghép hình, màn 17 (mục 14.1), preview đã deploy. Phase 4 code xong: sticker, streak, màn 12–13, "Mở quà" ở 09. Phase 5 code xong: khu phụ huynh (cổng, báo cáo, sao lưu, giới hạn thời gian, "Nghỉ thôi"; mục 16). Phase 6 làm trên máy xong: precache 21,9 MB, cập nhật SW ở cold start (mục 3.2), audit 0 lỗ hổng. Tất cả chưa deploy, chưa QA iPad, chưa nghe âm thật (xem [project-roadmap.md](./project-roadmap.md)).

## 1. Tổng quan

App là **static site** (không server, không backend). Bé dùng PWA cài từ Safari trên iPad. Dữ liệu tiến độ nằm trong storage của origin.

```
┌──────────────────────── Phát triển (Windows) ────────────────────────┐
│  data-source/*.zip ──► npm run content:import ──► content/*.json      │
│  content/ + assets/ ──► npm run content:registry ──► asset-registry   │
│  src/ ──► npm run build:web                                           │
│            ├─ expo export -p web  → dist/                             │
│            ├─ workbox generateSW  → dist/sw.js                        │
│            └─ hash inline script  → CSP trong dist/_headers           │
└──────────────────────────────────┬────────────────────────────────────┘
                                   │ wrangler pages deploy
                                   ▼
┌──────────── Cloudflare Pages: be-vui-hoc-ajbu5m ─────────────────────┐
│  production (branch main)     https://be-vui-hoc-ajbu5m.pages.dev     │
│  preview    (branch preview)  https://preview.be-vui-hoc-ajbu5m.pages.dev│
│  Header: CSP, noindex, cache immutable (/_expo/static, /assets)       │
└──────────────────────────────────┬────────────────────────────────────┘
                                   │ HTTPS (tải một lần, sau đó offline)
                                   ▼
┌──────────────────────── iPad (Safari, PWA từ icon) ───────────────────┐
│  Service worker (Workbox precache)  ◄── Cache Storage                  │
│  StandaloneGuard → HydrationGate → Expo Router                         │
│  Progress store (zustand persist)   ◄── localStorage (web) / AsyncStorage│
│  Audio: expo-audio (native) · Web Audio (web)                          │
│  Skia/CanvasKit (wasm, lazy, chỉ khi vào màn tô)                       │
└────────────────────────────────────────────────────────────────────────┘
```

## Contents
- [Lớp ứng dụng](#2-lớp-ứng-dụng)
- [Vòng đời PWA và Service Worker](#3-vòng-đời-pwa-và-service-worker)
- [Header và CSP](#4-header-và-csp)
- [Nội dung và registry](#5-nội-dung-và-registry)
- [Âm thanh](#6-âm-thanh)
- [Lưu trữ tiến độ](#7-lưu-trữ-tiến-độ)
- [Tô chữ và kết thúc bài (Phase 2)](#13-tô-chữ-và-kết-thúc-bài-phase-2)
- [Trò chơi (Phase 3)](#14-trò-chơi-phase-3)
- [Ghép hình (hình phase 4)](#141-ghép-hình-hình-phase-4)
- [Phần thưởng: sticker, streak, màn 12–13 (Phase 4)](#15-phần-thưởng-sticker-streak-màn-1213-phase-4)
- [Khu phụ huynh và giới hạn thời gian (Phase 5)](#16-khu-phụ-huynh-và-giới-hạn-thời-gian-phase-5)
- [Standalone guard](#8-standalone-guard)
- [Typed routes](#typed-routes)
- [Route](#9-route)
- [Chẩn đoán](#10-chẩn-đoán-diagnostics)
- [Build và deploy](#11-build-và-deploy)
- [Quyết định kiến trúc và giới hạn](#12-quyết-định-kiến-trúc-và-giới-hạn)

## 2. Lớp ứng dụng

```
src/app/            Route (Expo Router). Không chứa logic nghiệp vụ.
   │
src/features/*      Logic theo tính năng: audio, feedback, progress, pwa, diagnostics,
   │                learning-map, learning-item, home, navigation, games, tracing, rewards
   │
src/content/        Loader, validator, ref resolver, asset registry (sinh), kiểu rewards.json
src/design-system/  Token, AppText, component dùng chung
```

Quy tắc phụ thuộc: route gọi feature; feature không import route. Logic thuần (service audio, normalize, sanitize, layout ô) không import React hay Skia.

## 3. Vòng đời PWA và Service Worker

### 3.1 Cài đặt và precache

- `workbox generateSW` sinh `dist/sw.js`, precache `html, js, css, json, wasm, png, ttf, woff2, mp3, wav, ico, webmanifest, txt` (trừ `404.html`, `sw.js`, `workbox-*.js`, `**/node_modules/**`, `(child)/**`).
- `(child)/**` bị bỏ vì Expo export mỗi trang của route group `(child)` hai lần (`/home` và `/(child)/home`); app chỉ link bản đầu.
- `manifestTransforms` đổi `index.html` → `/`, `x/index.html` → `x/` (giữ dấu `/`), `/x.html` → `/x`. Cloudflare Pages trả 308 cho `/x.html`, precache không được lưu redirect.
- Lỗi đã sửa (2026-12-15): regex cũ đổi `letters/index.html` thành `letters` (thiếu `/`). Một URL không phải 200 làm cả SW install thất bại, nên offline không chạy từ P1. Nay precache là `letters/` và `numbers/`. Kiểm trên *.pages.dev: xem [deployment-guide.md](./deployment-guide.md#12-release-1-phase-2-quy-trình).
- `navigateFallback: '/'`: URL này phải đã có trong precache.
- Giới hạn một file 15 MB (`maximumFileSizeToCacheInBytes`, `canvaskit.wasm` ~8 MB). Tổng precache giới hạn `MAX_PRECACHE_BYTES` = 23 MB: vượt thì build fail (hàm cuối trong `workbox-config.cjs`).
- Đo 2026-12-16, sau khi thêm data hình và nén PNG: 543 URL / 21,3 MB (`canvaskit.wasm` 8,1 MB, audio 5,7 MB, JS 3,4 MB, HTML 2,6 MB, PNG 0,9 MB). Đo 2026-12-18 (Hình phase 3): 573 URL / 22,1 MB.
- Trước đó: 411 URL / 21,9 MB (trước khi thêm `(child)/**`: 503 URL / 24,3 MB). Thành phần lớn: `canvaskit.wasm` 8,1 MB, audio 3,8 MB, JS 3,3 MB, sticker 2,3 MB.
- NFR-03 đổi mục tiêu từ < 20 MB sang ≤ 23 MB: quyết định của phiên 2026-12-16, chờ user xác nhận.

### 3.2 Cập nhật an toàn

Cấu hình **không** có `skipWaiting`. Bản mới nằm ở `registration.waiting` cho đến khi app gửi `SKIP_WAITING` ở điểm an toàn. `sw-update-manager.web.ts` dùng thẳng API Service Worker của trình duyệt và luôn đọc trạng thái từ registration, không giữ cờ riêng: iOS treo trang nhiều ngày nên event quanh lúc đó dễ bị lỡ.

```mermaid
sequenceDiagram
    participant App as React app (sw-update-manager)
    participant Reg as ServiceWorkerRegistration
    participant SW as sw.js bản mới
    App->>Reg: lookForUpdate(): register('/sw.js') + update()
    Note over App: Lúc mở trang, mỗi lần quay lại từ nền, ở điểm an toàn, khi phụ huynh bấm kiểm tra
    Reg->>SW: install + precache phần thay đổi
    SW-->>Reg: waiting (không tự kích hoạt)
    App->>SW: SKIP_WAITING, chỉ ở màn cho phép
    SW-->>App: controllerchange (có thể trễ ~30 s nếu SW cũ đang bận)
    App->>App: reloadWhenSafe(): đang tô/game thì chờ rời màn
```

| Tình huống | Kiểm bản mới | Áp bản đã tải |
|---|---|---|
| Mở app, màn 01 | Có | Có, cả khi tải xong lúc đang đứng ở 01 |
| Cổng phụ huynh (10) | Có | Có, sau `savePendingProgress()` |
| Quay lại từ nền: trang chủ, bản đồ, học chữ/số, chọn bé, bộ sưu tập | Có | Có |
| Quay lại từ nền: tô, game, hoàn thành bài, nhận sticker, `/parent/*` | Có | Không |
| Nút "Kiểm tra cập nhật" (11, khối Ứng dụng) | Có | Khi bấm "Cập nhật ngay" |

- Mọi đường tự áp đều dừng khi tiến độ chưa ghi được hoặc đang hiện màn recovery: SW mới kích hoạt là file bản cũ bị xóa.
- `reloadWhenSafe()` chạy khi `controllerchange`, trừ lần cài đầu: ở `/trace/*`, `/games/*` thì chờ tới khi rời màn (kiểm mỗi 250 ms); chờ khi `savePendingProgress()` trả `false` (thử lại mỗi 5 s). Không chờ qua `/lesson-complete`: mỗi màn là một chunk JS riêng, chunk bản cũ không còn trong cache hay trên server. Từ `/parent/report` thì mở `/`, vì phiên phụ huynh mất khi tải lại.
- `clientsClaim: true` chỉ có tác dụng ở lần cài đầu: trang đang mở thuộc về bản vừa cài. Thiếu nó, deploy trong cùng lần mở đó thay SW mà trang không nhận được event nào, và nút kiểm tra báo nhầm "mới nhất".
- Lần cài đầu bị đứt: lần quay lại từ nền kế tiếp `register()` cài lại, file đã tải được dùng lại.
- Quay lại từ nền mà mạng chưa lên: thử lại một lần sau 5 s.
- Nút "Bắt đầu" áp tối đa một lần mỗi page load (`updateApplyAttempted` ở `src/app/index.tsx`). Không reload thì lần bấm sau đi tiếp.
- Các mốc thời gian đo trên Chrome headless. Chưa đo trên Safari iPhone/iPad.

### 3.3 Điều kiện offline

- Mở lần đầu cần mạng. Sau đó chạy offline từ Cache Storage.
- Xóa icon trên màn hình chính hoặc đổi origin làm mất dữ liệu localStorage. Đổi origin = mất dữ liệu bé (xem [deployment-guide.md](./deployment-guide.md)).

## 4. Header và CSP

Nguồn: `public/_headers` (Cloudflare Pages áp dụng).

| Header | Giá trị chính | Lý do |
|---|---|---|
| `Content-Security-Policy` | `default-src 'self'`; `script-src 'self' 'wasm-unsafe-eval'` + hash inline; `img-src 'self' data: blob:`; `media-src 'self' blob:`; `frame-ancestors 'none'`; `base-uri 'none'`; `form-action 'none'` | Không bên thứ ba; CanvasKit cần `wasm-unsafe-eval`; không inline script |
| `X-Robots-Tag` | `noindex, nofollow` (cũng có `<meta name="robots">`) | URL công khai nhưng không lập chỉ mục |
| `Referrer-Policy` | `no-referrer` | Không lộ URL |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | Không cần quyền |
| `Cache-Control` | `/sw.js` no-cache; `/_expo/static/*` và `/assets/*` immutable 1 năm | Bản mới SW luôn được kiểm tra; file hash-named cache lâu |

Hash inline script: `build-web.mjs` quét `dist/**/*.html`, tính sha256 từng `<script>` không có `src`, nối vào `script-src`. Không tìm thấy `script-src` trong `_headers` thì build fail.

**Lưu ý iPadOS:** `'wasm-unsafe-eval'` cần Safari 16+.

## 5. Nội dung và registry

```
data-source/abc-app-data-1612.zip   (v1.4.0, gitignored)
   │  scripts/import-content-package.mjs
   │   1. liệt kê entry trước khi giải nén; từ chối tuyệt đối, drive, "..", backslash
   │   2. giải nén vào thư mục tạm; từ chối symlink; dọn tạm trong finally
   │   3. content/*.json: phải parse; có trong manifest thì verify sha256
   │   4. asset khớp allow-list: bắt buộc có trong manifest + sha256 (16–64 hex)
   │   5. nén PNG sang palette trong bộ nhớ (compress-content-png.mjs), rồi mới ghi vào repo
   ▼
content/*.json + content/import-info.json   (commit vào repo)
   │  scripts/generate-asset-registry.mjs
   │   - gom mọi chuỗi "assets/..." trong JSON; kiểm allow-list và tồn tại trên đĩa
   ▼
src/content/asset-registry.generated.ts     (require() tĩnh cho Metro, getAsset(path))
   │
   ▼
content-loader / validator / ref-resolver → màn học, feedback, trò chơi
```

PNG trong repo đã nén nên **không khớp** sha256 trong `content/manifest.json`: sha chỉ kiểm trên file gốc lúc import. v1.4.0: 180 PNG, 4,99 → 0,86 MB.

Trò chơi: `getPlayableGames()` là allow-list (`listen_choose`, `count_choose`, `find_object`, `build_picture`; game hình là `listen_choose` với `itemType: shape`). Data có thể mang loại trò app chưa chơi được.

Allow-list duy nhất: `scripts/content-asset-allow-list.mjs` (dùng cho importer và registry):

```
^assets/(audio/(letters|words|numbers|prompts|sfx|feedback|stickers|shapes/(names|descriptions|examples))|images/(words|feedback|badges|shapes(/(objects|puzzles))?)|stickers)/[a-z0-9-]+\.(png|mp3)$
```

Âm UI của app (`assets/audio/ui/*.wav`, sinh bởi `scripts/generate-ui-tap-sounds.mjs`) nằm ngoài allow-list nên importer/registry không đụng tới. Backend audio tra module qua `getAudioModule` (`src/features/audio/app-sound-assets.ts`): content registry trước, âm của app sau.

Ref trong JSON (`content-ref-resolver.ts`):

| Ref | Nguồn |
|---|---|
| `prompts.<key>` | `games.json` prompts |
| `sfx.<key>` | `feedback.json` sfx |
| `item.audio` | audio của item hiện tại (chữ, số; với hình là `nameAudio`) |
| `item.nameAudio`, `item.description.audio` | tên và câu mô tả của hình |
| `item.example.audio` | audio từ ví dụ của chữ |
| `sticker.nameAudio` | tên của sticker đang xem (màn 12 và 13, truyền `{ sticker }`) |
| `lesson.*`, `sticker.*`, `milestone.*` | voice có id trong `feedback.json` (ví dụ `lesson.ba-sao`, voice của mốc). Không còn ref `feedback.voices.*` |

Ref không resolve: `diag('unresolved audio ref')` và bỏ qua, không throw.

## 6. Âm thanh

### 6.1 Hai kênh

| Kênh | Hành vi | API |
|---|---|---|
| **sfx** | One-shot, chồng lên nhau và lên voice; không xếp hàng | `playSfx(file, { screenBound? })` |
| **voice** | Độc quyền, latest-wins; chuỗi clip cách `SEQUENCE_GAP_MS` = 200 ms | `playVoice(clips, gapMs)` → `'done' \| 'cancelled' \| 'failed'` |

`speakRefs(refs, { item })` là đường gọi chuẩn của màn: resolve ref rồi gọi `playVoice`.

Feedback (`playFeedback(setName)`): sfx của set phát ngay; voice chọn `random_no_repeat` (không lặp voice liền trước cùng set) phát sau `voiceDelayMs` = 250 ms bằng `runLater`, nên rời màn là hủy. Sfx feedback (đúng, sai, sao) gọi với `screenBound: true`: nếu `stopAll()` xảy ra lúc sfx còn đang tải, sfx không phát over màn kế tiếp. Tiếng tap của nút thì không (`screenBound` mặc định `false`): tap mở màn phải được nghe.

### 6.2 Generation token và ownership theo màn

| Token | Tăng khi | Tác dụng |
|---|---|---|
| `generation` | `stopAll()` | Mọi timer và bước chuỗi kiểm token trước khi phát; không có "phát muộn" |
| `voiceSeq` | `playVoice` mới, `stopAll()` | Voice cũ dừng, trả `'cancelled'` |
| `ownerSeq` | `claim()` | Tách khỏi `generation` để `stopAll()` (nền app) không làm mất quyền owner |

Vòng đời màn (`useScreenAudio`):

```
màn được focus  → owner = claim()   (dừng mọi thứ, trả token) → onFocus() (intro)
màn mất focus   → releaseIfOwner(owner)  (chỉ dừng nếu chưa có màn nào claim sau)
```

Lý do: expo-router push, màn mới focus **trước** khi màn cũ blur. Blur → stopAll đơn thuần sẽ giết intro của màn mới.

### 6.3 Backend

| Môi trường | File | Cách |
|---|---|---|
| Native | `audio-player-service.ts` + `expo-audio-backend.ts` | expo-audio |
| Web / PWA | `audio-player-service.web.ts` + `web-audio-backend.ts` | Một `AudioContext` dùng chung; fetch + `decodeAudioData` một lần, cache theo path; lỗi fetch cho phép thử lại |

Web backend:

- `runningContext()`: nếu context chưa `running`, chờ `resume()` tối đa **300 ms** (Safari có thể treo `resume()` ngoài gesture). Vẫn chưa chạy thì throw "needs a tap".
- `playOneShot(file, isCurrent)` bị bỏ nếu không chạy được; không xếp hàng để phát dồn sau. `isCurrent()` được hỏi sau khi decode, ngay trước khi phát: `false` thì không phát (Expo backend làm tương tự trước `play()`).
- `unlock()` chạy trong **mọi** gesture (`addUserGestureUnlock`, capture phase): phát buffer 1 frame im lặng (iOS cũ) rồi `resume()`.
- `visibilitychange: hidden` và `pagehide` → `stopAll()`. Quay lại `visible` → `resume()` nếu context chưa chạy.
- `navigator.audioSession.type = 'playback'` được đặt trong `web-boot.web.ts` (chơi được khi công tắc im lặng, nếu Safari hỗ trợ).

### 6.4 Lỗi và unlock

- Play bị từ chối → `markRefused()`: `needsUnlock = true` và `diag('audio refused', ...)`.
- Lần chạm kế tiếp gọi `unlock()` (qua `addUserGestureUnlock`), và nút "Bắt đầu" gọi `unlockAudioNow()` trực tiếp trong gesture.
- Log "audio refused" trước gesture đầu của mỗi page load là hành vi đúng (AudioContext suspended), không phải lỗi.

## 7. Lưu trữ tiến độ

### 7.1 Kho và schema

| Thành phần | Thiết kế |
|---|---|
| Kho | zustand `persist` qua `guardedStorage` (AsyncStorage; web dùng localStorage) |
| Khóa | `abc-progress`, `version: 1` (`PROGRESS_VERSION`) |
| Hồ sơ (`ProfileProgress`) | `lessons` (bài tô/chữ), `items[id]` = `{ attempts, mistakes }`, `confusions` (`"target\|picked"` → số lần, ghi từng lần chọn sai trong game), `totalStars`, `traceDifficulty` |
| Phần thưởng (P4) | `streakDays`, `lastActiveDate` (ngày local `YYYY-MM-DD`), `stickers[]` = `{ id, unlockedAt, seen }`, `pendingCelebrations[]` (hàng đợi màn 13). **Schema vẫn v1**, không thêm field, không bump version |
| Shape | `ProgressRoot`: `activeProfileId`, `profiles[]` (tối đa 3), `settings`, `device` (thời gian theo thiết bị), `appliedSessions` (ring 20), `parentGate`, `lastBackupAt` |
| Khởi tạo | `createEmptyRoot()`; fresh install (storage trống thật) → một profile "Bé" qua `createFreshInstallRoot` |
| Chuẩn hóa | `normalizeRoot` điền mặc định; `sanitizeProgress` bỏ id nội dung không còn tồn tại |

Đổi shape: bump `PROGRESS_VERSION`, viết `migrate`, thêm golden fixture (`fixtures/progress-v<N>.json`). Quy tắc đầy đủ: [code-standards.md](./code-standards.md#4-typescript).

### 7.2 Đường hydrate

`merge` và `onRehydrateStorage` quyết định kết quả:

| Tình huống | Kết quả |
|---|---|
| Storage trống (`wasLastReadEmpty`) | Fresh install: tạo một profile "Bé" và ghi |
| Dữ liệu hợp lệ v1 | Chuẩn hóa + sanitize, không đổi |
| JSON không parse, sai shape, mất profile khi chuẩn hóa | **Lỗi**: copy raw vào backup, bật read-only, vào recovery. Không tạo profile mặc định |
| `persisted` không có `state` (null, bare root, envelope thiếu state) | **Lỗi** (không phải fresh install) |
| `version` > 1 (app cũ hơn dữ liệu) | Read-only, `newerVersion = true`, hiện banner "Cần cập nhật app" |
| `version` thấp hơn (vd 0) | `migrate` trả nguyên dạng; `merge` kiểm shape như bình thường |

### 7.3 Trạng thái hydration

`useHydrationStatus` (không lưu xuống đĩa) điều khiển `HydrationGate`:

| Phase | Nghĩa | Giao diện | Chuyển sang |
|---|---|---|---|
| `hydrating` | Đang đọc storage | Nền cream trống | `ready` (đọc xong, không lỗi); `recovery` (lỗi); `timeout` (quá 3 s) |
| `ready` | Dùng được | App; banner nếu `newerVersion` ("Cần cập nhật app", chỉ xem) hoặc `writeFailed` ("Chưa lưu được tiến độ mới") | — (`replaceAll` không có nhánh lỗi, xem Giới hạn) |
| `recovery` | Dữ liệu không đọc được; đã sao lưu raw | `ProgressRecoveryScreen` | `ready` qua `replaceAll` (khôi phục hoặc bắt đầu lại) |
| `timeout` | Chưa có kết quả sau 3 s | `ProgressRecoveryScreen` | `ready` nếu hydrate xong về sau (zustand vẫn hoàn tất) |

Gate kiểm lại `persist.hasHydrated()` sau mount vì hydrate có thể xong trước khi subscribe.

### 7.4 Ghi chặn và backup raw

```
hydrate lỗi
  → setStorageReadOnly(true)            (trước mọi việc khác: bảo vệ blob gốc)
  → backupRawValue('abc-progress')      (copy chuỗi gốc sang 'abc-progress.backup.<ts>')
  → setHydrationStatus({ phase: 'recovery', backupKey })
```

- `setItem`/`removeItem` bị bỏ khi read-only: blob hỏng không bị đè bởi giá trị mặc định trong bộ nhớ.
- `backupRawValue`: không tạo bản trùng với bản mới nhất; xóa bản cũ **trước** khi ghi (quota đầy là lúc cần backup); giữ tối đa `MAX_RAW_BACKUPS` = 5.
- `replaceAll(root)` (khôi phục/bắt đầu lại): tắt read-only, ghi state, đặt `phase: 'ready'`. Mọi thao tác phá dữ liệu đi qua `ensureRawBackup()` trước.
- Bắt đầu lại bị từ chối nếu không tạo được backup (vd quota đầy).
- Lỗi ghi (`setItem` ném lỗi): `writeFailed = true`, diag `progress write failed`, banner ở `HydrationGate`. Lần ghi thành công kế tiếp đặt lại `writeFailed = false`. Bộ nhớ vẫn giữ tiến độ, chỉ đĩa là chưa có.
- Khôi phục từ khu phụ huynh (`importProgressJson`, mục 16.5): `savePendingProgress()` trước (ghi lại nếu `writeFailed`, vẫn lỗi → `backup-failed`). Sau đó copy raw backup, `replaceAllSaved`. Ghi lỗi → state, read-only và màn cũ được khôi phục y như trước (rollback) và trả `write-failed`. Copy raw lỗi → trả `backup-failed`, không đổi gì.
- `replaceAllSaved(root)` dùng cho mọi đường thay toàn bộ có người dùng (khôi phục từ màn recovery, bắt đầu lại, khu phụ huynh). Chỉ đặt `phase: 'ready'` khi ghi thật sự xong; ghi lỗi thì màn recovery còn nguyên.

### 7.5 Màn recovery

Ba đường: khôi phục từ một backup (`findUsableBackups`, parse lenient, có số bé đọc được), dán JSON (`parseProgressJson`, nhận envelope `{state, version}` hoặc root trần), "Bắt đầu lại" (sau khi backup). Phiên bản mới hơn: `reason: 'newer-version'`, không ghi.

## 8. Standalone guard

Web-only (`src/features/pwa/standalone-guard.tsx`). Tiến độ lưu theo origin của app đã cài, nên mở trong tab Safari là dữ liệu khác.

| Điều kiện | Quyết định |
|---|---|
| Native | `allow` |
| `__DEV__` hoặc `?debug=1` | `allow` |
| `navigator.standalone` hoặc `display-mode: standalone` | `allow` |
| Khác | `block` → `OpenFromHomeScreenScreen` ("Mở app từ biểu tượng nhé!") |

Quyết định được chốt một lần mỗi page load (`decided`). Snapshot server = `pending` → render `null`, nên HTML static và render hydrate đầu tiên giống nhau. Chưa test nhánh `display-mode: standalone` dương tính trên thiết bị thật (xem báo cáo tester).

## Typed routes

Expo Typed Routes sinh href khác nhau giữa `expo start` (`"/letters"`) và `expo export` (`"/letters/index"`). URL runtime giống nhau. `src/features/navigation/index-route-hrefs.ts` ép `LETTERS_MAP_HREF` và `NUMBERS_MAP_HREF` về `Href` để `tsc` ổn định, bất kể lệnh nào sinh `.expo/types` gần nhất. Dùng hằng này cho href của route index lồng nhau, không viết chuỗi trực tiếp. Hub trò chơi dùng `GAMES_HUB_HREF` (`/games`). Href game (`/games/listen-choose?gameId=…`, `/lesson-complete?gameId=…`) là object `{ pathname, params }` trong `game-hrefs.ts`, nên cần typed routes sinh đúng.

Sau khi thêm hoặc đổi file trong `src/app/`: chạy `npx expo customize tsconfig.json` để sinh lại `.expo/types`. `expo export` không làm việc này, và thiếu bước này `tsc` báo lỗi `Href`.

## 9. Route

| Route | File | Màn (Figma) | Trạng thái |
|---|---|---|---|
| `/` | `src/app/index.tsx` | 01 Chào mừng (`6:13`) | Phase 1 |
| `/profiles` | `src/app/profiles.tsx` | 02 Chọn bé (`6:43`) | Phase 1 |
| `/home` | `src/app/(child)/home.tsx` | 03 Trang chủ (`6:83`) | Phase 1 |
| `/letters` | `src/app/(child)/letters/index.tsx` | 04 Bản đồ chữ (`6:128`) | Phase 1 |
| `/letters/[id]` | `src/app/(child)/letters/[id].tsx` | 05 Học một chữ (`7:127`) | Phase 1 |
| `/numbers` | `src/app/(child)/numbers/index.tsx` | Bản đồ số (không có màn Figma riêng) | Phase 1 |
| `/numbers/[id]` | `src/app/(child)/numbers/[id].tsx` | 07 Học một số (`7:179`) | Phase 1 |
| `/shapes` | `src/app/(child)/shapes/index.tsx` | 14 Hình dạng (`14-be-hoc-hinh`) | Hình phase 2–3 (code xong, chưa QA iPad) |
| `/shapes/[id]` | `src/app/(child)/shapes/[id].tsx` | 15 Học một hình | Hình phase 2–3 (code xong, chưa QA iPad) |
| `/trace/[id]` | `src/app/(child)/trace/[id].tsx` | 06 Tô chữ/số | Phase 2 (code xong) |
| `/games` | `src/app/(child)/games/index.tsx` | Hub trò chơi (dùng thẻ trang chủ, không có màn Figma riêng) | Phase 3 (code xong) |
| `/games/listen-choose` | `src/app/(child)/games/listen-choose.tsx` | 08 Nghe và chọn (`?gameId=`) | Phase 3 (code xong) |
| `/games/count-choose` | `src/app/(child)/games/count-choose.tsx` | 08 Đếm và chọn (`?gameId=`) | Phase 3 (code xong) |
| `/games/find-object` | `src/app/(child)/games/find-object.tsx` | 16 Tìm đồ vật (`16-tim-do-vat`, `?gameId=`) | Hình phase 3 (code xong, chưa QA iPad) |
| `/games/build-picture` | `src/app/(child)/games/build-picture.tsx` | 17 Ghép hình (`17-ghep-hinh`, `?gameId=`) | Hình phase 4 (code xong, preview đã deploy, chưa QA iPad) |
| `/lesson-complete` | `src/app/(child)/lesson-complete.tsx` | 09 Hoàn thành bài (`?id=` sau bài tô, `?gameId=` sau game) | Phase 2–4 (code xong; P4: confetti, huy hiệu, nút "Mở quà") |
| `/stickers` | `src/app/(child)/stickers/index.tsx` | 12 Bộ sưu tập (`22:223`) | Phase 4 (code xong) |
| `/stickers/new` | `src/app/(child)/stickers/new.tsx` | 13 Nhận sticker mới (`22:345`) | Phase 4 (code xong) |
| `/rest` | `src/app/rest.tsx` | "Nghỉ thôi" (không có màn Figma) | Phase 5 |
| `/parent/gate` | `src/app/parent/gate.tsx` | 10 Cổng phụ huynh (`8:243`) | Phase 5 |
| `/parent/report` | `src/app/parent/report.tsx` | 11 Báo cáo phụ huynh (`8:277`) | Phase 5 |

Khu `(child)` cần active profile; không có thì `Redirect` về `/profiles`. Layout này cũng đếm giờ và chuyển sang `/rest` khi hết giờ (mục 16.4). `/rest` và `/parent/*` nằm ngoài `(child)`. `/trace/[id]` cũng `Redirect` về `/home` nếu không có item hoặc profile. `/games/*` với `gameId` không đúng loại game của màn (`listen_choose`, `count_choose`, `find_object`) thì `Redirect` về `/games`. `/stickers/new` không còn sticker chờ thì `Redirect` về `/stickers`.

Nút "Khu phụ huynh": ở 02 → `/parent/gate?next=manage`; ở 03 → `?next=report`; ở "Nghỉ thôi" → `?next=extend`. Mục `next` khác ba giá trị trên bị bỏ (`parent-gate-next.ts`).

## 10. Chẩn đoán (diagnostics)

- `diag-log.ts`: ring buffer 200 dòng, lưu `localStorage['abc-diag']`. Ghi lỗi localStorage bị nuốt, không làm vỡ app.
- Bắt tự động: `error`, `unhandledrejection`, `console.error`, `console.warn`, `securitypolicyviolation`. Web-boot ghi thêm `visibilitychange` và `pageshow`.
- Ghi từ app: SW lifecycle (`sw installed`, `sw waiting`, `sw controlling`), audio (`audio refused`, `webaudio unlocked`, `speakRefs failed`), progress (`progress hydrate failed`, `progress hydrate timeout`), standalone guard.
- `DiagOverlay` chỉ khi `?debug=1` hoặc sau 5 lần chạm dòng phiên bản trong khu phụ huynh (trong bộ nhớ, mục 16.5): BUILD_ID, `caches.keys()`, `storage.estimate()`, trạng thái SW. Đọc log qua `useSyncExternalStore`.
- BUILD_ID = `<git short sha | nogit>-<yyyymmdd>`, đưa vào app qua `EXPO_PUBLIC_BUILD_ID`. Màn 01 hiện dòng `build <id>`.
- Không log secret, token, hay nội dung tiến độ đầy đủ.

## 11. Build và deploy

| Bước | Lệnh | Việc làm |
|---|---|---|
| 1 | `npm run build:web` | `BUILD_ID`; xóa `dist/`; `expo export -p web`; `workbox generateSW`; hash inline script; kiểm file bắt buộc |
| 2 | `npm run build:web:prod` | Như trên + fail nếu có `dist/dev` |
| 3 | `npm run serve:dist` | Giả lập CF Pages ở `:3000` |
| 4 | `npm run tunnel` | `cloudflared` quick tunnel → HTTPS cho iPad thử |
| 5 | `npm run deploy:preview` | Build + `wrangler pages deploy dist --branch preview` |
| 6 | `npm run deploy:prod` | `npm audit --omit=dev` + build prod + deploy `--branch main` |

File bắt buộc trong `dist/` (kiểm bởi `build-web.mjs`): `index.html`, `_headers`, `robots.txt`, `404.html`, `manifest.webmanifest`, `canvaskit.wasm`, `sw.js`. Chi tiết: [deployment-guide.md](./deployment-guide.md).

## 12. Quyết định kiến trúc và giới hạn

| # | Quyết định | Lý do |
|---|---|---|
| 1 | `+html.tsx` dùng `useServerDocumentContext()` | SDK 58 yêu cầu để render script/style của bundle |
| 2 | Hash inline script vào CSP lúc build | Expo export có script inline; CSP không cho `unsafe-inline` |
| 3 | `navigateFallback: '/'` | URL phải đã có trong precache sau `manifestTransforms` |
| 4 | Script giả lập CF Pages thay `serve` | Kiểm được `_headers`, 308, 404 giống CF |
| 5 | Không `skipWaiting`; `clientsClaim` chỉ cho lần cài đầu | Không đổi bản giữa bài |
| 6 | Web Audio cho web, không dùng HTMLAudio | Chạy từ timer sau unlock, chồng sfx và voice, resume sau nền (quyết định dựa trên spike; chờ xác nhận iPad) |
| 7 | Store zustand, không MMKV | MMKV không có trong Expo Go |
| 8 | Recovery thay vì ghi đè khi lỗi | Dữ liệu bé là không thể tái tạo |

Giới hạn đã biết:

- Chưa kiểm trên Safari iPad thật: audio, offline, update, mở từ icon, standalone dương tính.
- Chưa có E2E tự động; smoke test là script ngoài repo (headless Chrome).
- Web không có UI thread thật (Reanimated chạy JS): giữ tiến độ tô ngoài React state (P2).
- `replaceAll` của store (fresh install trong `onRehydrateStorage`) không chờ persist xong: quota đầy có thể báo tạo mặc định thành công trong khi chưa lưu. Khôi phục, bắt đầu lại và sao lưu đi qua `replaceAllSaved`, chờ ghi và rollback (mục 7.4).
- Giọng đọc edge-tts không chính thức: chỉ dùng trong gia đình.
- Khu phụ huynh (P5): chưa QA iPad (cổng, bàn phím, sao chép/dán, share sheet, offline reload, giới hạn thời gian khi chuyển nền). Cổng chỉ là rào cản cho bé nhỏ, không phải bảo mật. Chi tiết: mục 16.
- SW update (P6): đo trên Chrome headless, chưa đo trên Safari iPad. Thời điểm `controlling` và reload có thể trễ khi bé đang làm bài.
- Trò chơi (P3): chưa QA iPad (âm đúng/sai, hỏi lại khi quay lại từ nền, công tắc im lặng). Chi tiết: mục 14.
- Phần thưởng (P4): chưa QA iPad (cảm giác nhận quà, chấm "mới", animation, âm mở sticker); 12 file audio tên và khen sticker chưa có người nghe lại. Chi tiết: mục 15.

## 13. Tô chữ và kết thúc bài (Phase 2)

Luồng một lần tô (`/trace/[id]`, màn 06 → `/lesson-complete`, màn 09):

```
ngón tay (1 ngón; primary-pointer.ts bỏ ngón thứ 2)
  → skia/use-trace-gesture.ts (gesture, runOnJS; vẽ mực trong shared value)
  → use-trace-lesson.ts: TraceInput { down, move, up, cancel }
      → trace-lesson-session.ts: nhiều vòng (chữ: thường → hoa; số: cùng glyph ×2), đếm lỗi, cờ hint
          → trace-evaluator.ts: thuần, O(32)/move, trả TraceEvent[]
  ← TraceEvent: strokeDone, strokeFailed, offPath, progress, glyphDone ...
  → audio: feedback (tracing.json.feedback): sfx.star, feedback.sets.traceDone, sfx.wrong-soft (≤1/s), idle
  → glyphDone vòng giữa: playFeedbackRef (sfx + voice traceDone), rồi nextRound() sau roundAdvanceDelayMs(spokenMs) = clamp(độ dài voice + 300, 900, 2000) ms (`round-advance-delay.ts`)
  → glyphDone vòng cuối: playFeedbackSfxOnly (chỉ sfx, không voice; màn 09 có fanfare riêng)
  → glyphDone vòng cuối: applyLessonResult(sessionId, mistakes, stars) vào progress store (lưu NGAY, trước timer)
  → sau 800 ms (`LESSON_DONE_MS`): router.replace('/lesson-complete', { id, stars })
  → màn 09: sfx.lesson-complete + sao; "Tiếp" (item kế) hoặc về bản đồ (dismissTo)
```

Preload: `use-trace-lesson.ts` nạp voice traceDone lúc mount (`preloadFeedback`); khi vào vòng cuối nạp ảnh màn 09 (`preloadLessonDoneImages`: web `Image.prefetch`, native no-op).

Quy tắc (nguồn: `content/tracing.json`, `traceRulesFor`):

| Mục | Giá trị |
|---|---|
| Hệ tọa độ | Box 100×100; mọi nét đổi về đây. Vẽ có lề 4 đơn vị (đuôi g, p, q, y) |
| Nét xong | `completeAt` 0.85 của nét; tô kín phần còn lại. Hình: `SHAPE_COMPLETE_AT` 0.95 (chờ QA iPad) |
| Dung sai | `tolerance` 12; độ khó `easy`: `toleranceEasy` 16 (`ProfileProgress.traceDifficulty`). Chữ thường (`guidesLower`): `toleranceLower` 8, easy = round(8 × 16 / 12) = 11 |
| Dòng kẻ theo glyph | `trace.<case>.guides` của từng glyph chọn khung (`TraceRound.guides`, `view.guides`): `guides` (chữ hoa, số: 4 dòng in) hoặc `guidesLower` (chữ thường Tập viết lớp 1: 9 dòng ô li, base + mid liền màu `colors.guideMainLine`; `skia/guide-lines.tsx`); hình: `null`. Rules tạo theo từng round (`rulesFor(round)`) |
| Cỡ vẽ chữ thường | `LOWER_GLYPH_SCALE` 0.6 (`glyphScaleFor`, `trace-types.ts`) nhân độ dày nét, mũi tên, tay gợi ý, chấm bắt đầu; vùng chạm (`startRadius`, `dotRadius`) giữ nguyên |
| Bước đi mỗi move | `maxSkip` 0.15 độ dài nét; đi theo bước `WALK_STEP` 2 |
| Lệch nét | Quá `failAfterOffPathMs` 400 ms → chữ/số: xóa nét, tính 1 lỗi (`strokeFailed`); hình: giữ phần đã tô, vẫn tính 1 lỗi |
| Nhấc tay giữa nét | Chữ/số: quá 10% nét thì tính 1 lỗi và xóa nét. Hình (`resumeOnLift`): không tính lỗi, giữ tiến độ, đi tiếp từ `resumePoint()`; fail và hủy cũng giữ tiến độ. "Tô lại từ đầu" (`restartRound`) xóa hết |
| Gợi ý | Sau `hintAfterFails` 2 lỗi trên một nét → hoạt ảnh bàn tay; im `idleHintSeconds` 6 s → `idle` sfx, tối đa 3 lần, không khi đang có voice |
| Auto-continue | Nét kế bắt đầu luôn khi ngón đã ở start dot; nét này không thể fail (chỉ reset) |
| Sao | `stars.rule`: 0 lỗi → 3 sao; ≤2 lỗi → 2 sao; còn lại → 1 sao (`starsFromRule`) |

Ghi kết quả:

- `applyLessonResult` không đổi state nếu `sessionId` đã có trong `appliedSessions` (giữ 20 id): double tap hay render lại không cộng sao hai lần.
- `totalStars` cộng thêm; `lessons[id].bestStars` giữ mức cao nhất; `items[id]` tăng `attempts` và cộng `mistakes`.
- Chỉ profile active được ghi. Profile không tồn tại → không đổi gì.
- Thoát màn 06 trước khi xong bài: không lưu gì (lưu chỉ xảy ra khi glyph cuối xong). Thoát trong 800 ms chờ sau glyph cuối: kết quả đã lưu, nhưng không chuyển sang màn 09 (timer bị hủy khi unmount).

Skia và host:

- Chỉ `src/features/tracing/skia/` được import Skia. `tracing-canvas-host.tsx` (native) import thẳng `skia/tracing-canvas`.
- `tracing-canvas-host.web.tsx`: render placeholder tới khi client, rồi `WithSkiaWeb` tải `/canvaskit.wasm` (đặt trong `public/`) và mới import `skia/`. Static export không chạm Skia.
- Màn 06 có `ErrorBoundary`: CanvasKit lỗi → "Thử lại" (web: tải lại trang, vì promise đã reject).
- Card trong `trace-board.tsx` chỉ nảy scale (1 → 1,08 → 1, 400 ms) khi xong vòng. Lúc tô phải ở scale 1: web RNGH đọc toạ độ chạm qua `getBoundingClientRect` của tổ tiên đã transform, scale khác 1 làm điểm chạm lệch.

Sao lưu: không còn màn ẩn `/backup` (đã gỡ ở P5). Module `progress-backup.ts` giữ nguyên; giao diện ở khu phụ huynh, mục 16.5.

## 14. Trò chơi (Phase 3)

Hub `/games` có sáu thẻ (từ `content/games.json` qua `getPlayableGames()`): **Nghe và chọn** (chữ, số hoặc hình; `/games/listen-choose`), **Đếm và chọn** (số 1–10; `/games/count-choose`), **Tìm đồ vật cùng hình** (`type: find_object`; `/games/find-object`), **Ghép hình** (`type: build_picture`; `/games/build-picture`, mục 14.1). Các route game nhận `?gameId=`. Các trò hình và Ghép hình cũng hiện trong khối "Trò chơi hình" của `/shapes`. Mục `type: "trace"` trong `games.json` không được đọc: tô chữ/số dùng `tracing.json` (mục 13).

Luồng một lượt chơi:

```
/games → thẻ → /games/<kiểu>?gameId=…
  → useGameSession(game, onComplete)
      → generateRounds(game, đã học, Math.random)   một lần khi mở màn, theo profile active
          · nghe: pool = mục đã học, bù tới minPool (3) bằng mục chưa học theo thứ tự dạy
          · đếm: số trong range có countObject; không cần học trước
      → giọng hỏi (promptSequence) khi màn focus; nút loa hỏi lại
      → pick(id) → reduceGame (thuần; ref đồng bộ nên chạm nhanh không lọt):
          sai  → recordConfusion(target, picked) NGAY → sfx sai → khóa 300 ms → mở lại
          đúng → recordItemAttempt(target, true) → khen (≥ 1400 ms) → vòng kế
          đúng vòng cuối → applyGameResult({ sessionId, stars }) → onComplete(stars)
  → router.replace('/lesson-complete', { gameId, stars })
      → "Chơi lại" (game mới, câu hỏi mới) hoặc "Về trò chơi" (/games)
```

Quy tắc:

| Mục | Giá trị |
|---|---|
| Số câu, số thẻ | `rounds` 5, `choices` 3 (đáp án đúng + 2 nhiễu); đầu màn hiện `N/5` |
| Đáp án nhiễu | `DISTRACTOR_STRATEGY = 'random'` (hằng trong `distractor-picker.ts`). Trường `distractors` của `games.json` **không đọc**: quyết định của user (2026-12-14), chọn random. Lấy từ ít nhất 8 mục (`MIN_CANDIDATES`): mục đã học, thiếu thì bù mục chưa học kế tiếp (user chốt 2026-12-15). Đáp án đúng vẫn chỉ lấy từ pool |
| Cặp dễ nhầm | `SAME_SOUND` trong `question-generator.ts`: **s/x**, **d/r** (giọng Bắc đọc gần giống). Hai cặp này không đứng chung một câu nghe |
| Câu hỏi | Nghe và chọn **không hiện** chữ/số cần tìm trong bong bóng (lệch Figma `7:214`, user chốt 2026-12-15): bé phải nghe, không so hình |
| Thẻ hình | Nghe và chọn hình: thẻ là ảnh hình, không có tên (bé phải nghe). Tìm đồ vật: thẻ là ảnh đồ vật kèm tên (`AnswerCard` với `art` và `caption`) |
| Tìm đồ vật | Mỗi thẻ là đồ vật của một hình khác (`find-object-rounds.ts`); id thẻ = id hình, nên `confusions` là `shape-x\|shape-y`. Nhiễu: hình không nằm trong `confusableWith` của đích (xét hai chiều), và đồ vật không nằm trong `ALSO_LOOKS_LIKE` (ngôi nhà không làm tam giác/vuông/chữ nhật; cái xô không làm elip). Đích lấy từ hình đã học, `minPool` mặc định 3 |
| Câu kế | Không lặp đích liền nhau (trừ khi chỉ còn một mục) |
| Sao | `rewards.json` `stars.rule` (`mistakesMax`) dùng chung với tô: 0 sai → 3, ≤ 2 sai → 2, còn lại → 1. Không có 0 sao. `starsPerRound` trong `games.json` **không đọc** |
| Thẻ sai | Mờ và lắc nhẹ, viền vàng, không đỏ |
| Âm khi đúng (Tìm đồ vật) | Sfx đúng, rồi đọc câu của đồ vật (`playFeedbackWithVoice`) thay cho lời khen. Chờ `max(1400 ms, độ dài câu + 300 ms)` rồi sang vòng kế |
| Nhắc | Im `feedback.sets.thinking.idleSeconds` (mặc định 8 s), tối đa 3 lần, không khi đang có voice |

Ghi tiến độ (cùng `sessionId` mở một lần khi vào màn):

| Khi nào | Ghi |
|---|---|
| Chọn sai, lúc chọn | `confusions["target\|picked"]` +1 và `items[target].mistakes` +1. **Không** tăng `attempts` |
| Chọn đúng một câu | `items[target].attempts` +1 |
| Đúng vòng cuối | `totalStars` +sao, qua `applySessionOnce` (idempotent theo `sessionId`). **Không** ghi `lessons` |

Hệ quả: `items[id].mistakes` có thể lớn hơn `attempts` (một câu sai nhiều lần rồi mới đúng: 1 attempt, N mistakes). Lỗi đã ghi không bị xóa khi bé thoát giữa game; khi đó không có sao và không có attempt cho câu đang dở.

Timer và vòng đời:

- Sao được lưu **trước** khi khen, nên rời màn lúc khen không mất sao. Timer bị hủy khi unmount: không chuyển màn muộn.
- Nền app (`AppState` background): `stopAll` và tắt nhắc. Quay lại `active`: nếu câu chưa đúng thì hỏi lại câu và bật lại nhắc; câu đã đúng thì bỏ qua (timer tự chuyển câu). Trên web, `AppState` theo `visibility` của page.
- Âm đúng, sai, sao gọi `playSfx(..., { screenBound: true })` (mục 6.1): sfx đang tải khi rời màn thì không phát.

Quyết định và giới hạn:

- Các trường `games.json` và `rewards.json` không được code đọc: `distractors`, `starsPerRound`, `rewards.gameRoundStars`, `feedback.roundDone`, `feedback.legacyPrompts`, `objectSource`, và của Tìm đồ vật: `answerFrom`, `distractorsFrom`, `onCorrectPlay`. `pool` cố định là `learned`. Giữ hay xóa các trường này là việc riêng, không ảnh hưởng hành vi.
- Hai lưới đếm: `CountingObjectsGrid` (`features/learning-item/`, bấm để đếm, màn 07) và `CountObjectsGrid` (`features/games/components/`, chỉ hiển thị). Trùng ý, có thể gộp sau.
- Chưa QA iPad, chưa có âm thật trên Safari. Chỉ smoke headless Chrome.

### 14.1 Ghép hình (hình phase 4)

Màn 17 `/games/build-picture` (`?gameId=`), trò `game-shape-build`. Tranh lấy từ `shapes.json` (`puzzles`: 7 tranh, 3–6 mảnh). `puzzleRules`: khung 100×100, `snapTolerance` 8 (đọc qua `getPuzzleSnapTolerance()`, mặc định 8).

```
/shapes hoặc /games → thẻ → /games/build-picture?gameId=…
  → usePuzzleGame
      → chọn tranh (puzzle-picker): chỉ hình đã học; không lặp tranh vừa chơi; không có tranh nào thì cấp 1
      → createPuzzleSession(tranh, Math.random)    mảnh xáo trên khay, đã xoay sẵn
      → kéo một ngón → drop(state, mảnh, tâm, snapTolerance)  (puzzle-session, thuần)
          snapped → hút vào ô, gọi tên hình
          wrong   → mistakes +1, mảnh về khay
          outside → về khay, không tính lỗi
      → đủ mọi ô → saveGameStars(sessionId, mistakes) → applyGameResult (một lần)
  → /lesson-complete (09): "Chơi lại" mở tranh khác
```

Luật thả (`puzzle-session.ts`):

| Kết quả | Điều kiện | Xử lý |
|---|---|---|
| `snapped` | Tâm mảnh trong `snapTolerance` của tâm một ô trống khớp (gần nhất) | Hút vào ô |
| `outside` | Trong hộp một ô trống khớp, hoặc gần ô đó (trong 2 × `snapTolerance`) | Về khay, không tính lỗi |
| `wrong` | Trong hộp một ô trống không khớp | `mistakes` +1, về khay |
| `outside` | Chỗ khác | Về khay |

- Khớp = cùng `shape`, `width`, `height`, `rotation`. Hai ô cùng loại thì mảnh nào vào ô nào cũng được (xe hai bánh đổi chỗ).
- Ô khớp được xét trước, nên ô cửa nằm trên tường không làm mảnh đúng chỗ bị tính lỗi.
- Gợi ý (`hintFor`): ô trống đầu tiên theo thứ tự vẽ (`order`) và mảnh trên khay khớp với nó; cả hai nhấp nháy.
- Xoay màn: layout (`puzzle-layout.ts`) tính lại, trừ lúc đang giữ mảnh.
- Cử chỉ: gesture thủ công RNGH v3, một ngón (`primary-pointer`), `touchAction` none; vị trí mảnh nằm trong shared value. Hình vẽ bằng `react-native-svg` (không Skia).
- Chưa QA iPad thật (kéo một ngón, xoay màn, âm). `snapTolerance` 8 chưa đo trên cảm ứng thật.

## 15. Phần thưởng: sticker, streak, màn 12–13 (Phase 4)

Luồng ghi thưởng. Bước thưởng nằm **trong** `applySessionOnce`, nên một `sessionId` chỉ cộng streak và sticker một lần:

```
applyLessonResult (bài tô) / applyGameResult (game)
  → applySessionOnce(sessionId)           đã có trong appliedSessions thì bỏ qua
      → sao, bài, items (như P2–P3)
      → applyRewards(profile, now)         features/rewards/apply-rewards.ts (thuần)
          1. streak:   nextStreak(streakDays, lastActiveDate, hôm nay)
          2. sticker:  evaluateNewStickers(...)  sticker chưa có mà rule đã đạt, theo `order`
          3. stickers += { id, unlockedAt: now, seen: false }; pendingCelebrations += id
```

Quy tắc:

| Mục | Giá trị |
|---|---|
| Ngày | `localDateKey` (giờ máy, không UTC). `previousDateKey` cho "hôm qua" |
| Streak | Hôm qua có hoạt động → +1; hôm nay đã có → giữ nguyên (tối thiểu 1); khác → 1. Hoạt động = một bài hoặc một game hoàn thành |
| Rule sticker | `rewards.json` `stickers[].unlock.type`: `lesson_completed` (`lessonId`, `minStars` mặc định 1), `lessons_completed` (`count`, chữ + số + hình), `all_letters_completed`, `all_numbers_completed`, `all_shapes_completed`, `streak_days`, `three_star_lessons`, `total_stars` |
| `all_*` | Danh sách id rỗng (content lỗi) không được coi là "đã học hết" |
| Rule lạ | Loại không biết (content mới hơn app): `diag`, sticker không mở |
| Không đọc | `bonusSticker`, `nextStickerHint` (backlog) |
| Tổng | 48 sticker, 6 nhóm (`rewards.categories`) |

Hàng đợi và màn:

| Thành phần | Hành vi |
|---|---|
| Màn 13 `/stickers/new` | Hiện `celebrationHead` (id đầu hàng đợi). Mọi nút **khóa 900 ms** đầu (`REVEAL_MS`), chống chạm đôi. "Tiếp" (sticker cuối: "Xem bộ sưu tập") → `ackCelebration(id)`. Từ 4 sticker chờ (`ACK_ALL_FROM`): thêm "Nhận tất cả" → `ackAllCelebrations()`, sang 12, sticker vẫn `seen: false`. "Để sau" → khóa nút, sau 350 ms (`LEAVE_MS`) về màn trước để chạm đôi không trúng nút của màn đó; id giữ nguyên trong hàng đợi |
| Ack theo id | Xóa đúng id, nên bấm lặp không bỏ nhầm sticker kế. Đóng app giữa chừng: sticker còn trong hàng đợi, lần sau vẫn hiện |
| Tự mở 13 | Trang chủ (03) khi có hàng đợi: mở 13 **một lần mỗi phiên app cho từng hồ sơ** (`takeAutoOpenTurn(profileId)`, biến trong bộ nhớ, tải lại trang là reset). "Để sau" dùng lượt này, nên không tự mở lại |
| Màn 09 | Khi có hàng đợi: nút chính là **"Mở quà"** (đi 13). Quay lại từ 13 (kể cả "Để sau") thì nút đổi về "Tiếp tục" (bài) hoặc "Chơi lại" (game). Âm khen chỉ phát lần đầu |
| Màn 12 `/stickers` | Lưới theo nhóm. Sở hữu: hình + tên, chạm đọc tên (`sticker.nameAudio`), chấm hồng nếu `seen: false`. Chưa có: hình xám, "Chưa mở". Tiêu đề phải "x/48". Rời màn → `markStickersSeen()` |
| Thẻ Sticker (03) | "x / 48 sticker"; chấm khi có hàng đợi hoặc có sticker chưa xem. Bấm: 13 nếu đang có quà, không thì 12 |
| Âm | `playStickerUnlock`: sfx của `feedback.sets.stickerUnlock` (`sticker-unlock`, `confetti`); voice là `sequence` bỏ ref `sfx.*` (`sticker.sticker-moi`, rồi `sticker.nameAudio` = tên sticker đang mở), thêm `celebrateVoice` nếu là mốc (`milestone.*`; "Hộp hình khối" dùng `prompts.shapes-done`). `sayStickerName` trong content không được đọc (tên luôn có trong `sequence`) |

Lưu tiến độ:

- Schema v1 (mục 7.1), không đổi shape. Golden fixture v1 không đổi.
- `sanitizeProfile`: `stickers` chỉ giữ id có trong `rewards.json`; `pendingCelebrations` bỏ trùng và chỉ giữ id là sticker **đang sở hữu**.
- `ackCelebration`, `ackAllCelebrations` và `markStickersSeen` đi qua `updateActiveProfile` (không ghi thẳng storage).

Dev server:

- `features/rewards/dev-reward-actions.tsx` (nút "DEV: …" ở màn 12: +10 sao, xong tất cả chữ/số, 5 ngày liền). Chỉ tải bằng `require` sau `__DEV__` (xem [code-standards.md](./code-standards.md#5-nền-tảng-native-và-web)). Đã kiểm 2026-12-15: bundle của `build:web:prod` không chứa chuỗi "DEV: ".

## 16. Khu phụ huynh và giới hạn thời gian (Phase 5)

Code xong, chưa QA iPad. Màn: `/parent/gate` (10), `/parent/report` (11), `/rest` ("Nghỉ thôi"). Logic: `features/parent-gate/`, `features/parent-report/`, `features/session-timer/`. Schema tiến độ vẫn v1: `parentGate`, `device.extraSeconds`, `settings.sfxEnabled` được `normalizeRoot` điền mặc định khi thiếu.

### 16.1 Phiên phụ huynh

| Việc | Hành vi |
|---|---|
| Lưu trữ | `parent-session-store.ts`: zustand trong bộ nhớ, không xuống đĩa. Tải lại app là hết phiên |
| Mở | `grantParentSession()` khi trả lời đúng cổng |
| Gia hạn | `renewParentSession()` ở `onTouchStart` của màn 11, chỉ khi phiên còn hiệu lực. Phiên đã hết không sống lại vì một chạm của bé trên iPad đang mở |
| Hết hạn | 5 phút không chạm. Màn 11 kiểm mỗi 5 s; hết hạn thì `Redirect` về cổng |
| Kết thúc | `revokeParentSession()` khi một màn của `(child)` được focus, khi `/rest` được focus, và khi `/profiles` được focus lại (quay về từ khu phụ huynh) |

`/parent/gate?next=extend` khi phiên còn hiệu lực thì không hỏi lại: hiện thẳng panel "Cho bé học thêm?".

### 16.2 Cổng

| Mục | Hành vi |
|---|---|
| Đề | `createMathChallenge()`: hai số 12–89 (số tròn chục +1 để không đoán được). Đáp án tối đa 3 chữ số |
| Nhập | `AnswerInputPad`: bàn phím số tự vẽ, không có ô text (bàn phím iPad sẽ che câu hỏi) |
| Sai | Đề mới, câu hỏi rung ngang. Mỗi 3 lần sai: `cooldownUntil` = 30 s (lần đầu), 2 phút (các lần sau), `gate-cooldown.ts` |
| Lưu | `root.parentGate` = `{ fails, cooldownUntil }` trong tiến độ: tải lại trang không bỏ được cooldown. Đồng hồ lùi quá 2 phút thì coi như hết, không khóa lâu |
| Đích | `parseNext`: chỉ `report`, `manage` (từ 02, không có bé), `extend` (từ "Nghỉ thôi") |
| Đúng | `grantParentSession()`. Với `manage` và `report`: `replace` sang `/parent/report` (`?view=manage` với `manage`). Với `extend`: ở lại màn, hiện panel thêm giờ |
| Khi màn mở | `savePendingProgress()`; chỉ khi đã ghi được mới `applyUpdateIfSafe()` (mục 16.3) |

### 16.3 Lưu an toàn và tải lại trang

- `savePendingProgress()`: nếu `writeFailed` thì ghi lại từ bộ nhớ và chờ `waitForLastWrite()`. `false` = tiến độ vẫn chỉ nằm trong bộ nhớ, nên **không tải lại trang**. Read-only hoặc không lỗi ghi thì trả `true`.
- Mọi chỗ có thể tải lại trang đi qua hàm này: màn 01 lúc mount và cổng (trước khi áp SW), "Tải lại dữ liệu offline", "Thử lại" ở màn 06. Nút "Bắt đầu" ở 01 kiểm `writeFailed` trực tiếp.

### 16.4 Giới hạn thời gian

Đếm trong `(child)/_layout.tsx` (`useChildSessionTimer`) khi có màn con được focus, bé đã chọn và chưa hết giờ:

| Mục | Giá trị |
|---|---|
| Đơn vị | Giây học, cộng vào `device.dailySeconds[ngày local]`. Tính cho cả thiết bị, không theo bé |
| Đếm | Tick 5 s. Khoảng im quá 10 s (trang bị đóng băng) không tính. Ghi mỗi ~15 s, khi app xuống nền, và khi rời `(child)` |
| Giới hạn | `settings.dailyLimitMinutes` (`null` = tắt, mặc định) cộng `device.extraSeconds[ngày]` |
| Hết giờ, màn thường | Chuyển sang `/rest` ngay |
| Hết giờ, đang tô hoặc chơi | Đường `trace/`, `games/`, `lesson-complete`, `stickers/new` được đi tiếp tới khi vượt giới hạn **180 s** học (đo bằng giây học, không dùng timer, nên tải lại trang không làm mất) |
| Thêm giờ | `extendToday(minutes)` (10 hoặc 20 phút) từ "Nghỉ thôi". Còn giờ: cộng `minutes` vào phần thêm đã có. Hết giờ: cho đúng `minutes` tính từ lúc bấm, phần đã vượt không tính lại. Ngữ nghĩa này chốt 2026-12-16, chờ user xác nhận |
| Qua ngày | `useDateKey` kiểm mỗi 30 s và khi app quay lại. `/rest` tự về `/home` khi còn giờ |
| Âm | `playBedtime` (khi `/rest` được focus và đang nghỉ): "Hết giờ học hôm nay rồi. Mình nghỉ ngơi thôi!" |

`/rest` nằm ngoài `(child)` nên không bị `(child)/_layout` chặn và không tự đếm giờ. Nút phụ huynh ở đó đi `?next=extend`.

### 16.5 Màn 11 (báo cáo)

| Khối | Nguồn | Ghi chú |
|---|---|---|
| Chữ cái và số đã học | `progress-overview.tsx` | `lessons[id]` của bé đang chọn. Không hiện khi `?view=manage` |
| Thời gian học tuần này | `week-usage-card.tsx`, `progress-report.ts` | Cột T2–CN, vạch giới hạn khi có. "TB" tính trên ngày có học |
| Chữ và số bé hay nhầm | `topConfusedPairs` | Tối đa 3 cặp, mỗi cặp ≥ 2 lần sai (hai chiều gộp chung) |
| Cài đặt | `settings-section.tsx` | Giới hạn: Tắt, 10, 15, 20, 30 phút (mức 1 chỉ có khi `__DEV__`). Âm hiệu ứng: `sfxEnabled`, mọi sfx đi qua `feedback-player.ts` nên chặn được cả âm tap |
| Các bé | `profile-manager.tsx` | Thêm (tối đa 3, tên tối đa 16 ký tự), độ khó tô Thường/Dễ, xóa có xác nhận |
| Sao lưu | `backup-panel.tsx`, `progress-backup.ts` | Xem bên dưới |
| Ứng dụng | `device-status-card.tsx` | Xem bên dưới |

Sao lưu:

- Xuất: `exportProgressJson(now)` ra `{ state, version }`, cùng định dạng màn recovery nhận. `copyOrShareText`: clipboard trước; nếu không có hoặc trình duyệt từ chối thì share sheet; nếu cả hai lỗi thì hiện ô text để chép tay. `lastBackupAt` chỉ ghi khi copy thành công. Không gửi đi đâu. Nút không hiện khi không có bé.
- Nhập ("Khôi phục từ bản đã giữ", `ProgressRecoveryPasteForm` với xác nhận): `importProgressJson` từ chối khi: không đọc được, không phải tiến độ, phiên bản mới hơn, read-only, hoặc bản có bé không đọc được (`damaged-profile`). Nếu hợp lệ: ghi raw hiện tại vào `abc-progress.backup.<ts>`, rồi `replaceAllSaved` (mục 7.4).
- Dữ liệu từ app mới hơn (`newerVersion`): khối chỉ hiện thông báo cập nhật app, không có sao chép hay khôi phục.

Ứng dụng (web; native không hiện khối tải lại):

- `checkOfflineReady()`: SW đang active và cache có `canvaskit.wasm` cùng giọng "time-up". Kiểm mỗi 5 s, nên dòng "Sẵn sàng offline ✓" tự cập nhật khi tải xong.
- `requestPersistentStorage()`: chạy một lần khi boot (`web-boot.web.ts`), và kiểm lại ở đây để báo "Trình duyệt đã hứa giữ dữ liệu" hoặc "chưa hứa".
- "Tải lại dữ liệu offline" (hai bước xác nhận): `savePendingProgress()` → thử `/sw.js` (timeout 8 s; không mạng thì dừng, không đổi gì) → hủy đăng ký SW → `location.assign('/')`. Cache **không** bị xóa: Workbox dùng lại file có sẵn và chỉ tải phần thiếu. Tiến độ nằm ở localStorage nên không bị ảnh hưởng.
- Phiên bản: 5 lần chạm dòng "Phiên bản …" gọi `toggleDiagOverlay()`. Trạng thái nằm trong bộ nhớ, tải lại app là tắt.

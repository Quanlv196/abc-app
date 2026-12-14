# Docs update: P0 còn lại + Phase 1

Ngày: 2026-12-14 · Phạm vi: `docs/` và `README.md` (không sửa `src/`, `plans/`, `content/`)

## Đã cập nhật

| File | Thay đổi |
|---|---|
| `docs/project-changelog.md` | Viết lại mục 2026-12-14: Phase 0, Phase 1 (Added/Security/Fixed/Known open/Verified/Pending) |
| `docs/codebase-summary.md` | Cây thư mục mới, vai trò module, npm scripts (`test`, `content:import`, `content:registry`), số liệu nội dung |
| `docs/system-architecture.md` | Audio 2 kênh, token, ownership theo màn, Web Audio, Safari; progress persistence, bảng trạng thái hydration, backup raw; standalone guard; typed routes; route table |
| `docs/code-standards.md` | Mục 4a schema tiến độ (bump version + migrate + golden fixture); TS 6 `types`; lint `react-hooks/set-state-in-effect`; bóng đặc `solidShadow`; vị trí test |
| `docs/project-roadmap.md` | P0 còn lại (checkbox), P1 "Implemented — chờ QA iPad", mục Phase 1 còn lại |
| `docs/design-system/tokens.md` | Mới: token, font, bóng, kích thước, bảng lệch Figma |
| `docs/design-system/components.md` | Mới: catalog 10 component + helper, hành vi chung |
| `README.md` | Bảng trạng thái P0/P1, link design-system, lệnh `npm test` và content scripts, ghi chú Figma partial |

Kiểm tra: `validate-docs.cjs` không có lỗi thật. 26 link nội bộ hợp lệ. Max file 339 dòng (< 800).

## Đối chiếu code: report cũ lệch code hiện tại

- Re-review liệt kê M-N1, M-N2, N3, N4, N5, N6 là còn mở. Code hiện đã có xử lý tương ứng: sfx dùng `runningContext()` (300 ms); `normalizeOrThrow` throw khi không có `state`; owner token tách (`ownerSeq`); `backupRawValue` prune trước khi ghi; `updateApplyAttempted` cho SW; importer verify sha content JSON khi manifest liệt kê. Docs ghi theo code. Chưa có re-review xác nhận.
- Còn mở thật: N8 (`replaceAll` không chờ persist), H1 chưa có test tích hợp hook + router, chưa có log `cancelled` cho voice.
- Jest: lúc cập nhật 12 suite / 72 test pass. Retest ghi 67. Chênh lệch chưa rõ.
- Changelog/codebase-summary cũ ghi "chưa có commit nào" và "tiến độ audio/ progress = kế hoạch". Đã sửa theo code và `git log` (có commit `f78e06a`).
- `docs/project-overview-pdr.md` và `docs/deployment-guide.md` không sửa (ngoài phạm vi yêu cầu).

## Lệch Figma đã ghi trong tokens.md

- Ô chữ map: Figma 62, gap 8/12; code 64, gap 16 (quy tắc chạm).
- Icon trong nút: Figma 32, code 28. Icon thường: Figma 24, code 32.
- Nút có icon: Figma 240, code `minWidth` 280.
- Icon button màn 03: Figma 48, code 64.
- Shadow vàng: không có trong Figma, code dùng `#E5B520`.
- Màu decor (màn 02–11): đoán, vì snapshot partial. Opacity 0.16.

## Không xác minh được (ghi rõ trong docs)

- Hành vi trên Safari iPad thật, standalone dương tính, audio thật.
- Log `cancelled` của voice: chưa có, nên ca 3d chưa kiểm tự động.
- Precache size sau khi thêm audio P1: số 11,2 MB là đo ở P0.

## Gaps còn lại

- Figma màn 02–13 thiếu màu, font, variant, screenshot (quota).
- `repomix-output.xml` chưa sinh (lệnh `npx repomix@latest` bị chặn trong phiên). Cần ghim version.
- Validator báo false positive: `useServerDocumentContext`, `WithSkiaWeb`, `releaseIfOwner`, `PROGRESS_VERSION`, `SEQUENCE_GAP_MS` (tồn tại trong code, validator không quét tới hoặc coi là config key).

## Metrics

- File docs cập nhật: 6. File mới: 2. README: 1.
- Tổng dòng docs và README: ~1.430.
- Cập nhật theo code: `src/` 91 file; jest 12 suite; tsc 0 lỗi; `expo lint` 0 error, 8 warning.

## Câu hỏi chưa giải quyết

1. Jest: 67 (báo cáo retest) hay 72 (đo lúc cập nhật docs) là đúng? Cần tester chạy lại và ghi số chính thức.
2. Re-review M-N1–N6 đã fix trong code: cần code-reviewer xác nhận để đóng mục "Known open" trong changelog.
3. N8 (`replaceAll` không chờ persist) và H1 test tích hợp: làm ở P1 hay đưa vào P2?
4. Sau "Bắt đầu lại", app về màn 01 và phải bấm "Bắt đầu" lần nữa (tester). Đây có phải UX mong muốn?
5. Màu decor màn 02–11 và shadow vàng: chờ Figma đầy đủ, hay user xác nhận giá trị hiện tại?
6. Phase 1 chưa commit. Có commit trước khi QA iPad không? Secret scan trước push đầu tiên làm ai?
7. Có cập nhật `project-overview-pdr.md` và `deployment-guide.md` ở đợt sau không?
8. `repomix-output.xml`: ai ghim version và chạy?

# Báo cáo: khởi tạo bộ docs (docs init)

Ngày: 2026-12-14 · Phạm vi: chỉ `docs/` và `README.md`. Không sửa code.

## File tạo mới

| File | Số dòng |
|---|---|
| `docs/project-overview-pdr.md` | 132 |
| `docs/codebase-summary.md` | 133 |
| `docs/code-standards.md` | 119 |
| `docs/system-architecture.md` | 216 |
| `docs/project-roadmap.md` | 81 |
| `docs/deployment-guide.md` | 143 |
| `docs/project-changelog.md` | 34 |
| `docs/design-system/design-principles.md` | 81 |

## File sửa

| File | Số dòng | Thay đổi |
|---|---|---|
| `README.md` | 80 | Thêm bảng link tới docs, ghi trạng thái P0, chú thích lint chưa xong. Giữ nguyên bảng GO/NO-GO (chờ iPad) |

Tổng docs mới: 1.019 dòng. Mọi file dưới ngưỡng 800 dòng.

## Chưa làm (theo phạm vi)

- `docs/design-system/figma-snapshots/`: chưa có. Thuộc P0 bước 9, cần Figma MCP.
- `docs/design-system/tokens` (token màu, font, shadow): chưa có, chờ Figma (P0 bước 8).
- `repomix-output.xml` và tóm tắt sinh từ repomix: chưa làm. Lệnh `npx repomix@latest` bị chặn bởi permission của phiên (tải package không ghim version). `codebase-summary.md` viết từ đọc source trực tiếp. Cần ghim version repomix hoặc cấp quyền, rồi làm mới.
- Không tạo docs ngoài `docs/`.

## Chỗ không chắc chắn

1. **Validator** (`.claude/scripts/validate-docs.cjs`): báo 11 mục code và 10 mục config. Đã kiểm tra tay:
   - `useServerDocumentContext`, `messageSkipWaiting`, `WithSkiaWeb` có trong src: báo sai (false positive).
   - `MAX_LINES`, `BUILD_ID`, `EXPO_PUBLIC_BUILD_ID`, `DISTRACTOR_STRATEGY`, `SPIKE`, `CLOUDFLARE_*`: không phải biến env trong `.env.example` theo nghĩa validator; `CLOUDFLARE_*` là env phiên, không lưu repo (có chủ đích).
   - `ProfileProgress`, `TraceEvaluator`, `hasHydrated`, `normalizeProfile`, `cancel()`: chưa có trong code, nằm trong thiết kế kế hoạch. Tài liệu đã ghi "kế hoạch".
2. **Rollback Cloudflare Pages**: mô tả thao tác trên dashboard chưa xác minh giao diện hiện tại.
3. **Production branch**: `deploy:prod` đẩy vào `main`. Cần xác nhận production branch trong dashboard là `main`.
4. **Lint**: `npm run lint` có trong package.json nhưng ESLint chưa cấu hình đầy đủ (theo P0 bước 5). Chưa chạy để xác minh.
5. **Dependency thừa**: `@expo/ui`, `expo-glass-effect`, `expo-symbols`, `expo-web-browser`, `expo-linking`, `expo-device`, `expo-system-ui`, `expo-status-bar` không được import trong `src/`. Ghi nhận trong codebase-summary, chưa gỡ (không sửa code).
6. **Gói data**: `abc-app-data.zip` vẫn ở thư mục gốc, chưa chuyển vào `data-source/`. `.gitignore` đã chặn `*.zip`, nên không lọt vào commit.
7. **Hash CSP**: mô tả theo `build-web.mjs`. Chưa chạy build lại để đối chiếu hash.

## Lệch so với plan (ghi trong changelog và system-architecture)

- `+html.tsx` dùng `useServerDocumentContext()` (SDK 58).
- Hash inline script thêm vào CSP tự động lúc build.
- `navigateFallback: '/'` thay `/index.html`.
- Script giả lập Cloudflare Pages thay gói `serve`.
- Không có `skipWaiting`/`clientsClaim` (giữ theo plan).
- `sw-update-manager.web.ts` gọi `wb.update()` khi chưa có bản chờ. Plan không có bước này. Ghi trong codebase-summary.

## Câu hỏi chưa giải quyết

1. Có cho phép chạy `npx repomix@<version>` (ghim version) để tạo `repomix-output.xml` không? Hay dùng cách khác?
2. Xác nhận production branch của project Cloudflare Pages là `main`.
3. Có gỡ các dependency template thừa (mục 5) ở bước setup P0 không?
4. Expo Go trên iPad: version và Supported SDK là gì (README còn trống)?
5. Khi nào user test iPad để chốt GO/NO-GO?

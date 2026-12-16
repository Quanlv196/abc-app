# Tester report: Shapes Phase 01 (Import v1.4.0, nén PNG, content layer, nền tiến độ)

Ngày: 2026-12-16 · Branch: feat/shapes · Code chưa commit · Không sửa source/test, không commit, không checkout/stash/reset/clean.

## 1. Kết quả tổng

| Kiểm tra | Kết quả |
|---|---|
| `npm run typecheck` (tsc --noEmit) | PASS, exit 0 |
| `npm test` (jest --ci) | PASS: 44/44 suites, 670/670 tests, 0 fail, 0 skip, ~5,5 s |
| `npm run lint` | PASS: 0 error, 14 warning (khớp baseline main) |
| Coverage toàn bộ | Stmt 92,78% (1607/1732) · Branch 87,74% (766/873) · Func 88,15% (372/422) · Line 95,34% (1371/1438) |
| `progress-v1.json` | Không đổi vs HEAD (diff rỗng), test fixture pass |
| `letters.json`, `numbers.json` | Không đổi vs HEAD |
| Importer với 12 zip lỗi | 11/12 đúng (exit 1, không ghi). 1 lỗ hổng: content JSON lạ bị GHI (xem 4) |

Coverage file mới/đổi:
- `shape-content-validator.ts`: Stmt 84,7% · Branch 86,0% (nhánh kiểm sides/corners/countable, color, description.text, confusableWith, name, examples[].audio, puzzle name/image chưa có test)
- `content-loader.ts`: 94,4% / 85,7%
- `content-validator.ts`: 82,4% / 81,3% (module cũ, phủ một phần)
- `sanitize-progress.ts`, `apply-rewards.ts`, `sticker-unlock-rules.ts`, `item-labels.ts`: 100%
- `question-generator.ts`: Stmt 100%, Branch 92,3%
- `trace-lesson-session.ts`: 97,2%

## 2. Importer `scripts/import-content-package.mjs` (bước 3)

Cách làm: dựng zip lỗi trong scratchpad ngoài repo (writer tự viết, stored zip + CRC32). Snapshot `content/` + `assets/` (434 file, sha256) trước và sau khi chạy: **IDENTICAL, không ghi gì**. Số dòng `git status` tăng 1 do `plans/reports/code-reviewer-...md` của agent khác, không liên quan. Không có tmp `abc-import-*` còn sót, không có file escape.

Chạy script thật trong repo, 12 case đều exit 1:

| Case | Exit | Thông báo | Ghi repo? |
|---|---|---|---|
| sha256 sai | 1 | sha256 mismatch | Không |
| file asset không có trong manifest | 1 | asset not listed in manifest | Không |
| entry `abc-app-data/../x` | 1 | unsafe zip entry | Không |
| entry `../x` (không top folder) | 1 | unsafe zip entry | Không |
| entry `/tmp/x` (tuyệt đối) | 1 | unsafe zip entry | Không |
| entry có backslash `..\x` | 1 | unsafe zip entry | Không |
| symlink trỏ `../../../../x` | 1 | could not list/extract (**sai lý do**) | Không |
| symlink trỏ trong gói | 1 | could not list/extract (**nhánh symlink không chạy tới**) | Không |
| manifest liệt kê file không có trong zip | 1 | absent from zip | Không |
| content JSON sha sai | 1 | sha256 mismatch/invalid | Không |
| không phải zip | 1 | could not list/extract | Không |
| asset ngoài manifest (`words/evil.png`) | 1 | asset not listed | Không |

Chạy trên bản copy script trong scratchpad (cùng code, repoRoot là bản copy; không chạy case có thể thành công trên repo thật):
- **Đối chứng dương** (gói hợp lệ, sha đúng): exit 0, ghi đúng 2 file. Đường thành công hoạt động.
- **`scripts/evil.sh` (file lạ ngoài allow-list)**: exit 0, bỏ qua file, không ghi. Đúng docstring ("Everything else is skipped") nhưng **khác yêu cầu "file lạ → exit 1"**.
- **`content/evil-extra.json`** (JSON hợp lệ, không có trong manifest): **exit 0, GHI vào `content/`**. Lỗ hổng, xem 4.

Đánh giá: chặn zip-slip tốt, kiểm tra trước khi ghi nên fail không để lại gì. Symlink: fail-closed nhưng qua nhánh sai (tar/unzip lỗi trước), nhánh `listFiles` lstat chưa được kiểm chứng.

## 3. Đối chiếu requirement với test

| Requirement | Test hiện có | Đánh giá |
|---|---|---|
| Import zip, verify sha, nén, ghi assets | Không có test tự động. Chỉ kiểm tay mục 2 | **Gap cao** |
| `getShapes`, `getShape`, `getPuzzles` | content-loader, shape-content-validator (12 hình, 7 puzzle) | OK |
| `getLearningItem`, `getNextItem` nhận hình | Next shape có test. `getLearningItem(shape)` chỉ gián tiếp | Thấp |
| Ref `nameAudio`, `description.audio` | content-ref-resolver "resolves every voice of every shape" | OK |
| Tiến độ hình qua normalize + sanitize | normalize-and-sanitize "keeps everything a child did with shapes" (JSON round-trip + toEqual) | OK |
| Tiến độ hình qua store hydrate | progress-store-hydration không có dữ liệu hình | Gap thấp |
| 13 sticker mở đúng rule | apply-rewards "2 stars open…", "48 stickers". Chỉ `shape-tron` kiểm 1 sao không mở. `minStars` không assert từng sticker | Gap thấp |
| `all_shapes_completed` | sticker-unlock-rules + apply-rewards | OK |
| Hub đúng 3 trò | content-loader kiểm đúng 3 id. Không có render test cho `games/index.tsx` | Gap thấp |
| Fixture `progress-v1.json` không sửa | Diff rỗng + test pass. Không có guard tự động | Chấp nhận được |
| Chữ/số không đổi hành vi | letters/numbers.json không đổi; loader, resolver, question-generator có test. `itemLabel` chỉ test 1 chữ + 1 số | Gap thấp |
| Chữ/số không đổi hình ảnh | 114 PNG đã nén (3,36 MB → 0,61 MB), không có test. Đo pixel bằng sharp: trên pixel hiển thị lệch RGB trung bình ~0,2/255; 0,43% pixel lệch > 8 (file tệ nhất 1,1%); lệch lớn nhất 96 ở viền anti-alias | **Gap trung bình**: không có test; bước 13 (so mắt) chưa thấy bằng chứng |

## 4. Lỗi và lỗ hổng theo mức độ

Không có lỗi build/test/lint nào. Các mục dưới là lỗ hổng:

1. **[Cao] Importer không có test tự động.** Zip-slip, sha, symlink, file lạ đều chỉ kiểm tay. Đề xuất: tách logic verify thành module nhận `repoRoot` làm tham số, rồi thêm test dựng zip trong tmp dir (writer trong scratch dùng được).
2. **[Trung bình] Content JSON không có trong manifest vẫn được ghi.** `verifyPackage` chỉ kiểm sha khi manifest liệt kê file (`want !== undefined`). `content/evil-extra.json` bị ghi vào `content/`. Đề xuất: allow-list tên file content đã biết (letters, numbers, shapes, games, rewards, tracing, feedback, collection, manifest), hoặc bắt buộc manifest từ v1.4.0 trở đi. Không bắt buộc manifest toàn bộ vì v1.3.0 không liệt kê content JSON.
3. **[Trung bình] Test validator shape chưa phủ nhiều field.** Chỉ 11 field được spoil. Chưa có: sides/corners/countable, color, description.text, confusableWith, name, examples[].audio, puzzle name/image.
4. **[Trung bình] Nén PNG không có ngưỡng tự động.** Đề xuất: test ngưỡng trên pixel hiển thị (RGB trung bình, % pixel lệch > 8), hoặc ghi kết quả so mắt vào phase file.
5. **[Thấp] Thông báo lỗi symlink sai.** Symlink bị báo "could not list/extract" thay vì "symlink rejected". Fail-closed nên an toàn. Đề xuất: test trên môi trường có symlink (Linux/macOS CI).
6. **[Thấp] Hub và hydrate chưa test ở mức component/store.** `lookOf` nhánh `itemType === 'shape'` trong `games/index.tsx` là code chết (`getChoiceGames` đã lọc shape). Answer card hiển thị "Hình tròn" đầy đủ, chưa kiểm UI.
7. **[Thấp] Lint:** 14 warning khớp baseline. `asset-registry.generated.ts` có `/* eslint-disable */` giống HEAD, không phải warning mới.

## 5. Ghi chú môi trường
- Không chạy build (theo yêu cầu). `dist/` có timestamp 11:41, không phải do tester.
- Coverage ghi vào scratchpad, không ghi vào `coverage/` của repo.

## Câu hỏi còn mở
1. File lạ ngoài allow-list: giữ skip + exit 0 (theo docstring), hay đổi thành exit 1 đúng với kỳ vọng ban đầu?
2. Content JSON không có trong manifest: chấp nhận có chủ đích (để tương thích v1.3.0), hay siết bằng allow-list tên file?
3. Bước 13 (so ảnh nén bằng mắt trên trình duyệt) đã làm chưa? Không thấy bằng chứng trong repo.

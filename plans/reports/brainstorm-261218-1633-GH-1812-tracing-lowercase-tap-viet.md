# Brainstorm: Tô chữ thường mẫu Tập viết lớp 1 + râu ơ/ư từ trên xuống (data v1.5.0)

Ngày: 2026-12-18 · Nguồn data: `data-source/abc-app-data-1812.zip` (v1.5.0)

## 1. Vấn đề & yêu cầu
- Game tô chữ: chữ thường phải vẽ lại theo mẫu Tập viết lớp 1 (data mới).
- Râu ơ, ư, Ơ, Ư phải viết **từ trên xuống**.
- Không đổi: chữ hoa (trừ Ơ/Ư), chữ số, hình khối.

## 2. Data mới khác gì (1.4.0 → 1.5.0)
| File | Thay đổi |
|---|---|
| `letters.json` | `trace.lower` mới hoàn toàn: 48 điểm/nét, toạ độ theo ô li. b, r còn 1 nét (trước 2). Mỗi glyph thêm `trace.{lower,upper}.guides` (`"guidesLower"` / `"guides"`) + `style` (`tap-viet-lop-1` / `in-hoa`). Ơ/Ư: nét râu đảo chiều. |
| `tracing.json` | Thêm `guidesLower` {li:11, lines[9]: 6..94, top 6, mid 39, base 61, bottom 94}; `rules.toleranceLower = 8`; `counts.strokes` 137→135. `style` KHÔNG đổi (nét dày 9). |
| `manifest.json` | sha mới. |
| numbers / shapes / audio / ảnh | Giống hệt bản đang dùng. |

Râu ơ/ư/Ơ/Ư: data đã đảo chiều sẵn, app không cần code riêng.

## 3. Khoảng trống phía app (đã scout)
- `tracing-canvas.tsx`: vẽ cứng `guides` (4 dòng) → sai khung cho chữ thường.
- `trace-lesson-session.ts`: 1 `rules` cho cả bài (lower+upper) → chữ thường vẫn ăn tolerance 12/16.
- `content-types.ts` `TracingContent`: thiếu `guidesLower`, `rules.toleranceLower`; type glyph thiếu `guides`/`style`.
- Kích thước cố định theo đơn vị ô 100: nét 9, startDot r 4.5, mũi tên (gap 7 + dài 9), tay gợi ý ×1.5 → quá to với chữ cao 22 đơn vị (lấp nét khuyết b/h/k/l/g/y, lòng e/a).
- `content-integrity.test.ts`: kỳ vọng 137 nét → 135.
- `trace-evaluator-all-glyphs.test.ts`: dùng `traceRulesFor('normal')` cho mọi glyph → phải dùng rules theo glyph.

## 4. Kiểm chứng khả thi (mô phỏng bằng engine mẫu của bên data)
- Tolerance 8, tay rung ±4: 29/29 chữ thường xong. Tô ngược: 0/29 được tính. ✅
- Vuốt nhanh (5 sự kiện/nét) fail nhiều ở engine mẫu, nhưng evaluator app đã nội suy bước 2 đơn vị (`WALK_STEP`) → cần chạy lại test app để xác nhận.
- Khoảng cách start nét liên tiếp nhỏ nhất 4.5 (a, g, q): chỉ hiện chấm của nét hiện tại nên không chồng; auto-continue có thể kích hoạt (đúng ý đồ).

## 5. Quyết định đã chốt
| # | Vấn đề | Chọn | Lý do |
|---|---|---|---|
| D1 | Độ dày nét / chấm / mũi tên / tay cho chữ thường | **Hệ số ×0.6 ở app** khi glyph dùng `guidesLower` | Không chờ data; 1 hằng số. Nét ≈5.4 (preview data dùng 6). |
| D2 | Tolerance chế độ dễ cho chữ thường | **round(toleranceLower × toleranceEasy / tolerance) = 11** | Giữ tỉ lệ như chữ hoa; = 1 li. Tính từ data, không hardcode 11. |
| D3 | Dòng kẻ ô li | **Như preview**: 7 dòng phụ mảnh màu `guideLines`, base + mid liền đậm màu `#F2B8CC` | Khớp vở Tập viết + khuyến nghị data. Màu mới → thêm vào design tokens. |

Phương án loại: nhờ data thêm `styleLower` (chậm 1 vòng data); giữ nét 9 (lấp nét); easy=16 (quá lỏng với ô li 11); bỏ 5 dòng li phụ (lệch vở Tập viết).

## 6. Giải pháp đề xuất
**Nguyên tắc:** app chọn khung + luật theo `trace.guides` của từng glyph (data-driven), không hardcode "lower = guidesLower".

1. **Import data**: `node scripts/import-content-package.mjs data-source/abc-app-data-1812.zip` (allow-list + sha).
2. **Types/validator**: `TracingContent.guidesLower {li, lines, top, mid, base, bottom}`, `rules.toleranceLower`; glyph `guides?: 'guides' | 'guidesLower'`, `style?: string`. Validator: `guides` phải là key có trong tracing.json.
3. **Round mang khung**: `TraceRound.guides: 'guides' | 'guidesLower' | null` (shape = null thay cho `showGuides`). `traceRoundsFor` lấy từ `trace.lower.guides` / `trace.upper.guides`; số → `'guides'`.
4. **Rules theo round**: `traceRulesFor(difficulty, itemType, guides)` → nếu `guidesLower`: tolerance = 8 / easy = round(8×16/12). Session tạo evaluator mỗi round với rules của round đó (hiện đã tạo evaluator mới mỗi round → chỉ đổi chỗ truyền rules).
5. **Canvas**: `GuideLines` nhận guide set: `guidesLower` → 9 `lines`, base+mid đậm/hồng; `guides` giữ nguyên. Hệ số `glyphScale = guidesLower ? 0.6 : 1` áp cho: width guideStroke/childStroke/ink, `buildStartArrow`, `HAND_SCALE`, `StartDotOverlay` radius. Đặt hằng `LOWER_GLYPH_SCALE = 0.6` 1 chỗ (vd. `trace-types.ts`).
6. **Tests**: integrity 135 nét + có `guidesLower`; all-glyphs dùng rules theo glyph (lower tol 8); unit `traceRulesFor` cho guidesLower normal/easy; thêm case "ơ/ư/Ơ/Ư: râu start.y < end.y" (chốt chiều từ trên xuống).
7. **Docs**: changelog (content 1.5.0), system-architecture mục tracing (guide set theo glyph).

## 7. Rủi ro
- **Chữ nhỏ trên điện thoại**: x-height 22/108 board → board 320px ≈ 65px cao; nét khuyết hẹp. Không zoom được (9 dòng đã phủ 6..94). → Test trên máy thật nhỏ nhất; nếu khó, cân nhắc tăng `toleranceLower` qua data, không sửa app.
- **Auto-continue** với start nét 2 sát nét 1 (a, g, q cách 4.5): có thể tự nối nét 2 khi bé tô xong nét 1 → đúng thiết kế, nhưng cần thử tay.
- **Hệ số 0.6** là con số ước theo preview → chỉnh trên iPad; giữ 1 hằng số để đổi nhanh.
- Comment trong `trace-evaluator.ts` nhắc "ơ", "Ư" (râu nằm cạnh) → cập nhật vì râu giờ bắt đầu ở đỉnh.
- Tiến độ đã lưu: chỉ lưu sao/hoàn thành theo item, không lưu theo nét → đổi số nét (b, r) không vỡ progress (xác nhận lại khi implement).

## 8. Tiêu chí hoàn thành
- `yarn test` / `npm test` xanh, gồm all-glyphs 69 glyph với rules theo glyph.
- Chữ thường hiện 9 dòng ô li, base+mid hồng đậm; nét không lấp nét khuyết (b, l, e, g).
- Ơ/Ư/ơ/ư: chấm bắt đầu của râu ở đỉnh, mũi tên chỉ xuống; tô ngược không được.
- Chữ hoa, số, hình khối không đổi (snapshot/visual so trước-sau).
- Typecheck + lint sạch.

## 9. Bước tiếp
Tạo plan triển khai (`/plan`) theo mục 6, khoảng 2 phase: (1) import + types + rules + tests, (2) canvas/overlay scale + guide lines + kiểm tra trên máy thật.

## Câu hỏi còn mở
- Màu `#F2B8CC` cho base/mid: đưa vào `tracing.json.style` (nhờ data) hay design tokens app? Đề xuất tokens app cho nhanh.
- Có cần màn chọn "chỉ tô chữ thường / chữ hoa" không? Ngoài phạm vi, chưa cần (YAGNI).

# Phase 05 — Hardening, QA iPad, phát hành, docs

## Context Links
- [plan.md](./plan.md) · [brainstorm mục 6](../reports/brainstorm-261216-1119-shapes-learning-feature.md) · [deployment-guide](../../docs/deployment-guide.md) (mục 7 rollback, 9 phát hành, 13 audio, 14 QA iPad)

## Overview
- Priority: P1 · Status: **Pending** · Blocked by: P3 (phát hành sớm) hoặc P4 (đầy đủ)

## Key Insights
- Bản cũ không biết id hình. Rollback → `sanitizeProgress` xóa bài, cặp nhầm và sticker hình, rồi ghi đè ở lần lưu kế tiếp. `PROGRESS_VERSION` không đổi nên banner "Cần cập nhật app" **không** chặn được.
- Khôi phục file sao lưu mới trên bản cũ cũng mất phần hình.
- 3 audio máy nghe lại không khớp: mô tả hình thang, "Nón lá có hình tam giác", tên sticker "Bạn hình thoi".

## Requirements
- Precache ≤ 23 MB; 0 vi phạm CSP; 0 request bên thứ ba; offline mọi route mới.
- Cập nhật từ bản MVP giữ nguyên tiến độ chữ/số.

## Architecture
Không đổi. Cập nhật qua SW tại điểm an toàn như MVP.

## Related Code Files
- Modify: `README.md`, `docs/{codebase-summary,system-architecture,deployment-guide,project-roadmap,project-changelog,project-overview-pdr}.md`, `docs/design-system/components.md`
- Code: chỉ sửa lỗi.

## Implementation Steps
1. `npm test`, `typecheck`, `lint`, `build:web:prod`, `npm audit --omit=dev`. Ghi số precache.
2. Smoke Chrome headless qua `serve:dist`: route mới offline, CSP, 404, bài hình + các trò đã làm.
3. Test nâng cấp: bản MVP có tiến độ → bản mới → tiến độ nguyên, SW không reload giữa ván.
4. Code review toàn bộ diff, sửa finding.
5. Deploy preview (hỏi user). QA iPad: 12 hình, các trò, sticker, báo cáo, 5 thẻ trang chủ, máy bay → mở lại.
6. User nghe 3 file audio; sai thì thay file và chạy `content:registry`.
7. Docs: route mới, v1.4.0, bước nén PNG, cảnh báo rollback ở mục 7, checklist iPad cho hình.
8. User sao lưu tiến độ trong khu phụ huynh, rồi mới deploy production (hỏi user).

## Todo List
- [ ] Kiểm trên máy, smoke offline
- [ ] Test nâng cấp từ bản MVP
- [ ] Code review
- [ ] QA iPad preview
- [ ] Nghe 3 audio
- [ ] Docs + cảnh báo rollback
- [ ] Sao lưu, deploy production

## Success Criteria
- Mọi tiêu chí mục 6 của brainstorm đạt (theo phạm vi phát hành), user xác nhận trên iPad.

## Risk Assessment
- Lỗi sau phát hành: **sửa tiếp (fix forward)**, không rollback khi bé đã có tiến độ hình. Buộc phải rollback thì sao lưu trước, khôi phục sau khi lên lại bản mới.

## Security Considerations
- Secret scan trước push. Token chỉ trong env. Giọng edge-tts: chỉ dùng trong gia đình, giữ noindex.

## Next Steps
- Backlog: Xếp đồ vật vào hình, Đếm cạnh.

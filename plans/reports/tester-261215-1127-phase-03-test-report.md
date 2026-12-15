# Test report: Phase 03 (trò chơi) — 2026-12-15

Scope: `src/features/games/**`, `progress/apply-*.ts`, `recordConfusion`, `screenBound`, `games/*` routes, `lesson-complete` (`?gameId=`), `answer-card.tsx`. Chỉ test, không sửa code ngoài test, không commit, không deploy, không build lại.

## Tóm tắt
- Static: jest 29/29 suite, **460/460 test pass**. tsc 0 lỗi. expo lint 0 error, 8 warning (có sẵn, không thuộc game code).
- Smoke Chrome (script mới, ngoài repo): **36 check pass, 1 FINDING (logic), 1 lỗi không ổn định (chồng loa)**.
- Có 1 code change ở `src/features/games/` lúc 11:41 (lọc cặp chữ phát âm giống s/x, d/r). Chưa kiểm chứng trên build; xem mục Không kiểm được.

## 1. Static
| Lệnh | Kết quả |
|---|---|
| `npx jest` | 29 suite, 460 test, pass (458 cũ + 1 test ring buffer mới + 1 test SAME_SOUND từ code mới) |
| `npx tsc --noEmit` | exit 0 |
| `npx expo lint` | 0 error, 8 warning (asset-registry, progress-fixture, progress-store-hydration test) |

Coverage (jest, file trong scope):
| File | Stmt | Branch | Func | Line | Ghi chú |
|---|---|---|---|---|---|
| distractor-picker.ts | 100 | 100 | 100 | 100 | |
| game-session-reducer.ts | 100 | 100 | 100 | 100 | |
| learned-pool.ts | 100 | 100 | 100 | 100 | |
| question-generator.ts | 100 | 93 | 100 | 100 | 1 nhánh chưa phủ (dòng ~32) |
| shuffle.ts | 100 | 100 | 100 | 100 | |
| apply-game-result.ts | 100 | 100 | 100 | 100 | |
| apply-session-once.ts | 100 | 100 | 100 | 100 | |
| apply-lesson-result.ts | 100 | 100 | 100 | 100 | |
| game-types.ts | 0 | 0 | 0 | 0 | chỉ type, không có runtime |
| use-game-session.ts | 0 | 0 | 0 | 0 | hook (khóa, idle, lưu sao, điều hướng). Chỉ phủ bằng smoke |

## 2. Unit test thêm
- `src/features/progress/apply-game-result.test.ts`: thêm test ring buffer `APPLIED_SESSIONS_LIMIT` (20). Giữ 20 id mới nhất, id gần nhất vẫn chặn lặp. Trước đó chưa có test nào kiểm cắt buffer.
- Chưa commit.

## 3. Smoke Chrome (script: `C:/Users/Admin/AppData/Local/Temp/claude/s/144305350309/scratchpad/smoke-p3-extra.mjs`, log trong cùng thư mục)
Mỗi ca dùng browser context riêng. Trên `localhost:3117` (build có sẵn, không build lại).

| Ca | Kết quả | Chi tiết |
|---|---|---|
| (a) pool học | PASS 10/10 | Chữ 0 học, 2 học, 6 học; số 0 học, 2 học. Đề và 3 thẻ đều ⊂ pool theo luật (học trước, bù theo `order`). |
| (b) idle | PASS 2/2 | Không chạm 42s: đúng 3 lời nhắc (cap), cách 8.0s. Mỗi lời nhắc = sfx `hint` + voice. |
| (c) loa dồn dập | PASS 2/3, 1 lỗi không ổn định | Xem F2. Bấm loa sau đáp án đúng (trong celebration): không phát lại câu hỏi. |
| (d) thoát | PASS 7/7 | Nút Quay lại và browser back giữa game đều về hub, không cộng sao, sai đã ghi đúng 1 lần. Rời ngay sau đáp án cuối: sao cộng đúng 1 lần (3), không mở 09. Browser forward vào game mới 1/5. |
| (e) reload | PASS 6/7, 1 FINDING | Xem F1. Reload giữa game: sao không đổi, sai không ghi lại. Reload màn 09 (x2): không cộng sao, `appliedSessions` không tăng. |
| (f) offline | PASS 4/4 | SW kiểm soát trang sau khi cài. Offline: chơi được round 1 (→2/5), reload hub được, không có request lỗi. |
| (g) regression bài tô | PASS 5/5 | `/lesson-complete?id=letter-a` hiện đúng; Tiếp tục → `/letters/letter-aw`; reload không đổi sao; thiếu `stars` → về home; 09 game đếm và chọn đúng. |

Không có `pageerror` nào trong toàn bộ run.

### F1. Reload giữa game reset số lần sai (FINDING, logic/spec)
- Bước tái hiện: vào Nghe và chọn chữ → round 1 chọn sai 1 lần → reload (giữ `debug=1`) → chơi 5 round đúng hết.
- Thực tế: game mới, `mistakes` = 0, nhận **3 sao**. Kỳ vọng theo `rewards.stars.rule` (1 sai → 2 sao) là **2 sao**.
- Nguyên nhân: `mistakes` chỉ nằm trong state React, không lưu. `confusions` không bị ghi lặp (đúng).
- Tác động: bé có thể reload để xóa lỗi và luôn được 3 sao. Không ảnh hưởng dữ liệu hay cộng sao trùng.
- Bằng chứng: `run-bce.log` (`gained: 3`).

### F2. Loa chồng nhau khi bấm dồn dập (không ổn định)
- Bước tái hiện: vào game, chờ 2.5s, bấm "Nghe lại" 10 lần, mỗi lần cách 40ms, rồi đo số nguồn âm còn sống.
- Kết quả: 2 trong 7 run (cold cache) có `alive` tăng dần 1→7 qua 10 lần bấm, và cả 7 clip `which-letter` phát trọn (không bị stop). 5 run còn lại: `max 1` (đúng).
- Log tham khảo: lần lỗi `run-c-rep1.log` (`"max":7`). Lần đúng `run-c2.log`, `run-warm1..3.log`, `run-cold-b1..2.log`.
- Phân tích code (`web-audio-backend.ts`, `playExclusive`/`stopExclusive`): cơ chế token có vẻ đúng, lẽ ra chỉ 1 nguồn được start. Chưa tìm ra đường chạy gây lỗi. Cần instrument thêm (log start/stop theo token) để xác định.
- Mức: trung bình. Trên iPad, bấm dồn có thể nghe clip chồng.

### Lỗi của chính script (đã sửa, không phải lỗi app)
- Đếm nhắc: mỗi lời nhắc có 2 clip cách ~260ms → đếm nhóm.
- Reload mất `debug=1` → standalone guard (`isDebugEnabled` đọc `?debug=1` từ URL) chặn màn. Đã reload bằng URL có `debug=1`.
- Đo "sau đúng" quá muộn (1.5s) khi round đã sang câu mới → đo trong celebration (150ms).

## 4. Không kiểm được / chưa phủ
- Thay đổi `SAME_SOUND` (s/x, d/r) lúc 11:41: có unit test, nhưng smoke không kiểm cặp này. Không xác định được `dist/` có chứa thay đổi này không (không thấy chuỗi trong bundle đã phục vụ, và tôi không được build lại). Cần build và chạy lại (a) với learned có s/x.
- Nhắc idle khi voice đang phát: không ép được trường hợp trùng thời điểm trong browser, chỉ có unit `idle-prompter`.
- Luồng bài tô đầy đủ (vẽ nét → 09 qua `?id=`): chỉ kiểm trang 09 trực tiếp, không vẽ nét.
- Offline khi chưa warm cache: chỉ warm ở đường chơi Nghe và chọn số. Không đo request audio chi tiết.
- Hook `use-game-session.ts` không có unit test (0%). Logic khóa/lưu sao/điều hướng chỉ có smoke.
- Sfx `screenBound` (lệnh playSfx bị hủy khi `stopAll`): chưa có ca riêng trong smoke. Có 1 unit test trong `audio-player-service.test.ts`.
- iPad/Safari thật: chưa test (chỉ Chrome headless, profile mobile).
- Không kiểm tra cặp tự mở: đã đóng mọi browser do script mở (`browser.close()` trong `finally`).

## 5. Khuyến nghị (ưu tiên)
1. Quyết định F1: lưu `mistakes` theo session (sessionStorage) hay chấp nhận reset. Nếu lưu, thêm unit test + smoke.
2. Điều tra F2: thêm log start/stop theo token trong `web-audio-backend.ts` (tạm, không commit), chạy lại burst 10 lần, rồi thêm test cho `playExclusive` khi stop đến trước decode.
3. Build lại (cần user duyệt, vì tôi không được build) và chạy lại smoke (a) với cặp s/x, d/r; cả hai cũng cần chạy lại ca (b)-(c) sau build.
4. Dọn `games.json`: `starsPerRound: 1` và `distractors: "confusableWith"` không còn được code dùng (đã ghi chú trong code). Nên xóa hoặc ghi rõ để tránh hiểu nhầm.
5. Thêm ca smoke trace → 09 (vẽ nét thật) để phủ đường bài tô đầy đủ.

## Câu hỏi chưa giải quyết
- F1: bé reload giữa game thì có nên giữ số lần sai không? Đây là quyết định sản phẩm.
- Ai sửa `src/features/games/*` lúc 11:41 (question-generator, use-game-session, test)? Cần biết để đối chiếu với build đang chạy.
- `dist/` có phải build sau 11:41 không? Hiện không xác định được qua HTTP.
- Lần chạy đầu của smoke (a)-(g) dùng cùng build; ca (d), (f), (g) chỉ chạy một lần (run đầu, không chạy lại sau khi sửa script, vì code của các ca đó không đổi).

## Cập nhật sau khi kiểm lại (bản build mới, có M1/M2)
- **F1: không phải lỗi.** Reload mở ván mới (session mới, đề mới, từ round 1), nên số lần sai bắt đầu lại từ 0, giống thoát rồi chơi lại.
- **F2: báo động giả.** Script cũ đếm nguồn sống theo sự kiện `ended` (đến muộn khi luồng audio headless nghẽn). Đo trực tiếp `start()`/`stop()`, 8 lần cold cache × 10 lần bấm loa: không clip giọng nào bắt đầu khi clip trước chưa `stop()`.
- **App xuống nền/quay lại (M2), giả lập `visibilitychange`:** 4/4 pass (im lặng khi ẩn 9,5 s; quay lại đọc lại câu hỏi 1 lần; ẩn giữa lời khen không phát câu kế; quay lại đọc câu 2 đúng 1 lần). Chưa kiểm trên iPad.
- Chạy lại smoke 3 game: 0 fail. jest 460 pass.

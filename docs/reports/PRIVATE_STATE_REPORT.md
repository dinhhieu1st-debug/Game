# V2.2 — Báo Cáo Bảo Mật Thông Tin Riêng Tư (Private State Report)

## Các Lỗ Hổng Rò Rỉ Thông Tin Đã Phát Hiện & Vá Triệt Để Trong V2.2
1. **Scoundrel (`scoundrel-rules.js`)**: Trước V2.2, `view(g, p)` gửi nguyên `run.deck` (lộ toàn bộ thứ tự 44 lá hầm ngục). **Đã vá**: xóa `deck`, chỉ trả `deckCount`.
2. **Elementia (`elementia-rules.js`)**: Trước V2.2, `view(g, p)` gửi `pendingWild4.hadMatch` xuống client bị +4 trước khi quyết định thử thách. **Đã vá**: lọc bỏ `hadMatch` khỏi snapshot.
3. **Ma Sói (`masoi-rules.js`)**: Trước V2.2, `dayVotes` lộ phiếu từng người trước khi kết thúc bỏ phiếu ban ngày. **Đã vá**: ẩn phiếu người khác trong pha `day`, chỉ gửi `votedCount`, `votedIds` và phiếu của chính người xem.
4. **Gián Điệp (`giandiep-rules.js`)**: Trước V2.2, `votes` lộ trước khi mọi người bỏ phiếu xong. **Đã vá**: ẩn phiếu người khác trong pha `vote`.
5. **Poker (`poker-rules.js`)**: Trước V2.2, Showdown trả nguyên mảng `hands` kể cả bài người đã Fold. **Đã vá**: chỉ tiết lộ bài của người chưa Fold (`g.folded[i] ? null : h`).
6. **Hồ Sơ Mật (`hosomat-rules.js`)**: Trước V2.2, chế độ 3 người để ghế 1 vừa là Đội trưởng (thấy toàn bộ bản đồ màu) vừa tự đoán. **Đã vá**: tách riêng chế độ 3 người Hợp tác (1 Đội trưởng không được đoán + 2 Điệp viên không thấy bản đồ màu).
7. **Tài Xỉu (`src/server/taixiu.js`)**: Trước V2.2, `GET /api/tai-xiu/rooms/:id/history` truy vấn không lọc `status = 'FINISHED'`, lộ xúc xắc ngay từ pha `ROLLING`. **Đã vá**: lọc chặt `status = 'FINISHED' AND server_seed_hash NOT LIKE 'DEMO:%'`.
8. **Bắn Tàu (`public/js/duel-rules.js`)**: Bổ sung bảo vệ `getSpectatorView` (`p = -1`) không crash và không lộ `fleets`.

## Kiểm Chứng Tự Động
- `tests/v2.2/visibility/privacy.test.js`: **PASS** (kiểm tra toàn bộ 16 trò có thông tin ẩn + xác minh `view(g, -1)` an toàn cho cả 24/24 trò `DuelRoom`).

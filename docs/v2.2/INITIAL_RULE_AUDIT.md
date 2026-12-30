# V2.2 — Kiểm Toán Luật Chơi & Đồng Bộ Ban Đầu (31/31 Trò Chơi)

Ngày kiểm toán: 2026-12-30  
Branch: `feature/full-product-completion`  
Commit nền: `ad236ef` (bảo toàn thay đổi chưa commit của người dùng)

---

## 1. Tổng Quan Kiến Trúc Hiện Tại & Lỗi Đồng Bộ Hệ Thống

Hệ thống hiện có 5 Durable Objects (`GameRoom`, `RoomLobby`, `TaiXiuRoom`, `ChessRoom`, `DuelRoom`) + D1 (`game-db`).

### Các lỗi kiến trúc đồng bộ phát hiện trực tiếp từ mã nguồn:
1. **`DuelRoom` (`src/server/duels.js`) — Xung đột phiên bản cho game hành động đồng thời (`anyTurn: true`)**:
   - Mọi hành động đều kiểm tra `a.rev >= s.actionRev && a.rev <= s.rev`. Khi 2 người cùng gửi hành động hợp lệ trong cùng phase (Ma Sói, Gián Điệp, Đảo Chính, Bài Bịp, Họa Thánh, Bát Trận, Scoundrel), người thứ hai bị từ chối với lỗi `"Phòng vừa cập nhật, hãy thử lại"` dù hành động hoàn toàn hợp lệ trong cùng phase.
   - **Hướng xử lý**: Tách kiểm tra phiên bản tuần tự vs đồng thời, bổ sung `phaseId` / `roundId` cho từng game, chấp nhận hành động đồng thời hợp lệ trong cùng `phaseId`.
2. **`DuelRoom` — Thiếu chống thực hiện hành động hai lần (`actionId` idempotency)**:
   - Không có `actionId` + hash payload lưu bền trên DO storage. Bấm đúp hoặc gửi lại khi rớt mạng có thể thực thi 2 lần.
   - **Hướng xử lý**: Lưu `actionReceipts` (gắn `matchId`, `playerId`, `actionId`, SHA-256 payload hash) bền trên DO storage; trả kết quả cũ nếu trùng `actionId` + payload, từ chối `409` nếu trùng `actionId` nhưng khác payload.
3. **`DuelRoom` — Thiếu hợp đồng trạng thái V2.2 thống nhất & theo dõi kết nối**:
   - Chưa xuất đồng bộ `stateVersion`, `matchId`, `rulesetId`, `rulesetVersion`, `phase`, `phaseId`, `serverTime`, `connected` (mảng ghế đang mở WebSocket), `getPublicState()` / `getPlayerView()` / `getSpectatorView()`.
   - **Hướng xử lý**: Bổ sung đầy đủ các trường chuẩn (giữ nguyên trường cũ `rev`, `match`, `now` để tương thích ngược 100%).
4. **`GameRoom` (`src/worker.js` + `src/game/turns.ts`) — Lỗi vòng bỏ lượt Sâm Bắc & Tiến Lên**:
   - `advancePass` chỉ đếm `next.pass++` và reset `s.pass = 0` mỗi khi có người đánh tiếp. Trong ván 3–5 người, người đã bỏ lượt có thể tự quay lại vòng hiện tại trái luật.
   - **Hướng xử lý**: Lưu danh sách `passedIds` trong vòng hiện tại, bỏ qua người đã bỏ lượt khi chuyển lượt, chỉ reset `passedIds = []` khi bắt đầu vòng mới.
5. **`GameRoom` (`src/worker.js`) — Lỗi treo ván Sâm Bắc khi chỉ còn lá 2**:
   - Kiểm tra `chosen.some(card => card.value === '2')` cấm cả sảnh A-2-3 / 2-3-4 ở nước cuối và làm treo ván (auto-timeout nhận 409) nếu người chơi chỉ còn đúng lá 2 đơn cuối tay.
   - **Hướng xử lý**: Tách rõ quy tắc cấm về bằng bộ thuần 2 (2 đơn, đôi 2, sám 2, tứ quý 2), cho phép sảnh A-2-3 / 2-3-4, và xử lý sạch trường hợp người chơi bị kẹt chỉ còn lá 2 trên tay (xử thua thối 2 / không treo ván).
6. **`TaiXiu` (`src/server/taixiu.js` & `src/server/TaiXiuRoom.js`) — Lộ xúc xắc trước khi mở bát qua `/history` & treo pha `RESULT`**:
   - Endpoint `GET /api/tai-xiu/rooms/:id/history` truy vấn `tai_xiu_rounds` không lọc `status = 'FINISHED'` nên lộ `dice_1..3`, `total`, `outcome` ngay từ pha `ROLLING` trước khi mở bát.
   - Trong `TaiXiuRoom.transition`, pha `RESULT` gọi `deleteAlarm()` khi không phải demo -> nếu không ai mở bát, bàn chung dừng vĩnh viễn.
   - **Hướng xử lý**: Che/lọc `status='FINISHED'` và loại `DEMO:%` trong `/history`; tự động mở bát khi hết `resultDuration` trong pha `RESULT`.
7. **Lộ thông tin bí mật trong `view(g, p)` của một số game `DuelRoom`**:
   - **Scoundrel**: `view` trả nguyên `g.runs[p]` chứa toàn bộ `deck` chưa rút (lộ thứ tự 44 lá!).
   - **Elementia**: `view` trả nguyên `pendingWild4` chứa `hadMatch` (lộ thông tin người đánh +4 có lá cùng màu hay không trước khi đối thủ quyết định thử thách!).
   - **Ma Sói**: `view` trả nguyên `dayVotes` trước khi kết thúc bỏ phiếu ban ngày!
   - **Gián Điệp**: `view` trả nguyên `votes` trước khi tất cả bỏ phiếu xong!
   - **Poker**: `view` trả nguyên `hands` kể cả bài của người đã `fold` khi showdown!
   - **Hồ Sơ Mật**: Chế độ 3 người để ghế 1 vừa là Đội trưởng (thấy toàn bộ bản đồ màu) vừa tự đoán!

---

## 2. Kiểm Kê Chi Tiết 31 Trò Chơi

| # | Game ID | Tên hiển thị | Người chơi | Chế độ | Engine | Luật hiện tại | Luật mục tiêu & Nguồn | Thiếu / Sai / Lỗi đồng bộ | Hướng xử lý |
|---|---|---|---|---|---|---|---|---|---|
| 01 | `chess` | Cờ Vua 3D | 2 | Online, Bot, Local, Watch | `src/chess/rules.js` + `ChessRoom` | FIDE (`chess.js` 1.4.0), Perft 1–4, 3/5-fold, 50/75, timeout `canMate` | FIDE Laws of Chess 2023 | Thiếu `rulesetId`/`rulesetVersion`/`stateVersion` đồng nhất trong snapshot | Bổ sung metadata ruleset & `stateVersion`, tăng cường unit + E2E full match |
| 02 | `xiangqi` | Cờ Tướng | 2 | Online | `public/js/xiangqi-rules.js` + `DuelRoom` | WXF cơ bản: 9×10, cản mã/tượng, pháo 1 ngòi, lộ mặt tướng, khốn bí thua, chiếu dai 3 lần thua, 60 nước hòa | WXF 2018 (Hội Quán PARTIAL cho đuổi dai phức tạp) | Chưa có phân xử đuổi dai cơ bản; thiếu `DuelRoom` idempotency | Bổ sung kiểm tra đuổi dai cơ bản hoặc ghi rõ biến thể Hội Quán (PARTIAL), chuẩn hóa ruleset |
| 03 | `caro` | Cờ Ca Rô | 2 | Online, Local | `public/js/duel-rules.js` + `DuelRoom` | Freestyle 5+ liên tiếp, bàn 10/12/15, hòa khi kín bàn | Hội Quán Freestyle | Thiếu kiểm tra rõ `index >= 0 && index < n*n` và `y >= 0 && y < n` | Chặt biên `index`/`y`, khóa ruleset, test 2 client bấm trùng ô |
| 04 | `quan` | Ô Ăn Quan | 2 | Online, Local | `public/js/duel-rules.js` + `DuelRoom` | 10 ô dân × 5, 2 quan × 5, ăn cách ô, vay 5 điểm | Hội Quán Ô Ăn Quan v2 | Không tách bạch quân quan vs dân trong ô quan; `b[0]=b[6]=0` cuối ván bỏ qua dân trong ô quan | Tách rõ `quans` (trạng thái còn quan) và `board` (số dân), bảo toàn tổng điểm & quân rõ ràng |
| 05 | `domino` | Domino | 2 | Online | `public/js/duel-rules.js` + `DuelRoom` | Block Domino Double-Six 28 quân, 7 quân/người, bắt buộc đánh | Pagat Block Domino | Thiếu `rulesetId`, kiểm thử bảo mật spectator/reconnect | Bổ sung ruleset metadata, kiểm thử đầy đủ 20+ case & full match |
| 06 | `sam` | Sâm Bắc | 2–5 | Online, Bot | `src/game/SamLocEngine.ts` + `GameRoom` | `sam-bac-v2`, 10 lá, A-2-3 thấp nhất, tứ quý chặt 1 heo, Báo Sâm, Báo Một | Hội Quán `sam-bac-v2` | **Lỗi**: Người bỏ lượt quay lại vòng hiện tại; cấm về lá 2 cả khi trong sảnh A-2-3 hoặc gây treo ván khi chỉ còn 2 đơn | Sửa `turns.ts` (`passedIds`), tách rõ luật cấm về bằng bộ thuần 2 + xử lý không treo ván |
| 07 | `tienlen` | Tiến Lên Miền Nam | 2–4 | Online, Bot | `src/game/TienLenEngine.ts` + `GameRoom` | `tienlen-mien-nam-v2`, 13 lá, chặt hàng 3/4 đôi thông & tứ quý, tới trắng | Pagat Thirteen / Hội Quán `tienlen-mien-nam-v2` | **Lỗi**: Người bỏ lượt quay lại vòng hiện tại (`turns.ts`) | Sửa `turns.ts` (`passedIds`), giữ nguyên cho phép về 2, mở rộng unit test chặt chồng |
| 08 | `poker` | Poker | 2–6 | Online | `public/js/games/poker-rules.js` + `DuelRoom` | Texas Hold'em No-Limit 1000 chip ảo, Side Pot, Showdown 7 lá | Poker TDA / Texas Hold'em | **Lỗi**: Short all-in mở lại vòng tố sai luật; odd chip không chia theo thứ tự từ dealer; `view` lộ bài người đã Fold khi showdown | Sửa short all-in reopen, odd-chip clockwise, chỉ lộ bài người chưa Fold, hỗ trợ `bet` |
| 09 | `elementia` | Elementia | 2–6 | Online | `public/js/games/elementia-rules.js` + `DuelRoom` | 7 lá, 4 nguyên tố, Skip/Reverse/Draw2/Wild/Wild4+Challenge | Hội Quán Elementia v2 | **Lộ thông tin**: `view` gửi `pendingWild4.hadMatch` xuống client! Kết thúc ngay trước khi áp hiệu ứng +2/+4 cuối ván | Ẩn `hadMatch` trong `view`, áp hiệu ứng rút bài cuối ván trước khi tính điểm thắng |
| 10 | `baibip` | Bài Bịp | 2–4 | Online | `public/js/games/baibip-rules.js` + `DuelRoom` | 52 lá chia đều, đánh úp A→K, Tố bịp, `anyTurn` | Pagat Cheat / Hội Quán v2 | Xung đột `rev` khi nhiều người cùng tố; thiếu thao tác `accept`/timeout khi người trước vừa hết bài | Tách `phaseId` đồng thời, thêm `accept` + `onTimeout` để không phải đánh tiếp mới chốt thắng |
| 11 | `meono` | Mèo Nổ | 2–5 | Online | `public/js/games/meono-rules.js` + `DuelRoom` | Gỡ bom, Skip, Attack (cộng dồn), Shuffle, SeeFuture, Favor, đôi Mèo | Hội Quán Mèo Nổ v2 | Dùng `Math.random()` thay `randInt()`; thiếu `onTimeout` khi đang `pendingDefuse` | Thay bằng `randInt()`, bổ sung `onTimeout` tự đặt lại bom khi quá giờ |
| 12 | `scoundrel` | Scoundrel | 1–4 | Online (Solo/Race) | `public/js/games/scoundrel-rules.js` + `DuelRoom` | 44 lá hầm ngục, HP 20, vũ khí, hồi máu 1/phòng, bỏ chạy không liên tiếp | Scoundrel (STFJ) + Hội Quán Race | **Lộ thông tin nghiêm trọng**: `view` gửi toàn bộ `run.deck` chưa mở! `flee` đẩy xuống cuối nhưng rút bằng `pop()` nên rút lại ngay lá vừa chạy! | Xóa `deck` khỏi `view` (chỉ gửi `deckCount`), rút bài thống nhất từ đầu mảng (`shift`/`splice(0,1)`) |
| 13 | `typhu` | Cờ Tỷ Phú | 2–6 | Online | `public/js/games/typhu-rules.js` + `DuelRoom` | 24 ô địa danh VN, $1500, mua đất, xây nhà 4 cấp, nhà tù, phá sản | Hội Quán Cờ Tỷ Phú v2 | Thiếu thêm lượt khi tung đôi (3 đôi liên tiếp vào tù), thiếu trả $50 ra tù chủ động, thiếu bán nhà trước phá sản | Bổ sung luật tung đôi + 3 đôi vào tù, `payBail`, `sellHouse`, chuyển tài sản khi phá sản |
| 14 | `cangua` | Cờ Cá Ngựa | 2–4 | Online | `public/js/games/cangua-rules.js` + `DuelRoom` | 4 ngựa, đường 56 ô, chuồng 6 bậc, ra 1/6 xuất chuồng & thêm lượt, đá ngựa | Luật Cá Ngựa Việt Nam (Hội Quán 6 bậc) | Mô tả catalog ghi "4 bậc" mâu thuẫn engine "6 bậc" | Thống nhất 6 bậc trên catalog, luật và UI; kiểm thử đầy đủ leo chuồng & đá quân |
| 15 | `khaihoang` | Khai Hoang | 2–4 | Online | `public/js/games/khaihoang-rules.js` + `DuelRoom` | 19 ô lục giác, 5 tài nguyên, Cướp khi ra 7, Đường dài nhất, 10 VP | Hội Quán Khai Hoang v2 | Thiếu bảng chi phí chung `BUILD_COSTS`, thiếu kiểm tra cướp & giao dịch số âm | Chuẩn hóa bảng chi phí chung, chặt validate đầu vào & mở rộng test |
| 16 | `lanhdia` | Lãnh Địa | 2–5 | Online | `public/js/games/lanhdia-rules.js` + `DuelRoom` | Lưới 9×9, 36 mảnh, khớp cạnh, đặt meeple | Hội Quán Lãnh Địa v2 (Carcassonne-ref) | **Thiếu luật cốt lõi**: Tính điểm tức thời đơn giản, chưa kiểm tra kết nối vùng (BFS), chưa cấm đặt quân vào vùng đã chiếm, chưa thu hồi quân & chia điểm đồng sở hữu | Nâng cấp thuật toán kết nối vùng BFS/DFS cho đường/thành/tu viện, cấm chiếm trùng vùng, thu hồi meeple khi hoàn thành, đồng sở hữu & tính điểm cuối ván |
| 17 | `battran` | Bát Trận | 1–4 | Online | `public/js/games/battran-rules.js` + `DuelRoom` | Lưới 8×8, chung chuỗi khối, xóa hàng/cột đồng thời, combo | Hội Quán Bát Trận v2 | Cần tách `phaseId` đồng thời cho `DuelRoom` và test bảo toàn điểm/giao điểm | Bổ sung `phaseId`, unit test kiểm tra không báo thua sớm & giao điểm xóa 1 lần |
| 18 | `masoi` | Ma Sói | 5–14 | Online | `public/js/games/masoi-rules.js` + `DuelRoom` | 4 vai (Sói, Tiên tri, Bảo vệ, Dân), Đêm/Ngày, chat Sói riêng | Hội Quán Ma Sói v2 | **Lộ thông tin**: `dayVotes` lộ trước khi kết thúc bỏ phiếu! Thiếu `onTimeout` (1 người rớt mạng làm treo đêm/ngày) | Ẩn `dayVotes` đến khi chốt phase, thêm `onTimeout` cho đêm & ngày, thêm `phaseId` đồng thời |
| 19 | `loantrieu` | Loạn Triều | 4–7 | Online | `public/js/games/loantrieu-rules.js` + `DuelRoom` | 4 phe (Cảnh Trưởng, Phó Tướng, Thảo Khấu, Kẻ Phản Bội), khoảng cách vòng, Bang/Missed/Beer/Scope/Gatling | Hội Quán Loạn Triều v2 | Chưa giới hạn bài cuối lượt theo HP (`hand.length <= hp`) | Thêm quy tắc bỏ bài vượt giới hạn HP khi kết thúc lượt (hỗ trợ `discard` hoặc tự bỏ khi `endTurn`) |
| 20 | `daochinh` | Đảo Chính | 2–6 | Online | `public/js/games/daochinh-rules.js` + `DuelRoom` | 5 nhân vật, 2 ảnh hưởng, Thu nhập/Viện trợ/Đảo chính/Thu thuế/Ám sát/Tống tiền/Đổi bài | Coup-ref / Hội Quán v2 | **Thiếu luật quan trọng**: Chưa cho phép thách thức người chặn (`block` kết thúc ngay); thiếu `onTimeout` cửa sổ phản ứng | Bổ sung pha phản ứng thách thức người chặn (`challengeBlock` / `pass`), thêm `onTimeout` & `phaseId` |
| 21 | `giandiep` | Gián Điệp | 3–12 | Online | `public/js/games/giandiep-rules.js` + `DuelRoom` | Cặp từ bí mật, mô tả, bỏ phiếu, gián điệp đoán từ | Undercover / Hội Quán v2 | **Lộ thông tin**: `votes` lộ trước khi tất cả bỏ phiếu! Cho phép đổi phiếu nhiều lần; mới có 15 cặp từ; thiếu `onTimeout` | Ẩn `votes` trong pha bỏ phiếu, cấm bỏ phiếu 2 lần, giới hạn vòng hòa phiếu, mở rộng 40+ cặp từ, thêm `onTimeout` |
| 22 | `hosomat` | Hồ Sơ Mật | 3–6 | Online | `public/js/games/hosomat-rules.js` + `DuelRoom` | Lưới 5×5, 2 đội Đỏ/Xanh, Đội trưởng gợi ý, Sát thủ thua ngay | Codenames-ref / Hội Quán v2 | **Lỗi luật 3 người**: Ghế 1 vừa thấy bản đồ màu vừa tự đoán! Chưa cấm gợi ý trùng từ chưa mở trên bàn! | Tách riêng biến thể 3 người hợp tác (1 Đội trưởng + 2 Điệp viên, tối đa 9 lượt) vs 4–6 người 2 đội; cấm gợi ý chứa từ chưa mở |
| 23 | `bia` | Bi-a lỗ | 2 | Online | `public/js/games/bia-rules.js` + `DuelRoom` | 8-Ball vật lý 2D trên server, trơn/sọc, bi 8, ball-in-hand | WPA 8-Ball (Hội Quán PARTIAL) | Chưa tách luật cú phá (`isBreak`), chưa kiểm tra chạm băng sau khi chạm bi mục tiêu (`railHitAfterContact`), chưa hỗ trợ gọi lỗ cho bi 8 | Bổ sung `isBreak` (bàn mở sau phá, re-spot bi 8 nếu vào khi phá), kiểm tra chạm băng/lỗ, hỗ trợ gọi lỗ bi 8 |
| 24 | `bowling` | Bowling | 1–4 | Online | `public/js/games/bowling-rules.js` + `DuelRoom` | Ten-Pin 10 frame, Strike/Spare, frame 10 thưởng, vật lý server | USBC Ten-Pin Bowling | Đã chuẩn khung tính điểm 300; cần kiểm thử đủ 4 bộ điểm chuẩn (300, 90, 150, 0) & các biên frame 10 | Bổ sung đủ bộ unit test chuẩn USBC + full match 10 frame |
| 25 | `fleet` | Bắn Tàu | 2 | Online | `public/js/duel-rules.js` + `DuelRoom` | Vịnh Bốn Mùa 8×8, 4 tàu (4-3-3-2 = 12 ô), bắn 1 phát đổi lượt | Hội Quán Vịnh Bốn Mùa v2 | Đã ẩn hạm đội tốt; cần bổ sung `rulesetId` & test bắn lặp/xếp sai/full match | Chuẩn hóa ruleset, kiểm thử đầy đủ & full match 12 hit |
| 26 | `noitu` | Nối Từ | 2–12 | Online | `public/js/games/noitu-rules.js` + `DuelRoom` | Từ ghép 2 tiếng tiếng Việt NFC, 3 mạng, ngõ cụt thắng ngay | Hội Quán Nối Từ v2 | Thiếu `onTimeout` (hết giờ bị xử thua cả ván thay vì mất 1 mạng); cần công bố phiên bản & độ phủ từ điển | Bổ sung `onTimeout` trừ 1 mạng, mở rộng từ điển & xuất `NOITU_DICT_VERSION`, `NOITU_DICT_SIZE` |
| 27 | `hoathanh` | Họa Thánh | 2–12 | Online | `public/js/games/hoathanh-rules.js` + `DuelRoom` | Vẽ canvas + đoán từ bí mật, ẩn đáp án đúng | Hội Quán Họa Thánh v2 | Thiếu `undo` nét vẽ & stroke ID; thiếu `onTimeout` chuyển lượt vẽ khi hết giờ | Thêm `undo`, stroke `id`, `onTimeout` tự chuyển vòng, đảm bảo số vòng công bằng theo số người |
| 28 | `oantuti` | Oẳn Tù Tì | 1–2 | Bot, Local | `public/js/yard.js` | Búa/Kéo/Bao, chạm 3 điểm thắng, không xu | Hội Quán Sân Trường | Logic nằm inline trong `yard.js`, chưa có module ruleset tách biệt để unit test đủ 9 tổ hợp | Tách `public/js/yard-rules.js` dùng chung cho `yard.js` & unit test đủ 9 tổ hợp |
| 29 | `nhayday` | Nhảy Dây | 1 | Local | `public/js/yard.js` | Vật lý theo `performance.now()` (độc lập FPS), 10 nhịp / 3 trượt | Hội Quán Sân Trường | Chưa hỗ trợ phím Space & chống double touch/click | Tách logic vào `yard-rules.js`, thêm phím Space + chống double trigger, test 30/60/120 FPS |
| 30 | `lathinh` | Lật Hình | 1 | Local | `public/js/yard.js` | 6 cặp (12 thẻ), 12 lượt, khóa thẻ thứ 3 khi đang úp lại | Hội Quán Sân Trường | Logic inline trong `yard.js`, dùng `Math.random` | Tách logic vào `yard-rules.js`, đảm bảo không rò callback khi chơi lại nhanh, unit test đầy đủ |
| 31 | `taixiu` | Tài Xỉu | 1–99 | Online (Bàn chung 18+) | `src/server/TaiXiuRoom.js` + `src/server/taixiu.js` | 3 xúc xắc, Tài 11–17 / Xỉu 4–10 / Bão thua 2 cửa, 1:1, HMAC provably fair | Hội Quán Tài Xỉu 18+ | **Lộ thông tin**: `/history` lộ xúc xắc trước khi `FINISHED`! Pha `RESULT` xóa alarm khiến bàn chung treo nếu không ai mở bát | Khóa `/history` chỉ trả phiên `FINISHED` (không `DEMO:%`), auto mở bát sau hết thời gian pha `RESULT`, kiểm thử đủ 216 tổ hợp |

---

## 3. Kế Hoạch Triển Khai Tiếp Theo

1. **Giai đoạn B**: Nâng cấp `src/server/duels.js`, `src/server/chess.js`, `src/worker.js`, `src/game/turns.ts`, `src/server/TaiXiuRoom.js`, `src/server/taixiu.js` và tạo `public/js/rulesets.js` (single source of truth cho 31 ruleset).
2. **Giai đoạn C–I**: Sửa trực tiếp toàn bộ lỗi luật & bảo mật đã phát hiện cho cả 31 trò chơi.
3. **Giai đoạn J**: Đồng bộ UI Luật chơi 2 mức (Hướng dẫn nhanh / Luật đầy đủ) lấy từ `rulesets.js`, phòng chờ và client `duels.js`.
4. **Giai đoạn K–L**: Xây dựng và chạy toàn bộ bộ kiểm thử `tests/v2.2/` (Unit, Multiplayer Sync, Full Match trên Wrangler local, Reconnect, Privacy, Economy, Responsive 217 tổ hợp), sinh bằng chứng `artifacts/v2.2/` và báo cáo nghiệm thu trung thực.

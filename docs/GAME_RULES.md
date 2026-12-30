# Tài liệu Luật chơi Chuẩn — Hội Quán Bốn Mùa

Cập nhật: 30/12/2026  
Tài liệu này ghi nhận phiên bản luật chính thức đang được áp dụng trong Game Engine (cả Frontend lẫn Backend Durable Objects) và nguồn đối chiếu cho toàn bộ **31 trò chơi** của Hội Quán Bốn Mùa.

---

## 1. Cờ Vua 3D (`src/chess/rules.js`, `chess.js` v1.4.0)
- **Nguồn đối chiếu**: FIDE Laws of Chess (`handbook.fide.com/chapter/E012023`).
- **Quy định đã kiểm chứng (12 unit tests + API + UI)**:
  - Vị trí ban đầu chuẩn (Perft 1–4 chính xác).
  - Nhập thành hai bên, cấm nhập thành qua chiếu/khi bị chiếu/khi vua hoặc xe đã đi, kiểm tra quyền nhập thành khớp quân thực tế khi import FEN.
  - Bắt tốt qua đường (en passant) chỉ hợp lệ ở nước kế tiếp ngay sau đó.
  - Phong cấp tốt đủ 4 quân (Hậu, Xe, Tượng, Mã), cho phép nhiều Hậu.
  - Chiếu hết, Hòa hết nước đi (Stalemate), Hòa không đủ lực lượng chiếu hết (Dead position / Insufficient material).
  - Phân biệt hòa yêu cầu (lặp 3 lần kể cả trên nước dự định, luật 50 nước) và hòa tự động (lặp 5 lần, luật 75 nước); chiếu hết ưu tiên tại nửa nước 150.
  - Hết thời gian: xử hòa nếu đối phương không thể chiếu hết theo bất kỳ chuỗi nước đi hợp lệ nào (kể cả phân biệt 1 Mã vs 2 Mã).
  - Hỗ trợ chế độ 3D Three.js (xoay, zoom, hiển thị ô đi được, nước cuối, chiếu) + chế độ 2D dự phòng khi WebGL yếu + Bot Stockfish 17.1 WASM.

## 2. Sâm Bắc (`sam-bac-v2` — `src/game/SamLocEngine.ts`)
- **Nguồn đối chiếu**: Luật Sâm Lốc / Sâm Bắc phổ biến tại Việt Nam & `docs/games/SAM_BAC_RULES.md`.
- **Phiên bản áp dụng (`sam-bac-v2`)**:
  - **Số người**: 2–5 người, mỗi người 10 lá từ bộ bài 52 lá.
  - **Thứ tự quân**: `3 < 4 < 5 < 6 < 7 < 8 < 9 < 10 < J < Q < K < A < 2`. **Không phân biệt chất**.
  - **Tổ hợp hợp lệ**: Lẻ, Đôi, Sám, Tứ quý, Sảnh từ 3 lá trở lên.
    - Hỗ trợ sảnh thường (`3-4-5` .. `Q-K-A`), sảnh bắt đầu từ A (`A-2-3`, `A-2-3-4`...) và sảnh bắt đầu từ 2 (`2-3-4`, `2-3-4-5`...). **Cấm sảnh vòng `K-A-2`**.
    - Sảnh `A-2-3` là sảnh 3 lá thấp nhất (`A-2-3 < 2-3-4 < 3-4-5`).
  - **Quy tắc chặt**: Cùng loại, cùng độ dài, giá trị lớn hơn chặt được. **Một tứ quý chặt được một lá 2** (không chặt đôi 2). Tứ quý lớn chặt tứ quý nhỏ.
  - **Cấm kết thúc ván bằng lá 2** (thối 2).
  - **Báo Một**: Người ngồi ngay trước người chỉ còn 1 lá nếu đánh lẻ bắt buộc phải đánh lá lớn nhất trên tay (kiểm tra cả online `worker.js` và offline `offline.js` + `BotAI.ts`).
  - **Báo Sâm**: Cửa sổ 10 giây đầu ván (online); nếu bị chặn sẽ xử thua đền.
  - **Tới Trắng (10 lá)**: Sảnh rồng 10 lá > Tứ quý 2 > Đồng màu (10 lá đỏ hoặc 10 lá đen) > 3 sám > 5 đôi.
  - **Điểm luyện tập**: Về nhất ăn tổng lá còn lại của các người thua (+5 điểm/lá 2 thối, +10 điểm/tứ quý thối, 15 điểm nếu cóng 10 lá, 20 điểm/người nếu tới trắng). Không quy đổi tài chính.

## 3. Tiến Lên Miền Nam (`tienlen-mien-nam-v2` — `src/game/TienLenEngine.ts`)
- **Nguồn đối chiếu**: Pagat Thirteen (`pagat.com/climbing/thirteen.html`) & luật Tiến Lên Miền Nam chuẩn.
- **Phiên bản áp dụng (`tienlen-mien-nam-v2`)**:
  - **Số người**: 2–4 người, mỗi người 13 lá.
  - **Thứ tự quân**: `3 < 4 < 5 < 6 < 7 < 8 < 9 < 10 < J < Q < K < A < 2`.
  - **Thứ tự chất**: `♠ (Bích) < ♣ (Tép) < ♦ (Rô) < ♥ (Cơ)`.
  - **Tổ hợp hợp lệ**: Lẻ, Đôi, Sám, Tứ quý, Sảnh (>= 3 lá, **không chứa 2**), Đôi thông (>= 3 đôi liên tiếp, **không chứa 2**).
  - **Lượt mở đầu**: Người giữ lá nhỏ nhất trên bàn đánh trước và nước đầu bắt buộc chứa lá nhỏ nhất đó.
  - **Quy tắc chặt hàng**:
    - **3 đôi thông**: chặt 1 lá 2 hoặc 3 đôi thông nhỏ hơn.
    - **Tứ quý**: chặt 1 lá 2, đôi 2, **3 đôi thông**, hoặc tứ quý nhỏ hơn.
    - **4 đôi thông**: chặt **1 lá 2**, đôi 2, **3 đôi thông**, tứ quý, hoặc 4 đôi thông nhỏ hơn.
  - **Tới Trắng (13 lá)**: Sảnh rồng 12 lá (`3..A`) > Tứ quý 2 > 5 đôi thông > 6 đôi.
  - **Điểm luyện tập**: Tính lá còn lại, cóng (13 lá = 26 điểm), phạt thối heo đen (+3), heo đỏ (+6), tứ quý (+8).

## 4. Các Trò Chơi Khác (28 trò — Cờ Tướng, Hub Games, Tài Xỉu, Sân trường)

| Nhóm | Trò chơi | Phiên bản luật & Nguồn đối chiếu | Kiểm thử |
|---|---|---|---|
| **Cờ & Đối kháng** | Cờ Tướng | WXF 2018 (`wxf-xiangqi.org`): cản chân Mã, cản mắt Tượng, Pháo 1 ngòi, cấm lộ mặt tướng, khốn bí xử thua, hòa 60 nước không ăn quân, chiếu dai 3 lần xử thua. | 10 unit + API |
| | Cờ Ca Rô | Freestyle 5 quân (`jessie-games.com`), bàn 10/12/15, hòa khi kín bàn. | Unit + API + UI |
| | Bắn Tàu | Hasbro Battleship 8×8 v1 (4 tàu 4-3-3-2), giữ bí mật hạm đội phía server. | Unit + API + UI |
| | Domino | Pagat Block 2 người, 7 quân/người, bắt buộc đánh khi ghép được. | Unit + API + UI |
| | Ô Ăn Quan | Luật dân gian Việt Nam (2 quan × 5 điểm, 10 dân × 5), vay 5 khi hết dân. | Unit + API + UI |
| **Board Game** | Cờ Tỷ Phú, Cờ Cá Ngựa, Khai Hoang, Lãnh Địa, Loạn Triều, Bát Trận | Hasbro Monopoly, luật Cá Ngựa VN, Catan-ref, Carcassonne-ref, BANG!-ref, Block 8×8. | Unit + DO |
| **Game Bài & Ẩn Vai** | Poker (Texas Hold'em), Elementia (UNO-ref), Bài Bịp, Mèo Nổ, Đảo Chính (Coup-ref), Scoundrel, Ma Sói | PokerStars, Mattel, Pagat Cheat, Exploding Kittens, Indie Boards & Cards, STFJ, Asmodee. Mọi bài tẩy/vai trò bí mật đều ẩn phía server (`DuelRoom.view()`). | Unit + DO |
| **Tương tác & Vật lý** | Bi-a lỗ (8-Ball), Bowling, Nối Từ, Gián Điệp, Hồ Sơ Mật, Họa Thánh | WPA 8-Ball (vật lý server), USBC Ten-Pin (chuẩn 300 điểm), Nối Từ tiếng Việt, Undercover, Codenames-ref, Skribbl-ref. | Unit + DO |
| **Xu ảo 18+** | Tài Xỉu | Bàn chung toàn server (`TaiXiuRoom`), Tài 11–17 / Xỉu 4–10, trả 1:1, bão thua cả 2 cửa, hỗ trợ kiểm chứng hash seed (`provably-fair`), chỉ dùng xu ảo không quy đổi. | UI + DO |
| **Sân trường** | Oẳn tù tì, Nhảy dây, Lật hình | Mini-game cục bộ trên cùng thiết bị, không dùng xu. | UI (7 viewports) |

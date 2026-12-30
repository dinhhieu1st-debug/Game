# UNIFIED MULTIPLAYER ROOM MATRIX (V2.1.2)

## Kiến trúc đã triển khai (`UNIFIED FRONTEND + BACKEND ADAPTER + EXISTING SERVER LOGIC`)
- **Adapter layer**: `public/js/rooms/room-adapters.js`
- **Unified Room Directory + CreateRoomDialog + JoinRoomDialog**: `public/js/rooms/unified-rooms.js`
- **Unified Room & Mobile Landscape Stylesheet**: `public/css/rooms.css`

| Nhóm Game | Số game | Backend Durable Object / API | Danh sách phòng chung | Tạo phòng chung (`#unifiedCreateRoomDialog`) | Vào bằng mã chung (`#unifiedJoinRoomDialog`) | E2E Đa thiết bị Laptop + Mobile |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: |
| Sâm Bắc, Tiến Lên Miền Nam | 2 | `GameRoom` + `RoomLobby` (`/api/rooms`) | **PASS** | **PASS** (tự chọn đúng game, số ghế, mức xu ảo) | **PASS** (mã 6–12 ký tự) | **PASS** (`sam`: tạo → vào → sẵn sàng → bắt đầu) |
| 24 game Đối kháng & Hub | 24 | `DuelRoom` (`/api/duels/*`) | **PASS** (`/api/duels/open`) | **PASS** (tự tạo trực tiếp không hỏi chọn lại) | **PASS** (tự nhận diện mã 12-hex) | **PASS** (`xiangqi`, `bia`: tạo → vào → sẵn sàng → bắt đầu → xoay 844×390 `0px` overflow) |
| Cờ Vua 3D | 1 | `ChessRoom` (`/api/chess/*`) | Chuyển tiếp mượt sang sảnh Cờ Vua 3D | **PASS** (điều hướng thẳng tab Tạo phòng Cờ Vua) | Sử dụng mã mời Cờ Vua trong `#chessView` | Đã kiểm tra giao diện & vào bàn |
| Tài Xỉu (18+) | 1 | `TaiXiuRoom` (`/api/taixiu/*`) | `NOT_APPLICABLE` (bàn chung toàn server) | `NOT_APPLICABLE` | `NOT_APPLICABLE` | Giữ nguyên bàn chung & giới hạn 18+ |
| Oẳn tù tì, Nhảy dây, Lật hình | 3 | Local module (`yard.js`) | `NOT_APPLICABLE` (chơi cục bộ / đấu máy) | `NOT_APPLICABLE` | `NOT_APPLICABLE` | Mở trực tiếp từ GameCard → Game Detail |
| **Tổng cộng** | **31** | **5 Durable Objects giữ nguyên** | **26/26 game phòng** | **27/27 game online có phòng** | **26/26 game hỗ trợ mã** | **0 page errors** |

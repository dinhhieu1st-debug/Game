# V2.2 — Kiến Trúc Đồng Bộ Multiplayer (Server-Authoritative)

## 1. Nguồn Trạng Thái Chính (Single Source of Truth)
Toàn bộ 28 trò chơi online đều chạy trên 4 Durable Objects (`GameRoom`, `ChessRoom`, `DuelRoom`, `TaiXiuRoom`) kết hợp `RoomLobby` và Cloudflare D1:
- **Máy chủ quyết định 100%**: danh tính người chơi (từ session cookie HttpOnly đã xác thực), quyền hành động, tính hợp lệ của nước đi, chia bài/xúc xắc (bằng `crypto.getRandomValues` / `HMAC-SHA256`), đồng hồ `serverTime` & `deadline`, kết quả thắng/thua/hòa và thanh toán xu ảo.
- **Client chỉ gửi yêu cầu hành động** kèm `actionId`, `matchId`, `expectedVersion` (`rev`), `phaseId`.

## 2. Hợp Đồng Trạng Thái V2.2 (`State Contract`)
Mọi snapshot từ `DuelRoom`, `ChessRoom`, `GameRoom`, `TaiXiuRoom` đều xuất thống nhất:
- `roomId`, `matchId`, `gameId`, `rulesetId`, `rulesetVersion`
- `stateVersion` (tăng đơn điệu), `phase`, `phaseId`, `currentPlayer`
- `serverTime`, `deadline`, `connected`, `result`

## 3. Tách Kiểm Tra Phiên Bản Tuần Tự vs Đồng Thời
- **Game tuần tự** (`chess`, `xiangqi`, `caro`, `quan`, `domino`, `sam`, `tienlen`, `poker`, `elementia`, `meono`, `typhu`, `cangua`, `khaihoang`, `lanhdia`, `loantrieu`, `bia`, `bowling`, `noitu`): yêu cầu `expectedVersion` khớp `actionRev..rev` mới nhất.
- **Game đồng thời** (`masoi`, `giandiep`, `daochinh`, `baibip`, `hoathanh`, `battran`, `scoundrel`, `fleet` pha xếp tàu, `taixiu`): kiểm tra theo `phaseId` để nhiều người gửi hành động hợp lệ song song trong cùng pha không bị từ chối nhầm.

## 4. Chống Thực Hiện Hành Động Hai Lần (`actionId` Idempotency)
- `DuelRoom`, `GameRoom`, `ChessRoom`, `TaiXiuRoom` đều lưu bền biên lai hành động gắn `(matchId, userId, actionId, SHA-256 payload hash)` trong DO storage / D1.
- Gửi lại cùng `actionId` + cùng nội dung → trả snapshot cũ (200), không áp dụng lại.
- Gửi lại cùng `actionId` + khác nội dung hoặc khác `matchId` → từ chối `409 Conflict`.

# V2.2 — Báo Cáo Kết Nối Lại (Reconnect Report)

## Cơ Chế Khôi Phục Đã Triển Khai
1. **Không xử thua khi WebSocket vừa đóng**: `DuelRoom`, `GameRoom`, `ChessRoom`, `TaiXiuRoom` giữ ghế và giữ nguyên trạng thái bàn khi socket ngắt kết nối.
2. **Backoff phía Client (`public/js/duels.js`)**: Tự động kết nối lại theo cấp số nhân `1s → 2s → 4s → 8s` và tải lại snapshot mới nhất ngay khi `ws.onopen`, không ghi đè state mới bằng bản cũ (`s.rev <= room.rev`).
3. **Chống treo phòng nhóm khi 1 người mất kết nối**: Đã bổ sung `onTimeout` cho `masoi`, `giandiep`, `daochinh`, `baibip`, `meono`, `noitu`, `hoathanh`, và tự động mở bát trên alarm cho `TaiXiuRoom`.
4. **Kết quả kiểm thử thực tế trên Wrangler Local**:
   - Đóng và mở lại WebSocket giữa trận trên 28/28 trò chơi online: **28/28 khôi phục đúng ghế, đúng `matchId`, đúng `stateVersion` và đúng bài/điểm**.

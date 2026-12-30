# V2.2 — Báo Cáo Đồng Bộ Trạng Thái (State Sync Report)

## Kết Quả Kiểm Thử Đồng Bộ
- **Số lỗi đồng bộ phát hiện ở Giai đoạn A**: 4 nhóm lỗi chính:
  1. Xung đột `rev` cho các game hành động đồng thời (`anyTurn`) trong `DuelRoom`.
  2. Thiếu biên lai chống trùng `actionId` trong `DuelRoom` & idempotent replay trong `ChessRoom`.
  3. Lỗi quay lại vòng đã bỏ lượt trong `src/game/turns.ts` cho Sâm Bắc & Tiến Lên 3–5 người.
  4. Treo pha `RESULT` của `TaiXiuRoom` khi không có client bấm mở bát.
- **Số lỗi đồng bộ đã sửa**: 4/4.
- **Kiểm chứng trên Wrangler Local (28 trò online)**:
  - Sau mỗi hành động hợp lệ, so sánh `normalizePublic(snapshot)` giữa toàn bộ WebSocket client trong phòng.
  - **Kết quả**: **0 sai lệch đồng bộ (`syncMismatches = 0`)** trên toàn bộ 28/28 trò chơi online.
  - **Unit test đồng bộ**: `tests/v2.2/multiplayer/sync-idempotency.test.js` — **3/3 PASS**.

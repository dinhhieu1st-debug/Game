# V2.2 — Danh Sách Giới Hạn & Điểm Còn Tồn Tại (Known Issues)

Ghi nhận trung thực theo nguyên tắc chống báo cáo sai V2.2:

1. **Cờ Tướng (`xiangqi`) — Mức tuân thủ `PARTIAL` theo WXF**:
   - Đã triển khai đầy đủ bàn 9×10, luật đi 7 loại quân, cản chân Mã, cản mắt Tượng, Pháo 1 ngòi, cấm lộ mặt Tướng, khốn bí xử thua, hòa không đủ quân tấn công, hòa 60 nước không ăn quân và **chiếu dai 3 lần xử thua**.
   - Phân xử **đuổi dai phức tạp (WXF perpetual chase multi-piece adjudication)** chưa triển khai đầy đủ; đã ghi rõ là biến thể Hội Quán (`PARTIAL`).
2. **Bi-a lỗ (`bia`) — Mức tuân thủ `PARTIAL` theo WPA 8-Ball**:
   - Đã có vật lý va chạm 2D trên máy chủ, luật phá bi giữ bàn mở, re-spot bi 8 khi vào trong cú phá, kiểm tra chạm băng sau chạm bi mục tiêu (`railHitAfterContact`), gọi lỗ bi 8 và Ball-in-Hand.
   - Chưa mô phỏng hiệu ứng xoáy 3D (English/draw/follow) và nhảy bi (jump shot) nên đánh dấu `PARTIAL`.
3. **Full-Match Tự Nhiên trên 3 trò có độ dài lớn (`battran`, `khaihoang`, `typhu`)**:
   - Cả 3 trò đều có `0` lỗi đồng bộ (`syncMismatches = 0`), `reconnect = PASS`, `privacy = PASS` và vượt qua unit test luật.
   - Trong lần chạy full-match tự nhiên mới nhất, `battran` (tùy seed ngẫu nhiên), `khaihoang` (10 VP) và `typhu` (phá sản từ $1.500) chưa tự kết thúc trong giới hạn lượt kiểm thử nên được ghi trung thực là **`INCOMPLETE`** (tuyệt đối không dùng đầu hàng hay ép kết quả).
4. **Hồ Sơ Mật (`hosomat`) — Chế độ 3 người**:
   - Đã tách riêng biến thể 3 người Hợp tác (`coop3`: 1 Đội trưởng + 2 Điệp viên, 9 lượt) để tránh lỗi ghế 1 vừa thấy bản đồ vừa tự đoán; biến thể 2 đội áp dụng cho 4–6 người.

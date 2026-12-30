# Cờ Tướng (`xiangqi`)

- **Biến thể / Ruleset ID**: `xiangqi-hoiquan-wxf-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `PARTIAL`
- **Nguồn đối chiếu**: World Xiangqi Federation (WXF 2018) — Biến thể Hội Quán (PARTIAL cho đuổi dai phức tạp)
- **Số người chơi**: 2
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Bàn 9×10 giao điểm, Đỏ đi trước. Cản chân Mã, cản mắt Tượng, Pháo ăn cần đúng 1 ngòi, cấm lộ mặt Tướng và chiếu dai 3 lần bị xử thua.

## 2. Cách bắt đầu & Thiết lập
Bàn 9 cột × 10 hàng giao điểm, mỗi bên 16 quân: 1 Tướng, 2 Sĩ, 2 Tượng, 2 Xe, 2 Pháo, 2 Mã, 5 Tốt. Đỏ đi trước.

## 3. Thứ tự lượt & Quy tắc chi tiết
Đỏ và Đen luân phiên đi từng nước.

## 4. Hành động hợp lệ
Đi quân đúng quy tắc từng loại; Tốt qua sông được đi ngang; Pháo ăn qua đúng 1 ngòi.

## 5. Hành động bị cấm
Tự để Tướng bị chiếu, để hai Tướng đối mặt trực tiếp không quân chắn, Tượng qua sông, đi Mã bị cản chân, Tượng bị cản mắt, Pháo ăn 0 hoặc 2 ngòi, chiếu dai 3 lần.

## 6. Luật đặc biệt & Ngoại lệ
Khốn bí (hết nước đi hợp lệ dù không bị chiếu) bị xử thua theo luật WXF. Chiếu dai 3 lần liên tiếp bị xử thua. 60 nước (120 nửa nước) không ăn quân thì hòa.

## 7. Cách tính điểm
Thắng 1 điểm ván, Hòa 0 điểm.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Chiếu bí đối phương, làm đối phương hết nước đi hợp lệ (khốn bí), hoặc đối phương chiếu dai 3 lần.
- **Hòa**: Cả hai bên không còn quân tấn công (Xe, Mã, Pháo, Tốt), lặp thế 3 lần không do chiếu dai, 60 nước không ăn quân, hoặc thỏa thuận hòa.

## 9. Ví dụ minh họa
Hợp lệ: Pháo nhảy qua 1 quân Tốt để ăn Xe đối phương. Không hợp lệ: Di chuyển quân làm hai Tướng nhìn thẳng nhau trên cùng cột.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Bàn cờ hoàn toàn công khai. Lịch sử thế cờ nội bộ do máy chủ lưu để phân xử lặp thế.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=xiangqi`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=xiangqi`)
- Tình trạng xác minh: **PARTIAL_OFFICIAL_VARIANT**

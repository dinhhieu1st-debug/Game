# Domino (`domino`)

- **Biến thể / Ruleset ID**: `domino-block-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `FULL`
- **Nguồn đối chiếu**: Pagat Block Domino (Double-Six 28 tiles) — pagat.com/domino/line/block.html
- **Số người chơi**: 2
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Block Domino 2 người từ bộ 28 quân Double-Six. Mỗi người 7 quân, không rút thêm. Bắt buộc đánh nếu có quân ghép được; hết quân hoặc khóa bàn so tổng chấm.

## 2. Cách bắt đầu & Thiết lập
Bộ 28 quân Double-Six (0-0 đến 6-6) xáo ngẫu nhiên trên máy chủ. Mỗi người nhận 7 quân bí mật, 14 quân còn lại để riêng.

## 3. Thứ tự lượt & Quy tắc chi tiết
Hai bên luân phiên đánh 1 quân mỗi lượt. Người mở ván được đánh quân bất kỳ.

## 4. Hành động hợp lệ
Ghép 1 quân có đầu trùng số với đầu trái hoặc đầu phải chuỗi bàn (máy chủ tự xoay chiều); bỏ lượt CHỈ KHI không còn quân nào ghép được.

## 5. Hành động bị cấm
Bỏ lượt khi vẫn còn quân ghép được, ghép sai số, đánh quân không có trên tay.

## 6. Luật đặc biệt & Ngoại lệ
Khi cả hai bên liên tiếp không đánh được, ván bị khóa và so tổng số chấm còn lại trên tay.

## 7. Cách tính điểm
Bên thắng ghi điểm bằng hiệu tổng chấm trên tay hai bên.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Đánh hết quân trên tay trước, hoặc có tổng chấm còn lại ít hơn khi bàn bị khóa.
- **Hòa**: Khi bàn bị khóa và hai bên có tổng chấm còn lại bằng nhau.

## 9. Ví dụ minh họa
Hợp lệ: Đầu trái đang là 4, ghép quân [4|6] vào đầu trái (tự xoay thành [6|4]). Không hợp lệ: Bấm Bỏ lượt khi đang có quân [4|1].

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Quân trên tay mỗi người hoàn toàn bí mật, đối thủ chỉ thấy số lượng quân còn lại.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=domino`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=domino`)
- Tình trạng xác minh: **VERIFIED_OFFICIAL**

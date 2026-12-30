# Elementia (`elementia`)

- **Biến thể / Ruleset ID**: `elementia-hoiquan-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `ORIGINAL`
- **Nguồn đối chiếu**: Trò chơi nguyên bản Hội Quán Bốn Mùa (chủ đề Nguyên Tố)
- **Số người chơi**: 2–6
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Mỗi người 7 lá. Đánh lá cùng nguyên tố (màu) hoặc cùng ký hiệu. Có Bỏ lượt, Đảo chiều, Rút +2, Đổi màu và Đổi màu +4 (được thử thách). Hết bài trước là thắng.

## 2. Cách bắt đầu & Thiết lập
Bộ 108 lá nguyên tố (Đỏ, Xanh dương, Xanh lá, Vàng + lá Đổi màu). Chia 7 lá mỗi người, mở 1 lá số làm lá đầu bàn.

## 3. Thứ tự lượt & Quy tắc chi tiết
Theo chiều kim đồng hồ (đổi chiều khi có lá Đảo chiều; ván 2 người Đảo chiều có tác dụng như Mất lượt).

## 4. Hành động hợp lệ
Đánh 1 lá hợp lệ (cùng màu, cùng ký hiệu hoặc lá tự do kèm chọn màu mới), rút 1 lá nếu không đánh, hoặc Chấp nhận / Thử thách khi bị đánh Đổi màu +4.

## 5. Hành động bị cấm
Đánh lá khác màu và khác ký hiệu, không chọn màu hợp lệ cho lá tự do, chọn thay người khác.

## 6. Luật đặc biệt & Ngoại lệ
Thử thách +4: nếu người đánh +4 thực sự có lá cùng màu trước đó, họ phải rút 4 lá và mất lượt; nếu không, người thử thách rút 6 lá. Hết bộ rút tự động xáo lại chồng bài đã đánh (giữ lá trên cùng). Lá +2/+4 cuối ván vẫn được tính rút trước khi chốt điểm.

## 7. Cách tính điểm
Người hết bài ghi tổng điểm bài còn lại của đối thủ (Số = mặt số, Kỹ năng = 20, Tự do = 50).

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Đánh hết lá bài trên tay đầu tiên sau khi giải quyết hiệu ứng bắt buộc.
- **Hòa**: Không có hòa.

## 9. Ví dụ minh họa
Hợp lệ: Bàn đang là Đỏ 7, đánh Xanh 7 hoặc Đỏ +2 hoặc Đổi màu chọn Vàng. Không hợp lệ: Đánh Xanh 5 khi bàn là Đỏ 7.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Bài trên tay đối thủ, bộ bài chưa rút và cờ kiểm tra thử thách +4 đều ẩn hoàn toàn trên máy chủ.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=elementia`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=elementia`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

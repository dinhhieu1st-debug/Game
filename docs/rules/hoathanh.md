# Họa Thánh (`hoathanh`)

- **Biến thể / Ruleset ID**: `hoathanh-hoiquan-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Trò chơi Vẽ & Đoán Hội Quán (Skribbl-ref)
- **Số người chơi**: 2–12
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Mỗi vòng 1 người vẽ từ khóa bí mật, những người khác đoán nhanh ghi điểm. Đáp án đúng được che trong khung đoán. Hoàn thành đủ số vòng công bằng để so điểm.

## 2. Cách bắt đầu & Thiết lập
Máy chủ chọn người vẽ đầu tiên và từ khóa tiếng Việt ngẫu nhiên. Số vòng là bội số công bằng để mọi người đều có lượt vẽ.

## 3. Thứ tự lượt & Quy tắc chi tiết
Hành động đồng thời trong vòng: Người vẽ vẽ nét (hỗ trợ Xóa bảng / Hoàn tác), Người đoán nhập đáp án.

## 4. Hành động hợp lệ
Người vẽ: gửi nét vẽ, Hoàn tác nét cuối, Xóa bảng, Chuyển lượt. Người đoán: gửi đáp án (mỗi người ghi điểm tối đa 1 lần/vòng).

## 5. Hành động bị cấm
Người đoán gửi nét vẽ, người vẽ tự đoán để lấy điểm, đoán lại sau khi đã đoán đúng.

## 6. Luật đặc biệt & Ngoại lệ
Đoán đúng đầu tiên nhận 15đ, tiếp theo 12đ, 9đ, tối thiểu 5đ; người vẽ nhận +5đ mỗi người đoán đúng. Đáp án đúng được thay bằng "✓ Đã đoán đúng!" để không lộ cho người chưa đoán.

## 7. Cách tính điểm
Tổng điểm tích lũy qua các vòng.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Điểm cao nhất sau khi hoàn thành đủ số vòng.
- **Hòa**: Nhiều người bằng điểm cao nhất.

## 9. Ví dụ minh họa
Hợp lệ: Người vẽ gửi nét vẽ "con mèo" → Người đoán nhập "con mèo" → +15 điểm và tự che đáp án.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Hết giờ vòng tự động công bố và chuyển sang người vẽ tiếp theo.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Từ khóa gốc chỉ gửi cho người vẽ và người đã đoán đúng; người chưa đoán chỉ thấy dạng gạch chân ẩn chữ.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=hoathanh`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=hoathanh`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

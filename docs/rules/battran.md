# Bát Trận (`battran`)

- **Biến thể / Ruleset ID**: `battran-8x8-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `ORIGINAL`
- **Nguồn đối chiếu**: Trò chơi xếp khối 8×8 Hội Quán
- **Số người chơi**: 1–4
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Lưới 8×8, mỗi lượt đặt 1 trong 3 khối từ khay (dùng chung chuỗi khối khi đấu online). Lấp đầy hàng/cột để xóa và ăn thưởng combo. Kết thúc khi không còn vị trí đặt.

## 2. Cách bắt đầu & Thiết lập
Mỗi người có bảng 8×8 trống và khay 3 khối đồng bộ từ cùng chuỗi khối của máy chủ.

## 3. Thứ tự lượt & Quy tắc chi tiết
Hành động đồng thời: mỗi người đặt khối trên bảng của mình độc lập.

## 4. Hành động hợp lệ
Đặt 1 khối từ khay vào vị trí trống hợp lệ trên lưới 8×8.

## 5. Hành động bị cấm
Đặt khối đè lên ô đã có gạch, đặt vượt biên 8×8, đặt sau khi đã kết thúc.

## 6. Luật đặc biệt & Ngoại lệ
Xóa đồng thời nhiều hàng và cột chỉ tính xóa ô giao nhau một lần, cộng thưởng combo (10đ/dòng + 5đ×số dòng nếu xóa >= 2 dòng). Khay mới sinh khi đặt hết 3 khối.

## 7. Cách tính điểm
Số ô khối đã đặt + điểm xóa hàng/cột + điểm combo.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Chơi đơn: ghi kỷ lục điểm. Nhiều người: điểm cao nhất sau khi tất cả hết nước đặt.
- **Hòa**: Nhiều người bằng điểm cao nhất.

## 9. Ví dụ minh họa
Hợp lệ: Đặt khối 1×4 hoàn thành đồng thời 1 hàng + 1 cột → +4 + 20 + 10 = 34 điểm.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Chuỗi khối tương lai ẩn phía máy chủ; điểm và trạng thái hoàn thành công khai.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=battran`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=battran`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

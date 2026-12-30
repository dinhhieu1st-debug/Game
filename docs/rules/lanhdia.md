# Lãnh Địa (`lanhdia`)

- **Biến thể / Ruleset ID**: `lanhdia-hoiquan-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Board game ghép địa hình Hội Quán (Carcassonne-ref)
- **Số người chơi**: 2–5
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Ghép 36 mảnh địa hình (Đường, Thành phố, Đồng cỏ, Tu viện) khớp cạnh trên lưới 9×9. Đặt tối đa 7 quân đại diện vào vùng chưa có chủ; hoàn thành công trình ghi điểm và thu hồi quân.

## 2. Cách bắt đầu & Thiết lập
Ô trung tâm (4,4) đặt sẵn. Bộ 36 mảnh xáo ngẫu nhiên trên máy chủ. Mỗi người có 7 quân đại diện (meeple).

## 3. Thứ tự lượt & Quy tắc chi tiết
Theo vòng ghế: xoay mảnh hiện tại, đặt tiếp giáp khớp cạnh, tùy chọn đặt 1 quân đại diện.

## 4. Hành động hợp lệ
Xoay (0°/90°/180°/270°) và đặt mảnh vào ô trống tiếp giáp khớp 100% các cạnh kề (Đường nối Đường, Thành nối Thành, Cỏ nối Cỏ); đặt quân lên Đường, Thành hoặc Tu viện chưa có quân nào trong cùng vùng liên thông.

## 5. Hành động bị cấm
Đặt chồng ô đã có mảnh, đặt không tiếp giáp, đặt lệch cạnh, đặt quân vào vùng liên thông đã có người chiếm, đặt khi hết 7 quân.

## 6. Luật đặc biệt & Ngoại lệ
Hỗ trợ ghép hai vùng đang có quân khác nhau (đồng sở hữu: người có nhiều quân nhất nhận điểm, bằng quân tất cả cùng nhận điểm). Công trình hoàn thành (Thành kín, Đường kín 2 đầu, Tu viện đủ 8 ô quanh) lập tức tính điểm và trả lại quân. Hết mảnh tính điểm cuối cho vùng chưa hoàn thành.

## 7. Cách tính điểm
Hoàn thành: Thành = 2đ/ô, Đường = 1đ/ô, Tu viện = 9đ. Cuối ván chưa hoàn thành: Thành = 1đ/ô, Đường = 1đ/ô, Tu viện = số ô hiện có quanh nó.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Tổng điểm cao nhất sau khi hết mảnh đặt được và tổng kết cuối ván.
- **Hòa**: Nhiều người bằng điểm cao nhất.

## 9. Ví dụ minh họa
Hợp lệ: Đặt mảnh khép kín Thành 3 ô → cộng 6 điểm và trả lại quân về tay. Không hợp lệ: Đặt quân vào đoạn Đường đã nối với Đường có quân đối thủ.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Bản đồ, mảnh hiện tại và số mảnh còn lại công khai; thứ tự mảnh chưa rút ẩn phía máy chủ.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=lanhdia`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=lanhdia`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

# Cờ Ca Rô (`caro`)

- **Biến thể / Ruleset ID**: `caro-freestyle-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Luật Hội Quán Freestyle (5+ quân liên tiếp)
- **Số người chơi**: 2
- **Chế độ hỗ trợ**: online, local

## 1. Giới thiệu & Hướng dẫn nhanh
Chọn cỡ bàn 10×10, 12×12 hoặc 15×15. X đi trước, nối từ 5 quân liên tiếp ngang, dọc hoặc chéo để thắng (chặn 2 đầu vẫn thắng).

## 2. Cách bắt đầu & Thiết lập
Bàn trống 10×10, 12×12 hoặc 15×15 được khóa trước khi bắt đầu. Người đi trước cầm quân X.

## 3. Thứ tự lượt & Quy tắc chi tiết
Hai bên luân phiên đặt 1 quân vào ô trống. Ván sau đổi người đi trước.

## 4. Hành động hợp lệ
Đặt 1 quân vào bất kỳ ô trống nào trong phạm vi bàn cờ.

## 5. Hành động bị cấm
Đặt đè vào ô đã có quân, đặt ngoài phạm vi bàn cờ, đi sai lượt hoặc đi sau khi ván kết thúc.

## 6. Luật đặc biệt & Ngoại lệ
Luật Freestyle Hội Quán: 5 quân hoặc nhiều hơn (6+) liên tiếp đều thắng; bị chặn 2 đầu vẫn thắng.

## 7. Cách tính điểm
Thắng 1 điểm ván, Hòa 0 điểm.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Tạo thành ít nhất 5 quân cùng loại liên tiếp theo hàng ngang, cột dọc hoặc một trong hai đường chéo.
- **Hòa**: Tất cả ô trên bàn đã kín mà chưa bên nào tạo được 5 quân liên tiếp, hoặc hai bên đồng ý hòa.

## 9. Ví dụ minh họa
Hợp lệ: Tạo 5 dấu X chéo từ góc bàn. Không hợp lệ: Hai người bấm cùng một ô — máy chủ chỉ nhận người gửi hợp lệ theo lượt.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Toàn bộ bàn cờ công khai.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=caro`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=caro`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

# Bắn Tàu (`fleet`)

- **Biến thể / Ruleset ID**: `fleet-vinhbonmua-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Biến thể Vịnh Bốn Mùa (8×8, 4 chiến hạm 4-3-3-2)
- **Số người chơi**: 2
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Biển 8×8, mỗi bên xếp bí mật 4 tàu (dài 4, 3, 3, 2 = 12 ô). Luân phiên bắn 1 phát mỗi lượt (trúng vẫn đổi lượt). Phá hủy đủ 12 ô tàu đối thủ trước là thắng.

## 2. Cách bắt đầu & Thiết lập
Pha Xếp tàu (60 giây): xếp 4 tàu ngang/dọc không chồng, không vượt biên (được chạm cạnh). Hết 60 giây máy chủ dùng đội hình hợp lệ đã tạo.

## 3. Thứ tự lượt & Quy tắc chi tiết
Sau khi cả 2 xác nhận đội hình, luân phiên bắn mỗi lượt 1 ô.

## 4. Hành động hợp lệ
Xác nhận đội hình tàu trong pha xếp tàu; bắn 1 ô chưa từng bắn trong pha chiến đấu.

## 5. Hành động bị cấm
Xếp tàu chồng lên nhau hoặc vượt biên, đổi tàu sau khi xác nhận, bắn khi chưa xong pha xếp tàu, bắn lại ô đã bắn.

## 6. Luật đặc biệt & Ngoại lệ
Bắn trúng vẫn chuyển lượt. Khi toàn bộ ô của một con tàu bị trúng sẽ báo Chìm tàu.

## 7. Cách tính điểm
Số ô tàu đối thủ đã bắn trúng (0–12).

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Bắn trúng đủ 12 ô tàu của đối phương trước.
- **Hòa**: Thỏa thuận hòa.

## 9. Ví dụ minh họa
Hợp lệ: Bắn ô (3,4) chưa bắn → máy chủ trả Trúng (+1 điểm) và đổi lượt.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Hết 60s xếp tàu tự chốt đội hình hợp lệ phía server; hết giờ bắn xử thua lượt.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Đội hình tàu của đối thủ hoàn toàn ẩn trên máy chủ; chỉ gửi kết quả trượt/trúng/chìm cho các ô đã bắn.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=fleet`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=fleet`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

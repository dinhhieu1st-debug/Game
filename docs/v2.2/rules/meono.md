# Mèo Nổ (`meono`)

- **Biến thể / Ruleset ID**: `meono-hoiquan-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Trò chơi thẻ bài sinh tồn Hội Quán (Exploding Kittens-ref)
- **Số người chơi**: 2–5
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Mỗi người khởi đầu có 1 Gỡ Bom + 4 thẻ. Dùng Bỏ Lượt, Tấn Công (+2 lượt), Xáo Bài, Nhìn Trước 3 lá, Xin Bài, Đôi Mèo rồi rút 1 lá kết lượt. Rút trúng Bom không có Gỡ Bom sẽ bị loại.

## 2. Cách bắt đầu & Thiết lập
Mỗi người nhận 1 Gỡ Bom và 4 lá thường (không có bom lúc chia). Trộn (N−1) lá Mèo Nổ và 1 Gỡ Bom vào phần bài còn lại.

## 3. Thứ tự lượt & Quy tắc chi tiết
Theo vòng người còn sống. Thẻ Tấn Công cộng dồn số lượt liên tiếp cho người kế tiếp.

## 4. Hành động hợp lệ
Đánh thẻ chiến thuật (không giới hạn số thẻ trước khi rút), đánh đôi Mèo giống nhau để trộm 1 lá ngẫu nhiên, rút 1 lá kết thúc lượt, hoặc chọn vị trí đặt lại Bom sau khi Gỡ Bom.

## 5. Hành động bị cấm
Đánh trực tiếp thẻ Gỡ Bom hoặc Bom, người đã bị loại thực hiện hành động, đặt vị trí bom không hợp lệ.

## 6. Luật đặc biệt & Ngoại lệ
Khi rút trúng Bom và có Gỡ Bom, tiêu hao 1 Gỡ Bom và bí mật đặt lại Bom vào vị trí bất kỳ trong bộ bài. Nếu hết giờ khi đang chọn vị trí Bom, máy chủ tự đặt ngẫu nhiên để không treo ván.

## 7. Cách tính điểm
Người sống sót cuối cùng nhận 1 điểm thắng.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Là người cuối cùng còn sống sót trên bàn.
- **Hòa**: Không có hòa.

## 9. Ví dụ minh họa
Hợp lệ: Đánh Tấn Công để bỏ qua bước rút và dồn 2 lượt cho người kế tiếp. Không hợp lệ: Đánh 1 lá Mèo Cam đơn lẻ.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Nếu đang chọn vị trí đặt Bom sẽ tự đặt ngẫu nhiên; nếu đang đến lượt sẽ tự động rút bài.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Thứ tự bộ bài, vị trí Bom, bài đối thủ và kết quả Nhìn Trước 3 lá chỉ gửi đúng cho người có quyền.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=meono`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=meono`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

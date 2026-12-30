# Loạn Triều (`loantrieu`)

- **Biến thể / Ruleset ID**: `loantrieu-hoiquan-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Trò chơi ẩn vai chiến đấu Hội Quán (BANG!-ref)
- **Số người chơi**: 4–7
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
4–7 người chia phe Cảnh Trưởng (lộ mặt, 5 HP), Phó Tướng, Thảo Khấu, Kẻ Phản Bội. Tính khoảng cách theo vòng người sống, dùng thẻ Bắn, Né Đạn, Hồi Máu, Ống Ngắm, Loạn Tiễn.

## 2. Cách bắt đầu & Thiết lập
Phân vai bí mật (chỉ Cảnh Trưởng lộ mặt, 5 HP; các vai khác 4 HP). Chia số lá bài ban đầu bằng số HP.

## 3. Thứ tự lượt & Quy tắc chi tiết
Cảnh Trưởng đi trước, luân phiên theo vòng người còn sống. Đầu lượt rút 2 thẻ, cuối lượt bỏ bớt bài vượt quá HP hiện tại.

## 4. Hành động hợp lệ
Đánh thẻ Bắn (tối đa 1 lần/lượt, trong tầm đánh), Hồi Máu (khi chưa đầy máu), Xe Ngựa (+2 bài), Ống Ngắm (+1 tầm đánh), Loạn Tiễn (toàn bàn), Bỏ bài thừa, Kết thúc lượt.

## 5. Hành động bị cấm
Bắn mục tiêu ngoài tầm, Bắn 2 lần trong 1 lượt, tự đánh thẻ Né Đạn chủ động, hành động khi đã bị loại.

## 6. Luật đặc biệt & Ngoại lệ
Khi có người bị loại, khoảng cách vòng tự động tính lại theo những người còn sống. Né Đạn tự kích hoạt khi bị bắn trúng.

## 7. Cách tính điểm
Phe đạt điều kiện chiến thắng nhận 1 điểm.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Cảnh Trưởng & Phó Tướng: loại hết Thảo Khấu & Kẻ Phản Bội. Thảo Khấu: hạ gục Cảnh Trưởng. Kẻ Phản Bội: là người sống sót duy nhất sau khi Cảnh Trưởng ngã xuống.
- **Hòa**: Không có hòa.

## 9. Ví dụ minh họa
Hợp lệ: Người chơi trang bị Ống Ngắm (tầm 2) để bắn mục tiêu cách 2 ghế.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Vai trò ẩn (trừ Cảnh Trưởng và người đã bị loại), bài trên tay và bộ bài chưa rút đều ẩn trên máy chủ.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=loantrieu`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=loantrieu`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

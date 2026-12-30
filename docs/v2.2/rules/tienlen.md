# Tiến Lên Miền Nam (`tienlen`)

- **Biến thể / Ruleset ID**: `tienlen-mien-nam-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Pagat Thirteen & Luật Tiến Lên Miền Nam Hội Quán (tienlen-mien-nam-v2)
- **Số người chơi**: 2–4
- **Chế độ hỗ trợ**: online, bot

## 1. Giới thiệu & Hướng dẫn nhanh
2–4 người, mỗi người 13 lá. Thứ tự chất ♠ < ♣ < ♦ < ♥. Chặt hàng: 3 đôi thông, Tứ quý, 4 đôi thông. Được phép về bằng lá 2.

## 2. Cách bắt đầu & Thiết lập
Bộ bài 52 lá chia đều 13 lá/người. Người có lá nhỏ nhất trong số bài đã chia đi trước và nước mở đầu bắt buộc chứa lá đó.

## 3. Thứ tự lượt & Quy tắc chi tiết
Theo chiều vòng ghế. Người đã bỏ lượt không quay lại vòng hiện tại; khi tất cả đối thủ bỏ, người đánh cuối mở vòng mới.

## 4. Hành động hợp lệ
Đánh Lẻ, Đôi, Sám, Tứ quý, Sảnh >= 3 lá (không chứa 2), Đôi thông >= 3 đôi (không chứa 2). Chặt hàng đúng cấp.

## 5. Hành động bị cấm
Đưa lá 2 vào Sảnh hoặc Đôi thông, đánh nước mở đầu không chứa lá nhỏ nhất, đánh bộ không thắng được chất/giá trị bài trên bàn.

## 6. Luật đặc biệt & Ngoại lệ
Chặt hàng: 3 đôi thông chặt 1 heo; Tứ quý chặt 1 heo, đôi heo, 3 đôi thông; 4 đôi thông chặt 1 heo, đôi heo, 3 đôi thông, tứ quý. Tới Trắng: Sảnh rồng 3–A > Tứ quý 2 > 5 đôi thông > 6 đôi.

## 7. Cách tính điểm
Điểm luyện tập: lá còn lại, cóng 13 lá = 26, thối heo đen +3, heo đỏ +6, tứ quý +8, tới trắng = 26/người.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Hết 13 lá trước hoặc Tới Trắng ngay khi chia bài.
- **Hòa**: Không có hòa.

## 9. Ví dụ minh họa
Hợp lệ: Tứ quý 8 chặt đôi 2; 4 đôi thông chặt Tứ quý. Không hợp lệ: Sảnh A-2-3.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt 10 giây; hết giờ tự bỏ lượt hoặc đánh lá hợp lệ nhỏ nhất.
- **Mất kết nối**: Giữ ghế chờ kết nối lại; tự xử lý hết giờ để không treo phòng.
- **Chơi lại**: Chủ phòng mở ván mới sau khi kết thúc.

## 11. Bảo mật thông tin
Bài trên tay từng người hoàn toàn bí mật phía máy chủ cho đến khi kết thúc.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=tienlen`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=tienlen`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

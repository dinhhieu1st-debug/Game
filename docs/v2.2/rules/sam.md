# Sâm Bắc (`sam`)

- **Biến thể / Ruleset ID**: `sam-bac-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Luật Sâm Bắc / Sâm Lốc Hội Quán (sam-bac-v2)
- **Số người chơi**: 2–5
- **Chế độ hỗ trợ**: online, bot

## 1. Giới thiệu & Hướng dẫn nhanh
2–5 người, mỗi người 10 lá, không phân biệt chất. Thứ tự 3→A→2. Tứ quý chặt 1 lá 2. Có Báo Sâm 10s, Báo Một (đánh lẻ phải ra lá lớn nhất), Tới Trắng và cấm về bằng bộ thuần 2.

## 2. Cách bắt đầu & Thiết lập
Bộ bài 52 lá chia 10 lá mỗi người. Người giữ lá nhỏ nhất đánh trước ở ván đầu. Có 10 giây Báo Sâm đầu ván.

## 3. Thứ tự lượt & Quy tắc chi tiết
Theo chiều vòng ghế. Người đã bỏ lượt không được quay lại vòng hiện tại cho đến khi mở vòng mới.

## 4. Hành động hợp lệ
Đánh Lẻ, Đôi, Sám, Tứ quý, Sảnh từ 3 lá (A-2-3 thấp nhất, 2-3-4 hợp lệ, Q-K-A hợp lệ). Tứ quý chặt 1 lá 2 hoặc tứ quý nhỏ hơn. Bỏ lượt khi không chặn.

## 5. Hành động bị cấm
Sảnh vòng K-A-2, dùng 1 tứ quý chặt đôi 2, đánh lá lẻ nhỏ hơn lá lớn nhất khi người kế tiếp Báo Một, kết thúc ván bằng bộ thuần 2 (2 đơn/đôi 2/sám 2/tứ quý 2).

## 6. Luật đặc biệt & Ngoại lệ
Tới Trắng: Sảnh rồng 10 lá > Tứ quý 2 > Đồng màu > 3 Sám > 5 Đôi. Báo Sâm thành công ăn đền, bị chặn thua đền. Nếu chỉ còn thuần lá 2 ở lượt mở vòng thì xử thua thối 2 để không treo ván.

## 7. Cách tính điểm
Điểm luyện tập: cộng tổng lá còn lại của người thua (+5/lá 2 thối, +10/tứ quý thối, cóng 10 lá = 15, tới trắng = 20/người, đền Sâm = 20×số đối thủ).

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Hết bài hợp lệ trước, Tới Trắng, hoặc chặn thành công người Báo Sâm.
- **Hòa**: Không có hòa.

## 9. Ví dụ minh họa
Hợp lệ: Tứ quý 7 chặt 2 cơ; sảnh A-2-3 bị chặn bởi 2-3-4. Không hợp lệ: Sảnh K-A-2 hoặc về nhất bằng lá 2 đơn.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt 10 giây; hết giờ tự động bỏ lượt (nếu đang chặn) hoặc đánh lá hợp lệ nhỏ nhất (nếu mở vòng).
- **Mất kết nối**: Giữ ghế chờ kết nối lại; khi hết giờ lượt máy chủ tự xử lý để không treo bàn.
- **Chơi lại**: Chủ phòng mở ván mới sau khi kết thúc, reset bài và điểm vòng.

## 11. Bảo mật thông tin
Bài trên tay từng người hoàn toàn bí mật phía máy chủ cho đến khi kết thúc ván.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=sam`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=sam`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

# Cờ Tỷ Phú (`typhu`)

- **Biến thể / Ruleset ID**: `typhu-hoiquan-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Board game kinh tế Hội Quán Bốn Mùa (24 địa danh Việt Nam)
- **Số người chơi**: 2–6
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Tiền trận $1.500 (tách biệt ví xu). Tung 2 xúc xắc, qua Khởi hành +$200, mua đất, xây tối đa 4 cấp nhà, thu tiền thuê. Tung đôi được đi thêm lượt (3 đôi liên tiếp vào tù). Người cuối không phá sản thắng.

## 2. Cách bắt đầu & Thiết lập
Bản đồ 24 ô địa danh Việt Nam. Mỗi người khởi đầu tại ô Khởi hành với $1.500.

## 3. Thứ tự lượt & Quy tắc chi tiết
Theo vòng người chưa phá sản. Tung đôi được thêm lượt (tối đa 2 lần, lần 3 liên tiếp vào Tù).

## 4. Hành động hợp lệ
Tung xúc xắc, trả $50 ra tù sớm, mua đất trống đang đứng, xây nhà (cấp 1–4) trên đất sở hữu, bán nhà (hoàn 50% giá xây) để tránh phá sản, kết thúc lượt.

## 5. Hành động bị cấm
Mua đất đã có chủ, xây nhà trên đất người khác hoặc vượt cấp 4, mua/xây khi thiếu tiền, hành động khi đã phá sản.

## 6. Luật đặc biệt & Ngoại lệ
Qua ô Khởi hành nhận $200 đúng 1 lần mỗi vòng. Nếu tiền âm sau khi trả thuê/thuế và không còn nhà để bán thì phá sản; tài sản chuyển về ngân hàng hoặc chủ nợ.

## 7. Cách tính điểm
Tiền mặt còn lại trong ván.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Là người chơi cuối cùng chưa phá sản.
- **Hòa**: Không có hòa (trừ khi cả bàn hết giờ đồng loạt).

## 9. Ví dụ minh họa
Hợp lệ: Tung đôi 4-4, mua Đà Nẵng ($120), kết thúc bước để tung tiếp lượt thưởng. Không hợp lệ: Xây nhà cấp 5.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Toàn bộ bản đồ, tài sản và tiền mặt trong ván công khai.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=typhu`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=typhu`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

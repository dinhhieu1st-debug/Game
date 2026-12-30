# Bowling (`bowling`)

- **Biến thể / Ruleset ID**: `bowling-tenpin-usbc-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `FULL`
- **Nguồn đối chiếu**: USBC Ten-Pin Bowling Rules (10 Frames, Max 300)
- **Số người chơi**: 1–4
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Ten-Pin Bowling 10 frame chuẩn USBC (điểm tối đa 300). Chỉnh vị trí, góc, lực và xoáy bóng; máy chủ mô phỏng va chạm pin và tính điểm Strike/Spare tự động.

## 2. Cách bắt đầu & Thiết lập
10 frame, mỗi frame 10 pin xếp tam giác.

## 3. Thứ tự lượt & Quy tắc chi tiết
Mỗi người hoàn thành 1 frame rồi chuyển sang người kế tiếp.

## 4. Hành động hợp lệ
Chỉnh vị trí x (-0.85..0.85), góc (-0.45..0.45), lực (20..100), độ xoáy (-1..1) và ném bóng.

## 5. Hành động bị cấm
Ném khi chưa đến lượt hoặc khi đã hoàn thành đủ 10 frame.

## 6. Luật đặc biệt & Ngoại lệ
Frame 1–9: Strike (10 pin lượt 1) cộng 2 lần ném kế; Spare (10 pin sau 2 lượt) cộng 1 lần ném kế. Frame 10: Strike được 2 lần ném thưởng, Spare được 1 lần ném thưởng, tự dựng lại 10 pin khi dọn sạch.

## 7. Cách tính điểm
Chuẩn USBC: 12 Strike = 300đ; 20 lần 9-0 = 90đ; 21 lần 5 = 150đ; 20 lần 0 = 0đ.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Điểm tổng sau 10 frame cao nhất.
- **Hòa**: Nhiều người bằng điểm cao nhất.

## 9. Ví dụ minh họa
Hợp lệ: Frame 10 ném Strike → dựng lại 10 pin → ném thêm 2 lượt thưởng.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Bảng điểm và pin công khai, đồng bộ giữa mọi người chơi.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=bowling`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=bowling`)
- Tình trạng xác minh: **VERIFIED_OFFICIAL**

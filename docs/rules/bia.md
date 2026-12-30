# Bi-a lỗ (8-Ball) (`bia`)

- **Biến thể / Ruleset ID**: `bia-8ball-hoiquan-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `PARTIAL`
- **Nguồn đối chiếu**: WPA 8-Ball Rules — Biến thể vật lý 2D Hội Quán (PARTIAL)
- **Số người chơi**: 2
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
8-Ball mô phỏng vật lý 2D hoàn toàn trên máy chủ. Phá bi mở bàn, ăn hết nhóm bi (Trơn 1–7 hoặc Sọc 9–15) rồi đánh bi số 8 vào lỗ hợp lệ để thắng.

## 2. Cách bắt đầu & Thiết lập
15 bi mục tiêu xếp tam giác (bi số 8 ở giữa) + 1 bi cái. Bàn 6 lỗ.

## 3. Thứ tự lượt & Quy tắc chi tiết
Lượt đánh tiếp tục nếu đưa được bi thuộc nhóm mình vào lỗ hợp lệ không phạm lỗi; ngược lại đổi lượt.

## 4. Hành động hợp lệ
Gửi góc ngắm và lực đánh (2–26); đặt lại bi cái tự do (Ball in hand) khi đối thủ phạm lỗi; gọi lỗ (0–5) khi đánh bi số 8.

## 5. Hành động bị cấm
Đánh ngoài phạm vi lực, đặt bi cái chồng lên bi khác, chạm bi sai nhóm đầu tiên, không có bi nào vào lỗ hoặc chạm băng sau khi chạm bi mục tiêu.

## 6. Luật đặc biệt & Ngoại lệ
Cú phá bi bàn vẫn mở; nếu bi 8 vào trong cú phá không lỗi bi cái thì đặt lại bi 8 (re-spot). Phạm lỗi bi cái hoặc đưa bi 8 vào sớm/sai lỗ gọi sẽ bị xử thua ngay.

## 7. Cách tính điểm
Số bi thuộc nhóm mình đã đưa vào lỗ (tối đa 8 khi hoàn thành bi 8).

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Đưa hết 7 bi nhóm mình rồi đưa bi số 8 vào lỗ hợp lệ mà không phạm lỗi.
- **Hòa**: Thỏa thuận hòa khi bế tắc.

## 9. Ví dụ minh họa
Hợp lệ: Đã hết bi Trơn (1–7), đánh bi 8 vào lỗ gọi mà bi cái không rơi lỗ → Thắng.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Toàn bộ vị trí bi công khai và đồng bộ tuyệt đối từ kết quả vật lý máy chủ.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=bia`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=bia`)
- Tình trạng xác minh: **PARTIAL_OFFICIAL_VARIANT**

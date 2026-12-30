# Poker (Texas Hold’em) (`poker`)

- **Biến thể / Ruleset ID**: `poker-holdem-nl-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `FULL`
- **Nguồn đối chiếu**: Poker TDA Rules (No-Limit Texas Hold’em) — pokertda.com
- **Số người chơi**: 2–6
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Texas Hold’em No-Limit giải trí bằng chip ảo (1.000 chip/người, không liên quan ví xu). 2 lá tẩy riêng, 5 lá chung qua Pre-Flop, Flop, Turn, River. Hỗ trợ Side Pot.

## 2. Cách bắt đầu & Thiết lập
Bộ 52 lá xáo trên máy chủ. Mỗi người nhận 1.000 chip ảo và 2 lá tẩy bí mật. Small Blind = 10, Big Blind = 20. Heads-up: Dealer là Small Blind.

## 3. Thứ tự lượt & Quy tắc chi tiết
Pre-Flop: người sau Big Blind đi trước (Heads-up: Small Blind đi trước). Post-Flop: người sống đầu tiên sau Dealer đi trước.

## 4. Hành động hợp lệ
Fold (Bỏ bài), Check (Xem bài khi không cần theo), Call (Theo cược), Bet/Raise (Tố tối thiểu bằng mức tăng gần nhất), All-in (Tất tay).

## 5. Hành động bị cấm
Check khi còn tiền phải theo, Raise thấp hơn mức tố tối thiểu, hành động khi đã Fold hoặc All-in.

## 6. Luật đặc biệt & Ngoại lệ
Short All-in nhỏ hơn mức tố tối thiểu không mở lại quyền tố cho người đã hành động. Chia Side Pot theo từng mức đóng góp. Chip lẻ trao cho người thắng đầu tiên theo chiều kim đồng hồ từ Dealer. Không so chất khi hai bộ bài bằng nhau.

## 7. Cách tính điểm
Chip ảo bảo toàn tổng trên toàn bàn; người nhận pot cao nhất khi Showdown hoặc khi mọi đối thủ Fold thắng ván.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Tạo bộ 5 lá mạnh nhất từ 7 lá tại Showdown hoặc khiến toàn bộ đối thủ Fold.
- **Hòa**: Chia đều pot khi hai bộ 5 lá mạnh nhất có thứ hạng và kicker hoàn toàn bằng nhau.

## 9. Ví dụ minh họa
Hợp lệ: A-2-3-4-5 là Sảnh nhỏ nhất (Wheel); Royal Flush là Thùng Phá Sảnh cao nhất. Không hợp lệ: Check khi đang phải theo 20 chip.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Bộ bài chưa chia và bài tẩy của người chơi khác luôn ẩn. Khi Showdown chỉ lật bài của người chưa Fold.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=poker`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=poker`)
- Tình trạng xác minh: **VERIFIED_OFFICIAL**

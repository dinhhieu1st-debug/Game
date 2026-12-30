# Ô Ăn Quan (`quan`)

- **Biến thể / Ruleset ID**: `quan-hoiquan-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Trò chơi dân gian Việt Nam — Biến thể Hội Quán v2 (Quan = 5 điểm, tách bạch Quan và Dân)
- **Số người chơi**: 2
- **Chế độ hỗ trợ**: online, local

## 1. Giới thiệu & Hướng dẫn nhanh
10 ô dân (5 dân/ô) và 2 ô quan (mỗi quan 5 điểm). Chọn ô dân bên mình và hướng rải; ăn quân sau ô trống, có thể ăn liên hoàn. Hết hai quan thu dân so điểm.

## 2. Cách bắt đầu & Thiết lập
Bàn 12 ô: 10 ô dân mỗi ô 5 viên dân (50 dân), 2 ô quan ở hai đầu mỗi ô có 1 quân quan trị giá 5 điểm (tổng giá trị toàn bàn 60 điểm).

## 3. Thứ tự lượt & Quy tắc chi tiết
Hai bên luân phiên chọn 1 ô dân có quân phía mình và hướng rải (trái hoặc phải).

## 4. Hành động hợp lệ
Bốc toàn bộ quân ở 1 ô dân có quân thuộc hàng của mình và chọn hướng rải trái/phải.

## 5. Hành động bị cấm
Bốc trực tiếp ô quan, chọn ô dân bên đối thủ, chọn ô trống hoặc chọn hướng không hợp lệ.

## 6. Luật đặc biệt & Ngoại lệ
Rải hết nếu ô kế là ô dân có quân thì bốc rải tiếp; gặp ô quan có quân thì dừng lượt; gặp 1 ô trống rồi tới ô có quân thì ăn ô đó (gồm cả quan nếu còn) và tiếp tục ăn liên hoàn nếu thỏa điều kiện; gặp 2 ô trống liên tiếp thì dừng. Hết dân bên mình trước lượt phải trích 5 điểm rải mỗi ô 1 dân (cho phép nợ điểm trong ván, không ảnh hưởng ví xu).

## 7. Cách tính điểm
Mỗi viên dân = 1 điểm, mỗi quân quan = 5 điểm. Hết hai quan thì mỗi bên thu toàn bộ dân còn lại trên hàng mình (dân còn sót trong ô quan không tính riêng).

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Sau khi ăn hết hai quan và thu dân, bên nào có tổng điểm cao hơn thắng.
- **Hòa**: Hai bên bằng điểm nhau khi kết thúc, hoặc thỏa thuận hòa.

## 9. Ví dụ minh họa
Hợp lệ: Bốc ô dân 5 viên rải phải, rơi vào ô trống rồi ăn ô quan (5 + số dân trong ô quan). Không hợp lệ: Bấm chọn ô quan để bốc rải.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Toàn bộ bàn cờ và điểm số công khai.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=quan`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=quan`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

# Cờ Cá Ngựa (`cangua`)

- **Biến thể / Ruleset ID**: `cangua-vn6-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Cờ Cá Ngựa dân gian Việt Nam — Biến thể 56 ô & Chuồng 6 bậc Hội Quán
- **Số người chơi**: 2–4
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Mỗi người 4 ngựa. Tung ra 1 hoặc 6 được xuất chuồng và thêm lượt. Đi 56 ô vòng ngoài, không vượt qua quân khác, đá ngựa đối thủ về chuồng. Đưa cả 4 ngựa vào chuồng 6 bậc trước là thắng.

## 2. Cách bắt đầu & Thiết lập
Đường chạy 56 ô khép kín (vị trí xuất phát 0, 14, 28, 42) và 4 chuồng 6 bậc (bậc 1–6). Cả 4 ngựa bắt đầu ở sân chờ.

## 3. Thứ tự lượt & Quy tắc chi tiết
Theo vòng ghế. Tung 1 hoặc 6 được tung thêm lượt; không có nước đi hợp lệ tự chuyển lượt.

## 4. Hành động hợp lệ
Tung xúc xắc (1–6), chọn quân ngựa có nước đi hợp lệ để xuất chuồng, tiến bước hoặc leo từng bậc chuồng.

## 5. Hành động bị cấm
Xuất chuồng khi không ra 1 hoặc 6, vượt qua quân đang chắn phía trước, đáp chồng lên quân cùng màu, vượt quá bậc 6.

## 6. Luật đặc biệt & Ngoại lệ
Đáp đúng ô có ngựa đối thủ sẽ đá quân đó về sân chờ. Vào cửa chuồng (bậc 1) phải đi đúng số bước đến ô 56; trong chuồng leo từng bậc theo đúng mặt xúc xắc tương ứng (2→6).

## 7. Cách tính điểm
Số ngựa đã vào chuồng (0–4).

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Đưa đủ cả 4 quân ngựa vào các bậc trong chuồng trước đối thủ.
- **Hòa**: Không có hòa.

## 9. Ví dụ minh họa
Hợp lệ: Tung 6 xuất ngựa từ sân chờ lên ô xuất phát rồi tung thêm lượt. Không hợp lệ: Ngựa ở ô 5 nhảy qua ngựa đối thủ ở ô 7 khi tung 4.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Toàn bộ bàn cờ và vị trí ngựa công khai.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=cangua`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=cangua`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

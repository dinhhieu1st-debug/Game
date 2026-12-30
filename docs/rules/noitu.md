# Nối Từ (`noitu`)

- **Biến thể / Ruleset ID**: `noitu-vn-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `ORIGINAL`
- **Nguồn đối chiếu**: Từ điển Nối Từ Tiếng Việt Hội Quán (chuẩn hóa NFC, phân biệt dấu)
- **Số người chơi**: 2–12
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Nối từ ghép 2 tiếng tiếng Việt: tiếng đầu từ mới phải trùng tiếng cuối từ trước, không lặp từ đã dùng. Mỗi người 3 mạng; bỏ lượt hoặc hết giờ mất 1 mạng.

## 2. Cách bắt đầu & Thiết lập
Máy chủ chọn 1 từ mở đầu có ít nhất 1 từ nối tiếp trong từ điển. Mỗi người có 3 mạng.

## 3. Thứ tự lượt & Quy tắc chi tiết
Theo vòng người còn mạng.

## 4. Hành động hợp lệ
Nhập từ ghép 2 tiếng tiếng Việt có trong từ điển bắt đầu bằng tiếng cuối của từ trước, hoặc Bỏ lượt (-1 mạng).

## 5. Hành động bị cấm
Nhập sai tiếng đầu, nhập từ không có trong từ điển, dùng lại từ đã xuất hiện trong ván, nhập chuỗi vô nghĩa.

## 6. Luật đặc biệt & Ngoại lệ
Chuẩn hóa Unicode NFC, không phân biệt hoa/thường nhưng giữ nguyên phân biệt dấu tiếng Việt. Nếu từ vừa nối không còn từ nối tiếp nào trong từ điển (ngõ cụt), người đánh từ đó thắng ngay (+5 điểm).

## 7. Cách tính điểm
+1 điểm mỗi từ nối hợp lệ; +5 điểm nếu tạo từ kết liễu; +10 điểm nếu sống sót cuối cùng.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Tạo từ kết liễu hợp lệ hoặc là người cuối cùng còn mạng.
- **Hòa**: Không có hòa.

## 9. Ví dụ minh họa
Hợp lệ: "hoa hồng" → "hồng hào" → "hào hứng". Không hợp lệ: "hoa hồng" → "hông hào" (sai dấu).

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Hết giờ lượt tự động trừ 1 mạng và chuyển lượt (không hủy ngang cả ván nhiều người).
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Chuỗi từ, số mạng và từ điển máy chủ công khai và nhất quán cho mọi người chơi.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=noitu`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=noitu`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

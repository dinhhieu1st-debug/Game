# Lật Hình (`lathinh`)

- **Biến thể / Ruleset ID**: `lathinh-local-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `ORIGINAL`
- **Nguồn đối chiếu**: Trò chơi Sân Trường Hội Quán (cục bộ, không dùng xu)
- **Số người chơi**: 1
- **Chế độ hỗ trợ**: local

## 1. Giới thiệu & Hướng dẫn nhanh
6 cặp biểu tượng (12 thẻ) trộn ngẫu nhiên. Mỗi lượt lật 2 thẻ: giống nhau giữ mở, khác nhau úp lại. Tìm đủ 6 cặp trong 12 lượt để thắng.

## 2. Cách bắt đầu & Thiết lập
12 thẻ (6 cặp biểu tượng) xáo ngẫu nhiên, úp kín toàn bộ.

## 3. Thứ tự lượt & Quy tắc chi tiết
Chơi đơn, đếm lượt theo từng cặp lật.

## 4. Hành động hợp lệ
Lật 1 thẻ đang úp (tối đa 2 thẻ mỗi lượt).

## 5. Hành động bị cấm
Chọn lại thẻ đang mở, chọn thẻ đã ghép đôi, lật thẻ thứ 3 khi cặp sai đang chờ úp lại.

## 6. Luật đặc biệt & Ngoại lệ
Hủy sạch mọi bộ đếm úp thẻ cũ khi bấm Chơi lại hoặc đóng cửa sổ để không can thiệp ván mới.

## 7. Cách tính điểm
Số cặp ghép được (0–6) và số lượt đã dùng (tối đa 12).

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Ghép mở đủ 6/6 cặp trong tối đa 12 lượt.
- **Hòa**: Không có hòa.

## 9. Ví dụ minh họa
Hợp lệ: Lật thẻ 1 (🪁) và thẻ 7 (🪁) → Giữ mở, 1/6 đôi.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Không giới hạn đồng hồ; giới hạn 12 lượt lật.
- **Mất kết nối**: Chơi cục bộ trên thiết bị.
- **Chơi lại**: Bấm Chơi lại để hủy timer cũ, trộn mới 12 thẻ và reset lượt.

## 11. Bảo mật thông tin
Biểu tượng chỉ lộ khi thẻ được lật.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=lathinh`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=lathinh`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

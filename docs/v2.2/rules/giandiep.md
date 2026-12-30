# Gián Điệp (`giandiep`)

- **Biến thể / Ruleset ID**: `giandiep-hoiquan-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Trò chơi suy luận từ ngữ Hội Quán (Undercover-ref)
- **Số người chơi**: 3–12
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Mỗi người nhận 1 từ bí mật (Dân thường cùng 1 từ, Gián điệp có từ gần nghĩa). Mô tả khéo léo rồi bỏ phiếu kín loại kẻ khả nghi. Gián điệp có thể đoán từ của dân để thắng ngược.

## 2. Cách bắt đầu & Thiết lập
Máy chủ chọn 1 cặp từ tiếng Việt (40+ cặp). 3–6 người có 1 Gián điệp, 7–12 người có 2 Gián điệp.

## 3. Thứ tự lượt & Quy tắc chi tiết
Hành động đồng thời theo pha: Mô tả → Bỏ phiếu kín → Công bố kết quả vòng.

## 4. Hành động hợp lệ
Gửi mô tả (2–80 ký tự), bỏ phiếu loại 1 người còn sống khác mình (1 lần/vòng), Gián điệp đoán từ khóa dân thường.

## 5. Hành động bị cấm
Gửi mô tả 2 lần trong vòng, tự bỏ phiếu mình, bỏ phiếu 2 lần, bỏ phiếu người đã bị loại, Dân thường dùng quyền đoán từ.

## 6. Luật đặc biệt & Ngoại lệ
Phiếu bầu giữ kín cho đến khi toàn bộ người sống bỏ phiếu xong. Tối đa 3 vòng hòa phiếu liên tiếp để tránh lặp vô hạn.

## 7. Cách tính điểm
Phe thắng nhận 1 điểm (Gián điệp đoán trúng nhận 2 điểm).

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Dân thường: loại toàn bộ Gián điệp. Gián điệp: số Gián điệp sống ≥ số Dân thường sống hoặc đoán đúng từ khóa.
- **Hòa**: Hòa nếu vượt giới hạn vòng hòa phiếu liên tiếp.

## 9. Ví dụ minh họa
Hợp lệ: Dân thường nhận "Cà phê", Gián điệp nhận "Trà sữa"; mô tả "Đồ uống phổ biến buổi sáng".

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Hết giờ pha mô tả tự chuyển sang bỏ phiếu; hết giờ bỏ phiếu tự tổng kết phiếu đã bỏ.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Mỗi client chỉ nhận duy nhất từ của mình; không gửi cặp từ gốc, danh sách gián điệp hay phiếu chưa chốt.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=giandiep`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=giandiep`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

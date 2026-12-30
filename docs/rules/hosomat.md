# Hồ Sơ Mật (`hosomat`)

- **Biến thể / Ruleset ID**: `hosomat-hoiquan-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Trò chơi mật danh Hội Quán (Codenames-ref · tách riêng chế độ 3 người hợp tác & 4–6 người 2 đội)
- **Số người chơi**: 3–6
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Lưới 5×5 từ khóa. 4–6 người: 2 đội Đỏ/Xanh có Đội trưởng gợi ý và đồng đội đoán. 3 người: 1 Đội trưởng + 2 Điệp viên hợp tác tìm đủ 9 ô Đỏ trong 9 lượt. Trúng Sát thủ thua ngay!

## 2. Cách bắt đầu & Thiết lập
25 từ ngẫu nhiên, 9 ô Đỏ, 8 ô Xanh, 7 ô Trung lập, 1 ô Sát thủ. 3 người = chế độ Hợp tác (Ghế 0 Đội trưởng, Ghế 1–2 Điệp viên). 4–6 người = 2 đội (Ghế 0 Đội trưởng Đỏ, Ghế 1 Đội trưởng Xanh).

## 3. Thứ tự lượt & Quy tắc chi tiết
Đội trưởng đưa 1 từ gợi ý + số lượng (1–9) → Điệp viên đoán tối đa (số lượng + 1) ô hoặc Kết thúc lượt.

## 4. Hành động hợp lệ
Đội trưởng gửi gợi ý (1 từ không trùng từ chưa mở trên bảng) + số lượng; Điệp viên chọn ô chưa mở hoặc Kết thúc lượt.

## 5. Hành động bị cấm
Đội trưởng tự đoán ô, Điệp viên gửi gợi ý, dùng trực tiếp từ đang hiển thị chưa mở làm gợi ý, mở lại ô đã mở.

## 6. Luật đặc biệt & Ngoại lệ
Chọn đúng ô đội mình được đoán tiếp; chọn Trung lập hoặc ô đối phương kết thúc lượt ngay; chọn Sát thủ thua lập tức.

## 7. Cách tính điểm
Mỗi ô đoán đúng +1 điểm cá nhân; đội thắng nhận thưởng thắng ván.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Tìm hết toàn bộ mật danh đội mình hoặc đối thủ chạm ô Sát thủ (3 người: tìm đủ 9 ô Đỏ trong ≤ 9 lượt).
- **Hòa**: Không có hòa.

## 9. Ví dụ minh họa
Hợp lệ: Đội trưởng gợi ý "Thiên nhiên" (2) cho "Rừng" và "Núi". Không hợp lệ: Gợi ý chính chữ "Rừng" khi ô "Rừng" chưa mở.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Bản đồ màu bí mật CHỈ gửi cho Đội trưởng; Điệp viên chỉ thấy màu các ô đã mở.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=hosomat`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=hosomat`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

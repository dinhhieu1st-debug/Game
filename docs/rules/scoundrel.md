# Scoundrel (`scoundrel`)

- **Biến thể / Ruleset ID**: `scoundrel-hoiquan-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Scoundrel (Zach Gage & Kurt Bieg, 2011) + Biến thể Đấu Điểm cùng Seed Hội Quán
- **Số người chơi**: 1–4
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Hầm ngục 44 lá (20 HP). Bích/Chuồn = Quái vật, Rô = Vũ khí, Cơ = Hồi máu (tối đa 1 bình/phòng). Chọn giải quyết 3/4 lá mỗi phòng hoặc Bỏ chạy (không chạy 2 phòng liên tiếp).

## 2. Cách bắt đầu & Thiết lập
Bộ 44 lá (bỏ Joker, Át đỏ và các lá hình đỏ). Máu khởi đầu và tối đa 20 HP. Chế độ nhiều người (2–4): tất cả thi đấu song song trên cùng thứ tự 44 lá để đảm bảo công bằng.

## 3. Thứ tự lượt & Quy tắc chi tiết
Mỗi người tự chủ động xử lý hầm ngục của mình đồng thời.

## 4. Hành động hợp lệ
Chọn 1 lá trong phòng hiện tại (trang bị Vũ khí, uống Bình máu, đánh Quái vật bằng vũ khí hoặc tay không), hoặc Bỏ chạy khi phòng đủ 4 lá và phòng trước chưa chạy.

## 5. Hành động bị cấm
Bỏ chạy 2 phòng liên tiếp, bỏ chạy khi đã mở lá trong phòng, dùng vũ khí chém quái mạnh hơn quái vừa chém trước đó.

## 6. Luật đặc biệt & Ngoại lệ
Bỏ chạy đưa cả 4 lá xuống đáy bộ bài và rút 4 lá mới từ đỉnh. Mỗi phòng chỉ 1 bình Cơ có tác dụng hồi máu (tối đa 20 HP). Đánh tay không luôn khả dụng.

## 7. Cách tính điểm
Vượt hầm ngục = HP còn lại; Gục ngã = HP âm trừ tổng sức mạnh quái còn lại.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Chơi đơn: sống sót hết 44 lá (HP > 0). Nhiều người: điểm cao nhất khi tất cả hoàn thành.
- **Hòa**: Nhiều người có điểm cuối bằng nhau.

## 9. Ví dụ minh họa
Hợp lệ: Vũ khí ♦7 đã chém ♠10, tiếp tục chém ♣8 (8 ≤ 10, mất 1 HP). Không hợp lệ: Dùng lại ♦7 để chém ♠11 (phải đánh tay không).

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Thứ tự bộ bài chưa mở hoàn toàn ẩn phía máy chủ (chỉ gửi số lá còn lại).

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=scoundrel`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=scoundrel`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

# Cờ Vua 3D (`chess`)

- **Biến thể / Ruleset ID**: `chess-fide-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `FULL`
- **Nguồn đối chiếu**: FIDE Laws of Chess (2023) — handbook.fide.com/chapter/E012023
- **Số người chơi**: 2
- **Chế độ hỗ trợ**: online, bot, local, spectator

## 1. Giới thiệu & Hướng dẫn nhanh
Bàn 8×8 chuẩn FIDE. Trắng đi trước, bảo vệ Vua và chiếu hết Vua đối phương. Hỗ trợ nhập thành, bắt tốt qua đường, phong cấp đủ 4 quân và đồng hồ thi đấu.

## 2. Cách bắt đầu & Thiết lập
Bàn 8×8, mỗi bên 16 quân xếp đúng vị trí chuẩn (Hậu trắng ô trắng, Hậu đen ô đen). Trắng đi trước.

## 3. Thứ tự lượt & Quy tắc chi tiết
Hai bên luân phiên đi từng nước. Đồng hồ của bên đang đi chạy liên tục theo thời gian máy chủ.

## 4. Hành động hợp lệ
Di chuyển quân đúng luật FIDE, nhập thành hai phía khi đủ điều kiện, bắt tốt qua đường ở lượt kế tiếp, phong cấp Tốt (Hậu/Xe/Tượng/Mã), yêu cầu hòa 3 lần lặp/50 nước, đề nghị hòa hoặc đầu hàng.

## 5. Hành động bị cấm
Tự đưa Vua vào thế bị chiếu, di chuyển quân đang bị ghim làm lộ Vua, bắt trực tiếp Vua, nhập thành khi đang bị chiếu hoặc đi qua ô bị chiếu, đi khi hết giờ.

## 6. Luật đặc biệt & Ngoại lệ
Phong cấp không giới hạn số Hậu; hòa tự động khi lặp 5 lần hoặc 75 nước không đi Tốt/không ăn quân; chiếu hết có ưu tiên tại nửa nước 150; hết giờ xử hòa nếu đối phương không có chuỗi nước hợp lệ nào để chiếu hết.

## 7. Cách tính điểm
Thắng 1–0 / 0–1, Hòa 1/2–1/2. Ván tính điểm cập nhật Elo sau khi có ít nhất 2 nước đi.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Chiếu hết Vua đối phương, đối phương đầu hàng, hoặc đối phương hết giờ khi bạn còn lực lượng có thể chiếu hết.
- **Hòa**: Hết nước đi hợp lệ (Stalemate), thế cờ chết (Dead position), thỏa thuận hòa, yêu cầu hòa lặp 3 lần/50 nước, tự động hòa lặp 5 lần/75 nước.

## 9. Ví dụ minh họa
Hợp lệ: Trắng 1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.O-O (nhập thành ngắn). Không hợp lệ: Nhập thành khi Vua đang bị chiếu.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Đồng hồ do máy chủ quản lý. Khi hết giờ, nếu đối thủ không thể chiếu hết bằng bất kỳ chuỗi nước hợp lệ nào thì xử hòa.
- **Mất kết nối**: Đồng hồ vẫn tiếp tục chạy khi mất kết nối. Kết nối lại vào đúng phòng để tiếp tục ván.
- **Chơi lại**: Hai bên xác nhận tái đấu để đổi màu quân và bắt đầu ván mới.

## 11. Bảo mật thông tin
Toàn bộ bàn cờ công khai. Khán giả được phép xem khi phòng bật chế độ xem.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=chess`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=chess`)
- Tình trạng xác minh: **VERIFIED_OFFICIAL**

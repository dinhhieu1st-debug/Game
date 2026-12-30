# Khai Hoang (`khaihoang`)

- **Biến thể / Ruleset ID**: `khaihoang-hoiquan-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Board game tài nguyên lục giác Hội Quán (Catan-ref)
- **Số người chơi**: 2–4
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Đảo 19 ô lục giác với 5 tài nguyên (Gỗ, Gạch, Lúa, Cừu, Quặng). Tung 2 xúc xắc thu hoạch (ra 7 dời Cướp). Xây Đường, Khu định cư (+1), Thành phố (+2), Đường dài nhất (+2). Đạt 10 điểm thắng.

## 2. Cách bắt đầu & Thiết lập
19 ô địa hình ngẫu nhiên (1 Sa mạc có Cướp), mỗi người có sẵn 1 Khu định cư, 1 Đường và tài nguyên khởi đầu.

## 3. Thứ tự lượt & Quy tắc chi tiết
Theo vòng ghế: Pha Tung xúc xắc → (Pha Cướp nếu ra 7) → Pha Xây dựng & Giao dịch → Kết thúc lượt.

## 4. Hành động hợp lệ
Tung 2 xúc xắc, di chuyển Cướp sang ô khác (cướp 1 tài nguyên ngẫu nhiên của chủ ô), xây Đường (1 Gỗ + 1 Gạch), lập Khu định cư (1 Gỗ + 1 Gạch + 1 Lúa + 1 Cừu), nâng Thành phố (2 Lúa + 3 Quặng), đổi ngân hàng 4:1, kết thúc lượt.

## 5. Hành động bị cấm
Xây khi thiếu tài nguyên, xây lên ô đã có chủ hoặc Sa mạc, đặt Cướp tại vị trí cũ, đổi tài nguyên cùng loại.

## 6. Luật đặc biệt & Ngoại lệ
Từ 5 đoạn Đường trở lên giữ danh hiệu Đường dài nhất (+2 điểm chiến thắng); người khác vượt qua số đường sẽ chiếm danh hiệu.

## 7. Cách tính điểm
Khu định cư = 1đ, Thành phố = 2đ, Đường dài nhất = +2đ.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Đạt từ 10 điểm chiến thắng trở lên.
- **Hòa**: Không có hòa.

## 9. Ví dụ minh họa
Hợp lệ: Tung 8 thu Lúa từ ô số 8 không bị Cướp chặn, đổi 4 Gỗ lấy 1 Quặng. Không hợp lệ: Xây Thành phố trên ô chưa có Khu định cư của mình.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Mỗi lượt có đồng hồ đếm ngược theo máy chủ (mặc định 60 giây). Hết giờ sẽ tự động xử lý theo luật từng trò chơi.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Bản đồ, công trình và điểm chiến thắng công khai.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=khaihoang`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=khaihoang`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

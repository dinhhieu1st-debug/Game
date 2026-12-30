# Đảo Chính (`daochinh`)

- **Biến thể / Ruleset ID**: `daochinh-hoiquan-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Trò chơi tâm lý quyền lực Hội Quán (Coup-ref)
- **Số người chơi**: 2–6
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Mỗi người 2 lá ảnh hưởng bí mật và 2 xu. Thực hiện Thu nhập (+1), Viện trợ (+2), Đảo chính (7 xu), Thu thuế (+3), Ám sát (3 xu), Tống tiền (+2), Đổi bài. Hỗ trợ Chặn, Thách thức và Thách thức người chặn.

## 2. Cách bắt đầu & Thiết lập
Bộ 15 lá (3 lá mỗi nhân vật: Công Tước, Sát Thủ, Đội Trưởng, Đại Sứ, Nữ Bá Tước). Mỗi người 2 ảnh hưởng bí mật và 2 xu.

## 3. Thứ tự lượt & Quy tắc chi tiết
Theo vòng người còn ảnh hưởng; sau mỗi hành động có thể bị phản ứng sẽ mở cửa sổ Cho qua / Thách thức / Chặn.

## 4. Hành động hợp lệ
Thu nhập (+1), Viện trợ (+2), Đảo chính (7 xu, không thể chặn), Thu thuế (+3), Ám sát (3 xu), Tống tiền (tối đa 2 xu), Đổi bài; phản ứng Cho qua, Thách thức, Chặn và Thách thức người chặn.

## 5. Hành động bị cấm
Không Đảo chính khi đang có ≥ 10 xu, Đảo chính dưới 7 xu, Ám sát dưới 3 xu, tự phản ứng hành động của mình.

## 6. Luật đặc biệt & Ngoại lệ
Nếu bị thách thức và chứng minh có nhân vật: kẻ thách thức mất 1 ảnh hưởng, người bị thách trả lá về bộ, xáo và rút lá mới. Nếu bị chặn, chủ lượt hoặc người khác có thể Thách thức người chặn.

## 7. Cách tính điểm
Người sống sót cuối cùng nhận 1 điểm thắng.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Là người cuối cùng còn ít nhất 1 lá ảnh hưởng.
- **Hòa**: Không có hòa.

## 9. Ví dụ minh họa
Hợp lệ: Tuyên bố Công Tước chặn Viện trợ → người xin Viện trợ Thách thức ngược lại Công Tước.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Hết giờ ở cửa sổ phản ứng tự động cho qua để thực thi hành động hoặc hoàn tất chặn.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Các lá ảnh hưởng chưa mất của đối thủ và bộ bài ẩn hoàn toàn phía máy chủ.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=daochinh`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=daochinh`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

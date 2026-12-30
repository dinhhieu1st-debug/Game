# Bài Bịp (`baibip`)

- **Biến thể / Ruleset ID**: `baibip-cheat-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `FULL`
- **Nguồn đối chiếu**: Pagat Cheat / Bullshit — pagat.com/beating/cheat.html
- **Số người chơi**: 2–4
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Chia đều 52 lá. Lần lượt đánh úp 1–4 lá theo thứ tự A→K (có thể nói thật hoặc bịp). Ai cũng có thể bấm Tố Bịp: nói dối thì người đánh ôm cả chồng bài, nói thật thì người tố ôm.

## 2. Cách bắt đầu & Thiết lập
Bộ 52 lá chia đều nhất có thể cho 2–4 người. Bắt đầu từ giá trị A.

## 3. Thứ tự lượt & Quy tắc chi tiết
Lần lượt đánh bài theo vòng ghế, nhưng bất kỳ đối thủ nào cũng có quyền Tố Bịp trong cửa sổ phản ứng.

## 4. Hành động hợp lệ
Đánh úp 1–4 lá từ tay mình theo giá trị yêu cầu, Tố Bịp lượt vừa đánh, hoặc Chấp nhận khi người trước vừa đánh hết bài.

## 5. Hành động bị cấm
Đánh 0 lá hoặc hơn 4 lá, tự tố bài của chính mình, đánh bài không có trên tay.

## 6. Luật đặc biệt & Ngoại lệ
Người đánh hết lá cuối cùng chưa thắng ngay — phải chờ hết cửa sổ tố (đối thủ chấp nhận/tiếp tục hoặc tố sai). Nếu nhiều người cùng tố, máy chủ nhận người hợp lệ đầu tiên.

## 7. Cách tính điểm
Thắng 1 điểm ván.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Hết sạch bài trên tay và không bị tố trúng ở lượt cuối.
- **Hòa**: Không có hòa.

## 9. Ví dụ minh họa
Hợp lệ: Vòng yêu cầu lá 5, đánh úp 2 lá (có thể là 5 thật hoặc lá khác). Không hợp lệ: Tự bấm Tố Bịp lượt mình vừa đánh.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Hết giờ khi người trước đã hết bài thì chốt thắng cho người đó; ngược lại xử lý theo luật hết giờ.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Bài trên tay, chồng bài úp và nội dung thật của lượt đánh úp đều ẩn phía máy chủ cho đến khi có người Tố Bịp.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=baibip`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=baibip`)
- Tình trạng xác minh: **VERIFIED_OFFICIAL**

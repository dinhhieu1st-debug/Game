# Domino · Hội Quán v1

[Tham chiếu giao diện và biến thể](https://dautri.com/domino) · [Nguồn đối chiếu](https://www.pagat.com/domino/line/block.html). Những thông số riêng nêu dưới đây là lựa chọn của dự án.

## Thiết lập, hành động và kết quả

Block hai người. Trộn bộ đôi sáu gồm 28 quân bằng số ngẫu nhiên hệ thống. Chia mỗi người 7 quân kín, để riêng 14 quân, không rút. Người mở có thể đánh quân bất kỳ. Chọn quân rồi chọn trái hoặc phải để ghép đầu cùng số. Máy chủ quyết định chiều xoay. Không ghép được mới có thể bỏ lượt. Hai lượt bỏ liên tiếp hoặc một người đánh hết thì so tổng chấm trên tay. Ai ít hơn thắng và ghi phần chênh lệch, bằng nhau hòa. Trận tại Hội Quán chỉ có một ván. Không áp dụng mốc 100 điểm nhiều ván của Pagat hay bốc quân như Đấu Trí.

## Phòng online

Hai tài khoản vào bằng mã hoặc lời mời bạn bè, cùng sẵn sàng, chủ phòng bắt đầu. Chủ phòng mở ván thứ nhất, sau đó đổi người mở mỗi lần tái đấu. Không được đi thay, đi sau khi có kết quả hoặc gửi lại phiên bản hành động cũ. Mỗi lượt 60 giây. Mất kết nối không dừng đồng hồ, mở lại bằng mã cũ để đồng bộ. Quá giờ xử thua, đầu hàng xử thua. Một người đề nghị hòa, người kia xác nhận hoặc tiếp tục đánh. Cả hai chọn tái đấu và chủ phòng bắt đầu ván mới.

Thắng tự nhiên sau ít nhất 8 lượt và 60 giây có thể nhận 5 xu ảo, tối đa một lần mỗi đối thủ và năm lần tổng cộng trong 24 giờ. Đây là quy tắc thử nghiệm local, không áp dụng ngược cho ván cũ.

## Kiểm chứng

Bộ không trùng, che bài khi gửi API, xoay quân, bỏ sai, khóa, hòa điểm, hết quân. Xem `tests/unit/duels.test.js`, `tests/integration/duel-api.mjs` và `tests/e2e/duel-ui.mjs`.

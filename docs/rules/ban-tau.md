# Bắn Tàu · Hội Quán v1

[Tham chiếu giao diện và biến thể](https://dautri.com/ban-tau) · [Nguồn đối chiếu](https://instructions.hasbro.com/en-us/instruction/Battleship-Classic-Board-Game-Strategy-Game). Những thông số riêng nêu dưới đây là lựa chọn của dự án.

## Thiết lập, hành động và kết quả

Vịnh Bốn Mùa là biến thể do Hội Quán thiết kế. Mỗi vùng biển 8 × 8 có bốn tàu dài 4, 3, 3 và 2. Chọn tàu, đổi ngang hoặc dọc rồi chạm điểm đầu, hoặc dùng đội hình ngẫu nhiên. Cho phép chạm, cấm chồng, xiên, ra ngoài. Hai người có 60 giây để chốt. Hết giờ giữ đội hình máy chủ đã tạo cho người chưa gửi. Khi cả hai chốt, lần lượt chọn ô chưa bắn và nhấn Khai hỏa. Mỗi lượt một phát kể cả trúng. Mỗi ô tàu trúng được một điểm. Đánh trúng toàn bộ 12 ô thắng. Chỉ trả về các ô đã thử và kết quả, không tiết lộ các phần còn lại của tàu đối phương.

## Phòng online

Hai tài khoản vào bằng mã hoặc lời mời bạn bè, cùng sẵn sàng, chủ phòng bắt đầu. Chủ phòng mở ván thứ nhất, sau đó đổi người mở mỗi lần tái đấu. Không được đi thay, đi sau khi có kết quả hoặc gửi lại phiên bản hành động cũ. Mỗi lượt 60 giây. Mất kết nối không dừng đồng hồ, mở lại bằng mã cũ để đồng bộ. Quá giờ xử thua, đầu hàng xử thua. Một người đề nghị hòa, người kia xác nhận hoặc tiếp tục đánh. Cả hai chọn tái đấu và chủ phòng bắt đầu ván mới.

Thắng tự nhiên sau ít nhất 8 lượt và 60 giây có thể nhận 5 xu ảo, tối đa một lần mỗi đối thủ và năm lần tổng cộng trong 24 giờ. Đây là quy tắc thử nghiệm local, không áp dụng ngược cho ván cũ.

## Kiểm chứng

Tràn biên, trùng tàu, khóa trước chốt, che vị trí, bắn lặp, chìm cả hạm đội. Xem `tests/unit/duels.test.js`, `tests/integration/duel-api.mjs` và `tests/e2e/duel-ui.mjs`.

# Cờ Caro · Hội Quán v1

[Tham chiếu giao diện và biến thể](https://dautri.com/caro) · [Nguồn đối chiếu](https://www.jessie-games.com/games/gomoku/rules). Những thông số riêng nêu dưới đây là lựa chọn của dự án.

## Thiết lập, hành động và kết quả

Chủ phòng chọn cạnh 10, 12 hoặc 15 ô. X đi trước. Mỗi bên đánh đúng một ô trống. Dãy ngang, dọc hoặc chéo dài ít nhất năm, kể cả bị chặn hai đầu, được tính thắng và ghi một điểm. Kín bàn chưa phân thắng bại là hòa. Không áp dụng cấm nước Renju hay luật đúng năm. Đây là freestyle, không phải cấu hình xếp hạng Đấu Trí.

## Phòng online

Hai tài khoản vào bằng mã hoặc lời mời bạn bè, cùng sẵn sàng, chủ phòng bắt đầu. Chủ phòng mở ván thứ nhất, sau đó đổi người mở mỗi lần tái đấu. Không được đi thay, đi sau khi có kết quả hoặc gửi lại phiên bản hành động cũ. Mỗi lượt 60 giây. Mất kết nối không dừng đồng hồ, mở lại bằng mã cũ để đồng bộ. Quá giờ xử thua, đầu hàng xử thua. Một người đề nghị hòa, người kia xác nhận hoặc tiếp tục đánh. Cả hai chọn tái đấu và chủ phòng bắt đầu ván mới.

Thắng tự nhiên sau ít nhất 8 lượt và 60 giây có thể nhận 5 xu ảo, tối đa một lần mỗi đối thủ và năm lần tổng cộng trong 24 giờ. Đây là quy tắc thử nghiệm local, không áp dụng ngược cho ván cũ.

## Kiểm chứng

Đặt đè, biên hàng, bốn hướng thắng, đổi bên, từ chối đi sau khi kết thúc. Xem `tests/unit/duels.test.js`, `tests/integration/duel-api.mjs` và `tests/e2e/duel-ui.mjs`.

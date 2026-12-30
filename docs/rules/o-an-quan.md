# Ô Ăn Quan · Hội Quán v1

[Tham chiếu giao diện và biến thể](https://dautri.com/o-an-quan) · [Nguồn đối chiếu](https://viettelstore.vn/tin-tuc/cach-choi-o-an-quan). Những thông số riêng nêu dưới đây là lựa chọn của dự án.

## Thiết lập, hành động và kết quả

Mười ô dân mỗi ô 5 viên, hai đầu mỗi đầu một quan trị giá 5 điểm. Bên dưới đi trước ở ván đầu. Chọn ô dân có quân phía mình và một hướng. Rải lần lượt từng viên. Nếu ô tiếp theo là ô dân có quân thì bốc tiếp. Dừng khi gặp quan có quân ở bước bốc. Nếu gặp ô trống thì ăn ô có quân ngay sau nó và tiếp tục ăn cách ô. Không áp dụng quan non. Hết dân trước lượt thì trừ 5 điểm, rải 1 dân mỗi ô, được ghi nợ điểm trong ván. Hết hai quan thì thu dân hàng mình, dân ở hai đầu còn lại không tính. So điểm, bằng nhau hòa. Điểm nợ không tác động ví.

## Phòng online

Hai tài khoản vào bằng mã hoặc lời mời bạn bè, cùng sẵn sàng, chủ phòng bắt đầu. Chủ phòng mở ván thứ nhất, sau đó đổi người mở mỗi lần tái đấu. Không được đi thay, đi sau khi có kết quả hoặc gửi lại phiên bản hành động cũ. Mỗi lượt 60 giây. Mất kết nối không dừng đồng hồ, mở lại bằng mã cũ để đồng bộ. Quá giờ xử thua, đầu hàng xử thua. Một người đề nghị hòa, người kia xác nhận hoặc tiếp tục đánh. Cả hai chọn tái đấu và chủ phòng bắt đầu ván mới.

Thắng tự nhiên sau ít nhất 8 lượt và 60 giây có thể nhận 5 xu ảo, tối đa một lần mỗi đối thủ và năm lần tổng cộng trong 24 giờ. Đây là quy tắc thử nghiệm local, không áp dụng ngược cho ván cũ.

## Kiểm chứng

Chọn sai hàng, bốc quan, sai hướng, bảo toàn điểm trước thu dân, kết thúc và đổi bên. Xem `tests/unit/duels.test.js`, `tests/integration/duel-api.mjs` và `tests/e2e/duel-ui.mjs`.

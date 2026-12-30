# Rà soát giao diện Hội Quán Bốn Mùa

Phạm vi ngày 30/12/2026 gồm sảnh và chín trò trong workspace. Đây là rà soát giao diện. Chưa kiểm định bảo mật, cân bằng kinh tế hoặc xác nhận toàn bộ bộ luật.

| Mức | Quan sát | Xử lý |
|---|---|---|
| Cao | Màn chắn yêu cầu xoay máy ngăn chơi bài dọc. Chat lấy mất chỗ khi luyện tập. | Bỏ màn chắn, xếp đối thủ theo hàng ngang, thu chat khi vào bàn, ẩn chat khi đấu máy. |
| Cao | Hướng dẫn, cài đặt và đồng hồ có vị trí và kiểu khác nhau. | GameUI quản lý thanh công cụ, hộp thoại cài đặt, hướng dẫn, kiểu trạng thái và đồng hồ ván cục bộ. Giữ đồng hồ do máy chủ điều khiển cho ván online. |
| Vừa | Tên tài khoản và số xu có thể đẩy sảnh ra ngoài màn hình 320 px. | Cho thanh tài khoản xuống dòng và thu gọn tên dài. |
| Vừa | Cần chuyển sang cộng đồng để mời người chơi vào bàn bài. | Dùng lại bộ tìm người và API lời mời trong phòng chờ. |
| Vừa | Màu giờ bên đang đi trên bàn cờ thiếu tương phản sau lần áp dụng token đầu tiên. | Dùng chữ tối trên nền vàng và chữ trắng khi sắp hết giờ. |

## Ranh giới kỹ thuật

- Trang tĩnh tải CSS theo thứ tự, kết thúc bằng `public/css/system.css`. Dùng các biến `--ui-*` cho màu, kích thước, font chữ và thời lượng. CSS từng trò giữ phần bàn, quân, lá bài và hiệu ứng.
- `public/js/game-ui.js` cung cấp `toolbar`, `control`, `chatControl`, `status`, `clock` và biểu tượng SVG. Đăng ký thanh công cụ sau khi tạo phần đầu bàn. Chỉ gắn chat khi người chơi có quyền gửi. Gọi lại bind khi thay DOM của chat. Dừng đồng hồ cục bộ lúc kết thúc hoặc đóng bàn.
- `src/chess/client.js` là nguồn tạo bundle cờ vua. Đổi mã nguồn rồi chạy `npm run check`. Cấu hình đồ họa riêng mở từ cài đặt chung. Tùy chọn âm thanh và giảm chuyển động giao diện được lưu theo trình duyệt.
- Worker, D1, Durable Objects, WebSocket và cách xác định kết quả giữ nguyên. Đợt giao diện ban đầu không cần migration. Đợt bổ sung phòng đối kháng cần 0012 và 0013 cùng binding DUELS. Không có thao tác trên production.

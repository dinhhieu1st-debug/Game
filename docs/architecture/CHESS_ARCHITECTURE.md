# Cờ Vua 3D trong Hội Quán Bốn Mùa

## Phân tích nền tảng

Bản trong workspace có Sâm Bắc, Tiến Lên và bàn Tài Xỉu. Các đường dẫn cũ ở thư mục gốc đã chuyển vào public, src và database. Sảnh bài đọc danh mục rooms từ D1. GameRoom giữ trạng thái riêng, gửi dữ liệu theo ghế qua WebSocket. acceptState, lobby và renderServerTable phụ thuộc vào tay bài, lượt bỏ và trạng thái báo Sâm. Không thấy lời gọi newHand khi khởi động trong app.js hiện tại. Dùng chung các hàm này cho cờ có thể đẩy người chơi trở về bàn bài.

Giao diện giữ showView và tải module chess khi người dùng đã đăng nhập. Đường dẫn #/chess và #/chess/MÃ_PHÒNG có ưu tiên khi khôi phục trang. Chuyển màn hình sẽ đóng socket, dừng đồng hồ hiển thị và engine, hủy quan sát kích thước và giải phóng tài nguyên GPU. Sảnh chỉ tải ảnh đại diện. Các module bài hiện hữu vẫn dùng cơ chế cũ. Static Assets chỉ đọc public/.

## Vòng đời phòng

1. Worker dùng cookie sam_session và kiểm tra tài khoản, nguồn yêu cầu và quyền trước khi chuyển tiếp. Không chuyển cookie sang Durable Object. Tạo phòng bằng POST /api/chess/create hoặc ghép nhanh qua POST /api/chess/quick. Một đối tượng tên queue tuần tự hóa thao tác tìm đối thủ theo thời gian, xếp hạng và khoảng Elo tăng theo thời gian chờ.
2. Mỗi mã phòng có một ChessRoom. D1 chess_rooms làm danh mục, không quyết định nước đi. Mật khẩu được dẫn xuất PBKDF2-SHA256 với mã phòng làm salt và không đưa vào snapshot. Phòng riêng không hiện với người ngoài. Ai có mã vẫn cần mật khẩu nếu chủ phòng đã đặt.
3. GET /api/chess/MÃ trả snapshot cho người đã vào phòng. POST cùng đường dẫn xử lý join, watch, chat, ready, start, move, leave, offer, response, claim, resign. Hai bên cùng sẵn sàng trước khi chủ phòng bắt đầu. Xin đi lại chỉ dành cho giao hữu có cấu hình cho phép. Thống nhất tái đấu sẽ đổi bên và về phòng chờ.
4. WebSocket cùng URL gửi tín hiệu sync, trình duyệt đọc snapshot mới qua HTTP với xác thực session. Không gửi thế cờ bí mật hay lệnh đi qua socket. Khi mất mạng client thử lại theo thời gian tăng dần và đọc đối soát 15 giây một lần. Nhiều tab cùng một tài khoản dùng chung ghế. Phản hồi cũ bị loại theo version và timestamp. Mỗi yêu cầu đi quân cần đúng matchId, version, ghế và lượt. Server tự tính lại nước hợp lệ.
5. Clock lưu số mili giây còn lại, mốc đổi lượt và increment. Khi bắt đầu có khoảng đệm 1,5 giây. Alarm đặt theo thời điểm hết giờ. Mất kết nối không dừng đồng hồ. Phòng chờ hoặc đã xong hết hạn sau 30 phút không có thay đổi, ván không giới hạn hết hạn sau 24 giờ không có thay đổi. Bản ghi kết quả vẫn còn khi phòng bị dọn.
6. Snapshot và cờ pending lưu tại DO trước khi cập nhật D1. Alarm và lần đọc sau thử lại nếu ghi D1 lỗi. chess_matches lưu PGN, snapshot JSON và lý do. chess_moves lưu từng ply. D1 batch ghi kết quả và Elo, UPDATE dùng điều kiện chưa có matchId. Mỗi cặp trận và tài khoản chỉ có một sự kiện Elo. Xếp hạng chung khởi tạo 1200, K = 32, điểm thật 1/0,5/0. Ván online xếp hạng phải có ít nhất hai lượt đi. Điểm kỳ vọng dựa trên Elo tại lúc vào bàn. Không tính ván máy và ván trên cùng thiết bị.

## Luật, hiển thị và máy

- chess.js 1.4.0 kiểm tra nước đi. src/chess/rules.js đối chiếu bốn trường FEN đầu, gồm khả năng bắt qua đường hợp lệ. Ba lần và 50 nước cho quyền yêu cầu, kể cả nước dự định. Năm lần và 75 nước tự hòa sau khi xét chiếu hết.
- Mô hình tự dựng theo mặt tròn xoay, tạo khối theo đường cong và ghép mesh theo vật liệu. Ô a1 có tâm (-3.5, 0, 3.5). Camera, tọa độ và raycast xoay cùng góc nhìn. Bộ nền, khung, 64 ô và quân nằm trong cùng cảnh Three.js. Có bàn Canvas 2D khi WebGL2 không khả dụng.
- Stockfish.js Lite Single chạy trong Web Worker riêng. AI dùng Skill Level, giới hạn thời gian và độ sâu. Mọi nước máy phải qua kiểm tra lại. Hủy worker khi rời màn hình hoặc đi lại. Gợi ý trong ván chỉ có ở chế độ cục bộ. Phân tích sau ván không ảnh hưởng đến kết quả.
- Cài đặt dùng chess.options. Lịch sử cục bộ tách theo tài khoản, tối đa 40 ván và một ván đang chơi trên thiết bị. Xóa dữ liệu trình duyệt sẽ xóa các bản này.

## Bản đồ mã nguồn

| Thành phần | Tệp |
| --- | --- |
| Luật, đồng hồ, ký hiệu | src/chess/rules.js |
| UI, phiên chơi, replay, mạng | src/chess/client.js |
| Quân, bàn và tương tác | src/chess/models.js, src/chess/board.js |
| Âm thanh và Stockfish | src/chess/engine.js |
| Worker API và DO | src/server/chess.js, src/worker.js |
| Bản dựng, ảnh sảnh | scripts/build-chess.js, scripts/chess-preview.mjs, public/chess/ |
| Giao diện và định tuyến | public/css/chess.css, public/index.html, public/js/app.js |
| SQL | database/migrations/0011_chess.sql, database/schema.sql |
| Kiểm thử | tests/unit/chess.test.js, tests/e2e/chess-browser.mjs, tests/integration/local-api.mjs |

Các tệp tích hợp khác gồm package.json, package-lock.json, scripts/check-assets.js, wrangler.jsonc, public/_headers và .github/workflows/ci.yml. public/js/admin-ui.js và src/server/admin.js kiểm tra quyền qua /api/admin/access để tránh gọi overview bằng tài khoản thường. Các kiểm tra quyền phía máy chủ của admin vẫn được áp dụng.

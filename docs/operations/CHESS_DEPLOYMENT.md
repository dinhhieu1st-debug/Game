# Vận hành Cờ Vua 3D

## Chạy trên máy

Dùng Node.js 22 trở lên, npm và Wrangler 4. Thử nghiệm trên Windows dùng Edge. Các lệnh dưới đây chạy trong PowerShell ở thư mục dự án. Cổng 8792 được cố định trong bài kiểm thử để tránh gửi dữ liệu thử tới trang thật.

~~~powershell
npm ci
npm run check
npm test
npx wrangler d1 execute game-db --local --persist-to "$env:TEMP/chess-dec28" --file database/schema.sql
npx wrangler dev --local --port 8792 --persist-to "$env:TEMP/chess-dec28"
~~~

Lệnh schema chỉ dành cho D1 cục bộ mới. Khi đã có schema cũ, dùng riêng database/migrations/0011_chess.sql thay cho database/schema.sql. Không chạy lại các bản 0001–0010. Tất cả các bảng cờ được tạo theo kiểu IF NOT EXISTS.

Mở http://127.0.0.1:8792/ và vào Cờ Vua 3D. Khi thay đổi src/chess, chạy lại npm run build:chess và tải lại trang. Tạo lại ảnh sảnh bằng node scripts/chess-preview.mjs với Edge hỗ trợ WebGL2.

## Hai tài khoản

1. Mở hai hồ sơ trình duyệt tách biệt, chẳng hạn một cửa sổ thường và một cửa sổ riêng tư. Đăng ký hai tên khác nhau. Chọn Để sau hoặc nhận quà để đóng hộp thoại.
2. A chọn Tạo phòng, màu trắng, 5+3, xếp hạng, công khai. B chọn Vào phòng rồi chọn đúng tên hoặc dán mã. Phòng riêng cần mã, phòng có mật khẩu cần nhập đúng mật khẩu.
3. Cả hai chọn Sẵn sàng. A bấm Bắt đầu. Chờ đồng hồ khởi động. Đi lần lượt f2-f3, e7-e5, g2-g4 và d8-h4. Có thể tải lại trang sau nước thứ hai. Đen chiếu hết. Kiểm tra kết quả ở Lịch sử, Xếp hạng và mở lại PGN.
4. Để tái đấu, đề nghị đổi màu và xác nhận ở màn hình bên kia. Nếu thử người xem, bật Cho xem ở bước 2 và dùng tài khoản thứ ba.
5. Muốn thử đồng hồ, chọn 1+0 và để trắng hết giờ. Rời giao diện chưa phải là đầu hàng. Phiên online vẫn chạy kể cả khi đóng tab.

Các lệnh tự động sau tự tạo tài khoản trong D1 local. Kiểm thử trình duyệt ghi ảnh vào docs/chess.

~~~powershell
node tests/integration/local-api.mjs --timeout
node tests/e2e/chess-browser.mjs --online
node tests/e2e/chess-browser.mjs --online --webgl
node tests/e2e/chess-browser.mjs
node tests/e2e/chess-browser.mjs --board
npx wrangler deploy --dry-run
~~~

Nếu chạy các lệnh liên tục chạm giới hạn đăng ký, đợi hết cửa sổ 60 giây. Các bài dùng Playwright chọn kênh msedge và SwiftShader cho môi trường không có GPU. Đảm bảo đã cài Edge. Gói WebAssembly đơn luồng không yêu cầu SharedArrayBuffer. Giữ Content-Security-Policy trong cả public/_headers và src/worker.js với worker-src self và wasm-unsafe-eval. Kiểm tra nguồn WebSocket khi đổi tên miền.

## Phát hành khi chủ dự án quyết định

Lần triển khai mã nguồn này chỉ kiểm tra local và đóng gói thử. Binding D1 hiện tại trỏ đến game-db thật. Dùng cấu hình riêng và database khác cho staging. Không sao chép mã định danh D1 thật sang staging.

- Ghi lại phiên bản Worker đang hoạt động và lưu bản sao D1 theo [hướng dẫn sao lưu](BACKUP_RESTORE.md). Thử khôi phục trên D1 tách biệt.
- Chạy npm ci, npm run check, npm test. Kiểm tra đường dẫn /chess/stockfish-source.tar.gz, các tệp license và .wasm. Cập nhật mã nguồn tương ứng nếu đổi bản Stockfish.
- Chỉ khi được phép phát hành, áp dụng đúng tệp SQL bổ sung trên database đích rồi deploy từ thư mục gốc. Không dùng lệnh áp dụng hàng loạt nếu lịch sử migrations của môi trường chưa được đối chiếu.

~~~powershell
npx wrangler d1 execute game-db --remote --file database/migrations/0011_chess.sql
npx wrangler deploy
~~~

wrangler.jsonc giữ nguyên các binding và migration v1–v3, thêm CHESS và v4 cho ChessRoom SQLite. SQL 0011 và migration Durable Object là hai cơ chế riêng. Kiểm tra /api/health, đăng nhập, sảnh Sâm, tạo phòng cờ, WebSocket, đồng hồ và Elo trước khi mở rộng sử dụng.

## Khôi phục

Dừng tiếp nhận ván mới, chờ các ván cần giữ kết thúc và sao lưu D1. Trước khi v4 được áp dụng, có thể quay về bản Worker đã xác minh trước thay đổi. Sau khi đã áp dụng v4, không giả định Cloudflare cho phép rollback qua migration Durable Object. Dùng bản tương thích vẫn giữ class ChessRoom, binding CHESS và lịch sử migration v4, khôi phục giao diện cũ, tắt đường vào cờ và phát hành lại. Không xóa namespace, hạ schema, hoặc ghi đè tài khoản bằng bản sao cũ. Các bảng chess_* độc lập có thể giữ nguyên. Nếu cần phục hồi dữ liệu, thử trước trong môi trường tách biệt và đối soát các thay đổi sau thời điểm sao lưu.

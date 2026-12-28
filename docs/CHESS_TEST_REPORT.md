# Kết quả kiểm thử Cờ Vua 3D

Thử nghiệm cục bộ trên Windows với Wrangler, D1 local và Edge qua Playwright. Trình duyệt dùng SwiftShader cho WebGL2. Tài khoản thử chỉ được tạo trên máy. Xem [cách chạy và thử với hai tài khoản](CHESS_DEPLOYMENT.md) và [kiến trúc, tính năng](CHESS_ARCHITECTURE.md).

## Kết quả thực tế

| Lệnh | Quan sát |
| --- | --- |
| npm run check | Qua kiểm tra TypeScript của phần bài, tạo bundle và kiểm tra tài nguyên |
| npm test | 12/12 qua, có kiểm tra FEN còn quyền nhập thành nhưng thiếu xe |
| npm audit --audit-level=moderate | npm báo 0 lỗ hổng đã biết |
| git diff --check | Mã thoát 0, chỉ áp dụng cho phần Git theo dõi |
| npx wrangler deploy --dry-run | Đóng gói thành công, có CHESS, DB và các binding cũ. Chưa phát hành |
| node tests/local-api.mjs | Qua đăng nhập, chia bài Sâm, đánh, đồng bộ, bỏ lượt và rời bàn. Phòng cờ kiểm tra mật khẩu, người xem, sai lượt, gửi lặp, hoàn tác, hòa và ghép trận |
| node tests/local-api.mjs --timeout | Chờ đủ một phút, nhận thông báo hết giờ từ máy chủ và đọc lại kết quả |
| node tests/chess-browser.mjs | Bàn 3D khởi tạo, Stockfish phản hồi nước đi |
| node tests/chess-browser.mjs --board | Chọn quân, kéo thả, bắt quân, góc nhìn từ trên, biểu đồ phân tích ở độ sâu 14, phong cấp, chiếu và thoát bàn. Dùng thế cờ dựng sẵn cho phong cấp |
| node tests/chess-browser.mjs --online và thêm --webgl | Hai phiên trình duyệt độc lập, thử cả Canvas và WebGL. Kiểm tra chat, mất mạng một bên rồi tải lại, chiếu hết, Elo và tái đấu đổi màu |

Đã chạy schema và migration 0011 trên D1 local. Truy vấn sau ván chiếu hết xác nhận có bốn nửa nước đi và dữ liệu Elo. Không đo tải đồng thời ở quy mô lớn.

## Ảnh từ trình duyệt

[Sảnh chung](chess/home.png) · [Sảnh cờ](chess/lobby.png) · [Máy tính](chess/desktop.png) · [Điện thoại](chess/mobile.png)

[Chọn quân](chess/selected.png) · [Bắt quân](chess/capture.png) · [Từ trên](chess/top.png) · [Phong cấp](chess/promotion.png) · [Chiếu](chess/check.png) · [Chiếu hết](chess/mate.png)

Không phát hiện tràn ngang toàn trang tại chiều rộng 320, 360, 390, 768, 844 và 1920 px. Ảnh laptop ở 1366 × 768. Các kích thước di động được mô phỏng trên Edge.

## Tệp trong phạm vi nâng cấp

Các đường dẫn dưới đây tính từ cấu trúc workspace lúc bắt đầu thêm cờ. Workspace đã có thay đổi chưa commit.

- Mã mới trong src/chess gồm board.js, client.js, engine.js, models.js và rules.js. Phòng máy chủ ở src/server/chess.js. Giao diện ở public/css/chess.css.
- Thêm database/migrations/0011_chess.sql, scripts/build-chess.js, scripts/chess-preview.mjs, tests/chess.test.js, tests/local-api.mjs và tests/chess-browser.mjs.
- Thêm public/chess gồm client.js, preview.webp, stockfish-17.1-lite-single-03e3232.js, stockfish-17.1-lite-single-03e3232.wasm, stockfish-source.tar.gz, stockfish-LICENSE.txt, chess.js-LICENSE.txt và three-LICENSE.txt.
- Thêm THIRD_PARTY_NOTICES.md, docs/CHESS_ARCHITECTURE.md, docs/CHESS_DEPLOYMENT.md, docs/CHESS_TEST_REPORT.md và 10 ảnh liên kết ở trên.
- Cập nhật README.md, package.json, package-lock.json, .github/workflows/ci.yml, wrangler.jsonc, database/schema.sql, src/worker.js, public/index.html, public/js/app.js, public/_headers và scripts/check-assets.js.

Phiên bản cài đặt gồm chess.js 1.4.0, three 0.180.0, stockfish 17.1.0, playwright 1.66.1, ws 8.23.4, esbuild 0.28.2 và typescript 5.9.3. Hình học quân cờ được tạo bằng mã trong models.js. Xem [nguồn và giấy phép](../THIRD_PARTY_NOTICES.md).

## Giới hạn và kiểm tra còn thiếu

- Chưa thử thiết bị cảm ứng thật, Safari, Firefox, FPS trên GPU yếu, khởi động lại Durable Object, staging hay production. Kịch bản mất mạng có tải lại trang. Chưa xác minh mọi đường tự kết nối lại.
- Nhận diện thế chết và khả năng chiếu hết khi hết giờ dựa trên vật chất còn lại. Chưa bao phủ mọi thế bị khóa theo luật FIDE.
- Các mốc thời gian dùng chung Elo. Phạm vi ghép được xét khi có yêu cầu tìm trận. Chưa kiểm thử cập nhật Elo đồng thời từ nhiều phòng của cùng tài khoản.
- Mời bằng liên kết hoặc mã phòng. Chưa có thông báo riêng tới bạn bè. Lịch sử chơi trên máy lưu theo trình duyệt, tối đa 40 ván và một ván đang chơi. Phân tích ngắn của engine chỉ mang tính tham khảo.
- Khi mất WebGL, bàn chuyển sang Canvas. Có thể chọn lại 3D trong cài đặt. Chưa thử thao tác này trên thiết bị thật.

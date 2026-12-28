# Thành phần bên thứ ba của Cờ Vua 3D

| Thành phần | Nguồn | Giấy phép phân phối |
| --- | --- | --- |
| Three.js 0.180.0, RoundedBoxGeometry, RoomEnvironment, BufferGeometryUtils | [mrdoob/three.js r180](https://github.com/mrdoob/three.js/tree/r180) | [MIT](public/chess/three-LICENSE.txt) |
| chess.js 1.4.0 | [jhlywa/chess.js](https://github.com/jhlywa/chess.js/tree/v1.4.0) | [BSD-2-Clause](public/chess/chess.js-LICENSE.txt) |
| Stockfish.js 17.1.0 Lite Single | [Nathan Rugg, Chess.com và các tác giả Stockfish](https://github.com/nmrugg/stockfish.js/tree/602fd7e1a571a2be71f242942db90483731f2a1f) | [GPL v3](public/chess/stockfish-LICENSE.txt) |

## Stockfish

Hai tệp stockfish-17.1-lite-single-03e3232.js và .wasm được sao chép nguyên bản từ gói npm stockfish 17.1.0. Engine chạy trong Web Worker riêng, giao tiếp qua UCI. Không ghép mã engine vào bundle giao diện.

Cùng nơi tải tệp nhị phân có [mã nguồn](public/chess/stockfish-source.tar.gz) tại /chess/stockfish-source.tar.gz. Bản lưu được tạo từ commit 602fd7e1a571a2be71f242942db90483731f2a1f của nmrugg/stockfish.js, bỏ các bản WASM, JS đã biên dịch và thư mục ví dụ. Bản đầy đủ có tại [kho nguồn chính xác](https://codeload.github.com/nmrugg/stockfish.js/tar.gz/602fd7e1a571a2be71f242942db90483731f2a1f). Xem README, AUTHORS, Copying.txt và build.js trong gói nguồn để biết tác giả, công cụ Emscripten, tham số --lite và --single-threaded. Mạng NNUE của Linmiao Xu và cộng tác viên được ghi trong đầu tệp JS, [nn-9067e33176e8](https://tests.stockfishchess.org/nns?network_name=nn-9067e33176e8). Giữ nguyên liên kết nguồn, văn bản GPL, thông báo tác giả khi phân phối lại. Khi thay phiên bản, cập nhật đồng thời source và binary tương ứng.

## Tài nguyên tự tạo

Bàn cờ, sáu mẫu quân, bản đồ vân, nhãn tọa độ và ảnh preview.webp được tạo bằng src/chess/models.js và scripts/chess-preview.mjs. Không tải mô hình, ảnh hay âm thanh thương mại bên ngoài. Web Audio tổng hợp âm hiệu trong src/chess/engine.js. Ký tự cờ chỉ dùng cho chế độ 2D và biểu tượng điều hướng.

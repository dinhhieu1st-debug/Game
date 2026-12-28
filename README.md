# Hội Quán Bốn Mùa

Cờ Vua 3D, Sâm Bắc, Tiến Lên Miền Nam và Tài Xỉu sử dụng xu ảo, không quy đổi. Worker xử lý API, D1 lưu dữ liệu và Durable Objects đồng bộ phòng chơi.

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| public/ | Toàn bộ tài nguyên tĩnh Cloudflare phục vụ |
| public/css/ | 9 nhóm CSS theo thứ tự trong index.html |
| public/js/ | Giao diện, điều hướng và sự kiện trình duyệt |
| public/assets/ | Bộ bài SVG, biểu tượng và game-engine.js do esbuild tạo |
| src/worker.js | Điểm vào Cloudflare Worker |
| src/game/ | Engine TypeScript và luật chơi |
| src/chess/ | Luật, giao diện, bàn Three.js và Stockfish |
| public/chess/ | Bundle, WebAssembly, ảnh và giấy phép |
| src/server/ | API, tài khoản, phòng và nghiệp vụ |
| database/migrations/ | Lịch sử thay đổi D1. Giữ nguyên thứ tự và tên tệp |
| scripts/ | Công cụ tạo bundle cho trình duyệt |
| docs/ | Luật chơi, đặc tả và hướng dẫn vận hành |

## Phát triển

Dùng Node.js 22 trở lên. Với D1 cục bộ mới, chạy từ thư mục gốc

~~~sh
npm ci
npm run check
npx wrangler d1 execute game-db --local --file database/schema.sql
npx wrangler dev --local --port 8791
~~~

Không áp dụng lại schema khởi tạo cho cơ sở dữ liệu đã có dữ liệu.

## Kiểm tra và phát hành

- `npm run check` kiểm tra TypeScript, tạo bundle, kiểm tra cú pháp JavaScript và đường dẫn tài nguyên.
- `npx wrangler deploy --dry-run` kiểm tra đóng gói Worker.
- Chạy `npm test` để kiểm tra luật cờ. Các bộ cũ dùng Vitest được lưu riêng.
- Kiểm tra binding trong wrangler.jsonc trước khi dùng `npx wrangler deploy`. Sau phát hành, kiểm tra /api/health và các tài nguyên trong public/.

## Cờ Vua 3D

Vào sảnh → Cờ Vua 3D hoặc mở `/#/chess` sau khi đăng nhập. Với D1 cũ, chỉ thêm migration 0011_chess.sql. Không tạo lại CSDL. Xem [kiến trúc](docs/CHESS_ARCHITECTURE.md), [cài đặt và triển khai](docs/CHESS_DEPLOYMENT.md), [kết quả kiểm thử](docs/CHESS_TEST_REPORT.md) và [giấy phép](THIRD_PARTY_NOTICES.md).

## Tài liệu

- [Luật chơi](docs/games/GAME_RULES.md)
- [Cơ sở dữ liệu](docs/architecture/DATABASE_SCHEMA.md)
- [Sao lưu và khôi phục](docs/operations/BACKUP_RESTORE.md)
- [Triển khai](docs/operations/DEPLOYMENT_GUIDE.md)

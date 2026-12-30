# Hội Quán Bốn Mùa

Nền tảng **31 trò chơi trực tuyến** sử dụng xu và điểm ảo (không quy đổi tài chính), xây dựng trên **Cloudflare Workers + D1 + 5 Durable Objects** (`GameRoom`, `RoomLobby`, `TaiXiuRoom`, `ChessRoom`, `DuelRoom`).

## Danh mục 31 Trò Chơi

- **4 Trò chơi Chính**: Cờ Vua 3D (Three.js + Stockfish 17.1 WASM), Sâm Bắc (`sam-bac-v2`), Tiến Lên Miền Nam (`tienlen-mien-nam-v2`), Tài Xỉu (bàn chung toàn server 18+).
- **5 Trò Đối kháng**: Cờ Tướng (WXF), Bắn Tàu (8×8), Cờ Ca Rô, Ô Ăn Quan, Domino.
- **19 Trò Chiến thuật, Board Game, Bài & Giải trí**: Cờ Tỷ Phú, Cờ Cá Ngựa, Khai Hoang, Lãnh Địa, Ma Sói, Loạn Triều, Poker (Texas Hold'em), Elementia, Bài Bịp, Mèo Nổ, Đảo Chính, Scoundrel, Bi-a lỗ (8-Ball), Bowling, Nối Từ, Gián Điệp, Hồ Sơ Mật, Họa Thánh, Bát Trận.
- **3 Trò Sân trường (cùng thiết bị, không dùng xu)**: Oẳn tù tì, Nhảy dây, Lật hình.

## Phát triển & Kiểm thử Local

Yêu cầu Node.js `>= 22`:

```bash
npm ci
npm run check
npm test
```

Khởi tạo D1 cục bộ (chỉ chạy 1 lần cho môi trường mới) và chạy server local:

```bash
npx wrangler d1 execute game-db --local --file database/schema.sql
npx wrangler dev --local --port 8792
```

Chạy kiểm thử Integration, E2E, Full-Match và Visual Audit (khi server local đang chạy ở `8792`):

```bash
npm run test:integration
npm run test:full-match
npm run test:duels
npm run test:ui
npm run test:chess
npm run test:visual
```

## Tổ chức dự án

| Thư mục | Nội dung |
| --- | --- |
| `src/`, `public/`, `database/` | Worker và engine, tài nguyên web, schema và migration |
| `scripts/` | Build, kiểm tra tài nguyên, xử lý ảnh và dọn kết quả chạy |
| `tests/unit/`, `tests/integration/` | Luật chơi, API, WebSocket và các ván tích hợp |
| `tests/e2e/`, `tests/visual/`, `tests/helpers/` | Luồng trình duyệt, kiểm tra giao diện theo phiên bản và tiện ích dùng chung |
| `docs/architecture/`, `docs/operations/` | Kiến trúc, triển khai, sao lưu và phục hồi |
| `docs/games/`, `docs/rules/` | Tài liệu engine và luật từng trò |
| `docs/reports/`, `docs/releases/` | Báo cáo kỹ thuật và hồ sơ theo phiên bản |
| `artifacts/qa/` | Ảnh, JSON và thư viện ảnh HTML do test tạo trên máy, không đưa vào Git |

Sau khi cài thư viện, chạy `npm run build` để tạo bundle và bản chạy Stockfish trong `public/`. Wrangler cũng chạy bước này trước khi khởi động hoặc triển khai. Giữ các giấy phép và gói nguồn đi kèm Stockfish.

Chạy `npm run clean` để xóa kết quả QA, coverage và báo cáo trình duyệt. Lệnh giữ nguyên mã nguồn, dữ liệu Wrangler, ảnh bìa, tệp chạy web và bản lưu cục bộ trong `artifacts/archive/`. Các đường dẫn ảnh trong báo cáo cũ ghi nhận lần chạy tại thời điểm lập báo cáo.

## Tài liệu

- [Nghiệm thu V2](docs/releases/v2/FINAL_ACCEPTANCE.md) & [Ma trận 31 trò chơi](docs/releases/v2/GAME_MATRIX.md)
- [Kiểm toán Baseline V2](docs/releases/v2/BASELINE_AUDIT.md) & [Tiến độ](docs/releases/v2/PROGRESS.md)
- [Luật chơi chuẩn](docs/GAME_RULES.md) · [Design System](docs/architecture/DESIGN_SYSTEM.md)
- [Bảo mật](docs/reports/SECURITY_REPORT.md) · [Hiệu năng](docs/reports/PERFORMANCE_REPORT.md) · [Triển khai & Rollback](docs/operations/DEPLOYMENT.md)

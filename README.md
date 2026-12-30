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

## Tài liệu

- [Nghiệm thu V2](docs/v2/FINAL_ACCEPTANCE.md) & [Ma trận 31 trò chơi](docs/v2/GAME_MATRIX.md)
- [Kiểm toán Baseline V2](docs/v2/BASELINE_AUDIT.md) & [Tiến độ](docs/v2/PROGRESS.md)
- [Luật chơi chuẩn](docs/GAME_RULES.md) · [Design System](docs/DESIGN_SYSTEM.md)
- [Bảo mật](docs/SECURITY_REPORT.md) · [Hiệu năng](docs/PERFORMANCE_REPORT.md) · [Triển khai & Rollback](docs/DEPLOYMENT.md)

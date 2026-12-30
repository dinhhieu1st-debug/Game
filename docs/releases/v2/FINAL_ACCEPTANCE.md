# Báo cáo Nghiệm thu Cuối cùng (V2.0) — Hội Quán Bốn Mùa

Ngày nghiệm thu: 30/12/2026

## 1. Kết quả Kiểm thử Toàn Hệ thống (0 FAIL, 0 SKIP)

| Loại kiểm thử | Script / Lệnh | PASS | FAIL | SKIP |
|---|---|---:|---:|---:|
| TypeScript + Build + Assets | `npm run check` | 1 | 0 | 0 |
| Unit + Inventory (31 games) | `npm test` | 52 | 0 | 0 |
| Integration API (Auth, Sâm, Cờ Vua) | `node tests/integration/local-api.mjs` | 1 | 0 | 0 |
| Integration WS (5 Đối kháng) | `node tests/integration/duel-api.mjs` | 5 | 0 | 0 |
| Integration WS + Reconnect + Replay (19 Hub) | `node tests/integration/full-match-hub.mjs` | 19 | 0 | 0 |
| E2E Sân trường (5 trò, 2 widths) | `node tests/e2e/yard.mjs` | 1 | 0 | 0 |
| E2E DuelRoom UI (4 trò, 2 browser) | `node tests/e2e/duel-ui.mjs` | 1 | 0 | 0 |
| E2E Phòng bài + Chat (2 browser) | `node tests/e2e/room-ui.mjs` | 1 | 0 | 0 |
| E2E Responsive UI (7 widths, 10 screens) | `node tests/e2e/ui.mjs` | 1 | 0 | 0 |
| E2E Cờ Vua 3D WebGL + Stockfish | `node tests/e2e/chess-browser.mjs --board` | 1 | 0 | 0 |
| Visual + Stability Audit V2 (15 viewports, 24 artworks, 20 cycles, broken images) | `node tests/visual/visual-audit.mjs` | 1 | 0 | 0 |

## 2. Kết quả Tối ưu Tài nguyên & Hiệu năng

- **12 lá bài SVG J/Q/K (`public/assets/cards/*[JQK].svg`)**:
  - Trước: `5.766.630` bytes (~5,50 MiB).
  - Sau: `3.069.884` bytes (~2,93 MiB) — **giảm 47%** (`-2,70 MiB`) bằng `scripts/optimize-cards-svg.mjs`, giữ nguyên độ sắc nét vector và xác minh `BROKEN_IMAGES: []` bằng Playwright.
- **24 Artwork GameCard mới (`public/js/game-artwork.js`)**: tổng kích thước chỉ ~8,5 KiB cho toàn bộ 24 trò chơi, 0 HTTP request ngoài, tuân thủ CSP 100%.
- **Kiểm thử ổn định chuyển màn hình**: 20 chu kỳ liên tiếp `Sảnh/Luyện tập ↔ Bàn chơi` hoàn tất không lỗi JS, không rò rỉ timer bot (`stopPractice()`).

## 3. Giới hạn Môi trường Ghi nhận Trung thực

- **Đa trình duyệt & Thiết bị thật**: Tất cả test trình duyệt chạy trên Playwright Chromium (Windows). Chưa có Firefox, WebKit (Safari), thiết bị iOS/Android thật và chưa chạy Lighthouse/axe-core định lượng trên HTTPS.
- **Ma trận E2E UI 19 Hub Games trên Mobile**: 19 Hub Games đã PASS 100% kiểm thử online WebSocket + Reconnect + Privacy + Replay qua `full-match-hub.mjs` và hiển thị GameCard + Game Detail trên 15 viewport, nhưng chưa chạy kịch bản click từng ô UI trong bàn chơi trên trình duyệt cho từng trò trong 19 trò này (được đánh dấu `UNVERIFIED` ở cột Mobile trong `docs/releases/v2/GAME_MATRIX.md`).

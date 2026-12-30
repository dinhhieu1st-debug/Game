# Hội Quán Bốn Mùa

Nền tảng **31 trò chơi trực tuyến** sử dụng xu và điểm ảo giải trí (không quy đổi tài chính), vận hành theo kiến trúc **Server-Authoritative Multiplayer** trên **Cloudflare Workers + D1 + 5 Durable Objects** (`GameRoom`, `RoomLobby`, `TaiXiuRoom`, `ChessRoom`, `DuelRoom`).

- **Production**: https://ame.dinhhieu1st.workers.dev/
- **Repository**: https://github.com/dinhhieu1st-debug/Game

---

## Danh mục 31 Trò Chơi (7 Nhóm)

| Nhóm | Trò chơi | Số lượng |
| --- | --- | ---: |
| **Cờ & Đấu trí** | Cờ Vua 3D (FIDE + Stockfish 17.1 WASM), Cờ Tướng (WXF), Cờ Ca Rô, Ô Ăn Quan, Domino | 5 |
| **Game bài** | Sâm Bắc (`sam-bac-v2`), Tiến Lên Miền Nam (`tienlen-mien-nam-v2`), Poker (Texas Hold'em), Elementia, Bài Bịp, Mèo Nổ, Scoundrel | 7 |
| **Board Game** | Cờ Tỷ Phú, Cờ Cá Ngựa (chuồng 6 bậc), Khai Hoang, Lãnh Địa, Bát Trận | 5 |
| **Suy luận & Nhập vai** | Ma Sói (5–14 người), Loạn Triều, Đảo Chính, Gián Điệp, Hồ Sơ Mật (3 người hợp tác / 4–6 người 2 đội) | 5 |
| **Thể thao & Đối kháng** | Bi-a lỗ 8-Ball (vật lý server), Bowling (10 frame chuẩn USBC), Bắn Tàu (8×8) | 3 |
| **Giải trí & Tuổi thơ** | Nối Từ (tiếng Việt NFC), Họa Thánh (vẽ & đoán), Oẳn tù tì, Nhảy dây, Lật hình | 5 |
| **Khu vực 18+** | Tài Xỉu (bàn chung toàn server, xu ảo giải trí, Provably Fair HMAC-SHA256) | 1 |

Toàn bộ 31 trò chơi dùng chung nguồn cấu hình luật duy nhất ([public/js/rulesets.js](public/js/rulesets.js)) và hộp thoại **Luật chơi** 2 mức (Hướng dẫn nhanh / Luật đầy đủ) trên cả điện thoại và máy tính.

---

## Phát triển & Kiểm thử Local

Yêu cầu **Node.js >= 22**:

```bash
npm ci
npm run check
npm run test:v22
```

Khởi tạo D1 cục bộ (chỉ cần chạy 1 lần cho môi trường mới) và chạy máy chủ local:

```bash
npx wrangler d1 execute game-db --local --file database/schema.sql
npx wrangler dev --local --port 8792
```

Chạy kiểm thử trọn ván online, tích hợp, giao diện và sinh báo cáo (khi máy chủ local đang chạy tại `8792`):

```bash
npm run test:v22:full-match   # Chơi trọn ván tự nhiên 28 game online + đồng bộ + reconnect + rematch
npm run test:responsive       # Ma trận giao diện 31 game × 7 cỡ màn hình (217 tổ hợp)
npm run test:integration      # Kiểm thử API & phòng đấu local
npm run test:ui               # Kiểm thử E2E trình duyệt
npm run report:v22            # Sinh 31 file luật & dashboard QA (artifacts/v2.2/index.html)
npm run clean                 # Dọn tệp tạm QA & báo cáo sinh tự động
```

Chạy kiểm thử riêng từng trò chơi:

```bash
npm run test:rules -- --game=chess
npm run test:v22:full-match -- --game=sam
```

Triển khai lên Cloudflare Workers:

```bash
npx wrangler deploy
```

---

## Tổ chức Thư mục

| Thư mục / Tệp | Vai trò |
| --- | --- |
| `src/` | Worker entrypoint (`worker.js`), Durable Objects (`src/server/`), engine Cờ Vua (`src/chess/`) và engine Sâm/Tiến Lên TypeScript (`src/game/`) |
| `public/` | Giao diện web, 31 ruleset (`public/js/rulesets.js`), engine & UI các trò chơi (`public/js/games/`), CSS & ảnh bìa 3D WebP |
| `database/` | Schema SQLite/D1 (`schema.sql`) và các migration tuần tự (`database/migrations/`) |
| `scripts/` | Script build (`build-game-engine.js`, `build-chess.js`), kiểm tra tài nguyên (`check-assets.js`), dọn dẹp (`clean.mjs`) và sinh báo cáo V2.2 |
| `tests/` | Kiểm thử `unit/`, `integration/`, `e2e/`, `visual/` và bộ kiểm thử V2.2 (`tests/v2.2/`) |
| `docs/` | Kiến trúc (`architecture/`), vận hành (`operations/`), luật chi tiết 31 trò & nghiệm thu (`v2.2/`) |
| `THIRD_PARTY_NOTICES.md` | Giấy phép và thông báo mã nguồn mở đi kèm (Stockfish, chess.js, Three.js) |

> Lưu ý: Các tệp bundle (`public/assets/game-engine.js`, `public/chess/client.js`, Stockfish JS/WASM) được tạo tự động bởi `npm run build` (không cần commit thủ công). Giữ nguyên các tệp giấy phép và gói nguồn Stockfish trong `public/chess/`.

---

## Tài liệu chính

- **Nghiệm thu & Ma trận 31 trò (V2.2)**: [FINAL_ACCEPTANCE.md](docs/v2.2/FINAL_ACCEPTANCE.md) · [RULE_TEST_MATRIX.md](docs/v2.2/RULE_TEST_MATRIX.md) · [KNOWN_ISSUES.md](docs/v2.2/KNOWN_ISSUES.md)
- **Tổng hợp luật & Nguồn đối chiếu**: [GAME_RULES_MASTER.md](docs/v2.2/GAME_RULES_MASTER.md) · [RULE_SOURCES.md](docs/v2.2/RULE_SOURCES.md) · `docs/v2.2/rules/<gameId>.md`
- **Kiến trúc Multiplayer & Đồng bộ**: [MULTIPLAYER_ARCHITECTURE.md](docs/v2.2/MULTIPLAYER_ARCHITECTURE.md) · [STATE_SYNC_REPORT.md](docs/v2.2/STATE_SYNC_REPORT.md) · [PRIVATE_STATE_REPORT.md](docs/v2.2/PRIVATE_STATE_REPORT.md) · [ECONOMY_REPORT.md](docs/v2.2/ECONOMY_REPORT.md)
- **Thiết kế & Vận hành**: [DESIGN_SYSTEM.md](docs/architecture/DESIGN_SYSTEM.md) · [SECURITY_REPORT.md](docs/reports/SECURITY_REPORT.md) · [DEPLOYMENT.md](docs/operations/DEPLOYMENT.md)

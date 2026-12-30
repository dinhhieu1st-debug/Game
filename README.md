# Hội Quán Bốn Mùa

Nền tảng **31 trò chơi trực tuyến** sử dụng xu và điểm ảo giải trí (không quy đổi tài chính), vận hành theo kiến trúc **Server-Authoritative Multiplayer** trên **Cloudflare Workers + D1 + 5 Durable Objects** (`GameRoom`, `RoomLobby`, `TaiXiuRoom`, `ChessRoom`, `DuelRoom`).

- **Production**: https://ame.dinhhieu1st.workers.dev/
- **Repository**: https://github.com/dinhhieu1st-debug/Game

---

## Danh mục 31 Trò Chơi (7 Nhóm)

| Nhóm | Trò chơi | Số lượng |
| --- | --- | ---: |
| **Cờ & Đấu trí** | Cờ Vua 3D (FIDE + Stockfish 17.1 WASM), Cờ Tướng (WXF), Cờ Ca Rô, Ô Ăn Quan, Domino | 5 |
| **Game bài** | Sâm Bắc, Tiến Lên Miền Nam, Poker (Texas Hold'em), Elementia, Bài Bịp, Mèo Nổ, Scoundrel | 7 |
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
npm test
```

Khởi tạo D1 cục bộ (chỉ cần chạy 1 lần cho môi trường mới) và chạy máy chủ local:

```bash
npx wrangler d1 execute game-db --local --file database/schema.sql
npx wrangler dev --local --port 8792
```

Các lệnh kiểm thử khi máy chủ local đang chạy tại `8792`:

```bash
npm run test:full-match       # Chơi trọn ván tự nhiên 28 game online + đồng bộ + reconnect + rematch
npm run test:responsive       # Ma trận giao diện 31 game × 7 cỡ màn hình (217 tổ hợp)
npm run test:integration      # Kiểm thử API & phòng đấu local
npm run test:ui               # Kiểm thử E2E trình duyệt
npm run report                # Sinh 31 file luật & dashboard QA (artifacts/qa/index.html)
npm run clean                 # Dọn tệp tạm QA & báo cáo sinh tự động
```

Chạy kiểm thử riêng từng trò chơi:

```bash
npm run test:rules -- --game=chess
npm run test:full-match -- --game=sam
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
| `scripts/` | Script build (`build-game-engine.js`, `build-chess.js`), kiểm tra tài nguyên (`check-assets.js`), dọn dẹp (`clean.mjs`) và sinh báo cáo (`generate-report.mjs`) |
| `tests/` | Gồm 4 nhóm thống nhất: `unit/` (luật, đồng bộ, bảo mật, xu, catalog), `integration/` (API & trọn ván), `e2e/` (luồng trình duyệt), `visual/` (responsive 217 tổ hợp) |
| `docs/` | `rules/` (luật chi tiết 31 trò & nguồn), `architecture/` (kiến trúc & đồng bộ), `operations/` (triển khai & sao lưu), `reports/` (báo cáo nghiệm thu, bảo mật, hiệu năng) |
| `THIRD_PARTY_NOTICES.md` | Giấy phép và thông báo mã nguồn mở đi kèm (Stockfish, chess.js, Three.js) |

> Lưu ý: Các tệp bundle (`public/assets/game-engine.js`, `public/chess/client.js`, Stockfish JS/WASM) được tạo tự động bởi `npm run build` (không cần commit thủ công). Giữ nguyên các tệp giấy phép và gói nguồn Stockfish trong `public/chess/`.

---

## Tài liệu chính

- **Luật chơi 31 trò & Nguồn đối chiếu**: [docs/rules/README.md](docs/rules/README.md) · [docs/rules/SOURCES.md](docs/rules/SOURCES.md) · `docs/rules/<gameId>.md`
- **Kiến trúc & Thiết kế**: [MULTIPLAYER_ARCHITECTURE.md](docs/architecture/MULTIPLAYER_ARCHITECTURE.md) · [DESIGN_SYSTEM.md](docs/architecture/DESIGN_SYSTEM.md) · [API_SPECIFICATION.md](docs/architecture/API_SPECIFICATION.md)
- **Báo cáo & Nghiệm thu**: [FINAL_ACCEPTANCE.md](docs/reports/FINAL_ACCEPTANCE.md) · [RULE_TEST_MATRIX.md](docs/reports/RULE_TEST_MATRIX.md) · [PRIVATE_STATE_REPORT.md](docs/reports/PRIVATE_STATE_REPORT.md) · [SECURITY_REPORT.md](docs/reports/SECURITY_REPORT.md)
- **Vận hành & Triển khai**: [DEPLOYMENT.md](docs/operations/DEPLOYMENT.md) · [BACKUP_RESTORE.md](docs/operations/BACKUP_RESTORE.md)

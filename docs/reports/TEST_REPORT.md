# Báo cáo Kiểm thử — Hội Quán Bốn Mùa

Ngày thực hiện: 30/12/2026  
Môi trường kiểm thử: Node.js `v26.14.0`, Wrangler `4.172.1` (local D1 + 5 Durable Objects), Playwright `1.66.1` (Chromium).

---

## 1. Tóm tắt Kết quả Kiểm thử

| Hạng mục | Lệnh chạy | Kết quả | Chi tiết |
|---|---|---|---|
| TypeScript & Build & Assets | `npm run check` | **PASS** | 0 lỗi TS strict, build `game-engine.js` & `chess/client.js` thành công, xác minh 82 tài nguyên tĩnh. |
| Unit Tests (31 trò chơi) | `npm test` | **PASS (51/51)** | 6 test Sâm Bắc/Tiến Lên/BotAI + 12 test Cờ Vua + 10 test Cờ Tướng + 8 test Đối kháng + 15 test 19 Hub Games. |
| Wrangler Bundle Dry-Run | `npx wrangler deploy --dry-run` | **PASS** | 138 static assets, Worker bundle `460.10 KiB` (gzip `106.14 KiB`), đủ 5 DO + D1 + 3 Rate Limiters. |
| Integration API (Auth, Sam, Chess) | `node tests/integration/local-api.mjs` | **PASS** | Đăng ký, chia bài, đánh bài, đồng bộ, bỏ lượt, rời phòng, Cờ Vua privacy/spectator/undo/draw/matchmaking. |
| Integration API (DuelRoom WS) | `LOCAL_HUB=http://127.0.0.1:8792 node tests/integration/duel-api.mjs` | **PASS** | WebSocket 2 người chơi thực tế cho Cờ Ca Rô, Ô Ăn Quan, Domino, Bắn Tàu, Cờ Tướng. |
| E2E Multi-Context (Phòng + Chat) | `node tests/e2e/room-ui.mjs` | **PASS** | 2 trình duyệt (1280px & 360px): tạo phòng Tiến Lên, mời bạn, chấp nhận, sẵn sàng, bắt đầu, chat realtime. |
| Responsive UI Suite (7 widths) | `node tests/e2e/ui.mjs` | **PASS** | 0 page errors, 0 overflow trên 320, 360, 390, 768, 1024, 1440, 1920px (Home, 5 Sân trường, Sâm, Tiến Lên, Tài Xỉu, Cờ Vua 3D). |
| Visual Audit (15 viewports) | `node tests/visual/visual-audit.mjs` | **PASS** | 0 page errors, 0 overflow trên đủ 15 kích thước (320×568 → 2560×1440, Portrait & Landscape), chụp 15 ảnh vào `artifacts/screenshots/`. |

---

## 2. Ảnh Chụp Kiểm chứng Giao diện (`artifacts/screenshots/`)

- `01-auth-desktop.png`, `02-auth-mobile.png`: Màn hình đăng nhập Desktop & Mobile.
- `03-lobby-desktop-1440.png`: Sảnh game Desktop với Sidebar trái + Bộ lọc danh mục + Header kết nối.
- `04-lobby-mobile-portrait.png`, `05-lobby-mobile-landscape.png`: Sảnh game Mobile dọc (390×844) & ngang (844×390).
- `06-lobby-sidebar-collapsed.png`: Trạng thái thu gọn Sidebar trên Desktop.
- `07-lobby-filter-cards.png`: Lọc danh mục Game bài.
- `08-rooms-online.png`, `09-leaderboard.png`, `10-community.png`, `11-profile.png`: Phòng chơi, Xếp hạng, Cộng đồng, Cá nhân (có sub-tabs).
- `12-table-sam-desktop.png`, `13-table-sam-mobile.png`: Bàn Sâm Bắc Desktop & Mobile.
- `14-taixiu-desktop.png`: Bàn Tài Xỉu chung toàn server.
- `15-chess-3d-desktop.png`: Bàn Cờ Vua 3D Three.js (đã phát hiện và sửa lỗi đè sidebar trong quá trình soi ảnh thực tế).

---

## 3. Giới hạn Môi trường Chưa Kiểm thử Được

- **Trình duyệt Safari (WebKit) / Firefox & Thiết bị di động thật (iOS/Android)**: Môi trường Windows cục bộ chỉ chạy Playwright Chromium. Kết quả giả lập viewport chưa thay thế kiểm thử trên iOS Safari và Android Chrome thật (như độ mượt bàn phím ảo, cử chỉ vuốt cạnh màn hình, WebGL GPU di động).
- **Kiểm thử tải (Load testing) quy mô lớn trên Cloudflare Production**: Chưa thực hiện stress test hàng trăm kết nối WebSocket đồng thời lên hạ tầng thật (và không thao tác ghi dữ liệu lên production theo nguyên tắc bắt buộc).

# Báo cáo Kiểm toán Toàn diện — Hội Quán Bốn Mùa

Ngày kiểm toán: 30/12/2026  
Nhánh Git hiện tại: `feature/full-product-completion` (working tree sạch, đồng bộ với `origin/feature/full-product-completion`).  
So sánh Production (`https://ame.dinhhieu1st.workers.dev/`):
- `GET /api/health` trả về `200 {"ok":true}`.
- Độ dài `index.html` trên production khớp với local (`33.477` bytes) và đã có đủ `chess.css`, `yard.css`, `duels.css`. Không có rủi ro ghi đè mã nguồn mới hơn từ production.

---

## 1. Tổng quan Kiến trúc Hiện tại

- **Frontend**: Vanilla HTML/CSS/JS tĩnh trong `public/` (12 file CSS, 15 module JS chính, 38 file rules/ui trong `public/js/games/`), dùng esbuild đóng gói `src/game/browser.ts` -> `public/assets/game-engine.js` và `src/chess/client.js` -> `public/chess/client.js`.
- **Backend**: Cloudflare Worker (`src/worker.js`) + 7 module server (`src/server/`).
- **Multiplayer & State**: 5 Durable Objects (`GameRoom`, `RoomLobby`, `TaiXiuRoom`, `ChessRoom`, `DuelRoom`).
- **Database**: Cloudflare D1 (`game-db`) với `database/schema.sql` và 14 file migration (`0001`–`0013`).
- **Kiểm thử hiện có**: `npm run check` (TypeScript + esbuild + check-assets) PASS; `npm test` (45 unit tests) PASS.

---

## 2. Danh sách Đầy đủ 31 Trò chơi Phát hiện trong Workspace

| # | Tên game | Mã nguồn chính | Người chơi | Online | Đấu máy | Cùng thiết bị | Trạng thái | Lỗi phát hiện |
|---|---|---|---|---|---|---|---|---|
| 1 | Cờ Vua 3D | `src/chess/`, `src/server/chess.js` | 2 | Có (DO) | Có (Stockfish) | Có | Hoàn thiện tốt | Cần rà soát tương phản, đồng bộ Design System |
| 2 | Sâm Bắc | `src/game/SamLocEngine.ts`, `src/worker.js`, `public/js/offline.js` | 2–5 | Có (DO) | Có (BotAI) | Không | Có lỗi luật | **P1**: Thiếu sảnh `A-2-3-4...`/`2-3-4...`, 1 tứ quý đang chặt được đôi 2; chuỗi lý do không dấu; **P1** offline thiếu luật Báo Một & Tới Trắng; **P2** mojibake ở `offline.js` & timer bot không hủy khi rời bàn |
| 3 | Tiến Lên Miền Nam | `src/game/TienLenEngine.ts`, `src/worker.js`, `public/js/offline.js` | 2–4 | Có (DO) | Có (BotAI) | Không | Có lỗi luật | **P1**: 4 đôi thông không chặt được 1 lá 2; tứ quý không chặt được 3 đôi thông; chưa có kiểm tra tới trắng & phạt thối 2/tứ quý/đôi thông |
| 4 | Tài Xỉu | `src/server/TaiXiuRoom.js`, `public/js/taixiu.js` | Bàn chung | Có (DO) | Không | Không | Hoạt động | Cần đồng bộ Design System, minh bạch kiểm chứng provably-fair |
| 5 | Cờ Tướng | `public/js/xiangqi-rules.js`, `public/js/xiangqi.js` | 2 | Có (DO) | Không | Không | Hoạt động | 10 unit test pass; cần tích hợp tốt vào sảnh mới |
| 6 | Bắn Tàu | `public/js/duel-rules.js`, `public/js/fleet.js` | 2 | Có (DO) | Không | Không | Hoạt động | Giữ bí mật hạm đội tốt ở server |
| 7 | Cờ Ca Rô | `public/js/duel-rules.js`, `public/js/duels.js` | 2 | Có (DO) | Không | Có | Hoạt động | Freestyle 5 quân |
| 8 | Ô Ăn Quan | `public/js/duel-rules.js`, `public/js/duels.js` | 2 | Có (DO) | Không | Có | Hoạt động | Bảo toàn điểm, luật vay dân đúng |
| 9 | Domino | `public/js/duel-rules.js`, `public/js/duels.js` | 2 | Có (DO) | Không | Không | Hoạt động | Block 2P, ẩn bài đối thủ tốt |
| 10 | Cờ Tỷ Phú | `public/js/games/typhu-{rules,ui}.js` | 2–6 | Có (DO) | Không | Không | Hoạt động | Cần đồng bộ UI dialog phòng |
| 11 | Cờ Cá Ngựa | `public/js/games/cangua-{rules,ui}.js` | 2–4 | Có (DO) | Không | Không | Hoạt động | Cần đồng bộ UI |
| 12 | Khai Hoang | `public/js/games/khaihoang-{rules,ui}.js` | 2–4 | Có (DO) | Không | Không | Hoạt động | Cần đồng bộ UI |
| 13 | Lãnh Địa | `public/js/games/lanhdia-{rules,ui}.js` | 2–5 | Có (DO) | Không | Không | Hoạt động | Cần đồng bộ UI |
| 14 | Ma Sói | `public/js/games/masoi-{rules,ui}.js` | 5–14 | Có (DO) | Không | Không | Hoạt động | Ẩn vai trò & chat Sói ở server |
| 15 | Loạn Triều | `public/js/games/loantrieu-{rules,ui}.js` | 4–7 | Có (DO) | Không | Không | Hoạt động | Cần đồng bộ UI |
| 16 | Poker (Texas Hold'em) | `public/js/games/poker-{rules,ui}.js` | 2–6 | Có (DO) | Không | Không | Hoạt động | Ẩn bài tẩy ở server |
| 17 | Elementia | `public/js/games/elementia-{rules,ui}.js` | 2–6 | Có (DO) | Không | Không | Hoạt động | Ẩn bài tay đối thủ ở server |
| 18 | Bài Bịp | `public/js/games/baibip-{rules,ui}.js` | 2–4 | Có (DO) | Không | Không | Hoạt động | Ẩn chồng bài úp ở server |
| 19 | Mèo Nổ | `public/js/games/meono-{rules,ui}.js` | 2–5 | Có (DO) | Không | Không | Hoạt động | Ẩn bộ bài ở server |
| 20 | Đảo Chính | `public/js/games/daochinh-{rules,ui}.js` | 2–6 | Có (DO) | Không | Không | Hoạt động | Ẩn lá ảnh hưởng ở server |
| 21 | Scoundrel | `public/js/games/scoundrel-{rules,ui}.js` | 1–4 | Có (DO) | Không | Không | Hoạt động | 44 lá hầm ngục |
| 22 | Bi-a lỗ (8-Ball) | `public/js/games/bia-{rules,ui}.js` | 2 | Có (DO) | Không | Không | Hoạt động | Vật lý chạy phía server |
| 23 | Bowling | `public/js/games/bowling-{rules,ui}.js` | 1–4 | Có (DO) | Không | Không | Hoạt động | Tính điểm chuẩn 10 frame |
| 24 | Nối Từ | `public/js/games/noitu-{rules,ui}.js` | 2–12 | Có (DO) | Không | Không | Hoạt động | Cần giữ từ điển chuẩn tiếng Việt |
| 25 | Gián Điệp | `public/js/games/giandiep-{rules,ui}.js` | 3–12 | Có (DO) | Không | Không | Hoạt động | Ẩn từ khóa đối thủ ở server |
| 26 | Hồ Sơ Mật | `public/js/games/hosomat-{rules,ui}.js` | 3–6 | Có (DO) | Không | Không | Hoạt động | Chỉ đội trưởng thấy bản đồ màu |
| 27 | Họa Thánh | `public/js/games/hoathanh-{rules,ui}.js` | 2–12 | Có (DO) | Không | Không | Hoạt động | Ẩn từ khóa với người đoán |
| 28 | Bát Trận | `public/js/games/battran-{rules,ui}.js` | 1–4 | Có (DO) | Không | Không | Hoạt động | Khối 8×8 |
| 29 | Oẳn tù tì | `public/js/yard.js` | 1–2 | Không | Có | Có | Hoạt động | Không dùng xu |
| 30 | Nhảy dây | `public/js/yard.js` | 1 | Không | Không | Có | Hoạt động | Không dùng xu |
| 31 | Lật hình | `public/js/yard.js` | 1 | Không | Không | Có | Hoạt động | Không dùng xu |

---

## 3. Phân loại Lỗi Phát hiện (P0 – P3)

### P0 — Bảo mật & Hệ thống
- **P0-1 (Cookie flag local dev vs HTTPS & CSP/Headers)**: `public/_headers` cần kiểm tra đầy đủ header bảo mật (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`). `src/worker.js` đã kiểm tra CSRF `isSameOriginRequest`, PBKDF2 100k + `timingSafeEqual`, rate limiting, và admin RBAC ở server.
- **P0-2 (Phân quyền & Dữ liệu bí mật)**: Các Durable Objects (`GameRoom`, `DuelRoom`, `ChessRoom`) đều lọc bài/thông tin bí mật phía server trước khi trả JSON/WebSocket. Cần tiếp tục xác minh qua unit & integration test.

### P1 — Sai luật game & Mất đồng bộ
- **P1-1 (Tiến Lên Miền Nam — `src/game/TienLenEngine.ts`)**:
  - 4 đôi thông không chặt được 1 lá 2 (`singleTwo` chỉ kiểm tra `next.length === 3`).
  - Tứ quý chưa chặt được 3 đôi thông theo luật Tiến Lên Miền Nam chuẩn.
  - Chưa có hàm kiểm tra Tới Trắng (Sảnh rồng 3–A, 6 đôi, 5 đôi thông, Tứ quý 2) và chưa tính thối 2 / thối tứ quý / thối đôi thông hoặc cóng trong điểm luyện tập.
- **P1-2 (Sâm Bắc — `src/game/SamLocEngine.ts`)**:
  - Sảnh chứa A/2 chỉ hỗ trợ đúng 3 lá `A-2-3`, chưa hỗ trợ sảnh dài hơn (`A-2-3-4...` hoặc `2-3-4...`) theo luật Sâm Bắc chuẩn (vẫn cấm `K-A-2`).
  - 1 tứ quý đang được phép chặt đôi 2 (trong Sâm Bắc chuẩn, 1 tứ quý chỉ chặt được 1 lá 2).
  - Các chuỗi lý do tính điểm (`calculateSettlement`) viết tiếng Việt không dấu hoặc tiếng Anh (`Thang trang`, `Cong`, `Failed Sam`, `Blocked Sam`).
- **P1-3 (Đấu máy — `public/js/offline.js` & `src/game/BotAI.ts`)**:
  - `offline.js` không kiểm tra luật **Báo Một** (người ngồi trước người còn 1 lá phải đánh lẻ lớn nhất) và không kiểm tra **Tới Trắng** khi chia bài.
  - Timer `setTimeout` của bot trong `runPracticeBot()` không được lưu và không được hủy khi người chơi rời bàn (`leaveTableBtn` hoặc chuyển view), có thể tiếp tục chạy ngầm.
  - `BotAI.ts` `choosePracticePlay` cho Sâm Bắc truyền `opponentCounts = []` nên bot không bao giờ biết đối thủ còn 1 lá để chặn lá cao nhất.
- **P1-4 (Thông báo lỗi tiếng Anh lẫn tiếng Việt trong `src/worker.js`)**: Nhiều thông báo trả về từ `GameRoom` vẫn là tiếng Anh (`You are not an active room member`, `Play your highest single...`, `A final play cannot contain a 2...`).

### P2 — Giao diện, Bố cục, Responsive & Tiếng Việt
- **P2-1 (Mojibake tiếng Việt)**: `public/js/offline.js` dòng 102 chứa chuỗi lỗi UTF-8 (`Chá» n tá»« 2...`).
- **P2-2 (Điều hướng Desktop rối mắt)**: Thanh `.tabs` ngang chứa 12 tab cùng lúc (`Sảnh`, `Cờ Vua 3D`, `Chơi online`, `Luyện tập`, `Tài Xỉu`, `Cộng đồng`, `Hồ sơ`, `Xếp hạng`, `Nhiệm vụ`, `Bốn mùa`, `Sưu tập`, `Quản trị`). Cần chuyển sang **App Shell với Sidebar trái có thể thu gọn** (6 nhóm chính: Sảnh game, Phòng chơi, Bảng xếp hạng, Cộng đồng, Cá nhân, Cài đặt; tách Quản trị riêng cho admin) và gom `Nhiệm vụ`, `Bốn mùa`, `Sưu tập` vào tab con của trang **Cá nhân**.
- **P2-3 (Điều hướng Mobile chưa chuẩn)**: `.mobile-nav` hiện có `Sảnh · Luyện tập · Tài Xỉu · Cộng đồng · Hồ sơ`; cần chuẩn hóa thành 5 mục: `Sảnh · Phòng · Xếp hạng · Bạn bè · Cá nhân` và tự động ẩn khi đang ở trong bàn chơi (`table`, `chess`, `taixiu` đang mở bàn).
- **P2-4 (Sảnh game phân mảnh)**: 31 trò chơi đang chia thành 3 khu vực rời rạc không có bộ lọc danh mục thống nhất (Game bài, Game cờ, Game đấu trí, Game chiến thuật, Game tuổi thơ, Game giải trí).
- **P2-5 (Trạng thái kết nối trên Header)**: Chưa hiển thị chỉ báo trạng thái kết nối rõ ràng (Online/Mất kết nối) trên Header chung.

### P3 — Thẩm mỹ, Design System & Hiệu năng
- **P3-1 (Design System Modern Gaming Hub)**: Nâng cấp Design Tokens trong `public/css/system.css` sang bảng màu Dark Theme tinh tế (`#0F141C` background, `#19212D` surface, `#222C39` elevated, `#34D399` primary, `#F1F5F9` text primary, `#94A3B8` text secondary, `#303B49` border, `#F59E0B` warning, `#EF4444` error, `#EAB308` virtual coin) cùng font chữ **Be Vietnam Pro** / Inter / system-ui, spacing 4px/8px, giảm hiệu ứng dư thừa.
- **P3-2 (Hiệu năng tài nguyên tĩnh)**: 12 file SVG lá bài J/Q/K trong `public/assets/cards/` có tổng dung lượng ~5.5 MB (mỗi lá 330–719 KB), cần đảm bảo `loading="lazy"` và `decoding="async"` trên toàn bộ ảnh không thiết yếu.

---

## 4. Kế hoạch Triển khai Tiếp theo

1. **Chuẩn hóa luật game & Bot**: Sửa `SamLocEngine.ts`, `TienLenEngine.ts`, `BotAI.ts`, `src/game/browser.ts`, `src/worker.js`, `public/js/offline.js`; viết đầy đủ unit tests trong `tests/unit/card-games.test.js` và tài liệu `docs/GAME_RULES.md`.
2. **Xây dựng Design System & Tái thiết kế App Shell**: Cập nhật `public/css/system.css`, `public/index.html`, `public/js/app.js`, `public/js/game-ui.js`, `public/js/duels.js` theo bố cục Modern Gaming Hub (Sidebar thu gọn trên Desktop, Bottom Nav 5 mục trên Mobile, Sảnh game phân loại danh mục + tìm kiếm, gom tab phụ vào Cá nhân, Header có trạng thái kết nối).
3. **Tối ưu Responsive & Hiệu năng**: Kiểm tra tất cả viewport (320px đến 1920px, dọc và ngang), `safe-area-inset`, `dvh`, `prefers-reduced-motion`, lazy loading.
4. **Kiểm thử tự động & trực quan**: Chạy `npm run check`, `npm test`, khởi chạy Wrangler local + Playwright kiểm thử E2E & chụp ảnh `artifacts/screenshots/`.
5. **Hoàn thiện bộ tài liệu bàn giao**: `GAME_RULES.md`, `DESIGN_SYSTEM.md`, `TEST_REPORT.md`, `PERFORMANCE_REPORT.md`, `SECURITY_REPORT.md`, `CHANGELOG.md`, `DEPLOYMENT.md`.

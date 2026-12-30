# Nhật ký Thay đổi (CHANGELOG) — Hội Quán Bốn Mùa

Ngày cập nhật: 30/12/2026

---

## 1. Sửa lỗi Luật Game & Bot Đấu Máy (P1)
- **Sâm Bắc (`src/game/SamLocEngine.ts`, `sam-bac-v2`)**:
  - Hỗ trợ đầy đủ sảnh thấp chứa 2 gồm `A-2-3...` và `2-3-4...` (vẫn cấm sảnh vòng `K-A-2`), chuẩn hóa thứ tự so sánh `A-2-3 < 2-3-4 < 3-4-5`.
  - Chuẩn hóa luật chặt: 1 tứ quý chặt được 1 lá 2 (không chặt đôi 2).
  - Việt hóa toàn bộ lý do tính điểm có dấu chuẩn (`Về nhất`, `Thắng trắng`, `Cóng (10 lá)`, `Thối X lá 2`, `Thối tứ quý`, `Báo Sâm thất bại`, `Chặn Sâm thành công`).
- **Tiến Lên Miền Nam (`src/game/TienLenEngine.ts`, `tienlen-mien-nam-v2`)**:
  - Bổ sung quy tắc chặt chuẩn bị thiếu: **4 đôi thông chặt được 1 lá 2 và 3 đôi thông**; **tứ quý chặt được 3 đôi thông**.
  - Thêm hàm `checkTienLenInstantWin` (Sảnh rồng 12 lá, Tứ quý 2, 5 đôi thông, 6 đôi) và tích hợp vào cả `src/worker.js` lẫn `public/js/offline.js`.
  - Bổ sung tính phạt thối heo đen/đỏ, tứ quý và cóng trong điểm luyện tập.
- **Bot & Chế độ Luyện tập (`src/game/BotAI.ts`, `src/game/browser.ts`, `public/js/offline.js`)**:
  - Sửa lỗi mojibake tiếng Việt ở `offline.js`.
  - Tích hợp kiểm tra luật **Báo Một** và **Tới Trắng** vào chế độ đấu máy; cập nhật `BotAI` tuân thủ Báo Một và không kết thúc ván bằng lá 2.
  - Thêm `window.stopPractice()` và gọi khi rời bàn (`public/js/app.js`) để hủy sạch timer bot & turn timeout, chống chạy ngầm.
- **Backend (`src/worker.js`)**:
  - Việt hóa thông báo lỗi tiếng Anh trong luồng đánh bài Sâm Bắc và tích hợp Tới Trắng cho Tiến Lên Miền Nam.

## 2. Design System & Tái thiết kế UI/UX (Modern Gaming Hub)
- **Design Tokens (`public/css/system.css`)**:
  - Nâng cấp toàn bộ hệ màu Dark Theme tinh tế (`#0F141C`, `#19212D`, `#222C39`, `#34D399`, `#EAB308`, `#F1F5F9`, `#94A3B8`, `#303B49`).
  - Chuẩn hóa font stack tiếng Việt (`Be Vietnam Pro`, `Inter`, `Segoe UI`, `system-ui`), spacing 4px/8px, focus state, `prefers-reduced-motion`.
- **App Shell Desktop & Mobile (`public/index.html`, `public/js/game-ui.js`, `public/css/system.css`)**:
  - Chuyển thanh điều hướng 12 tab ngang rối mắt trên Desktop thành **Sidebar trái cố định có thể thu gọn** (lưu trạng thái vào `localStorage`), tự động ẩn khi vào bàn chơi (`table`, `chess`).
  - Chuẩn hóa Header với **Badge trạng thái kết nối realtime** (`#connectionStatus`), số dư xu ảo và nút Cài đặt nhanh.
  - Chuẩn hóa **Bottom Navigation 5 mục** trên Mobile (`Sảnh`, `Phòng`, `Xếp hạng`, `Bạn bè`, `Cá nhân`), tự động ẩn khi vào bàn bài.
  - Gom `Nhiệm vụ`, `Mùa giải`, `Bộ sưu tập` vào **Sub-tabs của Trang Cá nhân** (giữ nguyên route cũ).
  - Thêm **Bộ lọc danh mục game** (`Tất cả`, `Game bài`, `Game cờ`, `Đấu trí & Nhóm`, `Tuổi thơ`, `Giải trí`) trên Sảnh game kết hợp ô tìm kiếm.
  - Đồng bộ mô tả luật Sâm Bắc & Tiến Lên Miền Nam trong `.club-guide`.
- **Hiệu năng (`public/index.html`)**:
  - Bổ sung `loading="lazy" decoding="async"` cho các ảnh lá bài SVG trang trí dung lượng lớn.

## 3. Kiểm thử & Tài liệu Mới
- **Thêm mới**:
  - `tests/unit/card-games.test.js` (6 bộ unit test cho Sâm Bắc, Tiến Lên Miền Nam, BotAI).
  - `tests/visual/visual-audit.mjs` (kiểm tra 15 viewport & chụp 15 screenshot vào `artifacts/screenshots/`).
  - Bộ 8 tài liệu bàn giao trong `docs/`: `AUDIT_REPORT.md`, `GAME_RULES.md`, `DESIGN_SYSTEM.md`, `TEST_REPORT.md`, `PERFORMANCE_REPORT.md`, `SECURITY_REPORT.md`, `CHANGELOG.md`, `DEPLOYMENT.md`.
- **Không xóa bất kỳ trò chơi, tài khoản, dữ liệu hay API hiện có nào.**

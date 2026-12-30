# Báo cáo Kiểm thử Responsive Ma Trận 465 Tổ Hợp (V2.1)

Ngày kiểm thử: 30/12/2026  
Script thực thi: `tests/visual/v2.1/responsive-matrix.mjs` (`npm run test:responsive-matrix`)\
Dữ liệu JSON máy đọc được: `artifacts/qa/v2.1/reports/responsive-matrix.json`\
Trang tổng hợp ảnh QA nội bộ: `artifacts/qa/v2.1/index.html`

## Tổng quan Kết quả Thực tế

- **Trình duyệt**: Playwright Chromium (Desktop + Mobile Portrait/Landscape + Tablet emulation).
- **Tổng số trò chơi đã mở bàn chơi thật**: **31 / 31** (0 placeholder, 0 dùng ảnh GameCard thay bàn chơi).
- **Số viewport chuẩn**: **15** (`320×568`, `360×640`, `375×667`, `390×844`, `393×852`, `412×915`, `430×932`, `844×390`, `768×1024`, `1024×768`, `1280×720`, `1366×768`, `1440×900`, `1920×1080`, `2560×1440`).
- **Tổng tổ hợp**: **465 / 465 PASS** · **0 FAIL** · **0 BLOCKED** · **0 `pageerror`** · **0 `brokenImages`**.
- **Ảnh nghiệm thu đã lưu**: **93 ảnh bàn chơi** (`artifacts/qa/v2.1/games/<gameId>/{desktop,mobile-portrait,mobile-landscape}.png`) + **6 ảnh màn hình chức năng V2.1** (`artifacts/qa/v2.1/after/`).

## Giới hạn Trung thực

- Mới kiểm thử trên Chromium (Windows); chưa chạy trên Firefox, WebKit (Safari) hoặc thiết bị di động thật (iOS Safari / Android Chrome).

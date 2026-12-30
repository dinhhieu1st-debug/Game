# Báo cáo Hiệu năng — Hội Quán Bốn Mùa

Ngày đo & rà soát: 30/12/2026

---

## 1. Chỉ số Thực tế Ghi nhận

| Thành phần | Kích thước / Số liệu thực tế | Ghi chú |
|---|---|---|
| Worker Bundle (`src/worker.js` + modules) | `460.10 KiB` (gzip `106.14 KiB`) | Đo qua `npx wrangler deploy --dry-run` |
| Shared Game Engine (`public/assets/game-engine.js`) | `~8.4 KiB` (minified) | Dùng chung cho Sâm Bắc, Tiến Lên & BotAI |
| 3D Chess Bundle (`public/chess/client.js`) | `~622 KiB` | **Lazy-loaded** qua dynamic `import('/chess/client.js')` chỉ khi mở Cờ Vua 3D |
| Stockfish WASM (`public/chess/stockfish-*.wasm`) | `7.28 MiB` | **Lazy-loaded** trong Web Worker chỉ khi chơi với máy |
| 19 Hub Games UI (`public/js/games/*-ui.js`) | `1.2–3.1 KiB` / trò | **Lazy-loaded** qua `import('./games/${id}-ui.js')` khi mở đúng trò |
| Unit Test Suite (51 tests) | `~375 ms` | Chạy nhanh, không phụ thuộc mạng |

---

## 2. Tối ưu Đã Triển khai

1. **Lazy-loading ảnh lá bài trang trí nặng (`public/index.html`)**:
   - Kiểm toán phát hiện 12 file SVG hình nhân J/Q/K trong `public/assets/cards/` có kích thước lớn (`330–719 KiB` mỗi lá).
   - Đã bổ sung `loading="lazy" decoding="async"` cho toàn bộ ảnh lá bài trang trí ở màn hình đăng nhập và thẻ game trên sảnh để tránh chặn render ban đầu (LCP).
2. **Dọn dẹp vòng đời timer & WebSocket**:
   - Sửa lỗi rò rỉ timer bot trong `public/js/offline.js`: thêm `stopPractice()` để hủy `practiceBotTimer` và `practiceTurnTimeout` ngay khi rời bàn hoặc chuyển view.
   - Đảm bảo `Chess` Three.js chỉ mount khi vào `chessView` và unmount (`mountedGame?.()`) khi chuyển sang view khác.
3. **Không tải CDN font ngoài**:
   - Loại bỏ hoàn toàn round-trip DNS/TLS tải font ngoài bằng system font stack hỗ trợ tiếng Việt đầy đủ, giảm độ trễ FCP/LCP và ngăn CLS do font swap.
4. **Hỗ trợ `prefers-reduced-motion` và tùy chọn giảm chuyển động**:
   - Tích hợp sẵn trong `public/css/system.css` và hộp thoại Cài đặt `GameUI`.

---

## 3. Khuyến nghị Tối ưu Tiếp theo (Không phá vỡ tài nguyên hiện tại)

- Nén/tối ưu hóa vector hoặc chuyển đổi 12 lá bài J/Q/K (`cJ..sK.svg`, hiện ~5.5 MB tổng) sang WebP/SVG rút gọn để tiết kiệm băng thông cho người chơi dùng mạng di động 4G.
- Chạy Lighthouse thực tế trên URL staging HTTPS (với HTTP/2 & Brotli của Cloudflare) để ghi nhận điểm LCP/CLS/INP chính xác trên hạ tầng edge.

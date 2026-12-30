# BASELINE AUDIT — Master Prompt V2.1.2

- **Ngày kiểm toán**: 2026-12-30
- **Nhánh Git**: `feature/full-product-completion`
- **Commit baseline**: `0f4b965` (`0f4b965cd09788048677a06286c6d1130dfe131c`)
- **Working tree**: Sạch trước khi bắt đầu V2.1.2
- **Tổng số game**: 31 game / 7 danh mục trong `public/js/game-catalog.js`
- **Công cụ có sẵn**: Node.js, Playwright Chromium, Python 3.10.6 + Pillow 11.3.0, trình tạo ảnh Nano Banana (`image-generator`).

## 3 Vấn đề trọng tâm V2.1.2 cần xử lý

1. **Artwork 31 game**: Hiện 30/31 game dùng SVG hình học cơ bản (`public/js/game-artwork.js`), chỉ `chess` có ảnh `/chess/preview.webp`. → Cần tạo 31 ảnh 3D cinematic gốc (16:10, WebP 960×600 & 480×300) lưu tại `public/assets/game-covers/<gameId>.webp`, giữ SVG làm fallback khi lỗi tải.
2. **Sảnh Desktop & Mobile & Thương hiệu**:
   - Logo hiện tại là ký tự Unicode `✦` / `♠`; cần logo SVG 4 cánh màu xanh ngọc nguyên bản (`public/assets/brand-mark.svg`, favicon).
   - Header desktop hiện đặt nút `Thoát` trực tiếp bên cạnh cài đặt và chưa tích hợp ô tìm kiếm ở chính giữa theo layout Modern Gaming Hub.
   - Sidebar desktop còn nhóm `BÀN CHƠI NHANH` trùng với các game trong thư viện.
3. **Hệ thống UI phòng chơi chưa thống nhất**:
   - Hiện tồn tại 3 luồng UI phòng tách biệt: `#onlineView` + `#lobbyView` (Sâm Bắc / Tiến Lên — `/api/rooms`), `#duel` dialog (24 game đối kháng & Hub — `/api/duels/*`), `#chessView` (Cờ Vua 3D — `/api/chess/*`), và `#taixiuView` (Bàn chung Tài Xỉu 18+).
   - Cần xây dựng lớp **Unified Room UI + Backend Adapter** (`public/js/rooms/` + `public/css/rooms.css`) tổng hợp phòng công khai thật từ `/api/rooms` và `/api/duels/open`, chuẩn hóa dialog Tạo phòng / Vào phòng bằng mã, đồng bộ giao diện phòng chờ & Mobile Landscape (`844×390`), không viết lại backend hay phá vỡ bất kỳ kết nối WebSocket/reconnect nào.

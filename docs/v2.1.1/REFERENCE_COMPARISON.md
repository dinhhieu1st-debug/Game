# Đối chiếu Ảnh Mẫu Thiết Kế & Hiện Trạng Artwork (V2.1.1)

## 1. Trạng thái Ảnh Tham chiếu (`design-reference/`)
- Kiểm tra thực tế trong workspace (`Test-Path design-reference`): **`False`** — thư mục `design-reference/lobby-desktop.png` và `design-reference/lobby-mobile.png` chưa có trong workspace và không có ảnh mẫu đính kèm trong yêu cầu V2.1.1.
- Theo đúng quy tắc Phần 09 của Master Prompt V2.1.1: **không tự nhận đã đối chiếu pixel với ảnh mẫu khi chưa có file ảnh**; sử dụng trực tiếp đặc tả thiết kế Dark Gaming Hub (`#0B1017`, `#192330`, `#34D399`, `#F5BE42`, lưới 4 cột desktop / 2 cột mobile, chip cuộn ngang 1 hàng, nút yêu thích góc trên phải) để hoàn thiện giao diện.

## 2. Đánh giá Artwork 31 Trò Chơi
- **Hiện có**: 31/31 trò chơi đều có hình đại diện riêng (Cờ Vua 3D dùng render 3D `/chess/preview.webp`; 30 trò còn lại dùng đồ họa vector SVG 16:10 nguyên bản trong `public/js/game-artwork.js`).
- **Ưu điểm**: Đồng bộ tỷ lệ 16:10, siêu nhẹ (~12 KiB tổng), 0 lỗi tải ảnh (`BROKEN_IMAGES: []`), 100% tuân thủ CSP.
- **Hạn chế ghi nhận trung thực**: 30 artwork SVG hiện tại là đồ họa minh họa vector phẳng/tối giản nguyên bản (chưa phải tranh minh họa 3D/điện ảnh raster độ phân giải cao 960×600 WebP). Nếu chủ dự án cung cấp bộ ảnh raster/WebP hoặc cho phép sinh ảnh AI từng game trong bước sau, có thể thay trực tiếp vào `public/assets/artwork/<id>.webp` mà không phải đổi cấu trúc GameCard.

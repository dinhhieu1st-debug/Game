# DESIGN REFERENCE ANALYSIS — V2.1.2

- **Trạng thái ảnh tham chiếu**: **`DESIGN_REFERENCE_MISSING`**
- **Kiểm tra thực tế**: Thư mục `design-reference/` không tồn tại trong workspace (`Test-Path design-reference === False`) và không có ảnh `lobby-desktop.png` hoặc `lobby-mobile.png` được đính kèm trong cuộc trò chuyện.
- **Hướng xử lý tuân thủ Phần 05 Master Prompt V2.1.2**:
  - Ghi nhận trung thực `DESIGN_REFERENCE_MISSING` (không giả mạo đã đối chiếu pixel với ảnh chưa tồn tại).
  - Triển khai đầy đủ theo đặc tả chi tiết trong Phần 06, 07, 08, 09, 11, 12, 13, 14, 15 và 16–23 của Master Prompt V2.1.2.

## Bảng đối chiếu Đặc tả V2.1.2 vs Hiện trạng V2.1.1

| Thành phần | Đặc tả mục tiêu V2.1.2 | Giao diện hiện tại V2.1.1 | Giải pháp triển khai V2.1.2 |
| :--- | :--- | :--- | :--- |
| Logo thương hiệu | Biểu tượng 4 cánh/4 hình thoi cách điệu màu xanh ngọc | Ký tự `✦` / `♠` | Tạo SVG nguyên bản `public/assets/brand-mark.svg`, dùng thống nhất ở Auth, Header, Sidebar, Favicon |
| Header Desktop | Cao 64–72px: Trái (Logo + tên), Giữa (Ô tìm kiếm có nút xóa), Phải (Xu ảo pill, Thông báo, Avatar menu chứa Đăng xuất) | Chưa có ô tìm kiếm trên header, nút `Thoát` đặt ngay cạnh cài đặt | Tái cấu trúc `.topbar` desktop & avatar dropdown menu chứa nút Đăng xuất + Cài đặt |
| Sidebar Desktop | Mở 220px / Thu gọn 68px; 5 mục chính (`Sảnh game`, `Phòng chơi`, `Yêu thích`, `Bạn bè`, `Bảng xếp hạng`) + phân cách + `Cá nhân`, `Cài đặt` (+ `Quản trị` theo quyền) | Có thêm nhóm `BÀN CHƠI NHANH` trùng game trong sảnh | Gọn hóa sidebar đúng thứ tự chuẩn, bỏ trùng lặp, giữ truy cập mọi game qua GameCard/Detail |
| Sảnh Mobile | Header 1 hàng gọn + Search 44–48px dưới header + Danh mục cuộn ngang + Lưới 2 cột + Bottom Nav 5 mục (`Sảnh`, `Phòng`, `Bạn bè`, `Xếp hạng`, `Cá nhân`) | Header 2 hàng, Bottom nav đúng 5 mục nhưng thứ tự khác nhẹ | Chuẩn hóa 1 hàng header gọn, Search 46px, lưới 2 cột cân đối, safe-area-inset-bottom |
| Artwork 31 game | 31 ảnh 3D cinematic 16:10 WebP (`960×600` + `480×300`) | 30 SVG hình học + 1 WebP (`chess`) | Tạo 31 ảnh 3D gốc bằng `image-generator` → chuyển WebP 16:10 tại `public/assets/game-covers/` |
| Phòng chơi & Phòng chờ | Unified Room UI + Adapter cho Card (`GameRoom`) + 24 Duel/Hub (`DuelRoom`) + Cờ Vua 3D (`ChessRoom`) | 3 giao diện phòng rời rạc (`#onlineView`, `#duel`, `#chessView`) | Xây dựng `public/js/rooms/` + `public/css/rooms.css` thống nhất danh sách phòng, Tạo phòng, Vào mã, Phòng chờ |

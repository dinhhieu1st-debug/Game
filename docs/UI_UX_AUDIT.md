# UI/UX audit

Audit source: HEAD `240c47d` trên `feature/commercial-readiness`, 10/12/2026. Production HTML/asset diff được ghi tại [DEPLOYED_VS_REPOSITORY.md](DEPLOYED_VS_REPOSITORY.md).

## Hiện trạng

- Ứng dụng là một document HTML dài, chuyển view bằng class `hidden`; đăng nhập là overlay cố định.
- Có API-backed screens cho lobby, phòng, profile, lịch sử, cộng đồng cơ bản, rewards và admin. Online game state đến từ Worker/Durable Object. Offline practice chạy trong browser.
- Không có router URL; Back/Forward trước thay đổi không điều khiển view.
- Navigation là một hàng tab tràn ngang trên điện thoại; thiếu mobile navigation cố định.
- Hệ CSS tích lũy qua nhiều file, một số token/màu override lẫn nhau; font Inter được khai báo nhưng không được tải cục bộ và cards stylesheet nhập font từ Google.
- Có layout bàn bài và artwork lá bài SVG. Màn hình table cần kiểm tra trên thiết bị thật vì hand overlap/played pile bị giới hạn cứng.
- Một vài khu vực dùng dialog trình duyệt (`prompt`) để nhập mã phòng; lỗi API có hiển thị toast nhưng empty/loading states chưa đồng nhất.
- HTML có các tab placeholder (ví dụ online dashboard); không được hiểu là tính năng riêng hoàn chỉnh.

## Ưu tiên

1. Giữ nguyên authority server và private hand boundaries trong mọi cải tiến giao diện.
2. Thống nhất spacing/color/radius/type, trạng thái focus/disabled/loading, và typography dễ đọc.
3. Có URL hash route cho các view đã tồn tại, hỗ trợ Back/Forward và deep-link an toàn.
4. Tối ưu điều hướng cho mobile; bàn chơi và thao tác chạm ưu tiên không gian dọc.
5. Thay `prompt` tạo/join flow bằng modal có label, validate, keyboard interaction và lỗi có thể đọc bằng screen reader.
6. Bổ sung lỗi/thử lại, không giữ loading vô hạn; chỉ hiển thị dữ liệu trả về từ API.
7. Thực hiện visual QA ở viewport 360, 390, 768, 1024, 1440 trước release.

## Phạm vi thay đổi ở milestone này

Đã bổ sung design token/shell CSS, mobile bottom navigation cho các view chính đang tồn tại, hash routing cho các tab, trạng thái focus và giảm motion. Route admin vẫn gọi server authorization trước khi nạp dữ liệu; client check chỉ là điều hướng. Chưa tái thiết kế đầy đủ từng trang, chưa thêm modal, chưa tạo trang landing hay các module chưa có backend.

Rà soát typography phát hiện `cards.css` tải DM Sans/Playfair Display từ Google nhưng các heading hồ sơ dùng Georgia; đồng thời empty-state sảnh và một lỗi API chứa dấu `?` thay cho ký tự tiếng Việt. Đã bỏ font mạng khỏi UI, thống nhất system-ui/Segoe UI có glyph tiếng Việt và sửa các chuỗi này.

## Rủi ro còn lại

Không có Playwright/browser session được dùng trong milestone này để chụp ảnh hoặc kiểm chứng viewport thực. Không tuyên bố WCAG 2.2 AA, Core Web Vitals hay commercial-ready. Cần visual QA và tương tác nhiều client ở staging.

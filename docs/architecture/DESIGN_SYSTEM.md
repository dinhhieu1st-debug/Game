# Design System — Hội Quán Bốn Mùa (Modern Gaming Hub)

Cập nhật: 30/12/2026  
Nguồn thực thi: `public/css/system.css`, `public/js/game-ui.js`, `public/index.html`.

---

## 1. Triết lý Thiết kế

- **Modern Gaming Hub**: Hiện đại, tinh tế, gọn gàng, độ tương phản cao, không lạm dụng neon, gradient chói hay đổ bóng nặng.
- **Thống nhất nhưng giữ bản sắc game**: Toàn bộ App Shell, thanh điều hướng, nút bấm, modal, toast, input, bộ lọc dùng chung một Design System (`--ui-*`); riêng bàn cờ 3D, bàn Cờ Tướng SVG, bộ lá bài 52 lá và môi trường trò chơi giữ nguyên bản sắc trực quan riêng.
- **Tuân thủ CSP nghiêm ngặt**: Không phụ thuộc CDN font ngoài; sử dụng font stack tiếng Việt tối ưu `"Be Vietnam Pro", "Inter", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif`.

---

## 2. Design Tokens (`:root` trong `public/css/system.css`)

| Token | Giá trị | Mục đích |
|---|---|---|
| `--ui-bg` | `#0F141C` | Nền chính toàn trang |
| `--ui-panel` | `#19212D` | Bề mặt card, sidebar, header, modal |
| `--ui-raised` | `#222C39` | Nút phụ, hàng danh sách, bề mặt nổi |
| `--ui-border` | `#303B49` | Đường viền tinh tế |
| `--ui-primary` | `#34D399` | Màu chủ đạo (Emerald), hành động chính, trạng thái active |
| `--ui-primary-ink` | `#062118` | Chữ trên nền `--ui-primary` (tương phản cao) |
| `--ui-coin` | `#EAB308` | Số dư xu ảo & đồng hồ |
| `--ui-text` | `#F1F5F9` | Văn bản chính |
| `--ui-muted` | `#94A3B8` | Văn bản phụ, nhãn mô tả |
| `--ui-warn` | `#F59E0B` | Cảnh báo |
| `--ui-danger` | `#EF4444` | Lỗi, nút rời bàn / đầu hàng / hết giờ |
| `--ui-space-1..6` | `4px, 8px, 12px, 16px, 24px` | Hệ thống khoảng cách 4px/8px |
| `--ui-radius-sm/base/lg` | `8px / 12px / 16px` | Bo góc |
| `--ui-hit` | `44px` (`40px` trên mobile hẹp) | Kích thước vùng chạm cảm ứng chuẩn |
| `--ui-time` | `160ms` | Thời lượng chuyển động chuẩn (hỗ trợ `prefers-reduced-motion`) |

---

## 3. Bố cục App Shell

### Desktop (`>= 1024px`)
- **CSS Grid 2 cột**: Sidebar trái cố định (`232px`, thu gọn còn `68px` qua nút `#sidebarToggle` lưu vào `localStorage`) + Nội dung chính (`minmax(0, 1fr)`).
- **Header trên cùng**: Nút thu gọn sidebar, Logo + Tên nền tảng, Badge trạng thái kết nối realtime (`#connectionStatus`: Trực tuyến / Mất mạng), Tên người chơi, Số dư xu ảo (`#EAB308`), Nút Cài đặt nhanh, Nút Thoát.
- **Nhóm điều hướng Sidebar**:
  - *Khám phá*: Sảnh game, Phòng chơi, Bảng xếp hạng, Cộng đồng, Cá nhân.
  - *Bàn chơi nhanh*: Cờ Vua 3D, Luyện tập, Tài Xỉu.
  - *Quản trị*: Chỉ hiển thị khi server xác nhận quyền admin (`/api/admin/access`).
- **Tự động mở rộng khi vào bàn chơi**: Khi vào bàn bài (`data-view="table"`) hoặc bàn Cờ Vua 3D (`data-view="chess"`), sidebar tự động ẩn để dành 100% không gian cho bàn chơi.

### Mobile (`<= 760px`)
- **Bottom Navigation 5 mục**: `Sảnh`, `Phòng`, `Xếp hạng`, `Bạn bè`, `Cá nhân` (hỗ trợ `env(safe-area-inset-bottom)`).
- Tự động ẩn thanh điều hướng dưới khi đang ở trong bàn chơi.
- Không tràn ngang ở mọi kích thước từ `320px` đến `2560px` (Portrait & Landscape).

### Gom nhóm chức năng phụ
- `Nhiệm vụ`, `Mùa giải (Bốn mùa)`, `Bộ sưu tập` được gom thành **Sub-tabs** bên trong khu vực **Cá nhân** (`.ui-subtabs`), vẫn giữ nguyên route URL `#/missions`, `#/events`, `#/collection`.
- Sảnh game có **Thanh tìm kiếm + Bộ lọc danh mục** (`Tất cả`, `Game bài`, `Game cờ`, `Đấu trí & Nhóm`, `Tuổi thơ`, `Giải trí`).

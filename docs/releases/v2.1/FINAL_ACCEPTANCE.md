# Báo cáo Nghiệm thu Cuối cùng V2.1 — Hội Quán Bốn Mùa

Ngày nghiệm thu: 30/12/2026

## 1. Tóm tắt Thay đổi V2.1
- **Thống nhất 31 trò chơi vào 7 danh mục chuẩn** (`public/js/game-catalog.js`, bỏ toàn bộ nhãn kỹ thuật nội bộ trên UI).
- **31 Artwork nguyên bản** (`public/js/game-artwork.js`, bổ sung 7 artwork cho `chess`, `sam`, `tienlen`, `taixiu`, `oantuti`, `nhayday`, `lathinh` cùng 24 artwork V2).
- **Sảnh Game V2.1 (`public/js/lobby-v21.js`)**: Thư viện 31 GameCard đồng nhất tỷ lệ 16:10, lưới responsive 2–5 cột, nút **Yêu thích ♡/♥** độc lập (kèm mục Yêu thích trên Sidebar), **Chơi gần đây** (chỉ hiện khi có lịch sử thật), tìm kiếm tiếng Việt có dấu/không dấu, **Bộ lọc nâng cao** (Online, Đấu máy, Cùng thiết bị, 1P, 2P, Nhóm 3+, Yêu thích), **Game Detail Dialog** chung cho 31 trò (giữ nguyên vị trí cuộn & bộ lọc khi đóng).
- **Chuẩn hóa Design System V2.1 & Tiếng Việt**: Bảng màu `#0B1017` / `#192330` / `#34D399` / `#F5BE42` (`public/css/system.css`), định dạng số tiếng Việt (`1.000.000 xu ảo` trong `public/js/app.js`).
- **Ma trận kiểm thử thực tế 465/465 PASS**: `tests/visual/v2.1/responsive-matrix.mjs` mở bàn chơi thật của 31 trò × 15 viewport, chụp 93 ảnh bàn chơi + sinh trang QA `artifacts/qa/v2.1/index.html`.

## 2. Bảng Nghiệm thu 31 Trò Chơi (V2.1)

| STT | Tên game | Danh mục | Artwork | GameCard | GameDetail | Mở game | Phòng chơi | Bàn chơi | Desktop | Mobile dọc | Mobile ngang | Tablet | Viewport PASS | Ảnh bằng chứng | Lỗi còn lại |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Cờ Vua 3D | Cờ & Đấu trí | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/chess/*.png` | Chưa test Safari thật |
| 2 | Cờ Tướng | Cờ & Đấu trí | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/xiangqi/*.png` | Chưa test Safari thật |
| 3 | Cờ Ca Rô | Cờ & Đấu trí | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/caro/*.png` | Không có |
| 4 | Ô Ăn Quan | Cờ & Đấu trí | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/quan/*.png` | Không có |
| 5 | Domino | Cờ & Đấu trí | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/domino/*.png` | Không có |
| 6 | Sâm Bắc | Game bài | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/sam/*.png` | Chưa test Safari thật |
| 7 | Tiến Lên Miền Nam | Game bài | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/tienlen/*.png` | Chưa test Safari thật |
| 8 | Poker | Game bài | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/poker/*.png` | Full-match UI tự nhiên (V2.2) |
| 9 | Elementia | Game bài | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/elementia/*.png` | Full-match UI tự nhiên (V2.2) |
| 10 | Bài Bịp | Game bài | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/baibip/*.png` | Full-match UI tự nhiên (V2.2) |
| 11 | Mèo Nổ | Game bài | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/meono/*.png` | Full-match UI tự nhiên (V2.2) |
| 12 | Scoundrel | Game bài | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/scoundrel/*.png` | Full-match UI tự nhiên (V2.2) |
| 13 | Cờ Tỷ Phú | Board Game | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/typhu/*.png` | Full-match UI tự nhiên (V2.2) |
| 14 | Cờ Cá Ngựa | Board Game | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/cangua/*.png` | Full-match UI tự nhiên (V2.2) |
| 15 | Khai Hoang | Board Game | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/khaihoang/*.png` | Full-match UI tự nhiên (V2.2) |
| 16 | Lãnh Địa | Board Game | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/lanhdia/*.png` | Full-match UI tự nhiên (V2.2) |
| 17 | Bát Trận | Board Game | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/battran/*.png` | Full-match UI tự nhiên (V2.2) |
| 18 | Ma Sói | Suy luận & Nhập vai | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/masoi/*.png` | Full-match 5P UI tự nhiên (V2.2) |
| 19 | Loạn Triều | Suy luận & Nhập vai | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/loantrieu/*.png` | Full-match 4P UI tự nhiên (V2.2) |
| 20 | Đảo Chính | Suy luận & Nhập vai | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/daochinh/*.png` | Full-match UI tự nhiên (V2.2) |
| 21 | Gián Điệp | Suy luận & Nhập vai | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/giandiep/*.png` | Full-match UI tự nhiên (V2.2) |
| 22 | Hồ Sơ Mật | Suy luận & Nhập vai | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/hosomat/*.png` | Full-match UI tự nhiên (V2.2) |
| 23 | Bi-a lỗ | Thể thao & Đối kháng | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/bia/*.png` | Touch mobile thật (V2.2) |
| 24 | Bowling | Thể thao & Đối kháng | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/bowling/*.png` | Touch mobile thật (V2.2) |
| 25 | Bắn Tàu | Thể thao & Đối kháng | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/fleet/*.png` | Không có |
| 26 | Nối Từ | Giải trí & Tuổi thơ | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/noitu/*.png` | Mở rộng từ điển (V2.2) |
| 27 | Họa Thánh | Giải trí & Tuổi thơ | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/hoathanh/*.png` | Touch canvas thật (V2.2) |
| 28 | Oẳn tù tì | Giải trí & Tuổi thơ | PASS | PASS | PASS | PASS | NOT_APPLICABLE | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/oantuti/*.png` | Không có |
| 29 | Nhảy dây | Giải trí & Tuổi thơ | PASS | PASS | PASS | PASS | NOT_APPLICABLE | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/nhayday/*.png` | Không có |
| 30 | Lật hình | Giải trí & Tuổi thơ | PASS | PASS | PASS | PASS | NOT_APPLICABLE | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/lathinh/*.png` | Không có |
| 31 | Tài Xỉu | Khu vực 18+ | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | 15/15 | `games/taixiu/*.png` | Chưa có unit test riêng DO |

## 3. Hạng mục Chuyển sang V2.2
- Chơi trọn ván tự nhiên (không dùng `resign`) trên trình duyệt E2E cho 19 trò chiến thuật/bài/nhóm.
- Kiểm thử đa trình duyệt (Firefox, WebKit) và thiết bị di động thật (iOS Safari, Android Chrome).
- Hợp nhất hoàn toàn giao diện tạo phòng giữa `onlineView` (Sâm/Tiến Lên) và dialog `#duel` (24 trò).

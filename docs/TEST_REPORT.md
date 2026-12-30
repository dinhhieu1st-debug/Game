# Kiểm thử giao diện · 30/12/2026

Chromium trên Windows, Wrangler local ở cổng 8792, cơ sở dữ liệu kiểm thử riêng. Dữ liệu tài khoản trong ảnh được tạo tự động cho lần chạy local.

| Màn hình | Điện thoại | Máy tính |
|---|---|---|
| Sảnh | [360 px](ui/home360.jpg) | [1440 px](ui/home1440.jpg) |
| Ô ăn quan | [360 px](ui/yard0360.jpg) | [1440 px](ui/yard01440.jpg) |
| Ca rô | [360 px](ui/yard1360.jpg) | [1440 px](ui/yard11440.jpg) |
| Oẳn tù tì | [360 px](ui/yard2360.jpg) | [1440 px](ui/yard21440.jpg) |
| Nhảy dây | [360 px](ui/yard3360.jpg) | [1440 px](ui/yard31440.jpg) |
| Lật hình | [360 px](ui/yard4360.jpg) | [1440 px](ui/yard41440.jpg) |
| Sâm Bắc | [360 px](ui/sam360.jpg) | [1440 px](ui/sam1440.jpg) |
| Tiến Lên | [360 px](ui/tienlen360.jpg) | [1440 px](ui/tienlen1440.jpg) |
| Tài Xỉu | [360 px](ui/dice360.jpg) | [1440 px](ui/dice1440.jpg) |
| Cờ vua 3D | [360 px](ui/chess360.jpg) | [1440 px](ui/chess1440.jpg) |

## Kết quả

- `npm run check` hoàn tất TypeScript, build engine, bundle cờ vua và kiểm tra cú pháp toàn bộ mã JS + 82 tài nguyên công khai.
- `npm test` đạt **45/45** bài kiểm thử (`tests/chess.test.js` 12/12, `tests/duels.test.js` 8/8, `tests/xiangqi.test.js` 10/10, `tests/hub-games.test.js` 15/15 bao phủ toàn bộ 24 trò trong Hub Registry).
- `npx wrangler deploy --dry-run` đóng gói Worker và 138 tệp tài nguyên thành công (456.33 KiB / gzip 105.18 KiB).
- `npm run test:ui` đạt. Đã kiểm tra mở, thao tác và chơi lại các trò Sân trường ở 375 và 1440 px. Đã kiểm tra tìm kiếm không dấu, hướng dẫn, bàn tập, vào và rời Tài Xỉu, canvas cờ vua và mở tùy chỉnh bàn cờ.
- Ở các độ rộng 320, 360, 390, 768, 1024, 1440 và 1920 px, cả sảnh và 9 màn hình trò chơi đều đạt kiểm tra tràn ngang với dung sai 2 px cho trang và khung chính. Ảnh chụp tại 360 và 1440 px. Đã sửa lỗi tràn sảnh 320 px, bố cục bài dọc và tương phản đồng hồ.
- Hai trình duyệt độc lập ở 1280 và 360 px tạo hai tài khoản, mời vào phòng Tiến Lên, nhận lời, sẵn sàng, bắt đầu và kiểm tra tin nhắn được gửi tới đối thủ.
- `node tests/local-api.mjs` đạt các bài kiểm thử Sâm và cờ vua local. Chưa kiểm tra mọi kết quả, tình huống ngắt kết nối, tải lớn, thiết bị thật hoặc hiệu năng.

## Chạy lại

Dùng Node.js, Wrangler và Chromium của Playwright. Chạy từ thư mục dự án, sau khi cài phụ thuộc.

```powershell
npm run check
wrangler d1 execute game-db --local --persist-to .wrangler/ui-review --file database/schema.sql
wrangler dev --local --persist-to .wrangler/ui-review --port 8792
```

Trong cửa sổ thứ hai chạy các lệnh sau. Ảnh mới được lưu trong `.wrangler/ui-images`.

```powershell
npm test
npm run test:ui
node tests/local-api.mjs
```

Các kết quả phía trên thuộc giai đoạn giao diện. Bản mở rộng cần hai migration bổ sung và một Durable Object mới. Chưa triển khai Cloudflare.

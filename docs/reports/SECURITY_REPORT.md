# Báo cáo Kiểm toán Bảo mật — Hội Quán Bốn Mùa

Ngày kiểm toán: 30/12/2026

---

## 1. Các Cơ chế Bảo mật Đã Xác minh trên Mã nguồn

| Hạng mục | Trạng thái | Chi tiết thực tế trong mã nguồn |
|---|---|---|
| **Password Hashing** | Đạt | `PBKDF2` 100.000 vòng + `SHA-256` + salt 16 bytes ngẫu nhiên (`crypto.getRandomValues`) + so sánh hằng thời gian `crypto.subtle.timingSafeEqual` (`src/worker.js`). |
| **Session & Cookie** | Đạt | Token ngẫu nhiên 32 bytes, chỉ lưu `SHA-256` hash trong D1 `sessions`, hạn 30 ngày, cookie có đủ cờ `HttpOnly; Secure; SameSite=Lax; Path=/`. Thu hồi phiên khi đăng xuất, bị khóa hoặc admin reset mật khẩu. |
| **CSRF Protection** | Đạt | Mọi request `POST/PUT/PATCH/DELETE` tới `/api/*` đều kiểm tra `isSameOriginRequest(req)` (đối chiếu `Origin` hoặc `Sec-Fetch-Site: same-origin`). WebSocket cũng kiểm tra `Origin`. |
| **Rate Limiting** | Đạt | 3 Cloudflare Rate Limiters: `AUTH_IP_LIMITER` (30/60s), `AUTH_NAME_LIMITER` (8/60s), `ROOM_CREATE_LIMITER` (5/60s). |
| **SQL Injection** | Đạt | 100% truy vấn D1 dùng Prepared Statements với `.bind(...)`. |
| **XSS & CSP** | Đạt | `public/_headers` cấu hình CSP chặt (`default-src 'self'; object-src 'none'; frame-ancestors 'none'; script-src 'self' 'wasm-unsafe-eval'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`. Dữ liệu người dùng ở Frontend dùng `textContent` hoặc `escapeSocialText(...)`. |
| **Server-Authoritative Game State** | Đạt | Toàn bộ bài trên tay, vai trò bí mật (Ma Sói, Gián Điệp, Hồ Sơ Mật, Đảo Chính, Poker, Elementia, Mèo Nổ, Bắn Tàu), tính điểm và kết quả ván online được xử lý hoàn toàn phía Durable Objects (`GameRoom`, `DuelRoom`, `ChessRoom`, `TaiXiuRoom`). Client không thể tự sửa kết quả, điểm hoặc số dư xu. |
| **Idempotency & Replay Protection** | Đạt | `GameRoom` kiểm tra `x-action-id` + `x-match-id` + SHA-256 body fingerprint (`inspectActionReceipt`); `DuelRoom` kiểm tra `rev` (`a.rev >= s.actionRev && a.rev <= s.rev`). |
| **Admin Authorization & Audit Log** | Đạt | Mọi endpoint `/api/admin/*` đều kiểm tra bảng `admin_roles` ở server (`role='admin'`). Các thao tác quản trị (khóa tài khoản, chỉnh số dư ảo, đóng phòng, reset mật khẩu, thông báo) bắt buộc lý do 10–500 ký tự và ghi nhật ký vào `admin_logs`. |
| **Xu ảo & An toàn Nội dung** | Đạt | Không có nạp tiền, rút tiền, mua bán xu hay quy đổi tài sản thật. Xác nhận đủ 18 tuổi khi đăng ký/đăng nhập. Tài Xỉu có cơ chế kiểm chứng hash seed công khai. |
| **Secrets trong Git** | Đạt | Không phát hiện API key, mật khẩu hay token bí mật trong mã nguồn hay lịch sử commit gần đây. |

---

## 2. Rủi ro Còn Tồn Tại & Khuyến nghị

- `public/_headers` hiện có `style-src 'self' 'unsafe-inline'` do một số thuộc tính inline style (`style="--i:..."`, grid columns động). Có thể giữ nguyên cho tương thích hiện tại, tránh thêm `unsafe-inline` vào `script-src`.
- Tiếp tục giám sát các endpoint mới nếu mở rộng thêm trò chơi để đảm bảo luôn có `Origin` check và lọc dữ liệu bí mật theo `seat` phía server.

# Production và repository

Đối chiếu thực hiện ngày 10/12/2026 trên branch `feature/commercial-readiness`, HEAD `240c47d536fbc3f2ce2d968625aa9de0cc4707ea`. Trang được đọc trực tiếp từ `https://ame.dinhhieu1st.workers.dev/`. Không gọi API ghi dữ liệu, không thay đổi cấu hình Cloudflare, D1 hoặc Durable Object.

## Kết luận

Production không khớp hoàn toàn với HEAD của branch hiện tại hoặc `origin/main`. HTML có các khu vực cốt lõi giống repository nhưng nội dung tiếng Việt trong response bị mojibake. Một số tài nguyên thực sự cũ hơn mã nguồn hiện tại. Cloudflare response không cung cấp deployment ID, git SHA hoặc build provenance; vì vậy không thể gán chính xác production cho một commit nào chỉ từ truy cập HTTP.

## So sánh tài nguyên công khai

Các tài nguyên dưới đây được tải bằng GET và so sánh nội dung UTF-8 đã chuẩn hóa CRLF/LF:

| Tài nguyên | Production và repository | Quan sát |
|---|---|---|
| `index.html` | Khác | Response production chứa mojibake như `Há»i QuÃ¡n`; repository là UTF-8 tiếng Việt hợp lệ. Cấu trúc màn hình chính tương tự. |
| `style.css` | Khớp | SHA-256 giống nhau. |
| `theme.css` | Khớp | SHA-256 giống nhau. |
| `cards.css` | Khớp | SHA-256 giống nhau. |
| `real-cards.css` | Khớp | SHA-256 giống nhau. |
| `assets/brand-mark.svg` | Khớp | SHA-256 giống nhau. |
| `brand.css` | Khác nhẹ | Production có một ký tự trang trí bị mojibake; các quy tắc bố cục chính tương ứng. |
| `auth.css` | Khác nhẹ | Nội dung gần như tương ứng, có sai khác encoding ở biểu tượng/trang trí. |
| `app.js` | Khác rõ | Production chứa tiếng Việt bị mojibake và mã cũ, thiếu kiểm tra `stateVersion` trước khi nhận state và thiếu các cải tiến reconnect có trong HEAD. |
| `round.js` | Khác | Production có nội dung tiếng Việt mojibake và các khác biệt logic so với repository. |

Tập tài nguyên ở trên là danh sách kiểm tra đại diện, không phải toàn bộ file public. Mọi URL đã trả HTTP 200. Header ghi `CF-Cache-Status: HIT` cho trang HTML trong lần đọc; điều này có thể ảnh hưởng quan sát tức thời nhưng không giải thích được việc nội dung khác nhau ổn định ở các file JavaScript.

## Branch và triển khai

- Branch làm việc theo prompt trước: `feature/commercial-readiness`.
- HEAD hiện tại: `240c47d Build commercial readiness foundation`.
- `origin/main`: `5369cce Finish cookie auth and server game UI flow`.
- Tên branch `feature/premium-game-platform` trong prompt chưa tồn tại tại thời điểm audit.
- `wrangler.jsonc` cấu hình Worker `ame`, entrypoint `worker.js`, static assets từ thư mục gốc, binding D1 `game-db` và Durable Object `GameRoom`.
- README mô tả deploy bằng `npx wrangler deploy`; repository không chứa workflow CI/CD hay artifact provenance. Không thể kết luận chính xác commit/deployment đang chạy từ header công khai.

## Sai khác chức năng và giới hạn xác minh

Repository có các khu vực sảnh/phòng chờ, chơi online và offline, cộng đồng cơ bản, hồ sơ, xếp hạng, nhiệm vụ, mùa, bộ sưu tập và quản trị. Một số khu vực có API thật; giao diện một số tab còn là placeholder tối giản. Trong lần audit này không đăng nhập hoặc gửi API mutation, nên chưa xác minh chức năng phía production, dữ liệu tài khoản hay quyền admin.

Không tìm thấy bằng chứng HTTP trong lần này để xác nhận các module thương mại rộng hơn như landing page công khai đầy đủ, quên mật khẩu, notification center độc lập, cài đặt, achievement/storefront hoàn chỉnh hay quản trị mùa. Không được xem các tính năng chưa có route/API tương ứng trong repository là đã triển khai.

## Rủi ro đồng bộ

Deploy trực tiếp HEAD có thể thay thế JavaScript production cũ bằng nhánh có hành vi realtime khác. HTML hiện cũng đã có sai khác về nội dung và có thể mang thay đổi thủ công hoặc cache/CDN cũ. Không deploy trước khi kiểm tra diff toàn bộ public assets, xác minh response encoding, thử luồng staging với hai client, và giữ một deployment ID trước đó để rollback.

## Khôi phục

Không có thay đổi production trong đợt audit này. Nếu một lần deploy sau này lỗi, dùng Cloudflare Workers Versions/Deployments để chuyển traffic về deployment version đã ghi nhận trước khi release. Không dùng lệnh deploy ngược một commit lên cùng D1 như phương án khôi phục dữ liệu; migration D1 cần kế hoạch khôi phục riêng và backup đã diễn tập. D1 production và Durable Object migrations không bị động đến.

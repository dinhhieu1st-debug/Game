# Tài Xỉu (18+) (`taixiu`)

- **Biến thể / Ruleset ID**: `taixiu-hoiquan-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `ORIGINAL`
- **Nguồn đối chiếu**: Luật Tài Xỉu Giải Trí Xu Ảo 18+ Hội Quán (Provably Fair HMAC-SHA256)
- **Số người chơi**: 1–99
- **Chế độ hỗ trợ**: online, spectator

## 1. Giới thiệu & Hướng dẫn nhanh
Dành cho người từ 18+, chỉ dùng xu ảo giải trí (không quy đổi). 3 xúc xắc: Xỉu 4–10, Tài 11–17 (tỷ lệ 1:1), 3 mặt giống nhau là Bão (cả 2 cửa thua). Có mã kiểm chứng công bằng.

## 2. Cách bắt đầu & Thiết lập
Bàn chung toàn máy chủ tự động luân chuyển phiên: WAITING → BETTING → LOCKED → ROLLING → RESULT → SETTLING → FINISHED.

## 3. Thứ tự lượt & Quy tắc chi tiết
Hành động đồng thời trong pha BETTING (20 giây).

## 4. Hành động hợp lệ
Đặt cược xu ảo vào cửa Tài hoặc Xỉu trong giới hạn (1.000–1.000.000 xu) kèm mã chống trùng; mở bát ở pha RESULT; kiểm chứng seed sau khi phiên kết thúc.

## 5. Hành động bị cấm
Đặt cược sau khi khóa phiên, đặt vượt số dư xu ảo, đặt số âm hoặc ngoài giới hạn, thanh toán trùng.

## 6. Luật đặc biệt & Ngoại lệ
Đủ 216 tổ hợp 3 xúc xắc: 105 Tài, 105 Xỉu, 6 Bão (1-1-1 đến 6-6-6). Phiên kết quả công bố seed gốc để xác minh SHA-256(seed) == seedHash và HMAC-SHA256 sinh đúng 3 xúc xắc. Phiên demo quản trị tách biệt hoàn toàn lịch sử và số dư.

## 7. Cách tính điểm
Thắng nhận trả thưởng 1:1 (nhận lại 2× tiền cược vào ví xu ảo). Bão thua cả 2 cửa.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Tổng 3 xúc xắc không phải Bão và trùng cửa đã đặt.
- **Hòa**: Không có hòa.

## 9. Ví dụ minh họa
Hợp lệ: 4+5+6 = 15 → Tài thắng. 3+3+3 = 9 (Bão) → cả Tài và Xỉu đều thua.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Máy chủ tự chuyển pha và tự mở bát khi hết thời gian pha RESULT để bàn chung không bao giờ dừng.
- **Mất kết nối**: Cược đã xác nhận vẫn được thanh toán tự động trên máy chủ dù người chơi thoát trang.
- **Chơi lại**: Phiên mới tự động khởi tạo liên tục sau pha FINISHED.

## 11. Bảo mật thông tin
Xúc xắc, kết quả và serverSeed ẩn tuyệt đối trong mọi API cho đến khi mở bát / hoàn tất phiên.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=taixiu`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=taixiu`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

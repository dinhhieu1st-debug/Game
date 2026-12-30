# Nhảy Dây (`nhayday`)

- **Biến thể / Ruleset ID**: `nhayday-local-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `ORIGINAL`
- **Nguồn đối chiếu**: Trò chơi Sân Trường Hội Quán (vật lý độc lập FPS, không dùng xu)
- **Số người chơi**: 1
- **Chế độ hỗ trợ**: local

## 1. Giới thiệu & Hướng dẫn nhanh
Chạm nút Nhảy hoặc nhấn phím Space đúng lúc vạch dây đi vào vùng vàng. Tốc độ tăng dần theo điểm. Đủ 10 nhịp thắng, trượt 3 lần dừng.

## 2. Cách bắt đầu & Thiết lập
Điểm 0/10, lỗi 0/3. Tốc độ dây tăng dần theo mỗi nhịp thành công.

## 3. Thứ tự lượt & Quy tắc chi tiết
Chơi đơn theo thời gian thực.

## 4. Hành động hợp lệ
Nhấn nút Nhảy hoặc phím Space tối đa 1 lần cho mỗi vòng dây.

## 5. Hành động bị cấm
Nhảy nhiều lần trong cùng 1 vòng dây, cộng điểm sau khi đã thua hoặc thắng.

## 6. Luật đặc biệt & Ngoại lệ
Vật lý tính theo thời gian thực (delta time), đảm bảo tốc độ giống hệt nhau trên màn hình 30 FPS, 60 FPS và 120 FPS. Chống chạm đúp touch+click.

## 7. Cách tính điểm
+1 nhịp mỗi lần nhảy trúng vùng vàng (0.40–0.60).

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Đạt 10 nhịp nhảy thành công.
- **Hòa**: Không có hòa.

## 9. Ví dụ minh họa
Hợp lệ: Nhấn Space khi vạch ở vị trí 50% → +1 nhịp và tốc độ tăng nhẹ.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Bỏ lỡ 1 vòng dây không nhảy tính 1 lần trượt.
- **Mất kết nối**: Chơi cục bộ trên thiết bị.
- **Chơi lại**: Bấm Chơi lại để reset toàn bộ nhịp, lỗi và tốc độ dây.

## 11. Bảo mật thông tin
Toàn bộ trạng thái hiển thị trực tiếp trên màn hình.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=nhayday`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=nhayday`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

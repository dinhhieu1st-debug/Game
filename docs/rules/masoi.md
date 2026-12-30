# Ma Sói (`masoi`)

- **Biến thể / Ruleset ID**: `masoi-hoiquan-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `VARIANT`
- **Nguồn đối chiếu**: Luật Ma Sói tiêu chuẩn (5–14 người) — Hội Quán v2
- **Số người chơi**: 5–14
- **Chế độ hỗ trợ**: online

## 1. Giới thiệu & Hướng dẫn nhanh
Chu kỳ Đêm (Sói cắn, Tiên Tri soi, Bảo Vệ che chắn) và Ngày (thảo luận & bỏ phiếu treo cổ). Phe Dân thắng khi diệt hết Sói; Phe Sói thắng khi số Sói ≥ số Dân còn sống.

## 2. Cách bắt đầu & Thiết lập
Phân bổ vai ngẫu nhiên trên máy chủ: 5–6 người (1 Sói), 7–9 người (2 Sói), 10–14 người (3 Sói), luôn có 1 Tiên Tri, 1 Bảo Vệ, còn lại là Dân Làng.

## 3. Thứ tự lượt & Quy tắc chi tiết
Hành động đồng thời theo pha: Đêm (vai đặc biệt) → Công bố sáng → Ngày (bỏ phiếu kín).

## 4. Hành động hợp lệ
Đêm: Sói chọn nạn nhân & chat kênh Sói, Tiên Tri soi 1 người, Bảo Vệ chọn 1 người bảo vệ. Ngày: người sống bỏ phiếu treo cổ hoặc bỏ qua.

## 5. Hành động bị cấm
Người đã chết bỏ phiếu hoặc dùng kỹ năng, Dân Làng hành động ban đêm, Sói cắn đồng đội, Tiên Tri tự soi mình.

## 6. Luật đặc biệt & Ngoại lệ
Phiếu bầu ban ngày giữ kín cho đến khi mọi người sống hoàn tất bỏ phiếu hoặc hết giờ pha. Hòa phiếu không treo cổ ai. Hết giờ tự động chốt pha để 1 người rớt mạng không làm treo phòng.

## 7. Cách tính điểm
Phe thắng mỗi thành viên nhận 1 điểm thắng.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Phe Dân: toàn bộ Ma Sói bị loại. Phe Sói: số Sói còn sống ≥ số người phe Dân còn sống.
- **Hòa**: Không có hòa.

## 9. Ví dụ minh họa
Hợp lệ: Bảo Vệ chọn đúng mục tiêu Sói cắn → sáng hôm sau không ai thiệt mạng.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Hết giờ Đêm tự chốt hành động đã gửi; hết giờ Ngày tự tổng kết phiếu đã bỏ.
- **Mất kết nối**: Mất kết nối không làm xóa bàn ngay; người chơi được giữ ghế 60 giây để kết nối lại và đồng bộ toàn bộ trạng thái mới nhất từ máy chủ.
- **Chơi lại**: Sau khi kết thúc ván, người chơi xác nhận sẵn sàng để chủ phòng bắt đầu ván mới với mã ván mới, reset hoàn toàn điểm ván, lượt và trạng thái bí mật.

## 11. Bảo mật thông tin
Vai trò bí mật, kênh chat Sói, nhật ký Tiên Tri và phiếu bầu chưa chốt đều được lọc chặt trên máy chủ.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=masoi`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=masoi`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

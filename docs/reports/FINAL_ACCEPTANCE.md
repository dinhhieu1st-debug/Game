# V2.2 — Báo Cáo Nghiệm Thu Trung Thực (Game Rules & Multiplayer Synchronization)

Commit kiểm thử: `ad236ef`  
Ngày lập: 2026-12-30T09:25:21.921Z

## 1. Tóm Tắt Thực Tế
- **Tổng số trò chơi**: 31/31 (28 online + 3 cục bộ Sân trường)
- **Unit + Sync + Privacy + Economy**: **84/84 PASS** (54 test nền + 30 test V2.2 mới)
- **Trọn ván tự nhiên online (Wrangler local)**: **25/28 PASS**, **3/28 INCOMPLETE**, **0 FAIL**
- **Responsive 31 × 7 = 217 tổ hợp (Mobile & Laptop)**: **217/217 PASS, 0 FAIL**
- **Lỗi đồng bộ trạng thái (State Sync Mismatches)**: **0** (đã sửa toàn bộ lỗi đồng bộ `anyTurn`, idempotency `actionId`, vòng bỏ lượt Sâm/Tiến Lên và rò rỉ dữ liệu bí mật)
- **Kết luận tổng thể theo từng game**: **26 PASS**, **5 PARTIAL**, **0 FAIL**

## 2. Bảng Trạng Thái 31 Trò Chơi
Xem chi tiết tại [RULE_TEST_MATRIX.md](RULE_TEST_MATRIX.md) và bảng điều khiển tương tác tại `artifacts/v2.2/index.html`.

## 3. Các Điểm Đánh Dấu PARTIAL / INCOMPLETE Trung Thực
- `xiangqi`, `bia`: Đánh dấu `PARTIAL` ở cột nguồn chuẩn chính thức (WXF đuổi dai phức tạp & WPA 8-Ball vật lý 2D) theo đúng quy định trung thực V2.2.
- Các trò có trạng thái `INCOMPLETE` trong full-match tự nhiên (`battran`, `khaihoang`, `typhu`) được giữ nguyên `INCOMPLETE`, tuyệt đối không dùng đầu hàng hay ép kết quả để đổi sang `PASS`.

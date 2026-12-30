# V2.2 — Báo Cáo Kiểm Thử Trọn Ván Tự Nhiên (Wrangler Local Real Server)

- Thời điểm chạy: 2026-12-30T09:20:06.776Z
- Tổng số game online kiểm thử: 28
- **PASS**: 25 · **INCOMPLETE**: 3 · **FAIL**: 0
- Chính sách: Tuyệt đối **KHÔNG** dùng resign/surrender/forceWin/timeout để lấy PASS.

| Game ID | Ruleset | Số người | Hành động | Sync Err | Reconnect | Rematch | Trạng thái | Lý do kết thúc |
|---|---|---|---|---|---|---|---|---|
| `chess` | `chess-fide-v2@2.2.0` | 2 | 7 | 0 | PASS | PASS | **PASS** | Chiếu hết (Scholar Mate) |
| `sam` | `sam-bac-v2@2.2.0` | 2 | 27 | 0 | PASS | PASS | **PASS** | Hoàn thành ván tự nhiên (Winner: 246) |
| `tienlen` | `tienlen-mien-nam-v2@2.2.0` | 2 | 32 | 0 | PASS | PASS | **PASS** | Hoàn thành ván tự nhiên (Winner: 248) |
| `caro` | `caro-freestyle-v2@2.2.0` | 2 | 9 | 0 | PASS | PASS | **PASS** | Nối đủ năm quân |
| `quan` | `quan-hoiquan-v2@2.2.0` | 2 | 14 | 0 | PASS | PASS | **PASS** | Hết hai quan |
| `domino` | `domino-block-v2@2.2.0` | 2 | 14 | 0 | PASS | PASS | **PASS** | Chấm còn lại 12 – 0 |
| `fleet` | `fleet-vinhbonmua-v2@2.2.0` | 2 | 25 | 0 | PASS | PASS | **PASS** | Đánh chìm cả hạm đội |
| `xiangqi` | `xiangqi-hoiquan-wxf-v2@2.2.0` | 2 | 49 | 0 | PASS | PASS | **PASS** | Hòa do lặp thế 3 lần |
| `poker` | `poker-holdem-nl-v2@2.2.0` | 2 | 8 | 0 | PASS | PASS | **PASS** | Showdown · Một đôi |
| `elementia` | `elementia-hoiquan-v2@2.2.0` | 2 | 18 | 0 | PASS | PASS | **PASS** | Hết bài trước |
| `baibip` | `baibip-cheat-v2@2.2.0` | 2 | 14 | 0 | PASS | PASS | **PASS** | Đã đánh hết bài không bị tố |
| `meono` | `meono-hoiquan-v2@2.2.0` | 2 | 10 | 0 | PASS | PASS | **PASS** | Sống sót cuối cùng |
| `scoundrel` | `scoundrel-hoiquan-v2@2.2.0` | 1 | 7 | 0 | PASS | PASS | **PASS** | Thất bại trong hầm ngục |
| `battran` | `battran-8x8-v2@2.2.0` | 1 | 120 | 0 | PASS | NOT_TESTED | **INCOMPLETE** | Chưa đạt kết thúc tự nhiên trong giới hạn lượt kiểm thử |
| `lanhdia` | `lanhdia-hoiquan-v2@2.2.0` | 2 | 36 | 0 | PASS | PASS | **PASS** | Hết ô địa hình · điểm cao nhất 0 |
| `masoi` | `masoi-hoiquan-v2@2.2.0` | 5 | 7 | 0 | PASS | PASS | **PASS** | Phe Dân Làng tiêu diệt hết Ma Sói |
| `loantrieu` | `loantrieu-hoiquan-v2@2.2.0` | 4 | 36 | 0 | PASS | PASS | **PASS** | Phe Thảo Khấu hạ gục Cảnh Trưởng |
| `daochinh` | `daochinh-hoiquan-v2@2.2.0` | 2 | 27 | 0 | PASS | PASS | **PASS** | Người cuối cùng còn ảnh hưởng |
| `giandiep` | `giandiep-hoiquan-v2@2.2.0` | 3 | 6 | 0 | PASS | PASS | **PASS** | Gián điệp sống sót đến cuối |
| `hosomat` | `hosomat-hoiquan-v2@2.2.0` | 3 | 6 | 0 | PASS | PASS | **PASS** | Trúng Hồ Sơ Đen (Sát thủ)! Cả đội thất bại |
| `bowling` | `bowling-tenpin-usbc-v2@2.2.0` | 1 | 12 | 0 | PASS | PASS | **PASS** | Hoàn thành 10 frame · điểm cao nhất 300 |
| `noitu` | `noitu-vn-v2@2.2.0` | 2 | 17 | 0 | PASS | PASS | **PASS** | Từ kết liễu "đùa giỡn" — không còn từ nối tiếp |
| `hoathanh` | `hoathanh-hoiquan-v2@2.2.0` | 2 | 8 | 0 | PASS | PASS | **PASS** | Hoàn thành 4 lượt vẽ · điểm cao nhất 40 |
| `khaihoang` | `khaihoang-hoiquan-v2@2.2.0` | 2 | 350 | 0 | PASS | NOT_TESTED | **INCOMPLETE** | Chưa đạt kết thúc tự nhiên trong giới hạn lượt kiểm thử |
| `cangua` | `cangua-vn6-v2@2.2.0` | 2 | 390 | 0 | PASS | PASS | **PASS** | Đưa đủ 4 ngựa về chuồng |
| `typhu` | `typhu-hoiquan-v2@2.2.0` | 2 | 549 | 0 | PASS | NOT_TESTED | **INCOMPLETE** | Chưa đạt kết thúc tự nhiên trong giới hạn lượt kiểm thử |
| `bia` | `bia-8ball-hoiquan-v2@2.2.0` | 2 | 7 | 0 | PASS | PASS | **PASS** | Phạm lỗi bi cái khi đánh bi 8 |
| `taixiu` | `taixiu-hoiquan-v2@2.2.0` | 2 | 2 | 0 | PASS | PASS | **PASS** | Bàn chung kết nối & bảo mật /history xác minh (phase=RESULT) |

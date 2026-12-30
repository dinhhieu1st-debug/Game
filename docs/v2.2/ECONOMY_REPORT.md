# V2.2 — Báo Cáo Hệ Thống Điểm & Xu Ảo (Economy Report)

## 1. Phân Tách Rõ Ràng Các Loại Điểm
- **Điểm trong ván / Chip mô phỏng**: Poker ($1.000 chip), Cờ Tỷ Phú ($1.500), Sâm Bắc / Tiến Lên (điểm luyện tập), Ô Ăn Quan (nợ điểm trong ván) — **tách biệt 100%**, không bao giờ tự quy đổi hay tác động ví xu ảo tài khoản.
- **Xu ảo tài khoản (`users.coins`)**: chỉ dùng cho giải trí (không quy đổi tiền thật, không nạp/rút).
- **Trò chơi Sân trường** (`oantuti`, `nhayday`, `lathinh`): hoàn toàn không dùng xu.

## 2. Cơ Chế Chống Cộng/Trừ Xu Trùng
- **Duel Rewards (`database/migrations/0012_duels.sql`)**:
  - Khóa `ON CONFLICT(match_id, user_id) DO NOTHING` trên `duel_results` và trigger kiểm tra `eligible = 1`, giới hạn 1 lần/cặp đối thủ/24h và tối đa 5 lần/24h.
- **Tài Xỉu (`src/server/TaiXiuRoom.js`)**:
  - Đặt cược: `idempotency_key` gắn `requestId`, trừ xu và ghi `tai_xiu_wallet_transactions` nguyên tử qua `DB.batch`.
  - Trả thưởng: `INSERT OR IGNORE INTO tai_xiu_settlements` + `WHERE changes()=1` đảm bảo không thanh toán 2 lần dù Durable Object alarm chạy lại.
- **Kiểm thử tự động**: `tests/v2.2/economy/economy.test.js` — **PASS**.

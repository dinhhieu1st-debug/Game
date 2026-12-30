# Tiến độ hệ sinh thái Hội Quán Bốn Mùa

Cập nhật 30/12/2026. Mục tiêu 27 trò chơi trong Master Prompt + 4 trò có sẵn (Tài Xỉu, Oẳn tù tì, Nhảy dây, Lật hình) = **31 trò riêng biệt**. **Cả 31/31 trò đã có engine luật thực tế, giao diện chơi và kết nối backend/local** (28 trò online qua Durable Objects + 3 mini-game Sân trường). Các trò mới đã vượt qua unit test (`npm test` 45/45), cần tiếp tục kiểm thử trình duyệt thực tế trên 7 cỡ màn hình và kiểm thử tải trước khi nghiệm thu thương mại.

| # | Trò | Luật | Engine | Backend | Frontend | Multiplayer | UI/UX | Xu thưởng | Thống kê | Kiểm thử | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Cờ vua | FIDE | Có | DO | 3D, 2D | 2 online + Bot | Chung | — | D1 | 12 unit + API + UI | DEVELOPMENT |
| 2 | Cờ tướng | WXF | Có | DO | SVG 9×10 | 2 online | Chung | 5 xu | D1 | 10 unit | DEVELOPMENT |
| 3 | Cờ Caro | Freestyle | Có | DO | Có | 2 online + local | Chung | 5 xu | D1 | Unit + UI + API | DEVELOPMENT |
| 4 | Cờ Tỷ Phú | Chuẩn v1 | Có | DO | Có | 2–6 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 5 | Cờ Cá Ngựa | Việt Nam | Có | DO | Có | 2–4 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 6 | Khai Hoang | Catan-ref | Có | DO | Có | 2–4 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 7 | Lãnh Địa | Carcassonne-ref | Có | DO | Có | 2–5 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 8 | Domino | Block 2P | Có | DO | Có | 2 online | Chung | 5 xu | D1 | Unit + UI + API | DEVELOPMENT |
| 9 | Ma Sói | Chuẩn 5–14P | Có | DO | Có | 5–14 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 10 | Loạn Triều | BANG!-ref | Có | DO | Có | 4–7 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 11 | Bắn Tàu | 8×8 v1 | Có | DO | Có | 2 online | Chung | 5 xu | D1 | Unit + UI + API | DEVELOPMENT |
| 12 | Poker | Texas Hold'em | Có | DO | Có | 2–6 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 13 | Tiến Lên Miền Nam | Chuẩn | Có | DO | Có | 2–4 online + Bot | Chung | — | D1 | UI, phòng | DEVELOPMENT |
| 14 | Elementia | UNO-ref | Có | DO | Có | 2–6 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 15 | Bài Bịp | Bluff/Cheat | Có | DO | Có | 2–4 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 16 | Mèo Nổ | Kittens-ref | Có | DO | Có | 2–5 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 17 | Đảo Chính | Coup-ref | Có | DO | Có | 2–6 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 18 | Scoundrel | Solo + Seed | Có | DO | Có | 1–4 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 19 | Sâm Bắc | Chuẩn | Có | DO | Có | 2–5 online + Bot | Chung | — | D1 | UI, API | DEVELOPMENT |
| 20 | Ô Ăn Quan | Dân gian | Có | DO | Có | 2 online + local | Chung | 5 xu | D1 | Unit + UI + API | DEVELOPMENT |
| 21 | Bi-a lỗ | 8-Ball WPA | Có | DO | Canvas 2D | 2 online | Chung | 5 xu | D1 | Unit (vật lý) | DEVELOPMENT |
| 22 | Bowling | Ten-pin 10F | Có | DO | Canvas 2D | 1–4 online | Chung | 5 xu | D1 | Unit (vật lý) | DEVELOPMENT |
| 23 | Nối Từ | Tiếng Việt | Có | DO | Có | 2–12 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 24 | Gián Điệp | Undercover | Có | DO | Có | 3–12 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 25 | Hồ Sơ Mật | Codenames-ref | Có | DO | Có | 3–6 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 26 | Họa Thánh | Vẽ & Đoán | Có | DO | Canvas 2D | 2–12 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 27 | Bát Trận | Block 8×8 | Có | DO | Có | 1–4 online | Chung | 5 xu | D1 | Unit | DEVELOPMENT |
| 28 | Tài Xỉu | Nội bộ | Có | DO | Có | Bàn chung | Chung | Riêng | Phiên | UI | DEVELOPMENT |
| 29 | Oẳn tù tì | Nội bộ | Local | — | Có | — | Chung | — | — | UI | DEVELOPMENT |
| 30 | Nhảy dây | Nội bộ | Local | — | Có | — | Chung | — | — | UI | DEVELOPMENT |
| 31 | Lật hình | Nội bộ | Local | — | Có | — | Chung | — | — | UI | DEVELOPMENT |

Xem [đối chiếu nguồn](games/REFERENCE.md), [kiểm thử](reports/TEST_REPORT.md) và [công việc tiếp theo](NEXT_STEPS.md).

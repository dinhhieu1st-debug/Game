# Ma trận Kiểm chứng 31 Trò Chơi — Hội Quán Bốn Mùa (V2)

Ngày cập nhật: 30/12/2026  
Quy ước trạng thái: `PASS` | `FAIL` | `BLOCKED` | `UNVERIFIED` | `NOT_APPLICABLE`.

| STT | Tên game | Engine | Luật | Unit test | Online | Full match | Bot | Mobile dọc | Mobile ngang | Desktop | Reconnect | Chơi lại | Kết quả | Lỗi còn lại | Bằng chứng |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Cờ Vua 3D | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Chưa test Safari thật | `chess.test.js`, `local-api.mjs`, `chess-browser.mjs`, `ui.mjs`, `visual-audit.mjs` |
| 2 | Sâm Bắc | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Chưa test Safari thật | `card-games.test.js`, `local-api.mjs`, `ui.mjs`, `visual-audit.mjs` |
| 3 | Tiến Lên Miền Nam | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Chưa test Safari thật | `card-games.test.js`, `room-ui.mjs`, `ui.mjs`, `visual-audit.mjs` |
| 4 | Tài Xỉu | PASS | PASS | UNVERIFIED | PASS | PASS | NOT_APPLICABLE | PASS | PASS | PASS | PASS | PASS | PASS | Chưa có unit test riêng cho DO | `ui.mjs`, `visual-audit.mjs`, `TaiXiuRoom.js` |
| 5 | Cờ Tướng | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | PASS | PASS | PASS | PASS | PASS | PASS | Đuổi dai WXF nâng cao | `xiangqi.test.js`, `duel-api.mjs`, `visual-audit.mjs` |
| 6 | Bắn Tàu | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | PASS | PASS | PASS | PASS | PASS | PASS | Không có | `duels.test.js`, `duel-api.mjs`, `duel-ui.mjs` |
| 7 | Cờ Ca Rô | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | PASS | PASS | PASS | PASS | PASS | PASS | Không có | `duels.test.js`, `duel-api.mjs`, `duel-ui.mjs`, `yard.mjs` |
| 8 | Ô Ăn Quan | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | PASS | PASS | PASS | PASS | PASS | PASS | Không có | `duels.test.js`, `duel-api.mjs`, `duel-ui.mjs`, `yard.mjs` |
| 9 | Domino | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | PASS | PASS | PASS | PASS | PASS | PASS | Không có | `duels.test.js`, `duel-api.mjs`, `duel-ui.mjs` |
| 10 | Cờ Tỷ Phú | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E UI chơi trọn ván | `hub-games.test.js`, `full-match-hub.mjs` |
| 11 | Cờ Cá Ngựa | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E UI chơi trọn ván | `hub-games.test.js`, `full-match-hub.mjs` |
| 12 | Khai Hoang | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E UI chơi trọn ván | `hub-games.test.js`, `full-match-hub.mjs` |
| 13 | Lãnh Địa | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E UI chơi trọn ván | `hub-games.test.js`, `full-match-hub.mjs` |
| 14 | Ma Sói | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E UI 5 browser thật | `hub-games.test.js`, `full-match-hub.mjs` (5P WS) |
| 15 | Loạn Triều | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E UI 4 browser thật | `hub-games.test.js`, `full-match-hub.mjs` (4P WS) |
| 16 | Poker | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E UI chơi trọn ván | `hub-games.test.js`, `full-match-hub.mjs` |
| 17 | Elementia | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E UI chơi trọn ván | `hub-games.test.js`, `full-match-hub.mjs` |
| 18 | Bài Bịp | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E UI chơi trọn ván | `hub-games.test.js`, `full-match-hub.mjs` |
| 19 | Mèo Nổ | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E UI chơi trọn ván | `hub-games.test.js`, `full-match-hub.mjs` |
| 20 | Đảo Chính | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E UI chơi trọn ván | `hub-games.test.js`, `full-match-hub.mjs` |
| 21 | Scoundrel | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E UI chơi trọn ván | `hub-games.test.js`, `full-match-hub.mjs` |
| 22 | Bi-a lỗ | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E UI cảm ứng mobile | `hub-games.test.js`, `full-match-hub.mjs` (physics WS) |
| 23 | Bowling | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E UI cảm ứng mobile | `hub-games.test.js`, `full-match-hub.mjs` (physics WS) |
| 24 | Nối Từ | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Từ điển cần mở rộng thêm | `hub-games.test.js`, `full-match-hub.mjs` (natural end) |
| 25 | Gián Điệp | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Kho từ cần mở rộng thêm | `hub-games.test.js`, `full-match-hub.mjs` (3P WS) |
| 26 | Hồ Sơ Mật | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Kho từ cần mở rộng thêm | `hub-games.test.js`, `full-match-hub.mjs` (3P WS) |
| 27 | Họa Thánh | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E touch canvas mobile | `hub-games.test.js`, `full-match-hub.mjs` (draw+guess WS) |
| 28 | Bát Trận | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | UNVERIFIED | UNVERIFIED | PASS | PASS | PASS | PASS | Chưa có E2E UI chơi trọn ván | `hub-games.test.js`, `full-match-hub.mjs` |
| 29 | Oẳn tù tì | PASS | PASS | PASS | NOT_APPLICABLE | PASS | PASS | PASS | PASS | PASS | NOT_APPLICABLE | PASS | PASS | Không có | `yard.mjs`, `ui.mjs` |
| 30 | Nhảy dây | PASS | PASS | PASS | NOT_APPLICABLE | PASS | NOT_APPLICABLE | PASS | PASS | PASS | NOT_APPLICABLE | PASS | PASS | Không có | `yard.mjs`, `ui.mjs` |
| 31 | Lật hình | PASS | PASS | PASS | NOT_APPLICABLE | PASS | NOT_APPLICABLE | PASS | PASS | PASS | NOT_APPLICABLE | PASS | PASS | Không có | `yard.mjs`, `ui.mjs` |

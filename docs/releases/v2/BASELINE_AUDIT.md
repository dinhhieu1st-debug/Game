# Baseline Audit V2 — Hội Quán Bốn Mùa

Ngày kiểm toán: 30/12/2026  
Mốc commit trước khi thực hiện V2: `3240302` (nhánh `feature/full-product-completion`, đồng bộ với `main` và production `5f3dc411-646e-4f73-8d1c-cc995bc9214f`).

## 1. Tồn đọng Phát hiện ở Baseline V1 → V2

| Mức | Hạng mục | Hiện trạng Baseline | Xử lý trong V2 |
|---|---|---|---|
| **P1** | `tests/e2e/yard.mjs` FAIL (`0 !== 5`) | Whitelist route mock cũ chặn các module mới của `duel-rules.js` | Đã sửa dùng danh sách `serverOnly` tối thiểu; giữ nguyên 100% assertion → **PASS** |
| **P1** | `tests/e2e/duel-ui.mjs` FAIL (`ECONNREFUSED :8793`) | Hardcode port `8793` | Đã tạo `tests/helpers/config.mjs` đọc `BASE_URL`/`LOCAL_HUB`/`HUB_PORT` + `waitForServer()` → **PASS** |
| **P1** | `tests/e2e/chess-browser.mjs` chưa chạy | Phụ thuộc `channel: 'msedge'` | Đã chuyển dùng `tests/helpers/config.mjs` + Chromium SwiftShader → **PASS (`--board`)** |
| **P1** | 19 Hub Games chưa kiểm thử online WebSocket thực tế | Chỉ có unit test engine | Đã viết `tests/integration/full-match-hub.mjs` kiểm tra 19/19 trò qua `DuelRoom` WebSocket (tạo phòng, tham gia đủ `minPlayers`, privacy, từ chối sai lượt, reconnect, chơi thật/kết thúc, đồng bộ kết quả, replay) → **PASS 19/19** |
| **P2** | Sảnh game V1 để Banner Sân trường trên cùng, 24 trò chỉ có chữ, placeholder bị cắt trên mobile | Người dùng mobile phải cuộn nhiều; chip danh mục nhiều hàng | Đã đưa Bàn Hội Quán & 24 trò lên đầu; tạo artwork SVG 16:9 nguyên bản cho 24 GameCards (`public/js/game-artwork.js`); thêm **Game Detail Dialog**; rút gọn placeholder `"Tìm trò chơi..."`; chip cuộn ngang 1 hàng trên mobile |
| **P3** | 12 file SVG lá bài J/Q/K nặng `5.766.630` bytes (~5,50 MiB) | Nhiều tọa độ thập phân 3 chữ số & metadata Serif | Đã tối ưu bằng `scripts/optimize-cards-svg.mjs` xuống `3.069.884` bytes (**-47%**), kiểm chứng 0 `BROKEN_IMAGES` |

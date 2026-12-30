# Báo cáo Nghiệm thu Cuối cùng V2.1.1 — Hội Quán Bốn Mùa

Ngày hoàn tất: 30/12/2026  
Trạng thái tổng thể: **PARTIAL COMPLETION (Hoàn thành 100% sửa 67 lỗi vượt khung & Strict Matrix 465/465 PASS; ghi nhận minh bạch các hạng mục còn phụ thuộc tài nguyên/môi trường ngoài)**.

## 1. Bảng Ma trận Responsive Strict (V2.1.1)

| Chỉ số | Giá trị thực tế |
|---|---:|
| Expected combinations (31 games × 15 viewports) | **465** |
| Executed | **465** |
| Unique combinations | **465** |
| Duplicate combinations | **0** |
| Missing combinations | **0** |
| **STRICT PASS** (`docOverflow<=2`, `boxOverflow<=2`, occlusion, canvas, images, pageErrors) | **465** |
| **FAIL** | **0** |
| **BLOCKED / NOT_RUN / UNVERIFIED** | **0** |
| **Baseline 67 overflow cases fixed** | **67 / 67 (tất cả xuống `0px`)** |
| **Ảnh bàn chơi đại diện V2.1.1** | **93 ảnh** (`artifacts/qa/v2.1.1/games/<id>/*.png`) + 5 ảnh sảnh |
| **Trang QA tương tác nội bộ** | `artifacts/qa/v2.1.1/index.html` |

## 2. Kết quả Kiểm thử Hồi quy

- `npm run check`: **PASS**
- `npm test` (Unit + Inventory + Catalog): **54 PASS / 0 FAIL / 0 SKIP**
- `npm run test:ui:detectors` (Negative test 8 fault fixtures): **PASS (8/8)**
- `npm run test:ui:matrix` (Strict 465 combinations): **PASS (465/465)**

## 3. Hạng mục Chưa Hoàn thành Đầy đủ (Ghi nhận Minh bạch)
1. **Ảnh tham chiếu `design-reference/lobby-desktop.png` & `lobby-mobile.png`**: Chưa có trong workspace nên chưa thể đối chiếu trực tiếp với file mẫu.
2. **Artwork raster điện ảnh 960×600 WebP**: Hiện 30/31 game dùng SVG vector nguyên bản sắc nét nhẹ (Cờ Vua 3D dùng ảnh 3D WebP thật); cần bộ ảnh raster nếu muốn phong cách 3D/điện ảnh.
3. **Đa trình duyệt & Thiết bị thật**: Chạy trên Chromium (Windows); chưa chạy Firefox, WebKit (Safari), iOS/Android thật và Lighthouse/axe-core HTTPS.
4. **Hợp nhất hoàn toàn UI Phòng giữa `onlineView` và `#duel`** & **Chơi trọn ván E2E tự nhiên cho 19 Hub Games**: Chuyển sang phạm vi V2.2.

# Báo cáo Xử lý 67 Trường Hợp Vượt Khung (V2.1.1)

Ngày hoàn tất: 30/12/2026  
Nguồn đối chiếu trước sửa: `artifacts/qa/v2.1/reports/responsive-matrix.json`\
Nguồn đối chiếu sau sửa: `artifacts/qa/v2.1.1/reports/responsive-matrix.json`\
Trang QA trực quan nội bộ: `artifacts/qa/v2.1.1/index.html`

## 1. Nguyên nhân Gốc (Root Cause)

1. **Rò rỉ CSS `.stage` từ `public/css/yard.css` (dòng 33)**:
   `#yardGame footer, .stage { display: flex; gap: 6px; justify-content: center }` (mặc định `flex-direction: row; flex-wrap: nowrap`) áp dụng nhầm sang toàn bộ `#duel .stage.hub-game` của 19 trò chơi trong `DuelRoom`, khiến các khối con (`hub-bar`, `hub-canvas`, `duel-actions`, `hub-chips`, `form`) bị ép xếp nằm ngang tràn khỏi khung `#duel`.
2. **Thiếu `box-sizing: border-box` và `min-width: 0` cho input/range/canvas bên trong `#duel`**:
   Khiến thanh slider (`bowling`, `bia`), ô nhập liệu (`giandiep`, `hoathanh`, `masoi`) và nút bài (`elementia`, `baibip`) cộng thêm border/padding vượt quá `clientWidth`.

## 2. Cách Sửa (Không Dùng `overflow:hidden` Che Lỗi)

Sửa trực tiếp tại `public/css/duels.css`:
- Tách `#duel .stage.hub-game` thành `display: flex; flex-direction: column; align-items: stretch; width: 100%; min-width: 0;`.
- Áp dụng `box-sizing: border-box` cho `#duel` và toàn bộ phần tử con.
- Bố trí `.duel-actions`, `label`, `input[type="range"]`, `input`, `button` dùng `flex-wrap: wrap; min-width: 0; max-width: 100%; overflow-wrap: anywhere`.

## 3. Bảng So Sánh 67 Trường Hợp Trước và Sau Sửa

| Game | Số viewport vượt khung V2.1 | Max `boxOverflow` V2.1 | Max `boxOverflow` V2.1.1 | Trạng thái sau sửa | Ảnh đối chiếu |
|---|---:|---:|---:|---|---|
| Elementia (`elementia`) | 1/15 (`320×568`) | `+11px` | **`0px`** | **FIXED (15/15 STRICT PASS)** | `artifacts/qa/v2.1.1/games/elementia/*.png` |
| Bài Bịp (`baibip`) | 7/15 (`320..430`) | `+12px` | **`0px`** | **FIXED (15/15 STRICT PASS)** | `artifacts/qa/v2.1.1/games/baibip/*.png` |
| Ma Sói (`masoi`) | 7/15 (`320..430`) | `+78px` | **`0px`** | **FIXED (15/15 STRICT PASS)** | `artifacts/qa/v2.1.1/games/masoi/*.png` |
| Gián Điệp (`giandiep`) | 7/15 (`320..430`) | `+155px` | **`0px`** | **FIXED (15/15 STRICT PASS)** | `artifacts/qa/v2.1.1/games/giandiep/*.png` |
| Bi-a lỗ (`bia`) | 15/15 | `+24px` | **`0px`** | **FIXED (15/15 STRICT PASS)** | `artifacts/qa/v2.1.1/games/bia/*.png` |
| Bowling (`bowling`) | 15/15 | `+154px` | **`0px`** | **FIXED (15/15 STRICT PASS)** | `artifacts/qa/v2.1.1/games/bowling/*.png` |
| Họa Thánh (`hoathanh`) | 15/15 | `+141px` | **`0px`** | **FIXED (15/15 STRICT PASS)** | `artifacts/qa/v2.1.1/games/hoathanh/*.png` |
| **Tổng cộng** | **67 / 465** | **+155px** | **`0px` (0/465)** | **67 / 67 FIXED** | `artifacts/qa/v2.1.1/index.html` |

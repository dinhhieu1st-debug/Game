# ARTWORK MATRIX — 31 Game 3D WebP Covers (V2.1.2)

- **Thư mục tài nguyên**: `public/assets/game-covers/` (`<gameId>.webp` 960×600 HD & `<gameId>-480.webp` 480×300 card).
- **Tổng dung lượng 31 ảnh 480×300 (hiển thị tại sảnh)**: **448.0 KB** (~14.4 KB/card, `loading="lazy"`, `decoding="async"`, `srcset` responsive, tự động fallback về SVG nếu lỗi tải).
- **Tổng dung lượng 31 ảnh 960×600 (hiển thị tại Game Detail)**: **1,431.9 KB** (~46.2 KB/ảnh).
- **Contact Sheet kiểm chứng trực quan**: `artifacts/v2.1.2/artwork/contact-sheet-31.png` (đã xem toàn bộ 31 ô; đã phát hiện & sửa lỗi xoay UV ở `oantuti` và độ sáng thân tàu ở `fleet`).

## Phân loại nguồn tài nguyên nguyên bản (31/31 game — 0 watermark, 0 hotlink, 0 sao chép)

| Nhóm nguồn | Số lượng | Danh sách Game ID | Trạng thái |
| :--- | :---: | :--- | :--- |
| **Nano Banana 3D Cinematic Render** (crop chuẩn 16:10) | 16 | `chess`, `quan`, `tienlen`, `poker`, `elementia`, `baibip`, `meono`, `scoundrel`, `typhu`, `cangua`, `khaihoang`, `lanhdia`, `battran`, `masoi`, `hosomat`, `bowling` | `PREMIUM_VERIFIED` |
| **Three.js 0.180.0 PBR Offline 3D Studio** (`scripts/render-3d-covers.mjs` — ACESFilmic, PCFSoftShadowMap, vật liệu gỗ/nỉ/ngà/lá bài SVG thật) | 15 | `xiangqi`, `caro`, `domino`, `sam`, `loantrieu`, `daochinh`, `giandiep`, `bia`, `fleet`, `noitu`, `hoathanh`, `oantuti`, `nhayday`, `lathinh`, `taixiu` | `ACCEPTABLE` (3D PBR thật, có thể nâng cấp thêm bằng AI khi quota model mở lại) |

> **Ghi chú trung thực**: Do model `gemini-nano-banana-3` đạt giới hạn quota (`HTTP 429 RESOURCE_EXHAUSTED`) sau 16 ảnh đầu tiên, 15 ảnh còn lại được dựng thành cảnh 3D PBR thực thụ bằng Three.js 0.180.0 (không dùng SVG chuyển sang WebP). Tài nguyên `/chess/preview.webp` và `/assets/brand-mark-legacy.svg` vẫn được giữ nguyên để có thể rollback bất cứ lúc nào.

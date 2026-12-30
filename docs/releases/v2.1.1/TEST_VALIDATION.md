# Báo cáo Kiểm thử Âm tính Bộ Detector (V2.1.1)

Script: `tests/visual/v2.1.1/validate-detectors.mjs` (`npm run test:ui:detectors`)\
Module detector: `tests/visual/v2.1.1/helpers/detectors.mjs`

## Kết quả Xác minh 8 Fixture Cố Tình Gây Lỗi

| # | Fixture lỗi | Kết quả Detector | Trạng thái |
|---|---|---|---|
| 1 | Container có nội dung rộng hơn khung +160px (`boxOverflow`) | `status=FAIL`, `containerOverflowValid=FAIL` | **PASS** |
| 2 | Button nằm ngoài màn hình (`left: 400px` trên 360px) | `status=FAIL`, `controlsAccessible=FAIL` | **PASS** |
| 3 | Button bị lớp overlay che kín tại tâm điểm (`elementFromPoint`) | `status=FAIL`, `controlsAccessible=FAIL` | **PASS** |
| 4 | Canvas kích thước `0×0` | `status=FAIL`, `canvasValid=FAIL` | **PASS** |
| 5 | Game container không tồn tại / chưa render | `status=FAIL`, `rootVisible=FAIL` | **PASS** |
| 6 | Ảnh lỗi (`naturalWidth === 0`) | `status=FAIL`, `brokenImagesValid=FAIL` | **PASS** |
| 7 | Lỗi JavaScript (`pageerror`) | `status=FAIL`, `pageErrorsValid=FAIL` | **PASS** |
| 8 | Ma trận thiếu viewport & trùng tổ hợp | `valid=false`, `duplicateCombinations=1`, `missingCombinations=1` | **PASS** |

Tổng kết: **8/8 fault fixtures được phát hiện chính xác**, không có hiện tượng bỏ qua lỗi như ở V2.1.

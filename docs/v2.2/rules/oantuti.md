# Oẳn Tù Tì (`oantuti`)

- **Biến thể / Ruleset ID**: `oantuti-local-v2`
- **Phiên bản luật**: `2.2.0`
- **Mức tuân thủ nguồn**: `ORIGINAL`
- **Nguồn đối chiếu**: Trò chơi dân gian Việt Nam (cùng thiết bị, không dùng xu)
- **Số người chơi**: 1–2
- **Chế độ hỗ trợ**: bot, local

## 1. Giới thiệu & Hướng dẫn nhanh
Búa thắng Kéo, Kéo thắng Bao, Bao thắng Búa. Hòa không cộng điểm. Ai đạt 3 điểm trước thắng. Chơi nhanh không dùng xu.

## 2. Cách bắt đầu & Thiết lập
Tỷ số bắt đầu 0–0. Không sử dụng xu ảo.

## 3. Thứ tự lượt & Quy tắc chi tiết
Chọn Búa, Kéo hoặc Bao mỗi lượt.

## 4. Hành động hợp lệ
Chọn 1 trong 3 ký hiệu: Búa, Kéo, Bao.

## 5. Hành động bị cấm
Chọn tiếp sau khi đã có bên đạt 3 điểm (phải bấm Chơi lại).

## 6. Luật đặc biệt & Ngoại lệ
Hai lựa chọn giống nhau là hòa, không cộng điểm cho bên nào.

## 7. Cách tính điểm
Mỗi lượt thắng +1 điểm, chạm 3 điểm thắng ván.

## 8. Điều kiện chiến thắng & Hòa
- **Thắng**: Đạt 3 điểm trước.
- **Hòa**: Hòa từng lượt (ván tiếp tục đến khi có bên đủ 3 điểm).

## 9. Ví dụ minh họa
Hợp lệ: Bạn chọn Búa, Máy chọn Kéo → Bạn +1 điểm.

## 10. Hết giờ, Mất kết nối & Chơi lại
- **Hết giờ**: Không giới hạn thời gian (chế độ cục bộ).
- **Mất kết nối**: Chơi trực tiếp trên thiết bị, không phụ thuộc mạng.
- **Chơi lại**: Bấm Chơi lại để reset tỷ số về 0–0.

## 11. Bảo mật thông tin
Lựa chọn của máy sinh ngẫu nhiên công bằng sau khi người chơi chọn.

## 12. Kiểm thử liên quan
- Unit luật: `tests/v2.2/rules/all-rules.test.js` (`--game=oantuti`)
- Đồng bộ & Idempotency: `tests/v2.2/multiplayer/sync-idempotency.test.js`
- Bảo mật thông tin riêng tư: `tests/v2.2/visibility/privacy.test.js`
- Trọn ván online: `tests/v2.2/full-match/run-full-match.mjs` (`--game=oantuti`)
- Tình trạng xác minh: **VERIFIED_HOIQUAN_VARIANT**

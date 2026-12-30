# Cờ Tướng (Xiangqi) · Hội Quán v1

[Tham chiếu danh mục](https://dautri.com/co-tuong) · [Nguồn đối chiếu chính thức: World Xiangqi Rules (WXF 2018)](https://www.wxf-xiangqi.org/images/wxf-rules/2018_World_XiangQi_Rules_English2018.pdf).

## Thành phần và thiết lập bàn cờ

- Hai người chơi: **Đỏ** (đi trước, ở nửa bàn dưới hàng `5–9`) và **Đen** (ở nửa bàn trên hàng `0–4`).
- Bàn cờ gồm **9 cột × 10 hàng** (90 giao điểm), chia đôi bởi **Sông** giữa hàng `4` và hàng `5`.
- **Cung Tướng** là hình vuông `3 × 3` ở giữa hai đáy: Đen tại cột `3–5`, hàng `0–2`; Đỏ tại cột `3–5`, hàng `7–9`.
- Mỗi bên có 16 quân: 1 Tướng (Soái), 2 Sĩ, 2 Tượng (Tịnh), 2 Xe, 2 Pháo, 2 Mã, 5 Tốt (Binh).

## Cách di chuyển hợp lệ

1. **Tướng / Soái (`K`/`k`)**: Đi 1 ô ngang hoặc dọc trong phạm vi Cung Tướng.
   - **Lộ mặt tướng (Flying General)**: Hai Tướng không được đứng cùng một cột mà không có quân nào chắn giữa. Mọi nước đi dẫn tới lộ mặt tướng đều không hợp lệ.
2. **Sĩ (`A`/`a`)**: Đi 1 ô chéo trong phạm vi Cung Tướng.
3. **Tượng / Tịnh (`E`/`e`)**: Đi chéo đúng 2 ô (`±2, ±2`), không được qua sông. Bị **cản mắt Tượng** nếu giao điểm giữa (`±1, ±1`) có quân bất kỳ.
4. **Xe (`R`/`r`)**: Đi ngang hoặc dọc bất kỳ số ô trống nào; ăn quân đối phương đứng đầu tiên trên đường đi.
5. **Mã (`H`/`h`)**: Đi hình chữ nhật `2 × 1` (1 ô thẳng rồi 1 ô chéo ra ngoài). Bị **cản chân Mã** nếu ô thẳng kề liền trên hướng đi có quân bất kỳ.
6. **Pháo (`C`/`c`)**: Di chuyển không ăn quân giống Xe (đường trống). Khi ăn quân đối phương phải nhảy qua **đúng 1 quân** bất kỳ (ngòi Pháo) nằm trên cùng hàng hoặc cột.
7. **Tốt / Binh (`P`/`p`)**: Chưa qua sông chỉ đi thẳng 1 ô (Đỏ giảm hàng, Đen tăng hàng). Sau khi qua sông được đi thẳng 1 ô hoặc đi ngang 1 ô. Không bao giờ đi lùi.

## Hành động không hợp lệ

- Đi sai lượt, đi sau khi ván đã kết thúc, chọn ô trống hoặc quân của đối phương.
- Ăn quân cùng phe.
- Di chuyển sai quy tắc quân, bị cản chân Mã, cản mắt Tượng, thiếu hoặc thừa ngòi Pháo, Tượng qua sông, Tướng/Sĩ ra khỏi cung.
- Nước đi để Tướng phe mình bị chiếu hoặc để hai Tướng đối mặt trực tiếp.

## Điều kiện thắng, thua và hòa

- **Chiếu bí (Checkmate)**: Bên đến lượt đang bị chiếu và không còn nước đi hợp lệ nào → bên đó **thua**.
- **Hết nước đi / Khốn bí (Stalemate)**: Theo luật Cờ Tướng WXF, bên đến lượt không bị chiếu nhưng không còn nước đi hợp lệ nào cũng bị xử **thua** (khác với Cờ Vua).
- **Hòa do không đủ quân chiếu bí**: Khi cả hai bên không còn bất kỳ quân tấn công nào (Xe, Pháo, Mã, Tốt) → tự động **hòa**.
- **Luật 60 nước không ăn quân**: Nếu trải qua 120 nửa nước (60 nước đầy đủ) liên tiếp không có quân nào bị ăn → tự động **hòa**.
- **Lặp thế 3 lần & Chiếu dai (Perpetual Check)**:
  - Khi cùng một thế cờ (vị trí quân + bên đến lượt) xuất hiện lần thứ 3: nếu một bên liên tục chiếu ở mọi nước đi của mình trong chu kỳ lặp còn đối phương không chiếu liên tục, bên chiếu dai bị xử **thua** theo tinh thần luật WXF.
  - Các trường hợp lặp thế 3 lần không phải chiếu dai (lặp hòa bình hoặc hai bên cùng lặp) được xử **hòa** (phiên bản v1 chưa phân tách chi tiết từng nhánh đuổi dai phức tạp của WXF, ghi nhận rõ tại `GAME_STATUS.md`).

## Phòng online

- Hai tài khoản vào bằng mã phòng, phòng công khai hoặc lời mời bạn bè.
- Đỏ đi trước ở ván đầu, đổi bên đi trước mỗi lần tái đấu.
- Mỗi lượt 60 giây. Hết giờ hoặc đầu hàng xử thua. Có đề nghị hòa và tái đấu.
- Thắng tự nhiên sau tối thiểu 8 nửa nước và 60 giây có thể nhận 5 xu ảo theo quy tắc chống farm của `duel_rewards`.

## Kiểm chứng

Kiểm tra đầy đủ tại `tests/unit/xiangqi.test.js`: thế cờ ban đầu, di chuyển 7 loại quân, cản Mã, cản Tượng, ngòi Pháo, Tượng không qua sông, Tốt qua sông, lộ mặt tướng, chiếu và bắt buộc đỡ chiếu, chiếu bí, hết nước đi xử thua, hòa 60 nước không ăn quân, hòa không đủ quân tấn công, và xử thua chiếu dai 3 lần.

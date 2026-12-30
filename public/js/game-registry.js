export const registry = {}

export const catalog = {
  xiangqi: {name:'Cờ Tướng', min:2, max:2, category:'board', help:'Đỏ đi trước trên bàn 9 × 10. Đầy đủ luật Tướng, Sĩ, Tượng, Xe, Pháo, Mã, Tốt, cấm lộ mặt tướng và cấm chiếu dai. Chiếu bí hoặc làm đối thủ hết nước đi đều thắng. 60 nước không ăn quân hoặc không đủ quân chiếu bí thì hòa.'},
  fleet: {name:'Bắn Tàu', min:2, max:2, category:'board', help:'Vịnh Bốn Mùa · Mỗi bên có 4 tàu dài 4, 3, 3, 2 trên biển 8 × 8. Xếp ngang hoặc dọc, được chạm nhưng không chồng. Hết 60 giây máy giữ đội hình hợp lệ đã tạo. Hai bên luân phiên bắn một ô mỗi lượt. Trúng 1 điểm, trượt đổi lượt, phá hết 12 ô tàu trước để thắng.'},
  caro: {name:'Cờ ca rô', min:2, max:2, category:'board', help:'X đi trước. Chọn ô trống để nối ít nhất 5 dấu ngang, dọc hoặc chéo. Chặn cả hai đầu vẫn thắng. Kín bàn mà chưa thắng thì hòa.'},
  quan: {name:'Ô ăn quan', min:2, max:2, category:'casual', help:'Chọn ô dân hàng mình rồi chọn hướng. Rải hết thì bốc tiếp ô dân kế bên. Cách một ô trống thì ăn ô có quân sau đó, có thể ăn tiếp. Gặp quan khi bốc thì dừng. ★ tính 5 điểm, dân 1 điểm. Hết dân phải rải lại 5 điểm, được vay. Hết hai quan, thu dân hàng mình, ai nhiều điểm hơn thắng.'},
  domino: {name:'Domino', min:2, max:2, category:'board', help:'Block hai người, 7 quân mỗi bên, không bốc. Chọn quân rồi ghép số trùng vào đầu trái hoặc phải. Chỉ bỏ lượt nếu không thể ghép. Hết quân hoặc cả hai bỏ lượt thì so tổng chấm còn lại. Bên ít hơn ghi phần chênh lệch, bằng nhau hòa. Mỗi trận một ván.'}
}

export function registerGame(id, def) {
  registry[id] = def
  catalog[id] = {
    name: def.name,
    help: def.help,
    min: def.min ?? 2,
    max: def.max ?? 2,
    category: def.category || 'board',
    anyTurn: !!def.anyTurn
  }
}

export function check(ok, reason = 'Nước đi không hợp lệ') {
  if (!ok) throw new Error(reason)
}

export function randInt(n) {
  const word = new Uint32Array(1)
  do { crypto.getRandomValues(word) } while (word[0] >= 2 ** 32 - 2 ** 32 % n)
  return word[0] % n
}

export function shuffleArr(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

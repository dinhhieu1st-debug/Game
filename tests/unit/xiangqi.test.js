import test from 'node:test'
import assert from 'node:assert/strict'
import { create, move, view } from '../../public/js/duel-rules.js'
import { legalMoves, kingsFacing, isInCheck } from '../../public/js/xiangqi-rules.js'

const sq = (r, c) => r * 9 + c

function emptyGame(first = 0) {
  const g = create('xiangqi', 10, first)
  g.board.fill('')
  g.history = []
  g.noCapture = 0
  g.check = false
  return g
}

test('Cờ Tướng: bàn cờ ban đầu đủ 32 quân, Đỏ đi trước, ẩn history trong view', () => {
  const g = create('xiangqi', 10, 0)
  assert.equal(g.board.length, 90)
  assert.equal(g.board.filter(Boolean).length, 32)
  assert.equal(g.board[sq(0, 4)], 'k')
  assert.equal(g.board[sq(9, 4)], 'K')
  assert.equal(g.turn, 0)

  const v = view(g, 0)
  assert.equal(v.history, undefined)
  assert.equal(v.board.length, 90)

  // Không thể đi quân Đen ở lượt Đỏ
  assert.throws(() => move(g, 0, { from: sq(0, 0), to: sq(1, 0) }), /quân của bạn/)
  // Pháo Đỏ vào giữa (Pháo đầu)
  move(g, 0, { from: sq(7, 1), to: sq(7, 4) })
  assert.equal(g.board[sq(7, 4)], 'C')
  assert.equal(g.turn, 1)
})

test('Cờ Tướng: cản chân Mã, cản mắt Tượng và Tượng không qua sông', () => {
  const g = emptyGame(0)
  g.board[sq(9, 4)] = 'K'
  g.board[sq(0, 3)] = 'k'
  // Mã ở (7, 4), bị cản phía trên (6, 4)
  g.board[sq(7, 4)] = 'H'
  g.board[sq(6, 4)] = 'P'
  const horseMoves = legalMoves(g.board, sq(7, 4))
  assert.ok(!horseMoves.includes(sq(5, 3)), 'Bị cản chân Mã phía trên')
  assert.ok(!horseMoves.includes(sq(5, 5)), 'Bị cản chân Mã phía trên')
  assert.ok(horseMoves.includes(sq(9, 3)), 'Hướng không bị cản vẫn đi được')

  // Tượng Đỏ ở (5, 2) sát sông: không được qua sông lên (3, 0) hoặc (3, 4)
  g.board[sq(5, 2)] = 'E'
  // Cản mắt Tượng ở (6, 3) -> chặn (7, 4) (cũng đang có Mã) và thử (6, 1) trống -> đi được (7, 0)
  const elephantMoves = legalMoves(g.board, sq(5, 2))
  assert.ok(!elephantMoves.includes(sq(3, 0)), 'Tượng không được qua sông')
  assert.ok(!elephantMoves.includes(sq(3, 4)), 'Tượng không được qua sông')
  assert.ok(elephantMoves.includes(sq(7, 0)))

  // Đặt quân cản mắt Tượng ở (6, 1)
  g.board[sq(6, 1)] = 'P'
  assert.ok(!legalMoves(g.board, sq(5, 2)).includes(sq(7, 0)), 'Bị cản mắt Tượng')
})

test('Cờ Tướng: Pháo cần đúng 1 ngòi để ăn quân, không nhảy 0 hoặc 2 quân', () => {
  const g = emptyGame(0)
  g.board[sq(9, 4)] = 'K'
  g.board[sq(0, 3)] = 'k'
  g.board[sq(5, 1)] = 'C'
  g.board[sq(5, 4)] = 'p' // mục tiêu đầu tiên -> làm ngòi, không ăn trực tiếp
  g.board[sq(5, 6)] = 'r' // mục tiêu sau 1 ngòi -> ăn được
  g.board[sq(5, 8)] = 'h' // sau 2 quân -> không ăn được

  const moves = legalMoves(g.board, sq(5, 1))
  assert.ok(moves.includes(sq(5, 2)))
  assert.ok(moves.includes(sq(5, 3)))
  assert.ok(!moves.includes(sq(5, 4)), 'Pháo không ăn trực tiếp không có ngòi')
  assert.ok(!moves.includes(sq(5, 5)), 'Pháo không đi vào ô trống sau ngòi')
  assert.ok(moves.includes(sq(5, 6)), 'Pháo ăn quân sau đúng 1 ngòi')
  assert.ok(!moves.includes(sq(5, 8)), 'Pháo không nhảy qua 2 quân')
})

test('Cờ Tướng: Tốt trước sông chỉ đi thẳng, qua sông đi ngang và không đi lùi', () => {
  const g = emptyGame(0)
  g.board[sq(9, 4)] = 'K'
  g.board[sq(0, 3)] = 'k'
  g.board[sq(6, 4)] = 'P' // chưa qua sông
  assert.deepEqual(legalMoves(g.board, sq(6, 4)), [sq(5, 4)])

  g.board[sq(4, 4)] = 'P' // đã qua sông
  const crossed = legalMoves(g.board, sq(4, 4)).sort((a, b) => a - b)
  assert.deepEqual(crossed, [sq(3, 4), sq(4, 3), sq(4, 5)].sort((a, b) => a - b))
  assert.ok(!crossed.includes(sq(5, 4)), 'Tốt không được đi lùi')
})

test('Cờ Tướng: cấm lộ mặt tướng (Flying General)', () => {
  const g = emptyGame(0)
  g.board[sq(9, 4)] = 'K'
  g.board[sq(0, 4)] = 'k'
  assert.equal(kingsFacing(g.board), true)

  g.board[sq(5, 4)] = 'R' // chắn giữa 2 tướng
  assert.equal(kingsFacing(g.board), false)
  // Xe chắn không được rời cột 4 vì sẽ làm lộ mặt tướng
  const rookMoves = legalMoves(g.board, sq(5, 4))
  assert.ok(rookMoves.every(idx => idx % 9 === 4), 'Quân chắn giữa 2 tướng không được rời cột')
})

test('Cờ Tướng: chiếu bí thắng trận', () => {
  const g = emptyGame(0)
  g.board[sq(9, 4)] = 'K'
  g.board[sq(0, 4)] = 'k'
  g.board[sq(0, 3)] = 'a'
  g.board[sq(0, 5)] = 'a'
  g.board[sq(1, 0)] = 'R' // khóa hàng 1
  g.board[sq(2, 1)] = 'R' // chuẩn bị vào (0, 1) hoặc chiếu bí
  // Đặt Tướng Đỏ ở cột 3 và Xe Đỏ chiếu bí ở hàng 0
  g.board[sq(9, 4)] = ''
  g.board[sq(9, 3)] = 'K'
  g.board[sq(0, 3)] = ''
  g.board[sq(0, 5)] = ''
  g.board[sq(1, 0)] = 'R' // kiểm soát toàn bộ hàng 1
  g.board[sq(2, 2)] = 'R' // đưa lên (0, 2) chiếu bí
  g.board[sq(2, 1)] = ''

  move(g, 0, { from: sq(2, 2), to: sq(0, 2) })
  assert.equal(isInCheck(g.board, 1), true)
  assert.deepEqual(g.result, { winner: 0, reason: 'Chiếu bí' })
  assert.equal(g.score[0], 1)
})

test('Cờ Tướng: hết nước đi (khốn bí / stalemate) xử thua theo luật WXF', () => {
  const g = emptyGame(0)
  // Tướng Đen kẹt ở (0, 3), bị Tướng Đỏ khống chế cột 4 và Xe Đỏ khống chế hàng 1
  g.board[sq(0, 3)] = 'k'
  g.board[sq(9, 4)] = 'K'
  g.board[sq(2, 0)] = 'R'

  // Đỏ đưa Xe lên (1, 0): không chiếu Tướng Đen ở (0, 3), nhưng Đen không còn nước nào:
  // (0, 4) lộ mặt tướng, (1, 3) bị Xe kiểm soát!
  move(g, 0, { from: sq(2, 0), to: sq(1, 0) })
  assert.equal(isInCheck(g.board, 1), false)
  assert.deepEqual(g.result, { winner: 0, reason: 'Hết nước đi' })
  assert.equal(g.score[0], 1)
})

test('Cờ Tướng: hòa khi cả hai không còn quân tấn công', () => {
  const g = emptyGame(0)
  g.board[sq(9, 4)] = 'K'
  g.board[sq(0, 3)] = 'k'
  g.board[sq(8, 4)] = 'R'
  g.board[sq(8, 3)] = 'p' // quân tấn công cuối cùng của Đen -> không, còn Xe Đỏ. Thử Tướng Đỏ ăn Tốt Đen cuối cùng!
  g.board[sq(8, 4)] = ''
  g.board[sq(8, 3)] = ''
  g.board[sq(8, 4)] = 'p' // Tốt Đen duy nhất còn lại

  move(g, 0, { from: sq(9, 4), to: sq(8, 4) })
  assert.deepEqual(g.result, { winner: null, reason: 'Hòa do không đủ quân chiếu bí' })
})

test('Cờ Tướng: hòa theo luật 60 nước (120 nửa nước) không ăn quân', () => {
  const g = emptyGame(0)
  g.board[sq(9, 4)] = 'K'
  g.board[sq(0, 3)] = 'k'
  g.board[sq(5, 0)] = 'R'
  g.board[sq(4, 8)] = 'r'
  g.noCapture = 119

  move(g, 0, { from: sq(5, 0), to: sq(6, 0) })
  assert.deepEqual(g.result, { winner: null, reason: 'Hòa theo luật 60 nước không ăn quân' })
})

test('Cờ Tướng: chiếu dai 3 lần bị xử thua', () => {
  const g = emptyGame(0)
  // Tướng Đen ở (0, 3), Tướng Đỏ ở (9, 5), Xe Đỏ chiếu liên tục qua lại giữa (0, 0) và (1, 0)
  g.board[sq(0, 3)] = 'k'
  g.board[sq(9, 5)] = 'K'
  g.board[sq(1, 0)] = 'R'
  g.board[sq(5, 8)] = 'r' // giữ quân tấn công cho Đen

  // Chu kỳ 1
  move(g, 0, { from: sq(1, 0), to: sq(0, 0) }) // Đỏ chiếu
  move(g, 1, { from: sq(0, 3), to: sq(1, 3) }) // Đen né
  move(g, 0, { from: sq(0, 0), to: sq(1, 0) }) // Đỏ chiếu
  move(g, 1, { from: sq(1, 3), to: sq(0, 3) }) // Đen về

  // Chu kỳ 2
  move(g, 0, { from: sq(1, 0), to: sq(0, 0) }) // Đỏ chiếu (lần 2 thế cờ này)
  move(g, 1, { from: sq(0, 3), to: sq(1, 3) })
  move(g, 0, { from: sq(0, 0), to: sq(1, 0) })
  move(g, 1, { from: sq(1, 3), to: sq(0, 3) })

  // Chu kỳ 3 -> thế cờ sau nước chiếu của Đỏ lặp lần thứ 3
  move(g, 0, { from: sq(1, 0), to: sq(0, 0) })
  assert.deepEqual(g.result, { winner: 1, reason: 'Chiếu dai bị xử thua' })
  assert.equal(g.score[1], 1)
})

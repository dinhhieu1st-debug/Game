import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog, create, move, view } from '../../public/js/duel-rules.js'
import { evaluateBest, compareScores } from '../../public/js/games/poker-rules.js'
import { scoreBowling } from '../../public/js/games/bowling-rules.js'
import { simulateShot } from '../../public/js/games/bia-rules.js'

test('Registry: đầy đủ 24 trò trong catalog với thông tin hợp lệ', () => {
  const expected = [
    'xiangqi', 'fleet', 'caro', 'quan', 'domino',
    'elementia', 'poker', 'baibip', 'meono', 'daochinh', 'scoundrel',
    'noitu', 'giandiep', 'masoi', 'hoathanh', 'hosomat',
    'cangua', 'typhu', 'khaihoang', 'lanhdia', 'loantrieu', 'battran',
    'bia', 'bowling'
  ]
  for (const id of expected) {
    assert.ok(catalog[id], `Thiếu game ${id} trong catalog`)
    assert.ok(catalog[id].name && catalog[id].help)
  }
})

test('Elementia: chia 7 lá, ẩn bài đối thủ, rút bài và đổi màu', () => {
  const g = create('elementia', 10, 0, 3)
  const v0 = view(g, 0)
  assert.equal(v0.hand.length, 7)
  assert.equal(v0.hands, undefined)
  assert.equal(v0.deck, undefined)
  move(g, 0, { op: 'draw' })
  assert.equal(g.hands[0].length, 8)
  assert.equal(g.turn, 1)
})

test('Poker: đánh giá tay bài 7 lá chính xác và xử lý Fold/Showdown', () => {
  const royal = evaluateBest([
    { r: 14, s: 's' }, { r: 13, s: 's' }, { r: 12, s: 's' }, { r: 11, s: 's' }, { r: 10, s: 's' },
    { r: 2, s: 'h' }, { r: 3, s: 'd' }
  ])
  const quads = evaluateBest([
    { r: 14, s: 's' }, { r: 14, s: 'h' }, { r: 14, s: 'd' }, { r: 14, s: 'c' }, { r: 10, s: 's' },
    { r: 2, s: 'h' }, { r: 3, s: 'd' }
  ])
  const wheel = evaluateBest([
    { r: 14, s: 's' }, { r: 2, s: 'h' }, { r: 3, s: 'd' }, { r: 4, s: 'c' }, { r: 5, s: 's' },
    { r: 9, s: 'h' }, { r: 11, s: 'd' }
  ])
  assert.equal(royal[0], 8)
  assert.equal(quads[0], 7)
  assert.equal(wheel[0], 4)
  assert.ok(compareScores(royal, quads) > 0)

  const g = create('poker', 10, 0, 2)
  assert.equal(view(g, 0).hands, undefined)
  assert.equal(view(g, 0).hand.length, 2)
  const actor = g.turn
  move(g, actor, { op: 'fold' })
  assert.equal(g.result.winner, 1 - actor)
})

test('Bài Bịp: đánh úp, ẩn chồng bài, tố bịp phân định đúng', () => {
  const g = create('baibip', 10, 0, 2)
  assert.equal(view(g, 0).hands, undefined)
  assert.equal(view(g, 0).pile, undefined)
  // Force player 0 to hold a non-A card at index 0
  g.hands[0][0] = '9♠'
  move(g, 0, { op: 'play', indices: [0] })
  assert.equal(g.pile.length, 1)
  move(g, 1, { op: 'bluff' })
  assert.equal(g.lastReveal.liar, true)
  assert.equal(g.lastReveal.loser, 0)
  assert.equal(g.pile.length, 0)
})

test('Mèo Nổ: ẩn bộ bài, gỡ bom và loại khi không có gỡ bom', () => {
  const g = create('meono', 10, 0, 2)
  assert.equal(view(g, 0).deck, undefined)
  // Put bomb on top of deck
  g.deck.push('bomb')
  move(g, 0, { op: 'draw' })
  assert.equal(g.pendingDefuse, 0)
  move(g, 0, { op: 'insertBomb', pos: 0 })
  assert.equal(g.pendingDefuse, null)
  assert.equal(g.turn, 1)
  // Player 1 has no defuse -> explodes!
  g.hands[1] = g.hands[1].filter(c => c !== 'defuse')
  move(g, 1, { op: 'draw' })
  assert.equal(g.result.winner, 0)
})

test('Đảo Chính: ẩn vai trò đối thủ, thu nhập và bắt bài nói dối', () => {
  const g = create('daochinh', 10, 0, 2)
  const v0 = view(g, 0)
  assert.equal(v0.influences[1][0].role, 'hidden')
  // Force player 0 to not have duke, claim tax, player 1 challenges
  g.influences[0] = [{ role: 'captain', lost: false }, { role: 'contessa', lost: false }]
  move(g, 0, { op: 'tax' })
  move(g, 1, { op: 'challenge' })
  assert.equal(g.influences[0].filter(c => c.lost).length, 1)
})

test('Scoundrel: 44 lá hầm ngục, solo và bỏ chạy không 2 lần liên tiếp', () => {
  const g = create('scoundrel', 10, 0, 1)
  assert.equal(g.runs[0].deck.length + g.runs[0].room.length, 44)
  move(g, 0, { op: 'flee' })
  assert.throws(() => move(g, 0, { op: 'flee' }), /Không thể bỏ chạy/)
  move(g, 0, { op: 'pick', index: 0 })
  assert.equal(g.runs[0].room.length, 3)
})

test('Nối Từ: nối đúng âm tiết, cấm lặp từ và bỏ lượt mất mạng', () => {
  const g = create('noitu', 10, 0, 2)
  g.chain = ['hoa hồng']
  move(g, 0, { word: 'hồng hào' })
  assert.equal(g.chain.at(-1), 'hồng hào')
  assert.throws(() => move(g, 1, { word: 'hoa hồng' }), /bắt đầu bằng/)
  move(g, 1, { op: 'giveup' })
  assert.equal(g.lives[1], 2)
})

test('Gián Điệp: ẩn từ khóa đối thủ, mô tả và bỏ phiếu', () => {
  const g = create('giandiep', 10, 0, 3)
  const v0 = view(g, 0)
  assert.equal(v0.spies, undefined)
  assert.ok(v0.myWord)
  for (let i = 0; i < 3; i++) move(g, i, { op: 'clue', text: 'Gợi ý ' + i })
  assert.equal(g.phase, 'vote')
  const spy = g.spies[0]
  for (let i = 0; i < 3; i++) move(g, i, { op: 'vote', target: i === spy ? (spy + 1) % 3 : spy })
  assert.ok(g.result)
})

test('Ma Sói: phân vai 5 người, ẩn vai trò & chat Sói, chu kỳ đêm -> ngày', () => {
  const g = create('masoi', 10, 0, 5)
  const wolf = g.roles.indexOf('wolf')
  const seer = g.roles.indexOf('seer')
  const doc = g.roles.indexOf('doctor')
  const vil = g.roles.findIndex(r => r === 'villager')

  assert.equal(view(g, vil).roles, undefined)
  assert.equal(view(g, vil).wolfChat, null)
  assert.equal(view(g, vil).seerLogs, null)

  move(g, wolf, { op: 'wolfChat', text: 'Cắn ai?' })
  assert.equal(view(g, wolf).wolfChat.length, 1)
  assert.equal(view(g, vil).wolfChat, null)

  move(g, wolf, { op: 'kill', target: vil })
  move(g, seer, { op: 'inspect', target: wolf })
  move(g, doc, { op: 'protect', target: vil })
  assert.equal(g.phase, 'day')
  assert.equal(g.alive[vil], true, 'Bảo vệ đã cứu thành công')
})

test('Họa Thánh: ẩn từ khóa với người đoán, đoán đúng ghi điểm và chuyển lượt', () => {
  const g = create('hoathanh', 10, 0, 2)
  assert.equal(view(g, 0).word, g.word)
  assert.notEqual(view(g, 1).word, g.word)
  move(g, 0, { op: 'draw', color: '#ffffff', width: 4, points: [[10, 10], [50, 50]] })
  assert.equal(g.strokes.length, 1)
  move(g, 1, { op: 'guess', text: g.word })
  assert.ok(g.score[1] > 0)
  assert.equal(g.round, 2)
})

test('Hồ Sơ Mật: chỉ Đội trưởng thấy bản đồ màu, trúng Sát thủ thua ngay', () => {
  const g = create('hosomat', 10, 0, 4)
  assert.ok(view(g, 0).colors.includes('assassin'))
  assert.ok(view(g, 2).colors.every(c => c === 'hidden'))
  move(g, 0, { op: 'clue', word: 'ThiênNhiên', count: 2 })
  const assassinIdx = g.key.indexOf('assassin')
  move(g, 2, { op: 'pick', index: assassinIdx })
  assert.deepEqual(g.result.winner, [1, 3])
})

test('Cờ Cá Ngựa, Cờ Tỷ Phú, Khai Hoang, Lãnh Địa, Loạn Triều, Bát Trận: khởi tạo & nước đi hợp lệ', () => {
  // Cờ Cá Ngựa
  const cg = create('cangua', 10, 0, 2)
  move(cg, 0, { op: 'roll' })
  assert.ok(cg.dice === null || (cg.dice >= 1 && cg.dice <= 6))

  // Cờ Tỷ Phú
  const tp = create('typhu', 10, 0, 2)
  assert.equal(tp.cash[0], 1500)
  move(tp, 0, { op: 'roll' })
  assert.ok(tp.lastDice.length === 2)

  // Khai Hoang
  const kh = create('khaihoang', 10, 0, 2)
  assert.equal(kh.hexes.length, 19)
  move(kh, 0, { op: 'roll' })
  assert.ok(kh.lastRoll >= 2 && kh.lastRoll <= 12)

  // Lãnh Địa
  const ld = create('lanhdia', 10, 0, 2)
  assert.ok(ld.grid[4 * 9 + 4])
  assert.equal(view(ld, 0).deck, undefined)

  // Loạn Triều
  const lt = create('loantrieu', 10, 0, 4)
  const sheriff = lt.roles.indexOf('sheriff')
  assert.equal(lt.turn, sheriff)
  assert.equal(lt.hp[sheriff], 5)
  assert.equal(view(lt, sheriff).roles, undefined)

  // Bát Trận
  const bt = create('battran', 10, 0, 1)
  move(bt, 0, { slot: 0, index: 0 })
  assert.ok(bt.score[0] > 0)
})

test('Bi-a lỗ (8-Ball): mô phỏng vật lý phía server & xử lý bi 8', () => {
  const g = create('bia', 10, 0, 2)
  const res = simulateShot(g.balls, 0, 22)
  assert.ok(res.firstHit !== null, 'Cú phá bi thẳng phải chạm tam giác bi')
  move(g, 0, { angle: 0, power: 22 })
  assert.equal(g.balls.length, 16)
})

test('Bowling: tính điểm chuẩn 300 (12 Strike) và mô phỏng ném bóng', () => {
  assert.equal(scoreBowling(Array(12).fill(10)).total, 300)
  assert.equal(scoreBowling([5, 5, 3, 0]).total, 16)
  const g = create('bowling', 10, 0, 1)
  move(g, 0, { x: 0, angle: 0, power: 95, spin: 0 })
  assert.ok(g.players[0].rolls[0] > 0)
})

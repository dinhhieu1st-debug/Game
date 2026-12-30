import { registerGame, randInt } from '../game-registry.js'

const TRACK = 56
const START = [0, 14, 28, 42]

function absPos(p, step) {
  return (START[p] + step) % TRACK
}

function canMoveHorse(g, p, hIdx, roll) {
  const pos = g.horses[p][hIdx]
  if (pos === -1) {
    if (roll !== 1 && roll !== 6) return false
    const startAbs = START[p]
    return !g.horses[p].some(x => x >= 0 && x < TRACK && absPos(p, x) === startAbs)
  }
  if (pos >= TRACK) {
    // Inside home ladder 56..61 (steps 1..6)
    const target = pos + 1
    if (target > TRACK + 5) return false
    if (roll !== (target - TRACK + 1)) return false
    return !g.horses[p].includes(target)
  }
  const next = pos + roll
  if (next < TRACK) {
    // Cannot pass through any horse on the track
    for (let s = pos + 1; s < next; s++) {
      const a = absPos(p, s)
      for (let q = 0; q < g.n; q++) {
        if (g.horses[q].some(x => x >= 0 && x < TRACK && absPos(q, x) === a)) return false
      }
    }
    // Cannot land on own horse
    const destAbs = absPos(p, next)
    if (g.horses[p].some(x => x >= 0 && x < TRACK && absPos(p, x) === destAbs)) return false
    return true
  }
  if (next === TRACK) {
    // Entering home ladder slot 56 (step 1)
    return !g.horses[p].includes(TRACK)
  }
  return false
}

registerGame('cangua', {
  name: 'Cờ Cá Ngựa',
  min: 2,
  max: 4,
  category: 'board',
  help: 'Mỗi người có 4 quân ngựa. Tung xúc xắc ra 1 hoặc 6 được xuất chuồng và thêm lượt. Đi hết 56 ô vòng ngoài để vào chuồng (bậc 1–6). Đá ngựa đối thủ về chuồng khi đáp trúng ô. Đưa đủ 4 ngựa vào chuồng trước là thắng!',
  create(first, n) {
    return {
      horses: Array.from({ length: n }, () => [-1, -1, -1, -1]),
      dice: null,
      turn: first,
      lastLog: 'Tung xúc xắc để bắt đầu!'
    }
  },
  view(g) { return g },
  move(g, p, action, check, finish) {
    if (action.op === 'roll') {
      check(g.dice === null, 'Bạn đã tung xúc xắc, hãy chọn ngựa đi')
      const roll = randInt(6) + 1
      g.dice = roll
      const legal = [0, 1, 2, 3].filter(h => canMoveHorse(g, p, h, roll))
      if (!legal.length) {
        g.lastLog = `Tung được ${roll} — không có nước đi hợp lệ.`
        g.dice = null
        if (roll !== 1 && roll !== 6) g.turn = (p + 1) % g.n
      } else {
        g.lastLog = `Tung được ${roll}. Chọn ngựa để di chuyển.`
      }
      return 'keepTurn'
    }

    check(action.op === 'move' && g.dice !== null, 'Hãy tung xúc xắc trước')
    const h = Number(action.horse)
    const roll = g.dice
    check(Number.isInteger(h) && h >= 0 && h < 4 && canMoveHorse(g, p, h, roll), 'Ngựa này không thể đi')

    const pos = g.horses[p][h]
    let kicked = false
    if (pos === -1) {
      g.horses[p][h] = 0
    } else if (pos >= TRACK) {
      g.horses[p][h] = pos + 1
    } else {
      g.horses[p][h] = pos + roll
    }

    const newPos = g.horses[p][h]
    if (newPos >= 0 && newPos < TRACK) {
      const destAbs = absPos(p, newPos)
      for (let q = 0; q < g.n; q++) {
        if (q === p) continue
        g.horses[q].forEach((x, idx) => {
          if (x >= 0 && x < TRACK && absPos(q, x) === destAbs) {
            g.horses[q][idx] = -1
            kicked = true
          }
        })
      }
    }

    g.score[p] = g.horses[p].filter(x => x >= TRACK).length
    g.dice = null
    g.lastLog = kicked ? `Đá ngựa đối thủ về chuồng! (xúc xắc ${roll})` : `Di chuyển ngựa #${h + 1} (${roll} bước).`

    if (g.horses[p].every(x => x >= TRACK)) {
      g.score[p] = 4
      return finish(g, p, 'Đưa đủ 4 ngựa về chuồng')
    }
    if (roll !== 1 && roll !== 6) g.turn = (p + 1) % g.n
    return 'keepTurn'
  }
})

import { registerGame, randInt } from '../game-registry.js'

export const SHAPES = [
  [[0, 0]],
  [[0, 0], [0, 1]],
  [[0, 0], [1, 0]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [1, 0], [1, 1]],
  [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [0, 1], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [0, 3]]
]

function canFit(board, shape, r, c) {
  for (const [dr, dc] of shape) {
    const nr = r + dr, nc = c + dc
    if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8 || board[nr * 8 + nc]) return false
  }
  return true
}

function anyFit(board, tray) {
  for (const sIdx of tray) {
    if (sIdx === null) continue
    const shape = SHAPES[sIdx]
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      if (canFit(board, shape, r, c)) return true
    }
  }
  return false
}

function makeSequence(len = 60) {
  return Array.from({ length: len }, () => randInt(SHAPES.length))
}

registerGame('battran', {
  name: 'Bát Trận',
  min: 1,
  max: 4,
  category: 'board',
  anyTurn: true,
  help: 'Xếp khối lên bàn 8 × 8 (1–4 người thi đấu cùng chuỗi khối). Lấp đầy hàng ngang hoặc cột dọc để xóa và ghi điểm thưởng combo. Khi không còn vị trí đặt khối nào trong khay thì kết thúc!',
  create(first, n) {
    const seq = makeSequence(90)
    const boards = Array.from({ length: n }, () => ({
      grid: Array(64).fill(0),
      tray: [seq[0], seq[1], seq[2]],
      cursor: 3,
      done: false,
      score: 0
    }))
    return { seq, boards }
  },
  view(g, p) {
    return {
      me: g.boards[p],
      summary: g.boards.map(b => ({ score: b.score, done: b.done })),
      shapes: SHAPES,
      score: g.score,
      result: g.result,
      kind: g.kind,
      n: g.n
    }
  },
  move(g, p, action, check, finish) {
    const b = g.boards[p]
    check(!b.done, 'Bạn đã kết thúc lượt chơi')
    const slot = Number(action.slot)
    const index = Number(action.index)
    check(Number.isInteger(slot) && slot >= 0 && slot < 3 && b.tray[slot] !== null, 'Khối không tồn tại')
    check(Number.isInteger(index) && index >= 0 && index < 64, 'Vị trí không hợp lệ')
    const shape = SHAPES[b.tray[slot]]
    const r = Math.floor(index / 8), c = index % 8
    check(canFit(b.grid, shape, r, c), 'Không thể đặt khối tại đây')

    for (const [dr, dc] of shape) b.grid[(r + dr) * 8 + (c + dc)] = 1
    b.tray[slot] = null
    let gained = shape.length

    const fullRows = [], fullCols = []
    for (let i = 0; i < 8; i++) {
      if (b.grid.slice(i * 8, i * 8 + 8).every(Boolean)) fullRows.push(i)
      let colOk = true
      for (let rr = 0; rr < 8; rr++) if (!b.grid[rr * 8 + i]) { colOk = false; break }
      if (colOk) fullCols.push(i)
    }
    for (const rr of fullRows) for (let cc = 0; cc < 8; cc++) b.grid[rr * 8 + cc] = 0
    for (const cc of fullCols) for (let rr = 0; rr < 8; rr++) b.grid[rr * 8 + cc] = 0
    const cleared = fullRows.length + fullCols.length
    if (cleared) gained += cleared * 10 + (cleared > 1 ? cleared * 5 : 0)

    b.score += gained
    g.score[p] = b.score

    if (b.tray.every(x => x === null)) {
      b.tray = [0, 1, 2].map(() => g.seq[b.cursor++ % g.seq.length])
    }
    if (!anyFit(b.grid, b.tray)) b.done = true

    if (g.boards.every(x => x.done)) {
      const best = Math.max(...g.boards.map(x => x.score))
      const winners = g.boards.map((x, i) => [x.score, i]).filter(([sc]) => sc === best).map(([, i]) => i)
      return finish(g, winners.length === 1 ? winners[0] : winners, 'Hoàn tất Bát Trận · điểm cao nhất ' + best)
    }
    return 'keepTurn'
  }
})

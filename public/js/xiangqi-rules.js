const INITIAL_ROWS = [
  'rheakaehr',
  '.........',
  '.c.....c.',
  'p.p.p.p.p',
  '.........',
  '.........',
  'P.P.P.P.P',
  '.C.....C.',
  '.........',
  'RHEAKAEHR'
]

export function initialBoard() {
  const board = []
  for (const row of INITIAL_ROWS) {
    for (const ch of row) board.push(ch === '.' ? '' : ch)
  }
  return board
}

export function pieceSide(piece) {
  if (!piece) return -1
  return piece >= 'A' && piece <= 'Z' ? 0 : 1
}

function inBoard(r, c) {
  return r >= 0 && r < 10 && c >= 0 && c < 9
}

function inPalace(r, c, side) {
  return c >= 3 && c <= 5 && (side === 0 ? r >= 7 && r <= 9 : r >= 0 && r <= 2)
}

function findKing(board, side) {
  const target = side === 0 ? 'K' : 'k'
  return board.indexOf(target)
}

export function kingsFacing(board) {
  const red = findKing(board, 0)
  const black = findKing(board, 1)
  if (red < 0 || black < 0) return false
  const rc = red % 9
  const bc = black % 9
  if (rc !== bc) return false
  const top = Math.min(Math.floor(red / 9), Math.floor(black / 9))
  const bottom = Math.max(Math.floor(red / 9), Math.floor(black / 9))
  for (let r = top + 1; r < bottom; r++) {
    if (board[r * 9 + rc]) return false
  }
  return true
}

function pseudoMoves(board, from) {
  const piece = board[from]
  if (!piece) return []
  const side = pieceSide(piece)
  const type = piece.toUpperCase()
  const r = Math.floor(from / 9)
  const c = from % 9
  const moves = []

  const pushIfValid = (nr, nc) => {
    if (!inBoard(nr, nc)) return
    const idx = nr * 9 + nc
    if (pieceSide(board[idx]) !== side) moves.push(idx)
  }

  if (type === 'K') {
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr
      const nc = c + dc
      if (inPalace(nr, nc, side)) pushIfValid(nr, nc)
    }
  } else if (type === 'A') {
    for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const nr = r + dr
      const nc = c + dc
      if (inPalace(nr, nc, side)) pushIfValid(nr, nc)
    }
  } else if (type === 'E') {
    for (const [dr, dc] of [[-2, -2], [-2, 2], [2, -2], [2, 2]]) {
      const nr = r + dr
      const nc = c + dc
      if (!inBoard(nr, nc)) continue
      if (side === 0 ? nr < 5 : nr > 4) continue
      const eye = (r + dr / 2) * 9 + (c + dc / 2)
      if (!board[eye]) pushIfValid(nr, nc)
    }
  } else if (type === 'R') {
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      let nr = r + dr
      let nc = c + dc
      while (inBoard(nr, nc)) {
        const idx = nr * 9 + nc
        if (!board[idx]) {
          moves.push(idx)
        } else {
          if (pieceSide(board[idx]) !== side) moves.push(idx)
          break
        }
        nr += dr
        nc += dc
      }
    }
  } else if (type === 'H') {
    const steps = [
      [-1, 0, -2, -1], [-1, 0, -2, 1],
      [1, 0, 2, -1], [1, 0, 2, 1],
      [0, -1, -1, -2], [0, -1, 1, -2],
      [0, 1, -1, 2], [0, 1, 1, 2]
    ]
    for (const [lr, lc, dr, dc] of steps) {
      const legR = r + lr
      const legC = c + lc
      if (!inBoard(legR, legC) || board[legR * 9 + legC]) continue
      pushIfValid(r + dr, c + dc)
    }
  } else if (type === 'C') {
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      let nr = r + dr
      let nc = c + dc
      let jumped = false
      while (inBoard(nr, nc)) {
        const idx = nr * 9 + nc
        if (!jumped) {
          if (!board[idx]) moves.push(idx)
          else jumped = true
        } else if (board[idx]) {
          if (pieceSide(board[idx]) !== side) moves.push(idx)
          break
        }
        nr += dr
        nc += dc
      }
    }
  } else if (type === 'P') {
    const forward = side === 0 ? -1 : 1
    pushIfValid(r + forward, c)
    const crossed = side === 0 ? r <= 4 : r >= 5
    if (crossed) {
      pushIfValid(r, c - 1)
      pushIfValid(r, c + 1)
    }
  }

  return moves
}

export function isInCheck(board, side) {
  const kingIdx = findKing(board, side)
  if (kingIdx < 0) return true
  if (kingsFacing(board)) return true
  const opp = 1 - side
  for (let i = 0; i < 90; i++) {
    if (pieceSide(board[i]) !== opp) continue
    const type = board[i].toUpperCase()
    if (type === 'A' || type === 'E' || type === 'K') continue
    if (pseudoMoves(board, i).includes(kingIdx)) return true
  }
  return false
}

export function legalMoves(board, from) {
  const piece = board[from]
  if (!piece) return []
  const side = pieceSide(piece)
  const moves = []
  for (const to of pseudoMoves(board, from)) {
    const captured = board[to]
    board[to] = piece
    board[from] = ''
    if (!isInCheck(board, side)) moves.push(to)
    board[from] = piece
    board[to] = captured
  }
  return moves
}

export function hasAnyLegalMove(board, side) {
  for (let i = 0; i < 90; i++) {
    if (pieceSide(board[i]) === side && legalMoves(board, i).length > 0) return true
  }
  return false
}

export function hasAttackingMaterial(board) {
  for (let i = 0; i < 90; i++) {
    const p = board[i]
    if (!p) continue
    const t = p.toUpperCase()
    if (t === 'R' || t === 'H' || t === 'C' || t === 'P') return true
  }
  return false
}

function positionKey(board, nextSide) {
  return board.map(x => x || '.').join('') + nextSide
}

export function createXiangqi(first = 0) {
  const board = initialBoard()
  return {
    first,
    board,
    last: null,
    check: false,
    noCapture: 0,
    history: [{ k: positionKey(board, 0), s: -1, c: false }]
  }
}

export function applyXiangqiMove(g, { from, to }, p, checkFn, finishFn) {
  const side = p === g.first ? 0 : 1
  checkFn(Number.isInteger(from) && Number.isInteger(to) && from >= 0 && from < 90 && to >= 0 && to < 90)
  checkFn(pieceSide(g.board[from]) === side, 'Hãy chọn quân của bạn')
  checkFn(legalMoves(g.board, from).includes(to), 'Nước đi không hợp lệ')

  const captured = g.board[to]
  g.board[to] = g.board[from]
  g.board[from] = ''
  g.last = [from, to]
  g.noCapture = captured ? 0 : g.noCapture + 1

  const nextSide = 1 - side
  const gaveCheck = isInCheck(g.board, nextSide)
  g.check = gaveCheck

  const key = positionKey(g.board, nextSide)
  const prevMatches = []
  for (let i = 0; i < g.history.length; i++) {
    if (g.history[i].k === key) prevMatches.push(i)
  }
  g.history.push({ k: key, s: side, c: gaveCheck })

  if (!hasAnyLegalMove(g.board, nextSide)) {
    g.score[p] = 1
    return finishFn(g, p, gaveCheck ? 'Chiếu bí' : 'Hết nước đi')
  }

  if (!hasAttackingMaterial(g.board)) {
    return finishFn(g, null, 'Hòa do không đủ quân chiếu bí')
  }

  if (prevMatches.length >= 2) {
    const startIdx = prevMatches[prevMatches.length - 1]
    const cycle = g.history.slice(startIdx + 1)
    const moverMoves = cycle.filter(e => e.s === side)
    const oppMoves = cycle.filter(e => e.s === nextSide)
    const moverPerpetual = moverMoves.length > 0 && moverMoves.every(e => e.c)
    const oppPerpetual = oppMoves.length > 0 && oppMoves.every(e => e.c)
    if (moverPerpetual && !oppPerpetual) {
      g.score[1 - p] = 1
      return finishFn(g, 1 - p, 'Chiếu dai bị xử thua')
    }
    if (oppPerpetual && !moverPerpetual) {
      g.score[p] = 1
      return finishFn(g, p, 'Đối thủ chiếu dai bị xử thua')
    }
    return finishFn(g, null, 'Hòa do lặp thế 3 lần')
  }

  if (g.noCapture >= 120) {
    return finishFn(g, null, 'Hòa theo luật 60 nước không ăn quân')
  }
}

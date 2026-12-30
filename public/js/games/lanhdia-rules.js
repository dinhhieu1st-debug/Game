import { registerGame, shuffleArr } from '../game-registry.js'

// Edges: [N, E, S, W] — 'R' road, 'C' city, 'F' field
const TILE_TEMPLATES = [
  { e: ['R', 'F', 'R', 'F'], m: false },
  { e: ['F', 'F', 'R', 'R'], m: false },
  { e: ['C', 'F', 'F', 'F'], m: false },
  { e: ['C', 'C', 'F', 'F'], m: false },
  { e: ['C', 'F', 'C', 'F'], m: false },
  { e: ['C', 'R', 'R', 'F'], m: false },
  { e: ['F', 'F', 'F', 'F'], m: true },
  { e: ['F', 'F', 'R', 'F'], m: true },
  { e: ['C', 'C', 'C', 'C'], m: false },
  { e: ['R', 'R', 'R', 'R'], m: false }
]

export function rotateEdges(e, rot) {
  const k = ((rot % 4) + 4) % 4
  return [e[(4 - k) % 4], e[(5 - k) % 4], e[(6 - k) % 4], e[(7 - k) % 4]]
}

function canPlace(grid, r, c, edges) {
  if (r < 0 || r >= 9 || c < 0 || c >= 9 || grid[r * 9 + c]) return false
  const dirs = [[-1, 0, 0, 2], [0, 1, 1, 3], [1, 0, 2, 0], [0, -1, 3, 1]]
  let touches = false
  for (const [dr, dc, myEdge, oppEdge] of dirs) {
    const nr = r + dr, nc = c + dc
    if (nr < 0 || nr >= 9 || nc < 0 || nc >= 9) continue
    const nb = grid[nr * 9 + nc]
    if (!nb) continue
    touches = true
    if (nb.e[oppEdge] !== edges[myEdge]) return false
  }
  return touches
}

function hasAnyPlacement(grid, tile) {
  for (let rot = 0; rot < 4; rot++) {
    const e = rotateEdges(tile.e, rot)
    for (let i = 0; i < 81; i++) {
      if (canPlace(grid, Math.floor(i / 9), i % 9, e)) return true
    }
  }
  return false
}

registerGame('lanhdia', {
  name: 'Lãnh Địa',
  min: 2,
  max: 5,
  category: 'board',
  help: 'Ghép ô địa hình (Đường, Thành phố, Đồng cỏ, Tu viện) khớp cạnh trên lưới 9 × 9. Đặt quân đại diện (7 quân/người) để ghi điểm công trình: Thành phố (+3/ô), Đường (+1/ô), Tu viện (+1/ô xung quanh). Hết ô địa hình so điểm!',
  create(first, n) {
    const deck = shuffleArr(Array.from({ length: 36 }, (_, i) => ({ ...TILE_TEMPLATES[i % TILE_TEMPLATES.length] })))
    const grid = Array(81).fill(null)
    grid[4 * 9 + 4] = { e: ['R', 'C', 'R', 'F'], m: false, owner: -1, meeple: null }
    return {
      grid,
      deck,
      current: deck.pop(),
      meeples: Array(n).fill(7),
      turn: first,
      lastLog: 'Xoay và đặt ô địa hình đầu tiên cạnh ô trung tâm.'
    }
  },
  view(g) {
    const { deck, ...rest } = g
    return { ...rest, deckLeft: deck.length }
  },
  move(g, p, action, check, finish) {
    check(action.op === 'place', 'Hãy đặt ô địa hình')
    const idx = Number(action.index)
    const rot = Number(action.rot) || 0
    check(Number.isInteger(idx) && idx >= 0 && idx < 81, 'Vị trí không hợp lệ')
    const edges = rotateEdges(g.current.e, rot)
    const r = Math.floor(idx / 9), c = idx % 9
    check(canPlace(g.grid, r, c, edges), 'Ô không khớp cạnh với địa hình xung quanh')

    let meeple = null
    if (action.meeple && g.meeples[p] > 0) {
      if (action.meeple === 'monastery' && g.current.m) meeple = 'monastery'
      else if (action.meeple === 'city' && edges.includes('C')) meeple = 'city'
      else if (action.meeple === 'road' && edges.includes('R')) meeple = 'road'
      if (meeple) g.meeples[p]--
    }

    g.grid[idx] = { e: edges, m: g.current.m, owner: meeple ? p : -1, meeple }
    // Immediate scoring for placed feature + adjacent bonuses
    let gained = 1
    if (meeple === 'city') gained += edges.filter(x => x === 'C').length * 2
    if (meeple === 'road') gained += edges.filter(x => x === 'R').length
    if (meeple === 'monastery') {
      let adj = 1
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if ((dr || dc) && r + dr >= 0 && r + dr < 9 && c + dc >= 0 && c + dc < 9 && g.grid[(r + dr) * 9 + c + dc]) adj++
      }
      gained += adj
    }
    g.score[p] += gained

    // Draw next placeable tile
    g.current = null
    while (g.deck.length) {
      const cand = g.deck.pop()
      if (hasAnyPlacement(g.grid, cand)) { g.current = cand; break }
    }

    if (!g.current) {
      const best = Math.max(...g.score)
      const winners = g.score.map((sc, i) => [sc, i]).filter(([sc]) => sc === best).map(([, i]) => i)
      return finish(g, winners.length === 1 ? winners[0] : winners, 'Hết ô địa hình · điểm cao nhất ' + best)
    }
    g.lastLog = `Đặt địa hình (+${gained} điểm).`
    g.turn = (p + 1) % g.n
    return 'keepTurn'
  }
})

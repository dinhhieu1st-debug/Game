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

const DIRS = [[-1, 0, 0, 2], [0, 1, 1, 3], [1, 0, 2, 0], [0, -1, 3, 1]]

export function rotateEdges(e, rot) {
  const k = ((rot % 4) + 4) % 4
  return [e[(4 - k) % 4], e[(5 - k) % 4], e[(6 - k) % 4], e[(7 - k) % 4]]
}

function canPlace(grid, r, c, edges) {
  if (r < 0 || r >= 9 || c < 0 || c >= 9 || grid[r * 9 + c]) return false
  let touches = false
  for (const [dr, dc, myEdge, oppEdge] of DIRS) {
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

// Connected component BFS for 'C' (city) or 'R' (road) starting at tile index
export function traceRegion(grid, startIdx, featureChar) {
  const visited = new Set([startIdx])
  const queue = [startIdx]
  let openEnds = 0
  const meepleTiles = []
  const meepleType = featureChar === 'C' ? 'city' : 'road'

  while (queue.length) {
    const idx = queue.shift()
    const tile = grid[idx]
    if (!tile) continue
    if (tile.meeple === meepleType && tile.owner >= 0) meepleTiles.push(idx)
    const r = Math.floor(idx / 9), c = idx % 9
    for (const [dr, dc, myEdge, oppEdge] of DIRS) {
      if (tile.e[myEdge] !== featureChar) continue
      const nr = r + dr, nc = c + dc
      if (nr < 0 || nr >= 9 || nc < 0 || nc >= 9) {
        // Board boundary closes the edge cleanly in 9x9 variant
        continue
      }
      const nIdx = nr * 9 + nc
      const nb = grid[nIdx]
      if (!nb) {
        openEnds++
      } else if (nb.e[oppEdge] === featureChar && !visited.has(nIdx)) {
        visited.add(nIdx)
        queue.push(nIdx)
      }
    }
  }

  return { tiles: [...visited], complete: openEnds === 0, meepleTiles }
}

function awardRegion(g, region, ptsPerTile) {
  if (!region.meepleTiles.length) return 0
  const counts = new Map()
  for (const tIdx of region.meepleTiles) {
    const owner = g.grid[tIdx].owner
    counts.set(owner, (counts.get(owner) || 0) + 1)
    // Return meeple to owner exactly once
    g.meeples[owner]++
    g.grid[tIdx].owner = -1
    g.grid[tIdx].meeple = null
  }
  const maxCount = Math.max(...counts.values())
  const pts = region.tiles.length * ptsPerTile
  for (const [owner, cnt] of counts.entries()) {
    if (cnt === maxCount) g.score[owner] += pts
  }
  return pts
}

function scoreCompletedMonasteries(g) {
  let totalGained = 0
  for (let i = 0; i < 81; i++) {
    const t = g.grid[i]
    if (!t || t.meeple !== 'monastery' || t.owner < 0) continue
    const r = Math.floor(i / 9), c = i % 9
    let adj = 0
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const nr = r + dr, nc = c + dc
      if (nr >= 0 && nr < 9 && nc >= 0 && nc < 9 && g.grid[nr * 9 + nc]) adj++
    }
    if (adj === 9) {
      g.score[t.owner] += 9
      g.meeples[t.owner]++
      t.owner = -1
      t.meeple = null
      totalGained += 9
    }
  }
  return totalGained
}

function scoreEndGame(g) {
  const scoredCities = new Set()
  const scoredRoads = new Set()
  for (let i = 0; i < 81; i++) {
    const t = g.grid[i]
    if (!t || t.owner < 0 || !t.meeple) continue
    if (t.meeple === 'monastery') {
      const r = Math.floor(i / 9), c = i % 9
      let adj = 0
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr, nc = c + dc
        if (nr >= 0 && nr < 9 && nc >= 0 && nc < 9 && g.grid[nr * 9 + nc]) adj++
      }
      g.score[t.owner] += adj
      g.meeples[t.owner]++
      t.owner = -1
      t.meeple = null
    } else if (t.meeple === 'city' && !scoredCities.has(i)) {
      const reg = traceRegion(g.grid, i, 'C')
      reg.tiles.forEach(x => scoredCities.add(x))
      awardRegion(g, reg, 1)
    } else if (t.meeple === 'road' && !scoredRoads.has(i)) {
      const reg = traceRegion(g.grid, i, 'R')
      reg.tiles.forEach(x => scoredRoads.add(x))
      awardRegion(g, reg, 1)
    }
  }
}

registerGame('lanhdia', {
  name: 'Lãnh Địa',
  min: 2,
  max: 5,
  category: 'board',
  help: 'Ghép ô địa hình (Đường, Thành phố, Đồng cỏ, Tu viện) khớp cạnh trên lưới 9 × 9. Đặt quân đại diện (7 quân/người) vào vùng chưa có chủ để ghi điểm công trình hoàn thành và thu hồi quân. Hết ô địa hình tổng kết điểm cuối!',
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

    g.grid[idx] = { e: edges, m: g.current.m, owner: -1, meeple: null }

    let meeple = null
    if (action.meeple) {
      check(g.meeples[p] > 0, 'Bạn đã hết quân đại diện')
      if (action.meeple === 'monastery') {
        check(g.current.m, 'Ô này không có Tu viện')
        meeple = 'monastery'
      } else if (action.meeple === 'city') {
        check(edges.includes('C'), 'Ô này không có Thành phố')
        const reg = traceRegion(g.grid, idx, 'C')
        check(reg.meepleTiles.length === 0, 'Vùng Thành phố này đã có quân chiếm lĩnh')
        meeple = 'city'
      } else if (action.meeple === 'road') {
        check(edges.includes('R'), 'Ô này không có Đường')
        const reg = traceRegion(g.grid, idx, 'R')
        check(reg.meepleTiles.length === 0, 'Tuyến Đường này đã có quân chiếm lĩnh')
        meeple = 'road'
      } else {
        check(false, 'Loại quân đại diện không hợp lệ')
      }
      g.grid[idx].owner = p
      g.grid[idx].meeple = meeple
      g.meeples[p]--
    }

    // Score completed regions touching this tile (supports merged regions & co-ownership)
    let completedPts = 0
    if (edges.includes('C')) {
      const reg = traceRegion(g.grid, idx, 'C')
      if (reg.complete) completedPts += awardRegion(g, reg, 2)
    }
    if (edges.includes('R')) {
      const reg = traceRegion(g.grid, idx, 'R')
      if (reg.complete) completedPts += awardRegion(g, reg, 1)
    }
    completedPts += scoreCompletedMonasteries(g)

    // Draw next placeable tile
    g.current = null
    while (g.deck.length) {
      const cand = g.deck.pop()
      if (hasAnyPlacement(g.grid, cand)) { g.current = cand; break }
    }

    if (!g.current) {
      scoreEndGame(g)
      const best = Math.max(...g.score)
      const winners = g.score.map((sc, i) => [sc, i]).filter(([sc]) => sc === best).map(([, i]) => i)
      return finish(g, winners.length === 1 ? winners[0] : winners, 'Hết ô địa hình · điểm cao nhất ' + best)
    }
    g.lastLog = completedPts > 0
      ? `Đặt địa hình và hoàn thành công trình (+${completedPts} điểm)!`
      : 'Đã đặt ô địa hình.'
    g.turn = (p + 1) % g.n
    return 'keepTurn'
  }
})

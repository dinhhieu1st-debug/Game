import { registerGame } from '../game-registry.js'

// 10 pin positions in lane coordinates: x in [-1, 1], y = depth
const PIN_POS = [
  [0, 0],
  [-0.22, 0.25], [0.22, 0.25],
  [-0.44, 0.50], [0, 0.50], [0.44, 0.50],
  [-0.66, 0.75], [-0.22, 0.75], [0.22, 0.75], [0.66, 0.75]
]

export function scoreBowling(rolls) {
  let total = 0
  let i = 0
  const frames = []
  for (let f = 0; f < 10; f++) {
    if (i >= rolls.length) { frames.push(null); continue }
    if (rolls[i] === 10) {
      if (i + 2 < rolls.length) { total += 10 + rolls[i + 1] + rolls[i + 2]; frames.push(total) }
      else frames.push(null)
      i += 1
    } else if (i + 1 < rolls.length) {
      const sum = rolls[i] + rolls[i + 1]
      if (sum === 10) {
        if (i + 2 < rolls.length) { total += 10 + rolls[i + 2]; frames.push(total) }
        else frames.push(null)
      } else {
        total += sum
        frames.push(total)
      }
      i += 2
    } else {
      frames.push(null)
      i += 1
    }
  }
  return { total, frames }
}

export function simulateBowlingRoll(standing, x, angle, power, spin) {
  // Gutter check
  const impactX = x + Math.tan(angle) * 0.7 + spin * 0.35
  if (Math.abs(impactX) > 0.96) return { standing: [...standing], knocked: 0, impactX, gutter: true }

  const next = [...standing]
  const radius = 0.24 + (power / 100) * 0.14
  const knockedSet = new Set()

  // Direct ball contact + pin-to-pin chain scatter
  for (let i = 0; i < 10; i++) {
    if (!next[i]) continue
    const [px, py] = PIN_POS[i]
    const ballAtPinX = impactX + (spin * 0.12 + Math.tan(angle) * 0.2) * py
    if (Math.abs(ballAtPinX - px) <= radius) knockedSet.add(i)
  }

  // Secondary scatter from struck pins based on power
  if (knockedSet.size > 0 && power >= 45) {
    const spread = 0.28 + (power / 100) * 0.22
    for (const k of [...knockedSet]) {
      const [kx, ky] = PIN_POS[k]
      for (let j = 0; j < 10; j++) {
        if (!next[j] || knockedSet.has(j)) continue
        const [px, py] = PIN_POS[j]
        if (py >= ky && Math.hypot(px - kx, py - ky) <= spread) knockedSet.add(j)
      }
    }
  }

  for (const idx of knockedSet) next[idx] = false
  return { standing: next, knocked: knockedSet.size, impactX: Math.round(impactX * 100) / 100, gutter: false }
}

registerGame('bowling', {
  name: 'Bowling',
  min: 1,
  max: 4,
  category: 'physics',
  help: 'Ten-pin Bowling 10 frame (1–4 người). Điều chỉnh vị trí, góc ném, lực và độ xoáy; máy chủ mô phỏng quỹ đạo bóng và va chạm 10 pin. Tính điểm chuẩn Strike (+2 lượt sau), Spare (+1 lượt sau) và lượt thưởng frame 10!',
  create(first, n) {
    return {
      players: Array.from({ length: n }, () => ({
        rolls: [],
        frame: 1,
        rollInFrame: 1,
        standing: Array(10).fill(true),
        done: false
      })),
      lastLog: 'Chỉnh góc, lực, độ xoáy và ném bóng!',
      turn: first
    }
  },
  view(g) {
    return {
      ...g,
      boards: g.players.map(pl => ({ ...pl, ...scoreBowling(pl.rolls) }))
    }
  },
  move(g, p, action, check, finish) {
    const pl = g.players[p]
    check(!pl.done, 'Bạn đã hoàn thành 10 frame')
    const x = Math.max(-0.85, Math.min(0.85, Number(action.x) || 0))
    const angle = Math.max(-0.45, Math.min(0.45, Number(action.angle) || 0))
    const power = Math.max(20, Math.min(100, Number(action.power) || 75))
    const spin = Math.max(-1, Math.min(1, Number(action.spin) || 0))

    const res = simulateBowlingRoll(pl.standing, x, angle, power, spin)
    pl.rolls.push(res.knocked)
    pl.standing = res.standing

    let frameOver = false
    if (pl.frame < 10) {
      if (pl.rollInFrame === 1 && res.knocked === 10) {
        frameOver = true
        g.lastLog = 'STRIKE! Đổ cả 10 pin!'
      } else if (pl.rollInFrame === 2) {
        frameOver = true
        g.lastLog = pl.standing.every(v => !v) ? 'SPARE! Dọn sạch 10 pin!' : `Hạ ${res.knocked} pin.`
      } else {
        pl.rollInFrame = 2
        g.lastLog = res.gutter ? 'Bóng lọt rãnh (Gutter ball)!' : `Hạ ${res.knocked} pin. Còn lượt 2.`
      }
      if (frameOver) {
        pl.frame++
        pl.rollInFrame = 1
        pl.standing = Array(10).fill(true)
      }
    } else {
      // 10th frame authentic rules
      const f10Start = pl.rolls.length - pl.rollInFrame
      const r1 = pl.rolls[f10Start]
      const r2 = pl.rolls[f10Start + 1]
      if (pl.rollInFrame === 1) {
        if (r1 === 10) pl.standing = Array(10).fill(true)
        pl.rollInFrame = 2
        g.lastLog = r1 === 10 ? 'STRIKE ở Frame 10!' : `Frame 10 lượt 1: hạ ${r1} pin.`
      } else if (pl.rollInFrame === 2) {
        if (r1 === 10 || r1 + r2 === 10) {
          if (pl.standing.every(v => !v)) pl.standing = Array(10).fill(true)
          pl.rollInFrame = 3
          g.lastLog = 'Được thưởng lượt ném thứ 3 ở Frame 10!'
        } else {
          pl.done = true
          frameOver = true
          g.lastLog = `Hoàn thành 10 frame!`
        }
      } else {
        pl.done = true
        frameOver = true
        g.lastLog = `Hoàn thành 10 frame!`
      }
    }

    g.score[p] = scoreBowling(pl.rolls).total

    if (g.players.every(x => x.done)) {
      const best = Math.max(...g.score)
      const winners = g.score.map((sc, i) => [sc, i]).filter(([sc]) => sc === best).map(([, i]) => i)
      return finish(g, winners.length === 1 ? winners[0] : winners, 'Hoàn thành 10 frame · điểm cao nhất ' + best)
    }

    if (frameOver) {
      for (let i = 1; i <= g.n; i++) {
        const nxt = (p + i) % g.n
        if (!g.players[nxt].done) { g.turn = nxt; break }
      }
    }
    return 'keepTurn'
  }
})

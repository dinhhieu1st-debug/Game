import { registerGame } from '../game-registry.js'

const W = 800, H = 400, R = 12, POCKET_R = 23
const POCKETS = [
  [18, 18], [W / 2, 14], [W - 18, 18],
  [18, H - 18], [W / 2, H - 14], [W - 18, H - 18]
]

function initialBalls() {
  const balls = [{ id: 0, x: 200, y: H / 2, in: true }]
  // Standard 8-ball triangle rack with 8 in center
  const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15]
  let idx = 0
  const startX = 560, dx = R * 1.76, dy = R * 2.04
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col <= row; col++) {
      balls.push({
        id: order[idx++],
        x: Math.round(startX + row * dx),
        y: Math.round(H / 2 + (col - row / 2) * dy),
        in: true
      })
    }
  }
  return balls
}

export function simulateShot(balls, angle, power) {
  const sim = balls.map(b => ({ ...b, vx: 0, vy: 0 }))
  const cue = sim[0]
  const speed = Math.max(2, Math.min(26, power))
  cue.vx = Math.cos(angle) * speed
  cue.vy = Math.sin(angle) * speed

  const pocketed = []
  const pocketMap = {}
  let firstHit = null
  let railHitAfterContact = false
  const breakRailBalls = new Set()

  for (let step = 0; step < 360; step++) {
    let moving = false
    for (const b of sim) {
      if (!b.in) continue
      b.x += b.vx
      b.y += b.vy
      b.vx *= 0.985
      b.vy *= 0.985
      if (Math.hypot(b.vx, b.vy) < 0.08) { b.vx = 0; b.vy = 0 }
      else moving = true

      // Pocket check
      for (let pi = 0; pi < POCKETS.length; pi++) {
        const [px, py] = POCKETS[pi]
        if (Math.hypot(b.x - px, b.y - py) < POCKET_R) {
          b.in = false
          b.vx = 0; b.vy = 0
          pocketed.push(b.id)
          pocketMap[b.id] = pi
          break
        }
      }
      if (!b.in) continue

      // Rail bounce
      let hitRail = false
      if (b.x < R + 12) { b.x = R + 12; b.vx = Math.abs(b.vx) * 0.88; hitRail = true }
      if (b.x > W - R - 12) { b.x = W - R - 12; b.vx = -Math.abs(b.vx) * 0.88; hitRail = true }
      if (b.y < R + 12) { b.y = R + 12; b.vy = Math.abs(b.vy) * 0.88; hitRail = true }
      if (b.y > H - R - 12) { b.y = H - R - 12; b.vy = -Math.abs(b.vy) * 0.88; hitRail = true }
      if (hitRail && firstHit !== null) {
        railHitAfterContact = true
        if (b.id !== 0) breakRailBalls.add(b.id)
      }
    }

    // Ball-ball elastic collisions
    for (let i = 0; i < sim.length; i++) {
      if (!sim[i].in) continue
      for (let j = i + 1; j < sim.length; j++) {
        if (!sim[j].in) continue
        const a = sim[i], b = sim[j]
        const dx = b.x - a.x, dy = b.y - a.y
        const dist = Math.hypot(dx, dy)
        if (dist > 0 && dist < R * 2) {
          if (firstHit === null && (a.id === 0 || b.id === 0)) firstHit = a.id === 0 ? b.id : a.id
          const nx = dx / dist, ny = dy / dist
          const overlap = (R * 2 - dist) / 2
          a.x -= nx * overlap; a.y -= ny * overlap
          b.x += nx * overlap; b.y += ny * overlap
          const dvx = a.vx - b.vx, dvy = a.vy - b.vy
          const imp = dvx * nx + dvy * ny
          if (imp > 0) {
            a.vx -= imp * nx * 0.96; a.vy -= imp * ny * 0.96
            b.vx += imp * nx * 0.96; b.vy += imp * ny * 0.96
          }
        }
      }
    }
    if (!moving) break
  }

  return {
    balls: sim.map(({ id, x, y, in: on }) => ({ id, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, in: on })),
    pocketed,
    pocketMap,
    firstHit,
    railHitAfterContact,
    breakRailCount: breakRailBalls.size
  }
}

const groupOf = id => id >= 1 && id <= 7 ? 'solid' : id >= 9 && id <= 15 ? 'stripe' : null

registerGame('bia', {
  name: 'Bi-a lỗ (8-Ball)',
  min: 2,
  max: 2,
  category: 'physics',
  help: 'Luật 8-Ball WPA. Ngắm hướng và chỉnh lực đánh; máy chủ trực tiếp mô phỏng va chạm vật lý, phản xạ băng và xác thực bi vào lỗ. Đưa hết nhóm bi của mình (Trơn 1–7 hoặc Sọc 9–15) rồi đánh bi số 8 để thắng!',
  create(first) {
    return {
      balls: initialBalls(),
      groups: [null, null], // 'solid' | 'stripe'
      isBreak: true,
      ballInHand: false,
      lastLog: 'Phá bi mở bàn! Kéo hướng trên bàn hoặc chỉnh góc + lực.',
      turn: first
    }
  },
  view(g) { return g },
  move(g, p, action, check, finish) {
    const angle = Number(action.angle)
    const power = Number(action.power)
    check(Number.isFinite(angle) && Number.isFinite(power) && power >= 2 && power <= 26, 'Thông số cú đánh không hợp lệ')

    if (g.ballInHand && Number.isFinite(action.cueX) && Number.isFinite(action.cueY)) {
      const cx = Math.max(30, Math.min(W - 30, Number(action.cueX)))
      const cy = Math.max(30, Math.min(H - 30, Number(action.cueY)))
      const overlaps = g.balls.slice(1).some(b => b.in && Math.hypot(b.x - cx, b.y - cy) < R * 2.1)
      check(!overlaps, 'Vị trí đặt bi cái bị chồng lên bi khác')
      g.balls[0] = { id: 0, x: cx, y: cy, in: true }
    }

    const wasBreak = !!g.isBreak
    g.isBreak = false
    const res = simulateShot(g.balls, angle, power)
    g.balls = res.balls
    const scratch = res.pocketed.includes(0)
    const eightDown = res.pocketed.includes(8)
    const myGroup = g.groups[p]
    const ownLeftBefore = myGroup ? g.balls.filter(b => b.in && groupOf(b.id) === myGroup).length : 7

    if (scratch) {
      g.balls[0] = { id: 0, x: 200, y: H / 2, in: true }
    }

    if (eightDown) {
      if (wasBreak && !scratch) {
        // WPA 8-Ball break: 8-ball on break without scratch -> re-spot 8-ball and continue
        const b8 = g.balls.find(b => b.id === 8)
        if (b8) { b8.x = 560; b8.y = H / 2; b8.in = true }
      } else {
        const calledOk = action.calledPocket === undefined || Number(action.calledPocket) === res.pocketMap[8]
        if (myGroup && ownLeftBefore === 0 && !scratch && calledOk) {
          g.score[p] = 8
          return finish(g, p, 'Đưa bi số 8 vào lỗ hợp lệ')
        }
        g.score[1 - p] = 8
        return finish(g, 1 - p, scratch ? 'Phạm lỗi bi cái khi đánh bi 8' : !calledOk ? 'Đưa bi 8 vào sai lỗ gọi' : 'Đưa bi 8 vào lỗ sớm')
      }
    }

    const scoredBalls = res.pocketed.filter(id => id !== 0 && id !== 8)
    const noRailFoul = !wasBreak && scoredBalls.length === 0 && !res.railHitAfterContact
    const foul = scratch || res.firstHit === null || noRailFoul || (myGroup && ownLeftBefore > 0 && groupOf(res.firstHit) !== myGroup)

    // Table remains open on break shot per WPA 8-Ball
    if (!wasBreak && !foul && !myGroup && scoredBalls.length) {
      const assigned = groupOf(scoredBalls[0])
      g.groups[p] = assigned
      g.groups[1 - p] = assigned === 'solid' ? 'stripe' : 'solid'
    }

    // Update score as number of own group pocketed
    for (let i = 0; i < 2; i++) {
      if (g.groups[i]) g.score[i] = 7 - g.balls.filter(b => b.in && groupOf(b.id) === g.groups[i]).length
    }

    if (foul) {
      g.ballInHand = true
      g.lastLog = scratch ? 'Lỗi bi cái vào lỗ! Đối thủ được đặt bi tự do.' : 'Lỗi chạm bi! Đối thủ được đặt bi tự do.'
      g.turn = 1 - p
      return 'keepTurn'
    }

    g.ballInHand = false
    const pocketedOwn = scoredBalls.some(id => !g.groups[p] || groupOf(id) === g.groups[p])
    if (pocketedOwn) {
      g.lastLog = `Đưa bi ${scoredBalls.join(', ')} vào lỗ! Tiếp tục lượt.`
      return 'keepTurn'
    }
    g.lastLog = 'Không có bi vào lỗ — đổi lượt.'
    g.turn = 1 - p
    return 'keepTurn'
  }
})

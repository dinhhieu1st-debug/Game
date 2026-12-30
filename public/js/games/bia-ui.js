const BALL_COLOR = [
  '#ffffff','#facc15','#2563eb','#dc2626','#7c3aed','#ea580c','#16a34a','#7f1d1d','#111827',
  '#facc15','#2563eb','#dc2626','#7c3aed','#ea580c','#16a34a','#7f1d1d'
]

function el(p, t, txt = '', cls = '') {
  const n = document.createElement(t)
  if (cls) n.className = cls
  n.textContent = txt
  p.append(n)
  return n
}

let aimAngle = 0
let power = 16

export function render(stage, s, act) {
  stage.replaceChildren()
  const { g, seat: p, players } = s
  const myTurn = !g.result && g.turn === p
  const gLabel = grp => grp === 'solid' ? 'Bi Trơn (1–7)' : grp === 'stripe' ? 'Bi Sọc (9–15)' : 'Bàn mở'

  el(stage, 'div', `${g.lastLog} · Bạn: ${gLabel(g.groups[p])}`, 'hub-bar')

  const canvas = el(stage, 'canvas', '', 'hub-canvas')
  canvas.width = 800
  canvas.height = 400
  const ctx = canvas.getContext('2d')

  let cueX = g.balls[0].x, cueY = g.balls[0].y

  function draw() {
    ctx.fillStyle = '#0f5132'
    ctx.fillRect(0, 0, 800, 400)
    ctx.strokeStyle = '#6b4226'
    ctx.lineWidth = 22
    ctx.strokeRect(11, 11, 778, 378)

    ctx.fillStyle = '#090d16'
    for (const [px, py] of [[18, 18], [400, 14], [782, 18], [18, 382], [400, 386], [782, 382]]) {
      ctx.beginPath(); ctx.arc(px, py, 20, 0, Math.PI * 2); ctx.fill()
    }

    if (myTurn) {
      ctx.strokeStyle = 'rgba(245,196,81,0.85)'
      ctx.setLineDash([8, 6])
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(cueX, cueY)
      ctx.lineTo(cueX + Math.cos(aimAngle) * (80 + power * 9), cueY + Math.sin(aimAngle) * (80 + power * 9))
      ctx.stroke()
      ctx.setLineDash([])
    }

    for (const b of g.balls) {
      if (!b.in) continue
      const x = b.id === 0 ? cueX : b.x
      const y = b.id === 0 ? cueY : b.y
      ctx.fillStyle = BALL_COLOR[b.id]
      ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill()
      if (b.id >= 9) {
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 3
        ctx.stroke()
      }
      if (b.id > 0) {
        ctx.fillStyle = b.id === 8 ? '#ffffff' : '#111827'
        ctx.font = 'bold 10px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(String(b.id), x, y)
      }
    }
  }
  draw()

  if (myTurn) {
    canvas.onpointerdown = e => {
      const r = canvas.getBoundingClientRect()
      const x = (e.clientX - r.left) * 800 / r.width
      const y = (e.clientY - r.top) * 400 / r.height
      if (g.ballInHand && e.shiftKey) {
        cueX = x; cueY = y
      } else {
        aimAngle = Math.atan2(y - cueY, x - cueX)
      }
      draw()
    }

    const bar = el(stage, 'div', '', 'duel-actions')
    el(bar, 'small', 'Lực đánh:')
    const pwr = el(bar, 'input', '')
    pwr.type = 'range'; pwr.min = 3; pwr.max = 26; pwr.value = power
    pwr.oninput = () => { power = Number(pwr.value); draw() }
    el(bar, 'button', 'Chạm bàn để ngắm · Đánh bi!', 'primary').onclick = () => {
      act('move', { angle: aimAngle, power, ...(g.ballInHand ? { cueX, cueY } : {}) })
    }
  }
}

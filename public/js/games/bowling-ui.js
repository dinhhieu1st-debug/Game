const PIN_POS = [
  [0, 0],
  [-0.22, 0.25], [0.22, 0.25],
  [-0.44, 0.50], [0, 0.50], [0.44, 0.50],
  [-0.66, 0.75], [-0.22, 0.75], [0.22, 0.75], [0.66, 0.75]
]

function el(p, t, txt = '', cls = '') {
  const n = document.createElement(t)
  if (cls) n.className = cls
  n.textContent = txt
  p.append(n)
  return n
}

let posX = 0, angle = 0, power = 80, spin = 0

export function render(stage, s, act) {
  stage.replaceChildren()
  const { g, seat: p, players } = s
  const cur = g.boards[g.turn] || g.boards[p]
  const myTurn = !g.result && g.turn === p && !g.boards[p].done

  el(stage, 'div', `${g.lastLog} · Frame ${cur.frame}/10 (Lượt ${cur.rollInFrame})`, 'hub-bar')

  const scores = el(stage, 'div', '', 'hub-chips')
  g.boards.forEach((b, i) => {
    el(scores, 'span', `${players[i]?.name || '#' + (i + 1)}: ${b.total}đ (F${b.frame})`, 'hub-pill' + (g.turn === i ? ' active' : ''))
  })

  const canvas = el(stage, 'canvas', '', 'hub-canvas')
  canvas.width = 400
  canvas.height = 240
  const ctx = canvas.getContext('2d')

  function draw() {
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(0, 0, 400, 240)
    // Wooden lane
    ctx.fillStyle = '#d4a373'
    ctx.fillRect(80, 10, 240, 220)
    // Pins
    PIN_POS.forEach(([px, py], i) => {
      if (!cur.standing[i]) return
      const sx = 200 + px * 95
      const sy = 95 - py * 75
      ctx.fillStyle = '#ffffff'
      ctx.beginPath(); ctx.arc(sx, sy, 8, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2; ctx.stroke()
    })
    // Aiming curve preview
    const bx = 200 + posX * 100
    ctx.strokeStyle = '#f5c451'
    ctx.setLineDash([6, 5])
    ctx.beginPath()
    ctx.moveTo(bx, 215)
    ctx.quadraticCurveTo(bx + Math.tan(angle) * 70, 140, bx + (Math.tan(angle) * 0.7 + spin * 0.35) * 100, 45)
    ctx.stroke()
    ctx.setLineDash([])
    // Ball
    ctx.fillStyle = '#2563eb'
    ctx.beginPath(); ctx.arc(bx, 215, 13, 0, Math.PI * 2); ctx.fill()
  }
  draw()

  if (myTurn) {
    const ctrl = el(stage, 'div', '', 'duel-actions')
    const slider = (label, min, max, step, val, on) => {
      const wrap = el(ctrl, 'label', label + ' ')
      const inp = el(wrap, 'input', '')
      inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = val
      inp.oninput = () => { on(Number(inp.value)); draw() }
    }
    slider('Vị trí', -0.8, 0.8, 0.05, posX, v => { posX = v })
    slider('Góc', -0.4, 0.4, 0.02, angle, v => { angle = v })
    slider('Xoáy', -1, 1, 0.05, spin, v => { spin = v })
    slider('Lực', 30, 100, 5, power, v => { power = v })
    el(ctrl, 'button', '🎳 Ném bóng!', 'primary').onclick = () => act('move', { x: posX, angle, power, spin })
  }
}

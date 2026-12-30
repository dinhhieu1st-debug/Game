function el(p, t, txt = '', cls = '') {
  const n = document.createElement(t)
  if (cls) n.className = cls
  n.textContent = txt
  p.append(n)
  return n
}

export function render(stage, s, act) {
  stage.replaceChildren()
  const { g, seat: p, players } = s

  el(stage, 'div', `Vòng ${g.round}/${g.totalRounds} · Người vẽ: ${players[g.drawer]?.name || ''} · Từ khóa: ${g.word}`, 'hub-bar')

  const canvas = el(stage, 'canvas', '', 'hub-canvas')
  canvas.width = 480
  canvas.height = 300
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const st of g.strokes) {
    if (!st.points?.length) continue
    ctx.strokeStyle = st.color
    ctx.lineWidth = st.width
    ctx.beginPath()
    st.points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
    ctx.stroke()
  }

  if (g.isDrawer && !g.result) {
    let color = '#f5c451'
    let width = 5
    const tools = el(stage, 'div', '', 'duel-actions')
    for (const c of ['#ffffff', '#f5c451', '#ef4444', '#22c55e', '#38bdf8', '#0f172a']) {
      const b = el(tools, 'button', c === '#0f172a' ? 'Tẩy' : '●')
      b.style.color = c === '#0f172a' ? '#fff' : c
      b.onclick = () => { color = c; width = c === '#0f172a' ? 16 : 5 }
    }
    el(tools, 'button', 'Xóa bảng').onclick = () => act('move', { op: 'clear' })
    el(tools, 'button', 'Xong lượt', 'primary').onclick = () => act('move', { op: 'next' })

    let drawing = false
    let pts = []
    const pt = e => {
      const r = canvas.getBoundingClientRect()
      return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height]
    }
    canvas.onpointerdown = e => {
      drawing = true
      canvas.setPointerCapture(e.pointerId)
      pts = [pt(e)]
    }
    canvas.onpointermove = e => {
      if (!drawing) return
      const cur = pt(e)
      const prev = pts.at(-1)
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(prev[0], prev[1])
      ctx.lineTo(cur[0], cur[1])
      ctx.stroke()
      pts.push(cur)
    }
    const finishStroke = () => {
      if (!drawing) return
      drawing = false
      if (pts.length >= 2) act('move', { op: 'draw', color, width, points: pts.slice(0, 120) })
      pts = []
    }
    canvas.onpointerup = finishStroke
    canvas.onpointercancel = finishStroke
  } else if (!g.result && !g.guessed.includes(p)) {
    const form = el(stage, 'form', '', 'duel-actions')
    const input = el(form, 'input', '')
    input.placeholder = 'Nhập đáp án bạn đoán…'
    input.required = true
    el(form, 'button', 'Đoán', 'primary')
    form.onsubmit = e => { e.preventDefault(); act('move', { op: 'guess', text: input.value }) }
  }

  const log = el(stage, 'div', '', 'hub-chips')
  g.guesses.slice(-8).forEach(m => el(log, 'span', `${players[m.p]?.name}: ${m.text}`, 'hub-pill' + (m.ok ? ' active' : '')))
}

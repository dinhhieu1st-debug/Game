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
  const myTurn = !g.result && g.turn === p && g.hp[p] > 0

  el(stage, 'div', `Vai của bạn: ${g.myRole} · Tầm đánh: ${g.range[p]} · ${g.lastLog}`, 'hub-bar')

  const seats = el(stage, 'div', '', 'hub-chips')
  players.forEach((u, i) => {
    el(seats, 'span', `${u.name} (${g.visibleRoles[i]}): ${'❤️'.repeat(Math.max(0, g.hp[i])) || '☠'} · ${g.counts[i]} lá`, 'hub-pill' + (g.turn === i ? ' active' : ''))
  })

  const targets = players.map((u, i) => ({ i, name: u.name })).filter(x => x.i !== p && g.hp[x.i] > 0)
  let target = targets[0]?.i ?? -1
  if (targets.length > 1 && myTurn) {
    const sel = el(stage, 'select', '')
    targets.forEach(t => sel.add(new Option('Mục tiêu Bắn: ' + t.name, t.i)))
    sel.onchange = () => { target = Number(sel.value) }
  }

  const handBox = el(stage, 'div', '', 'hub-hand')
  g.hand.forEach((c, index) => {
    const btn = el(handBox, 'button', g.cardNames[c] || c, 'hub-card ' + (c === 'bang' || c === 'gatling' ? 'c-red' : c === 'beer' ? 'c-green' : 'c-blue'))
    btn.disabled = !myTurn || c === 'missed'
    btn.onclick = () => act('move', { op: 'play', index, target })
  })

  if (myTurn) {
    el(stage, 'button', 'Kết thúc lượt', 'primary').onclick = () => act('move', { op: 'endTurn' })
  }
}

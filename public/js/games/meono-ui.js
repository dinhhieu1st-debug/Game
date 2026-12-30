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
  const myTurn = !g.result && g.turn === p && g.alive[p]

  el(stage, 'div', `${g.lastLog} · Bộ bài còn: ${g.deckCount} lá · Lượt cần rút: ${g.turnsLeft}`, 'hub-bar')

  if (g.peek) {
    el(stage, 'div', '3 lá trên cùng (từ trên xuống): ' + g.peek.map(c => g.cardMeta[c] || c).join(' → '), 'hub-bar')
  }

  const oppBar = el(stage, 'div', '', 'hub-chips')
  players.forEach((u, i) => {
    el(oppBar, 'span', `${u.name}: ${g.alive[i] ? g.counts[i] + ' lá' : '💥 Đã nổ'}`, 'hub-pill' + (g.turn === i ? ' active' : ''))
  })

  if (g.pendingDefuse === p) {
    const box = el(stage, 'div', '', 'duel-actions')
    el(box, 'b', 'Chọn vị trí đặt lại Mèo Nổ (0 = trên cùng):')
    const input = el(box, 'input', '')
    input.type = 'number'
    input.min = 0
    input.max = g.deckCount
    input.value = 0
    input.style.maxWidth = '90px'
    el(box, 'button', 'Đặt lại Mèo Nổ', 'primary').onclick = () => act('move', { op: 'insertBomb', pos: Number(input.value) })
    return
  }

  const targets = players.map((u, i) => ({ i, name: u.name })).filter(x => x.i !== p && g.alive[x.i] && g.counts[x.i] > 0)
  let targetIdx = targets[0]?.i ?? -1
  if (targets.length > 1 && myTurn) {
    const sel = el(stage, 'select', '')
    targets.forEach(t => sel.add(new Option('Mục tiêu Xin/Trộm: ' + t.name, t.i)))
    sel.onchange = () => { targetIdx = Number(sel.value) }
  }

  const handBox = el(stage, 'div', '', 'hub-hand')
  g.hand.forEach((c, index) => {
    const canPlay = myTurn && c !== 'defuse' && c !== 'bomb' && (c !== 'favor' && !c.startsWith('cat') || targetIdx >= 0)
    const btn = el(handBox, 'button', g.cardMeta[c] || c, 'hub-card ' + (c === 'defuse' ? 'c-green' : c === 'attack' ? 'c-red' : 'c-blue'))
    btn.disabled = !canPlay
    btn.onclick = () => act('move', { op: 'play', index, target: targetIdx })
  })

  const drawBtn = el(stage, 'button', 'Rút 1 lá (Kết thúc lượt)', 'primary')
  drawBtn.disabled = !myTurn
  drawBtn.onclick = () => act('move', { op: 'draw' })
}

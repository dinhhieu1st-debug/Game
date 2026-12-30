const LABEL = v => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[v] || String(v))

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
  const run = g.run

  el(stage, 'div', `❤️ HP: ${run.hp}/20 · ⚔️ Vũ khí: ${run.weapon ?? 'Không'}${run.lastSlain ? ' (≤' + run.lastSlain + ')' : ''} · Hầm ngục còn: ${run.deckCount ?? run.deck?.length ?? 0}`, 'hub-bar')
  el(stage, 'p', run.log)

  if (g.n > 1) {
    const bar = el(stage, 'div', '', 'hub-chips')
    g.summary.forEach((sm, i) => el(bar, 'span', `${players[i]?.name || '#' + (i + 1)}: ${sm.hp} HP · còn ${sm.left}${sm.done ? ' (Xong: ' + sm.score + ')' : ''}`, 'hub-pill'))
  }

  const roomBox = el(stage, 'div', '', 'hub-hand')
  run.room.forEach((card, index) => {
    const cls = card.t === 'potion' ? 'c-red' : card.t === 'weapon' ? 'c-yellow' : 'c-dark'
    const btn = el(roomBox, 'button', `${card.s}${LABEL(card.v)}`, 'hub-card ' + cls)
    btn.disabled = run.done || !!g.result
    btn.onclick = () => act('move', { op: 'pick', index })
  })

  if (!run.done && !g.result) {
    const actions = el(stage, 'div', '', 'duel-actions')
    const flee = el(actions, 'button', 'Bỏ chạy sang phòng khác')
    flee.disabled = run.fledLast || run.room.length !== 4
    flee.onclick = () => act('move', { op: 'flee' })
  }
}

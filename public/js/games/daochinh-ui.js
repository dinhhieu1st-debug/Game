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
  const alive = idx => g.influences[idx].some(c => !c.lost)
  const myTurn = !g.result && !g.pending && g.turn === p && alive(p)

  el(stage, 'div', `${g.lastLog} · Bộ bài: ${g.deckCount}`, 'hub-bar')

  const seats = el(stage, 'div', '', 'hub-chips')
  players.forEach((u, i) => {
    const cards = g.influences[i].map(c => c.lost ? `✗${g.roleLabels[c.role]}` : (c.role === 'hidden' ? '🂠' : g.roleLabels[c.role])).join(' · ')
    el(seats, 'span', `${u.name} (${g.coins[i]} xu): ${cards}`, 'hub-pill' + (g.turn === i ? ' active' : ''))
  })

  if (g.pending && !g.result) {
    const pend = g.pending
    const box = el(stage, 'div', '', 'duel-actions')
    if (p !== pend.actor && alive(p) && !pend.passed.includes(p)) {
      el(box, 'button', 'Cho qua', 'primary').onclick = () => act('move', { op: 'pass' })
      if (pend.claimRole) {
        el(box, 'button', 'Thách thức!').onclick = () => act('move', { op: 'challenge' })
      }
      if (['foreignAid', 'assassinate', 'steal'].includes(pend.op) && (!pend.target || pend.target === p || pend.op === 'foreignAid')) {
        el(box, 'button', 'Chặn!').onclick = () => act('move', { op: 'block' })
      }
    } else {
      el(box, 'small', 'Đang chờ người chơi khác phản ứng…')
    }
    return
  }

  if (myTurn) {
    const targets = players.map((u, i) => ({ i, name: u.name })).filter(x => x.i !== p && alive(x.i))
    let target = targets[0]?.i ?? -1
    if (targets.length > 1) {
      const sel = el(stage, 'select', '')
      targets.forEach(t => sel.add(new Option('Mục tiêu: ' + t.name, t.i)))
      sel.onchange = () => { target = Number(sel.value) }
    }
    const bar = el(stage, 'div', '', 'duel-actions')
    const mustCoup = g.coins[p] >= 10
    if (!mustCoup) {
      el(bar, 'button', 'Thu nhập (+1)').onclick = () => act('move', { op: 'income' })
      el(bar, 'button', 'Viện trợ (+2)').onclick = () => act('move', { op: 'foreignAid' })
      el(bar, 'button', 'Công Tước (+3)').onclick = () => act('move', { op: 'tax' })
      el(bar, 'button', 'Đội Trưởng (Tống tiền)').onclick = () => act('move', { op: 'steal', target })
      el(bar, 'button', 'Đại Sứ (Đổi bài)').onclick = () => act('move', { op: 'exchange' })
      if (g.coins[p] >= 3) el(bar, 'button', 'Sát Thủ (3 xu)').onclick = () => act('move', { op: 'assassinate', target })
    }
    if (g.coins[p] >= 7) {
      el(bar, 'button', 'Đảo Chính (7 xu)', 'primary').onclick = () => act('move', { op: 'coup', target })
    }
  }
}

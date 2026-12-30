function el(p, t, txt = '', cls = '') {
  const n = document.createElement(t)
  if (cls) n.className = cls
  n.textContent = txt
  p.append(n)
  return n
}

let pickedSlot = 0

export function render(stage, s, act) {
  stage.replaceChildren()
  const { g, seat: p, players } = s
  const me = g.me
  if (me.tray[pickedSlot] === null) pickedSlot = me.tray.findIndex(x => x !== null)

  el(stage, 'div', `Điểm của bạn: ${me.score}${me.done ? ' (Đã hết nước đặt)' : ''}`, 'hub-bar')
  if (g.n > 1) {
    const bar = el(stage, 'div', '', 'hub-chips')
    g.summary.forEach((sm, i) => el(bar, 'span', `${players[i]?.name || '#' + (i + 1)}: ${sm.score}đ${sm.done ? ' ✓' : ''}`, 'hub-pill'))
  }

  const tray = el(stage, 'div', '', 'duel-actions')
  me.tray.forEach((sIdx, slot) => {
    const txt = sIdx === null ? '—' : `Khối #${slot + 1} (${g.shapes[sIdx].length} ô)`
    const btn = el(tray, 'button', txt, slot === pickedSlot ? 'primary' : '')
    btn.disabled = sIdx === null || me.done
    btn.onclick = () => { pickedSlot = slot; render(stage, s, act) }
  })

  const grid = el(stage, 'div', '', 'sea')
  me.grid.forEach((filled, idx) => {
    const cell = el(grid, 'button', filled ? '■' : '', filled ? 'ship' : '')
    cell.disabled = me.done || !!g.result || pickedSlot < 0
    cell.onclick = () => act('move', { slot: pickedSlot, index: idx })
  })
}

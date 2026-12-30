const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b']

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
  const myTurn = !g.result && g.turn === p

  el(stage, 'div', `${g.lastLog}${g.dice ? ' · Xúc xắc: 🎲 ' + g.dice : ''}`, 'hub-bar')

  const board = el(stage, 'div', '', 'hub-chips')
  players.forEach((u, i) => {
    const desc = g.horses[i].map((pos, idx) => `#${idx + 1}:${pos < 0 ? 'Chuồng' : pos >= 56 ? 'Đích ' + (pos - 55) : 'Ô ' + pos}`).join(' · ')
    const pill = el(board, 'span', `${u.name}: ${desc}`, 'hub-pill' + (g.turn === i ? ' active' : ''))
    pill.style.borderLeft = `4px solid ${COLORS[i % 4]}`
  })

  if (myTurn) {
    const bar = el(stage, 'div', '', 'duel-actions')
    if (g.dice === null) {
      el(bar, 'button', '🎲 Tung xúc xắc', 'primary').onclick = () => act('move', { op: 'roll' })
    } else {
      for (let h = 0; h < 4; h++) {
        const pos = g.horses[p][h]
        const label = `Ngựa #${h + 1} (${pos < 0 ? 'Xuất chuồng' : pos >= 56 ? 'Bậc ' + (pos - 55) : 'Ô ' + pos})`
        el(bar, 'button', label).onclick = () => act('move', { op: 'move', horse: h })
      }
    }
  }
}

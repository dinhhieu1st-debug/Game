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
  const myTurn = !g.result && g.turn === p && g.lives[p] > 0

  el(stage, 'div', `${g.lastLog} · Cần bắt đầu bằng: "${g.requiredStart}"`, 'hub-bar')

  const lives = el(stage, 'div', '', 'hub-chips')
  players.forEach((u, i) => el(lives, 'span', `${u.name}: ${'❤️'.repeat(g.lives[i]) || '✗'}`, 'hub-pill' + (g.turn === i ? ' active' : '')))

  const chain = el(stage, 'div', '', 'hub-chips')
  g.recent.forEach(w => el(chain, 'span', w, 'hub-pill'))

  if (myTurn) {
    const form = el(stage, 'form', '', 'duel-actions')
    const input = el(form, 'input', '')
    input.placeholder = `Nhập từ bắt đầu bằng "${g.requiredStart}"…`
    input.maxLength = 40
    input.required = true
    el(form, 'button', 'Nối từ', 'primary')
    form.onsubmit = e => {
      e.preventDefault()
      act('move', { word: input.value })
    }
    const skip = el(stage, 'button', 'Bí từ / Bỏ lượt (-1 mạng)')
    skip.onclick = () => act('move', { op: 'giveup' })
  }
}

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
  const myTurn = !g.result && g.turn === p && !g.bankrupt[p]

  el(stage, 'div', `${g.lastLog}${g.lastDice ? ` · 🎲 ${g.lastDice[0]} + ${g.lastDice[1]}` : ''}`, 'hub-bar')

  const seats = el(stage, 'div', '', 'hub-chips')
  players.forEach((u, i) => {
    const tName = g.tiles[g.pos[i]]?.name || ''
    el(seats, 'span', `${u.name}: $${g.cash[i]} · ${tName}${g.jail[i] ? ' [Tù]' : ''}${g.bankrupt[i] ? ' [Phá sản]' : ''}`, 'hub-pill' + (g.turn === i ? ' active' : ''))
  })

  const grid = el(stage, 'div', '', 'hub-grid-6')
  g.tiles.forEach((t, idx) => {
    const here = players.map((_, i) => !g.bankrupt[i] && g.pos[i] === idx ? `P${i + 1}` : '').filter(Boolean).join(' ')
    const own = g.owners[idx] >= 0 ? ` [${players[g.owners[idx]]?.name?.slice(0, 4)}${g.houses[idx] ? ' 🏠' + g.houses[idx] : ''}]` : ''
    const box = el(grid, 'div', `${t.name}${own}${here ? ' · ' + here : ''}`, 'hub-tile' + (g.pos[p] === idx ? ' active' : ''))
    if (t.color) box.style.borderTop = `3px solid ${t.color}`
  })

  if (myTurn) {
    const bar = el(stage, 'div', '', 'duel-actions')
    if (g.phase === 'roll') {
      el(bar, 'button', '🎲 Tung 2 xúc xắc', 'primary').onclick = () => act('move', { op: 'roll' })
    } else {
      const idx = g.pos[p]
      const tile = g.tiles[idx]
      if (tile.type === 'prop' && g.owners[idx] === -1 && g.cash[p] >= tile.price) {
        el(bar, 'button', `Mua ${tile.name} ($${tile.price})`, 'primary').onclick = () => act('move', { op: 'buy' })
      }
      if (tile.type === 'prop' && g.owners[idx] === p && g.houses[idx] < 4) {
        const cost = Math.round(tile.price * 0.6)
        if (g.cash[p] >= cost) el(bar, 'button', `Xây nhà ($${cost})`).onclick = () => act('move', { op: 'build', tile: idx })
      }
      el(bar, 'button', 'Kết thúc lượt').onclick = () => act('move', { op: 'endTurn' })
    }
  }
}

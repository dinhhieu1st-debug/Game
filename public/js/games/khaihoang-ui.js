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
  const myRes = g.res[p]

  el(stage, 'div', `${g.lastLog}${g.lastRoll ? ' · 🎲 ' + g.lastRoll : ''}`, 'hub-bar')
  el(stage, 'div', `Tài nguyên của bạn: Gỗ ${myRes.wood} · Gạch ${myRes.brick} · Lúa ${myRes.wheat} · Cừu ${myRes.sheep} · Quặng ${myRes.ore} · Đường: ${g.roads[p]}`, 'hub-bar')

  const grid = el(stage, 'div', '', 'hub-grid-5')
  g.hexes.forEach((h, idx) => {
    const ownerTag = h.owner >= 0 ? ` · ${players[h.owner]?.name?.slice(0, 5)}${h.city ? ' 🏰' : ' 🏠'}` : ''
    const rob = g.robber === idx ? ' 🦹' : ''
    const btn = el(grid, 'button', `${g.resLabel[h.res]} (${h.num})${ownerTag}${rob}`, `hub-tile res-${h.res}`)
    btn.disabled = !myTurn
    btn.onclick = () => {
      if (g.phase === 'robber') act('move', { op: 'robber', hex: idx })
      else if (g.phase === 'build') {
        if (h.owner === -1 && h.res !== 'desert') act('move', { op: 'settle', hex: idx })
        else if (h.owner === p && !h.city) act('move', { op: 'city', hex: idx })
      }
    }
  })

  if (myTurn) {
    const bar = el(stage, 'div', '', 'duel-actions')
    if (g.phase === 'roll') {
      el(bar, 'button', '🎲 Tung 2 xúc xắc', 'primary').onclick = () => act('move', { op: 'roll' })
    } else if (g.phase === 'build') {
      el(bar, 'button', 'Xây Đường (1 Gỗ+1 Gạch)').onclick = () => act('move', { op: 'road' })
      const give = Object.keys(myRes).find(k => myRes[k] >= 4)
      if (give) {
        const get = Object.keys(myRes).find(k => k !== give)
        el(bar, 'button', `Đổi 4 ${g.resLabel[give]} → 1 ${g.resLabel[get]}`).onclick = () => act('move', { op: 'trade', give, get })
      }
      el(bar, 'button', 'Kết thúc lượt', 'primary').onclick = () => act('move', { op: 'endTurn' })
    }
  }
}

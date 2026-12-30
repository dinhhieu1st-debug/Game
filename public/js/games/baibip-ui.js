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

  el(stage, 'div', `Lá cần đánh: ${g.requiredRank} · Chồng bài úp: ${g.pileCount} lá`, 'hub-bar')

  if (g.lastReveal) {
    const r = g.lastReveal
    el(stage, 'div', `Lật bài [${r.cards.join(' ')}] (tuyên bố ${r.rank}) → ${r.liar ? 'NÓI DỐI!' : 'NÓI THẬT!'} ${players[r.loser]?.name || ''} ôm chồng bài.`, 'xq-check-banner')
  }

  if (g.lastPlay) {
    const lp = g.lastPlay
    const bar = el(stage, 'div', '', 'duel-actions')
    el(bar, 'small', `${players[lp.p]?.name || 'Người chơi'} vừa úp ${lp.count} lá tuyên bố là ${lp.rank}.`)
    if (!g.result && lp.p !== p) {
      el(bar, 'button', 'Tố Bịp!', 'primary').onclick = () => act('move', { op: 'bluff' })
    }
  }

  const oppBar = el(stage, 'div', '', 'hub-chips')
  g.counts.forEach((cnt, i) => el(oppBar, 'span', `${players[i]?.name || '#' + (i + 1)}: ${cnt} lá`, 'hub-pill' + (g.turn === i ? ' active' : '')))

  const picked = new Set()
  const handBox = el(stage, 'div', '', 'hub-hand')
  const playBtn = el(stage, 'button', `Úp bài tuyên bố là ${g.requiredRank}`, 'primary')
  playBtn.disabled = true

  g.hand.forEach((c, idx) => {
    const isRed = c.endsWith('♥') || c.endsWith('♦')
    const btn = el(handBox, 'button', c, 'hub-card ' + (isRed ? 'c-red' : 'c-dark'))
    btn.disabled = !myTurn
    btn.onclick = () => {
      if (picked.has(idx)) { picked.delete(idx); btn.classList.remove('picked') }
      else if (picked.size < 4) { picked.add(idx); btn.classList.add('picked') }
      playBtn.disabled = !myTurn || picked.size === 0
    }
  })

  playBtn.onclick = () => act('move', { op: 'play', indices: [...picked] })
}

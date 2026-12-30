const SUIT_SYM = { s: '♠', h: '♥', d: '♦', c: '♣' }
const RANK_SYM = r => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[r] || String(r))

function el(p, t, txt = '', cls = '') {
  const n = document.createElement(t)
  if (cls) n.className = cls
  n.textContent = txt
  p.append(n)
  return n
}

function cardNode(parent, c) {
  const isRed = c.s === 'h' || c.s === 'd'
  el(parent, 'span', RANK_SYM(c.r) + SUIT_SYM[c.s], 'hub-card ' + (isRed ? 'c-red' : 'c-dark'))
}

export function render(stage, s, act) {
  stage.replaceChildren()
  const { g, seat: p, players } = s
  const myTurn = !g.result && g.turn === p && !g.folded[p] && !g.allin[p]

  el(stage, 'div', `Vòng: ${g.street.toUpperCase()} · Pot: ${g.pot} chip · Cược hiện tại: ${g.currentBet}`, 'hub-bar')

  const board = el(stage, 'div', '', 'hub-center')
  if (!g.board.length) el(board, 'small', 'Chưa mở bài chung (Pre-flop)')
  else g.board.forEach(c => cardNode(board, c))

  const seats = el(stage, 'div', '', 'hub-chips')
  players.forEach((u, i) => {
    const tag = `${u.name}${i === g.dealer ? ' (D)' : ''}: ${g.chips[i]} chip${g.bets[i] ? ' · Cược ' + g.bets[i] : ''}${g.folded[i] ? ' [Bỏ]' : g.allin[i] ? ' [All-in]' : ''}`
    el(seats, 'span', tag, 'hub-pill' + (g.turn === i && !g.result ? ' active' : ''))
  })

  if (g.revealed) {
    const rev = el(stage, 'div', '', 'hub-chips')
    g.revealed.forEach((h, i) => {
      if (!g.folded[i]) el(rev, 'span', `${players[i]?.name}: ${h.map(c => RANK_SYM(c.r) + SUIT_SYM[c.s]).join(' ')}`, 'hub-pill')
    })
  }

  const myHand = el(stage, 'div', '', 'hub-hand')
  el(myHand, 'small', 'Bài của bạn:')
  g.hand.forEach(c => cardNode(myHand, c))

  if (myTurn) {
    const toCall = g.currentBet - g.bets[p]
    const bar = el(stage, 'div', '', 'duel-actions')
    el(bar, 'button', 'Bỏ bài (Fold)').onclick = () => act('move', { op: 'fold' })
    if (toCall === 0) {
      el(bar, 'button', 'Xem (Check)', 'primary').onclick = () => act('move', { op: 'check' })
    } else {
      el(bar, 'button', `Theo (${Math.min(toCall, g.chips[p])})`, 'primary').onclick = () => act('move', { op: 'call' })
    }
    const minTotal = g.currentBet + g.minRaise
    if (g.chips[p] + g.bets[p] >= minTotal) {
      const input = el(bar, 'input', '')
      input.type = 'number'
      input.min = minTotal
      input.max = g.chips[p] + g.bets[p]
      input.value = minTotal
      input.style.maxWidth = '110px'
      el(bar, 'button', 'Tố (Raise)').onclick = () => act('move', { op: 'raise', amount: Number(input.value) })
    }
    if (g.chips[p] > 0) {
      el(bar, 'button', `All-in (${g.chips[p]})`).onclick = () => act('move', { op: 'allin' })
    }
  }
}

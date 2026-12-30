function el(p, t, txt = '', cls = '') {
  const n = document.createElement(t)
  if (cls) n.className = cls
  n.textContent = txt
  p.append(n)
  return n
}

export function render(stage, s, act) {
  stage.replaceChildren()
  const { g, seat: p } = s
  const myTeamTurn = !g.result && g.myTeam === g.teamTurn

  el(stage, 'div', `Bạn: Đội ${g.myTeam === 0 ? 'Đỏ' : 'Xanh'}${g.isSpymaster ? ' (Đội trưởng)' : ''} · Còn Đỏ ${g.redLeft} · Xanh ${g.blueLeft}`, 'hub-bar')
  el(stage, 'p', g.lastLog + (g.clue ? ` · Lượt đoán còn: ${g.guessesLeft}` : ''))

  if (myTeamTurn && !g.clue && g.isSpymaster) {
    const form = el(stage, 'form', '', 'duel-actions')
    const wIn = el(form, 'input', '')
    wIn.placeholder = '1 từ gợi ý…'
    wIn.required = true
    const cIn = el(form, 'input', '')
    cIn.type = 'number'
    cIn.min = 1; cIn.max = 9; cIn.value = 2
    cIn.style.maxWidth = '72px'
    el(form, 'button', 'Gửi gợi ý', 'primary')
    form.onsubmit = e => { e.preventDefault(); act('move', { op: 'clue', word: wIn.value, count: Number(cIn.value) }) }
  }

  const grid = el(stage, 'div', '', 'hub-grid-5')
  g.words.forEach((word, idx) => {
    const color = g.colors[idx]
    const rev = g.revealed[idx]
    const btn = el(grid, 'button', word, `hub-tile t-${color}${rev ? ' rev' : ''}`)
    btn.disabled = !myTeamTurn || !g.clue || rev
    btn.onclick = () => act('move', { op: 'pick', index: idx })
  })

  if (myTeamTurn && g.clue) {
    el(stage, 'button', 'Kết thúc lượt đội').onclick = () => act('move', { op: 'endTurn' })
  }
}

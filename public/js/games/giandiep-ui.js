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

  el(stage, 'div', `Từ khóa của bạn: ${g.myWord} · Vòng ${g.round} (${g.phase === 'describe' ? 'Mô tả' : 'Bỏ phiếu'})`, 'hub-bar')
  el(stage, 'p', g.lastLog)

  const list = el(stage, 'div', '', 'hub-chips')
  players.forEach((u, i) => {
    const clue = g.clues[i] ? ` — "${g.clues[i]}"` : ''
    el(list, 'span', `${u.name}${g.alive[i] ? clue : ' [Đã loại]'}`, 'hub-pill')
  })

  if (!g.result && g.alive[p]) {
    if (g.phase === 'describe' && !g.clues[p]) {
      const form = el(stage, 'form', '', 'duel-actions')
      const input = el(form, 'input', '')
      input.placeholder = 'Mô tả ngắn không lộ từ khóa…'
      input.maxLength = 80
      input.required = true
      el(form, 'button', 'Gửi mô tả', 'primary')
      form.onsubmit = e => { e.preventDefault(); act('move', { op: 'clue', text: input.value }) }
    } else if (g.phase === 'vote' && g.votes[p] === undefined) {
      const bar = el(stage, 'div', '', 'duel-actions')
      el(bar, 'small', 'Bỏ phiếu loại:')
      players.forEach((u, i) => {
        if (i !== p && g.alive[i]) {
          el(bar, 'button', u.name).onclick = () => act('move', { op: 'vote', target: i })
        }
      })
    }
    const guessForm = el(stage, 'form', '', 'duel-actions')
    const gIn = el(guessForm, 'input', '')
    gIn.placeholder = 'Nếu bạn là Gián điệp: đoán từ của dân…'
    el(guessForm, 'button', 'Đoán từ')
    guessForm.onsubmit = e => { e.preventDefault(); act('move', { op: 'guess', text: gIn.value }) }
  }

  if (g.revealed) {
    el(stage, 'div', `Đáp án: Dân "${g.revealed.civWord}" · Gián điệp "${g.revealed.spyWord}" (${g.revealed.spies.map(i => players[i]?.name).join(', ')})`, 'hub-bar')
  }
}

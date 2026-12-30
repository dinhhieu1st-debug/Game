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

  el(stage, 'div', `Vai của bạn: ${g.myRoleName} · ${g.phase === 'night' ? '🌙 Đêm' : '☀️ Ngày'} ${g.day}`, 'hub-bar')
  el(stage, 'p', g.lastLog)

  if (g.seerLogs?.length) {
    const logs = el(stage, 'div', '', 'hub-chips')
    g.seerLogs.forEach(l => el(logs, 'span', `Đêm ${l.day}: ${players[l.target]?.name} là ${l.isWolf ? 'Ma Sói' : 'Người tốt'}`, 'hub-pill'))
  }

  const seats = el(stage, 'div', '', 'hub-chips')
  players.forEach((u, i) => {
    const extra = g.revealedRoles ? ` (${g.revealedRoles[i]})` : (g.fellowWolves?.includes(i) ? ' 🐺' : '')
    el(seats, 'span', `${u.name}${extra}${g.alive[i] ? '' : ' ☠'}`, 'hub-pill')
  })

  if (!g.result && g.alive[p]) {
    if (g.phase === 'night') {
      if (!g.nightDone && ['wolf', 'seer', 'doctor'].includes(g.myRole)) {
        const op = g.myRole === 'wolf' ? 'kill' : g.myRole === 'seer' ? 'inspect' : 'protect'
        const label = g.myRole === 'wolf' ? 'Chọn nạn nhân cắn:' : g.myRole === 'seer' ? 'Chọn người để soi:' : 'Chọn người để bảo vệ:'
        const bar = el(stage, 'div', '', 'duel-actions')
        el(bar, 'small', label)
        players.forEach((u, i) => {
          if (!g.alive[i]) return
          if (g.myRole === 'wolf' && g.fellowWolves?.includes(i)) return
          if (g.myRole === 'seer' && i === p) return
          el(bar, 'button', u.name).onclick = () => act('move', { op, target: i })
        })
      } else {
        el(stage, 'small', 'Đang chờ các vai trò ban đêm hoàn thành…')
      }
      if (g.myRole === 'wolf') {
        const chat = el(stage, 'div', '', 'hub-chips')
        ;(g.wolfChat || []).forEach(m => el(chat, 'span', `🐺 ${players[m.p]?.name}: ${m.text}`, 'hub-pill'))
        const form = el(stage, 'form', '', 'duel-actions')
        const input = el(form, 'input', '')
        input.placeholder = 'Chat riêng phe Ma Sói…'
        el(form, 'button', 'Gửi Sói')
        form.onsubmit = e => { e.preventDefault(); act('move', { op: 'wolfChat', text: input.value }) }
      }
    } else if (g.dayVotes[p] === undefined) {
      const bar = el(stage, 'div', '', 'duel-actions')
      el(bar, 'small', 'Bỏ phiếu ban ngày:')
      players.forEach((u, i) => {
        if (g.alive[i]) el(bar, 'button', u.name).onclick = () => act('move', { op: 'vote', target: i })
      })
      el(bar, 'button', 'Bỏ qua').onclick = () => act('move', { op: 'vote', target: -1 })
    }
  }
}

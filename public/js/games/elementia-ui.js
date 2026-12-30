import { canPlayElementia } from './elementia-rules.js'

const COLOR_LABEL = { red: 'Lửa', blue: 'Nước', green: 'Lá', yellow: 'Sét', wild: 'Đa sắc' }
const SYM = { skip: '⊘', reverse: '⇄', draw2: '+2', wild: '✦', wild4: '+4' }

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

  const info = el(stage, 'div', `Chiều: ${g.dir === 1 ? 'Thuận →' : '← Ngược'} · Nguyên tố: ${COLOR_LABEL[g.color]} · Bộ bài còn ${g.deckCount}`, 'hub-bar')
  const topBox = el(stage, 'div', '', 'hub-center')
  const top = g.top
  el(topBox, 'span', `${SYM[top.v] || top.v}`, `hub-card c-${top.c === 'wild' ? g.color : top.c}`)

  if (g.pendingWild4) {
    const box = el(stage, 'div', '', 'duel-actions')
    if (g.pendingWild4.target === p) {
      el(box, 'b', 'Đối thủ vừa đánh +4!')
      el(box, 'button', 'Chấp nhận (+4)', 'primary').onclick = () => act('move', { op: 'accept' })
      el(box, 'button', 'Thử thách').onclick = () => act('move', { op: 'challenge' })
    } else {
      el(box, 'small', `Đang chờ ${players[g.pendingWild4.target]?.name || 'đối thủ'} phản ứng +4…`)
    }
    return
  }

  const oppBar = el(stage, 'div', '', 'hub-chips')
  g.counts.forEach((cnt, i) => {
    if (i !== p) el(oppBar, 'span', `${players[i]?.name || '#' + (i + 1)}: ${cnt} lá${g.called[i] ? ' (Báo!)' : ''}`, 'hub-pill')
  })

  let pickWild = null
  const colorRow = el(stage, 'div', '', 'duel-actions')
  colorRow.hidden = true

  const handBox = el(stage, 'div', '', 'hub-hand')
  g.hand.forEach((card, index) => {
    const playable = myTurn && canPlayElementia(card, top, g.color)
    const btn = el(handBox, 'button', `${SYM[card.v] || card.v}`, `hub-card c-${card.c}`)
    btn.disabled = !playable
    btn.onclick = () => {
      if (card.c === 'wild') {
        pickWild = index
        colorRow.hidden = false
        colorRow.replaceChildren()
        el(colorRow, 'small', 'Chọn nguyên tố mới:')
        for (const c of ['red', 'blue', 'green', 'yellow']) {
          const cb = el(colorRow, 'button', COLOR_LABEL[c], `c-${c}`)
          cb.onclick = () => act('move', { op: 'play', index: pickWild, color: c, callOne: g.hand.length === 2 })
        }
      } else {
        act('move', { op: 'play', index, callOne: g.hand.length === 2 })
      }
    }
  })

  const actions = el(stage, 'div', '', 'duel-actions')
  const drawBtn = el(actions, 'button', 'Rút 1 lá', 'primary')
  drawBtn.disabled = !myTurn
  drawBtn.onclick = () => act('move', { op: 'draw' })
}

import { rotateEdges } from './lanhdia-rules.js'

function el(p, t, txt = '', cls = '') {
  const n = document.createElement(t)
  if (cls) n.className = cls
  n.textContent = txt
  p.append(n)
  return n
}

let rot = 0
let meeple = ''

export function render(stage, s, act) {
  stage.replaceChildren()
  const { g, seat: p } = s
  const myTurn = !g.result && g.turn === p

  el(stage, 'div', `${g.lastLog} · Ô còn lại: ${g.deckLeft} · Quân của bạn: ${g.meeples[p]}`, 'hub-bar')

  if (g.current) {
    const edges = rotateEdges(g.current.e, rot)
    const ctrl = el(stage, 'div', '', 'duel-actions')
    el(ctrl, 'b', `Ô hiện tại: [${edges.join('-')}]${g.current.m ? ' ⛪Tu viện' : ''}`)
    if (myTurn) {
      el(ctrl, 'button', 'Xoay 90° ↻').onclick = () => { rot = (rot + 1) % 4; render(stage, s, act) }
      const sel = el(ctrl, 'select', '')
      sel.style.width = 'auto'
      sel.add(new Option('Không đặt quân', ''))
      if (edges.includes('C')) sel.add(new Option('Đặt Thành phố', 'city'))
      if (edges.includes('R')) sel.add(new Option('Đặt Đường', 'road'))
      if (g.current.m) sel.add(new Option('Đặt Tu viện', 'monastery'))
      sel.value = meeple
      sel.onchange = () => { meeple = sel.value }
    }
  }

  const grid = el(stage, 'div', '', 'hub-grid-9')
  g.grid.forEach((cell, idx) => {
    const txt = cell ? `${cell.e.join('')}${cell.m ? '⛪' : ''}${cell.owner >= 0 ? '●' : ''}` : ''
    const btn = el(grid, 'button', txt, 'hub-tile' + (cell ? ' rev' : ''))
    btn.disabled = !myTurn || !!cell
    btn.onclick = () => {
      const m = meeple
      rot = 0
      meeple = ''
      act('move', { op: 'place', index: idx, rot, meeple: m || null })
    }
  })
}

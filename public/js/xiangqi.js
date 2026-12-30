import { legalMoves, pieceSide } from './xiangqi-rules.js'

const PIECE_LABEL = {
  K: '帥', A: '仕', E: '相', R: '車', H: '馬', C: '炮', P: '兵',
  k: '將', a: '士', e: '象', r: '車', h: '馬', c: '砲', p: '卒'
}

const PIECE_NAME = {
  K: 'Tướng Đỏ', A: 'Sĩ Đỏ', E: 'Tượng Đỏ', R: 'Xe Đỏ', H: 'Mã Đỏ', C: 'Pháo Đỏ', P: 'Tốt Đỏ',
  k: 'Tướng Đen', a: 'Sĩ Đen', e: 'Tượng Đen', r: 'Xe Đen', h: 'Mã Đen', c: 'Pháo Đen', p: 'Tốt Đen'
}

function boardSvg() {
  const lines = []
  for (let r = 0; r < 10; r++) {
    const y = 50 + r * 100
    lines.push(`<line x1="50" y1="${y}" x2="850" y2="${y}"/>`)
  }
  for (let c = 0; c < 9; c++) {
    const x = 50 + c * 100
    if (c === 0 || c === 8) {
      lines.push(`<line x1="${x}" y1="50" x2="${x}" y2="950"/>`)
    } else {
      lines.push(`<line x1="${x}" y1="50" x2="${x}" y2="450"/>`)
      lines.push(`<line x1="${x}" y1="550" x2="${x}" y2="950"/>`)
    }
  }
  lines.push('<line x1="350" y1="50" x2="550" y2="250"/>')
  lines.push('<line x1="550" y1="50" x2="350" y2="250"/>')
  lines.push('<line x1="350" y1="750" x2="550" y2="950"/>')
  lines.push('<line x1="550" y1="750" x2="350" y2="950"/>')

  return `<svg class="xq-grid-svg" viewBox="0 0 900 1000" aria-hidden="true">
    <rect x="42" y="42" width="816" height="916" rx="6" fill="none" stroke-width="4"/>
    ${lines.join('')}
    <text x="230" y="514" text-anchor="middle" class="xq-river">楚 河</text>
    <text x="670" y="514" text-anchor="middle" class="xq-river">漢 界</text>
  </svg>`
}

export function xiangqiBoard(stage, g, seat, send) {
  const local = seat == null
  const p = local ? g.turn : seat
  const mySide = p === g.first ? 0 : 1
  const flip = !local && mySide === 1
  const off = !!g.result || g.turn !== p
  let selected = null
  let targets = []

  function render() {
    stage.replaceChildren()
    if (g.check && !g.result) {
      const alert = document.createElement('div')
      alert.className = 'xq-check-banner'
      alert.textContent = g.turn === p ? 'Tướng của bạn đang bị chiếu!' : 'Đang chiếu tướng đối thủ!'
      stage.append(alert)
    }

    const wrap = document.createElement('div')
    wrap.className = 'xq-board'
    wrap.innerHTML = boardSvg()

    const grid = document.createElement('div')
    grid.className = 'xq-cells'
    wrap.append(grid)

    const turnSide = g.turn === g.first ? 0 : 1
    const checkedKing = g.check ? (turnSide === 0 ? 'K' : 'k') : ''

    for (let vr = 0; vr < 10; vr++) {
      for (let vc = 0; vc < 9; vc++) {
        const r = flip ? 9 - vr : vr
        const c = flip ? 8 - vc : vc
        const idx = r * 9 + c
        const piece = g.board[idx]
        const side = pieceSide(piece)
        const isTarget = targets.includes(idx)
        const isLast = g.last && (g.last[0] === idx || g.last[1] === idx)

        const cell = document.createElement('button')
        cell.type = 'button'
        cell.className = 'xq-cell'
        if (idx === selected) cell.classList.add('xq-selected')
        if (isTarget) cell.classList.add(piece ? 'xq-capture' : 'xq-target')
        if (isLast) cell.classList.add('xq-last')
        if (piece && piece === checkedKing) cell.classList.add('xq-in-check')

        const canPickOwn = !off && side === mySide
        cell.disabled = off || (!isTarget && !canPickOwn)
        cell.setAttribute('aria-label', piece ? `${PIECE_NAME[piece]} (${c + 1},${r + 1})` : `Ô ${c + 1},${r + 1}`)

        if (piece) {
          const disc = document.createElement('span')
          disc.className = 'xq-piece ' + (side === 0 ? 'xq-red' : 'xq-black')
          disc.textContent = PIECE_LABEL[piece]
          cell.append(disc)
        } else if (isTarget) {
          const dot = document.createElement('span')
          dot.className = 'xq-dot'
          cell.append(dot)
        }

        cell.onclick = () => {
          if (off) return
          if (isTarget && selected !== null) {
            send({ from: selected, to: idx })
            return
          }
          if (side === mySide) {
            if (selected === idx) {
              selected = null
              targets = []
            } else {
              selected = idx
              targets = legalMoves(g.board, idx)
            }
            render()
          }
        }

        grid.append(cell)
      }
    }

    stage.append(wrap)
  }

  render()
}

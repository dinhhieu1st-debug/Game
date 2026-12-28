import { Chess as BaseChess, DEFAULT_POSITION } from 'chess.js'
export { DEFAULT_POSITION }
// A malformed imported FEN can advertise castling even without the rook.
export class Chess extends BaseChess {
  constructor(fen = DEFAULT_POSITION) {
    super(fen)
    if (fen === DEFAULT_POSITION) return
    for (const [color, rank] of [
      ['w', '1'],
      ['b', '8'],
    ]) {
      const rights = this.getCastlingRights(color)
      if (!rights.k && !rights.q) continue
      const has = (file, type) => {
        const piece = this.get(file + rank)
        return piece?.type === type && piece.color === color
      }
      if (!has('e', 'k') || (rights.k && !has('h', 'r')) || (rights.q && !has('a', 'r'))) {
        this.setCastlingRights(color, {
          k: rights.k && has('e', 'k') && has('h', 'r'),
          q: rights.q && has('e', 'k') && has('a', 'r'),
        })
      }
    }
  }
}
export const presets = ['1+0', '1+1', '2+1', '3+0', '3+2', '5+0', '5+3', '10+0', '10+5', '15+10', '30+0']
export const other = (c) => (c === 'w' ? 'b' : 'w')
export function requireThat(ok, message = 'Thao tác không hợp lệ') {
  if (!ok) throw Object.assign(new Error(message), { name: 'ChessError' })
}
export function game(time, initial = DEFAULT_POSITION) {
  const [minutes, seconds] = time.split('+').map(Number)
  requireThat(/^\d{1,3}\+\d{1,2}$/.test(time) && minutes <= 180 && seconds <= 60 && (minutes || !seconds))
  initial = new Chess(initial).fen()
  const base = minutes * 60000
  return {
    initial,
    fen: initial,
    moves: [],
    clock: { w: base, b: base },
    base,
    inc: seconds * 1000,
    turn: initial.split(' ')[1],
    start: 0,
    since: 0,
    result: null,
  }
}
export function begin(g, now) {
  g.start = g.since = now
}
export function left(g, color, now) {
  if (!g.base) return Infinity
  const active = g.since && !g.result && color === g.turn
  return Math.max(0, g.clock[color] - (active ? Math.max(0, now - g.since) : 0))
}
export function finish(g, winner, reason, now) {
  requireThat(!g.result)
  if (g.base) g.clock[g.turn] = left(g, g.turn, now)
  g.result = { winner, reason, at: now, score: winner === 'w' ? '1-0' : winner === 'b' ? '0-1' : '1/2-1/2' }
}
export function canMate(c, color) {
  if (c.isInsufficientMaterial()) return false
  const men = c
    .board()
    .flat()
    .filter((p) => p && p.type !== 'k')
  const own = men.filter((p) => p.color === color)
  if (!own.length) return false
  if (own.every((p) => p.type === 'b')) {
    const shades = new Set(own.map((p) => (p.square.charCodeAt(0) + Number(p.square[1])) % 2))
    if (shades.size === 1 && men.every((p) => 'bqr'.includes(p.type))) {
      return men.some(
        (p) => p.type === 'b' && !shades.has((p.square.charCodeAt(0) + Number(p.square[1])) % 2),
      )
    }
  }
  if (own.length === 1 && own[0].type === 'n' && men.every((p) => p === own[0] || p.type === 'q'))
    return false
  return true
}
export function timeout(g, now) {
  if (!g.result && g.since && left(g, g.turn, now) <= 0) {
    const winner = other(g.turn)
    finish(g, canMate(new Chess(g.fen), winner) ? winner : null, 'Hết giờ', g.since + g.clock[g.turn])
    return true
  }
  return false
}
export const key = (fen) => fen.split(' ').slice(0, 4).join(' ')
function repetitions(g, fen) {
  return [g.initial, ...g.moves.map((m) => m.fen)].filter((f) => key(f) === key(fen)).length
}
function legal(c, { from, to, promotion }) {
  const m = c
    .moves({ square: from, verbose: true })
    .find((m) => m.from === from && m.to === to && m.promotion === promotion)
  requireThat(m && m.captured !== 'k', 'Nước đi không hợp lệ')
  return c.move(m)
}
export function claim(g, intended) {
  const c = new Chess(g.fen)
  if (intended) legal(c, intended)
  const fen = c.fen()
  if (repetitions(g, fen) + Number(!!intended) >= 3) return 'Lặp lại ba lần'
  if (Number(fen.split(' ')[4]) >= 100) return 'Luật 50 nước'
}
export function play(g, input, now) {
  requireThat(!g.result && g.start && now >= g.since, 'Ván chưa bắt đầu hoặc đã kết thúc')
  if (timeout(g, now)) return
  const c = new Chess(g.fen),
    m = legal(c, input)
  if (g.base) g.clock[g.turn] = left(g, g.turn, now) + g.inc
  g.since = now
  g.turn = c.turn()
  g.fen = c.fen()
  g.moves.push({
    from: m.from,
    to: m.to,
    promotion: m.promotion,
    san: m.san,
    captured: m.captured,
    uci: m.lan,
    fen: g.fen,
    clock: { ...g.clock },
    at: now,
  })
  if (c.isCheckmate()) finish(g, other(g.turn), 'Chiếu hết', now)
  else if (c.isStalemate()) finish(g, null, 'Hết nước đi', now)
  else if (c.isInsufficientMaterial()) finish(g, null, 'Không đủ lực lượng', now)
  else if (repetitions(g, g.fen) >= 5) finish(g, null, 'Lặp lại năm lần', now)
  else if (Number(g.fen.split(' ')[4]) >= 150) finish(g, null, 'Luật 75 nước', now)
  return m
}
export function undo(g, n, now) {
  requireThat(g.moves.length >= n && !g.result)
  g.moves.splice(-n)
  const tail = g.moves.at(-1)
  g.clock = tail ? { ...tail.clock } : { w: g.base, b: g.base }
  g.since = now
  g.fen = tail?.fen || g.initial
  g.turn = g.fen.split(' ')[1]
}
export function pgn(g, players) {
  const score = g.result?.score || '*'
  const tag = (v) => String(v).replace(/["\\\n\r]/g, '')
  const tags = {
    Event: 'Hội Quán Bốn Mùa',
    Site: 'Online',
    Date: new Date(g.start).toISOString().slice(0, 10).replaceAll('-', '.'),
    Round: '1',
    White: players.w.name,
    Black: players.b.name,
    Result: score,
    TimeControl: g.base ? g.base / 1000 + '+' + g.inc / 1000 : '-',
  }
  return (
    Object.entries(tags)
      .map(([k, v]) => '[' + k + ' "' + tag(v) + '"]')
      .join('\n') +
    '\n\n' +
    g.moves.map((m, i) => (i % 2 ? '' : 1 + i / 2 + '. ') + m.san).join(' ') +
    ' ' +
    score
  )
}

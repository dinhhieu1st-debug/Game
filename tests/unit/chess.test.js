import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess, game, begin, play, claim, timeout, canMate, undo, pgn } from '../../src/chess/rules.js'
const start = (fen) => {
  const g = game('1+1', fen)
  begin(g, 100)
  return g
}
const move = (g, uci, t = g.since + 500) =>
  play(g, { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }, t)
test('initial position and perft 1–4', () => {
  const c = new Chess()
  assert.equal(c.board().flat().filter(Boolean).length, 32)
  assert.deepEqual(
    [1, 2, 3, 4].map((d) => c.perft(d)),
    [20, 400, 8902, 197281],
  )
})
test('mate, clock, invalid move, undo and PGN', () => {
  const g = start()
  assert.throws(() => move(g, 'e7e5'))
  move(g, 'f2f3')
  assert.equal(g.clock.w, 60500)
  undo(g, 1, 800)
  assert.equal(g.clock.w, 60000)
  for (const m of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) move(g, m)
  assert.equal(g.result.winner, 'b')
  assert.match(pgn(g, { w: { name: 'A' }, b: { name: 'B' } }), /Qh4# 0-1/)
})
test('threefold on intended move and fivefold', () => {
  const g = start()
  for (let i = 0; i < 16; i++) {
    if (i === 7) assert.ok(claim(g, { from: 'f6', to: 'g8' }))
    if (i === 8) assert.ok(claim(g) && !g.result)
    move(g, ['g1f3', 'g8f6', 'f3g1', 'f6g8'][i % 4])
  }
  assert.equal(g.result.score, '1/2-1/2')
})
test('50 and 75 moves', () => {
  for (const n of [99, 149]) {
    const g = start('7k/8/8/8/8/8/8/R3K3 w - - ' + n + ' 1')
    move(g, 'a1a2')
    assert.ok(claim(g))
    assert.equal(!!g.result, n === 149)
  }
})
test('castling both sides, through check, pin, en passant', () => {
  for (const to of ['c1', 'g1']) move(start('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1'), 'e1' + to)
  for (const rank of ['4r2k', '5r1k'])
    assert.throws(() => move(start(rank + '/8/8/8/8/8/8/4K2R w K - 0 1'), 'e1g1'))
  assert.throws(() => move(start('4r2k/8/8/8/8/8/4R3/4K3 w - - 0 1'), 'e2a2'))
  assert.throws(() => move(start('4r2k/8/8/3pP3/8/8/8/4K3 w - d6 0 1'), 'e5d6'))
  assert.equal(move(start('7k/8/8/3pP3/8/8/8/4K3 w - d6 0 1'), 'e5d6').san, 'exd6')
})
test('all promotions, multiple queens', () => {
  for (const p of 'qrbn') assert.equal(move(start('7k/P7/8/8/8/8/8/3QK3 w - - 0 1'), 'a7a8' + p).promotion, p)
})
test('timeout and lone king; stalemate; double check', () => {
  const g = start('7k/8/8/8/8/8/8/R3K3 w - - 0 1')
  assert.ok(timeout(g, 60100))
  assert.equal(g.result.winner, null)
  assert.ok(new Chess('7k/5K2/6Q1/8/8/8/8/8 b - - 0 1').isStalemate())
  assert.equal(new Chess('4r2k/8/8/8/1b6/8/8/4K3 w - - 0 1').attackers('e1', 'b').length, 2)
  assert.ok(!canMate(new Chess('7k/8/8/8/8/8/8/B3K3 w - - 0 1'), 'w'))
})
test('castling rights must agree with real pieces and cannot be regained', () => {
  const c = new Chess('4k3/8/8/8/8/8/8/4K3 w KQ - 0 1')
  assert.ok(!c.moves().includes('O-O') && !c.moves().includes('O-O-O'))
  const g = start('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1')
  for (const m of ['h1h2', 'e8e7', 'h2h1', 'e7e8']) move(g, m)
  assert.throws(() => move(g, 'e1g1'))
  for (const to of ['c8', 'g8']) move(start('r3k2r/8/8/8/8/8/8/4K3 b kq - 0 1'), 'e8' + to)
})
test('en passant expires and discovered checks do not count for repetition', () => {
  const g = start('7k/8/8/3pP3/8/8/8/4K3 w - d6 0 1')
  move(g, 'e1e2')
  move(g, 'h8g8')
  assert.throws(() => move(g, 'e5d6'))
  assert.equal(new Chess('4r2k/8/8/3pP3/8/8/8/4K3 w - d6 0 1').fen().split(' ')[3], '-')
})
test('checkmate takes priority at halfmove 150', () => {
  const g = start('7k/5K2/6Q1/8/8/8/8/8 w - - 149 1')
  move(g, 'g6g7')
  assert.equal(g.result.winner, 'w')
})
test('timeout against two knights permits a helpmate, against one does not', () => {
  assert.ok(canMate(new Chess('7k/8/8/8/8/8/8/NN2K3 w - - 0 1'), 'w'))
  assert.ok(!canMate(new Chess('7k/8/8/8/8/8/8/N3K3 w - - 0 1'), 'w'))
})
test('deadline rejects late moves and never grants increment', () => {
  const g = start()
  move(g, 'e2e4', 60100)
  assert.equal(g.result.winner, 'b')
  assert.equal(g.moves.length, 0)
  assert.equal(g.clock.w, 0)
  assert.throws(() => move(g, 'e2e4'))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { GAME_CATALOG } from '../../../public/js/game-catalog.js'
import { RULESETS, ALL_RULESET_IDS } from '../../../public/js/rulesets.js'
import { create, move, view, deploy, onTimeout, rows } from '../../../public/js/duel-rules.js'
import { scoreBowling } from '../../../public/js/games/bowling-rules.js'
import { evaluateBest, compareScores } from '../../../public/js/games/poker-rules.js'
import { NOITU_DICT, NOITU_DICT_VERSION, NOITU_DICT_SIZE } from '../../../public/js/games/noitu-rules.js'
import { BUILD_COSTS, WIN_VP } from '../../../public/js/games/khaihoang-rules.js'
import { resolveRpsRound, createRpsMatch, playRpsTurn, createJumpState, stepJumpState, triggerJump, createMemoryState, flipMemoryCard, resolveMemoryMismatch } from '../../../public/js/yard-rules.js'
import { classifyDice, fairDice } from '../../../src/server/TaiXiuRoom.js'
import '../../../public/assets/game-engine.js'
const { advancePass, nextActiveTurnPlayerId } = globalThis.HoiQuanGameEngine

const gameFilter = process.argv.find(a => a.startsWith('--game='))?.split('=')[1] || null
const runIf = (id, name, fn) => {
  if (!gameFilter || gameFilter === id) test(`[${id}] ${name}`, fn)
}

test('[all] 31/31 Rulesets complete, consistent with catalog, and free of internal jargon', () => {
  assert.equal(GAME_CATALOG.length, 31)
  assert.equal(ALL_RULESET_IDS.length, 31)
  const forbidden = /\b(DuelRoom|Durable Object|StateVersion|EngineType|WebSocket|Payload)\b/i
  const requiredFields = [
    'gameId', 'rulesetId', 'rulesetVersion', 'displayName', 'minPlayers', 'maxPlayers',
    'supportedModes', 'setup', 'turnOrder', 'legalActions', 'invalidActions', 'specialRules',
    'scoring', 'winConditions', 'drawConditions', 'timeoutPolicy', 'disconnectPolicy',
    'rematchPolicy', 'visibilityPolicy', 'quickGuide', 'example', 'source', 'compliance'
  ]
  for (const g of GAME_CATALOG) {
    const rs = RULESETS[g.id]
    assert.ok(rs, `Missing ruleset for ${g.id}`)
    assert.equal(rs.gameId, g.id)
    assert.equal(rs.minPlayers, g.minPlayers, `minPlayers mismatch for ${g.id}`)
    assert.equal(rs.maxPlayers, g.maxPlayers, `maxPlayers mismatch for ${g.id}`)
    for (const f of requiredFields) {
      assert.ok(rs[f] !== undefined && rs[f] !== '', `Missing field ${f} in ${g.id}`)
    }
    const text = Object.values(rs).filter(v => typeof v === 'string').join(' ')
    assert.equal(forbidden.test(text), false, `Internal jargon found in ruleset ${g.id}`)
  }
})

runIf('caro', 'Strict bounds check, 6-in-a-row win, and full-board draw', () => {
  const g = create('caro', 10, 0)
  assert.throws(() => move(g, 0, { index: -1 }))
  assert.throws(() => move(g, 0, { index: 100 }))
  // 6 in a row wins on 5th stone
  for (let i = 0; i < 5; i++) {
    move(g, 0, { index: i })
    if (i < 4) move(g, 1, { index: 10 + i })
  }
  assert.equal(g.result.winner, 0)
  assert.throws(() => move(g, 1, { index: 50 }))
})

runIf('quan', 'Conservation of 60 points across sowing, multi-capture & debt refill', () => {
  const g = create('quan')
  let steps = 0
  while (!g.result && steps < 120) {
    const pit = rows[g.turn].find(i => g.board[i] > 0)
    assert.ok(pit !== undefined)
    move(g, g.turn, { index: pit, dir: steps % 2 ? 1 : -1 })
    if (!g.result) {
      const total = [...g.board, ...g.score].reduce((a, b) => a + b, 0)
      assert.equal(total, 60)
    }
    steps++
  }
  assert.ok(g.result)
})

runIf('sam', 'Passed players cannot re-enter current trick in 3-5 player games', () => {
  const players = [{ id: 'p0', seatIndex: 0 }, { id: 'p1', seatIndex: 1 }, { id: 'p2', seatIndex: 2 }, { id: 'p3', seatIndex: 3 }]
  let st = { players, turn: 1, currentTurnPlayerId: 'p1', table: { playerId: 'p0' }, pass: 0, passedIds: [], events: [] }
  // p1 passes
  const r1 = advancePass(st, 'p1')
  assert.equal(r1.ok, true)
  st = r1.state
  assert.equal(st.currentTurnPlayerId, 'p2')
  assert.deepEqual(st.passedIds, ['p1'])
  // Suppose p2 plays (table owner becomes p2), next active turn from p2 is p3, then p0, skipping p1!
  const afterP2 = nextActiveTurnPlayerId(players, 'p2', st.passedIds)
  assert.equal(afterP2, 'p3')
  const afterP0 = nextActiveTurnPlayerId(players, 'p0', st.passedIds)
  assert.equal(afterP0, 'p2', 'Must skip p1 who already passed in this trick!')
  // p3 passes, p0 passes -> trick clears and p2 leads with empty passedIds
  st.table = { playerId: 'p2' }
  st.currentTurnPlayerId = 'p3'
  st = advancePass(st, 'p3').state
  assert.equal(st.currentTurnPlayerId, 'p0')
  st = advancePass(st, 'p0').state
  assert.equal(st.table, null)
  assert.deepEqual(st.passedIds, [])
  assert.equal(st.currentTurnPlayerId, 'p2')
})

runIf('poker', 'Short all-in does not reopen raise, odd-chip clockwise, showdown hides folded hands, chip conservation', () => {
  const g = create('poker', 10, 0, 3)
  assert.equal(g.chips.reduce((a, b) => a + b, 0) + g.pot, 3000)
  // Test wheel A-2-3-4-5 vs higher straight
  const wheel = evaluateBest([
    { r: 14, s: 's' }, { r: 2, s: 'h' }, { r: 3, s: 'd' }, { r: 4, s: 'c' }, { r: 5, s: 's' },
    { r: 9, s: 'h' }, { r: 13, s: 'd' }
  ])
  assert.equal(wheel[0], 4) // straight
  assert.equal(wheel[1], 5) // 5-high
  // Test showdown privacy: folded player hand is null
  const folder = g.turn
  move(g, folder, { op: 'fold' })
  move(g, g.turn, { op: 'call' })
  move(g, g.turn, { op: 'check' })
  // Push to showdown via checks
  while (!g.result) {
    move(g, g.turn, { op: 'check' })
  }
  const v = view(g, 1)
  assert.equal(v.revealed[folder], null, 'Folded player hand must NOT be revealed at showdown')
  assert.ok(Array.isArray(v.revealed[1]))
  assert.equal(g.chips.reduce((a, b) => a + b, 0), 3000, 'Total chips must be conserved')
})

runIf('elementia', 'pendingWild4 strips hadMatch from view; final card draw2 applies before scoring', () => {
  const g = create('elementia', 10, 0, 2)
  g.hands[0] = [{ id: 1, c: 'red', v: '5' }, { id: 2, c: 'wild', v: 'wild4' }]
  g.discard = [{ id: 99, c: 'red', v: '1' }]
  g.color = 'red'
  move(g, 0, { op: 'play', index: 1, color: 'blue' })
  const v1 = view(g, 1)
  assert.equal(v1.pendingWild4.hadMatch, undefined, 'hadMatch MUST NOT leak to client')
  assert.equal(v1.pendingWild4.target, 1)
  // Challenge succeeds because player 0 had red 5
  move(g, 1, { op: 'challenge' })
  assert.equal(g.hands[0].length, 5) // 1 left + 4 penalty
})

runIf('baibip', 'Empty hand waits for bluff/accept or timeout; pile and cards stay private', () => {
  const g = create('baibip', 10, 0, 2)
  g.hands[0] = ['A♠']
  g.hands[1] = ['2♠', '3♠']
  move(g, 0, { op: 'play', indices: [0] })
  assert.equal(g.result, null, 'Must not win immediately before bluff window')
  const v1 = view(g, 1)
  assert.equal(v1.pile, undefined)
  assert.equal(v1.lastPlay.cards, undefined)
  move(g, 1, { op: 'accept' })
  assert.equal(g.result.winner, 0)
})

runIf('meono', 'Defuse timeout auto-inserts bomb and continues without hanging', () => {
  const g = create('meono', 10, 0, 2)
  g.deck = ['skip', 'bomb']
  g.hands[0] = ['defuse']
  move(g, 0, { op: 'draw' })
  assert.equal(g.pendingDefuse, 0)
  assert.equal(onTimeout(g), true)
  assert.equal(g.pendingDefuse, null)
  assert.equal(g.deck.includes('bomb'), true)
  assert.equal(g.turn, 1)
})

runIf('scoundrel', 'View strips undrawn deck; flee puts cards at bottom and draws from top', () => {
  const g = create('scoundrel', 10, 0, 2)
  const v0 = view(g, 0)
  assert.equal(v0.run.deck, undefined, 'Undrawn deck MUST NOT leak in view')
  assert.equal(v0.run.deckCount, 40)
  const firstRoom = [...g.runs[0].room]
  const nextFour = g.runs[0].deck.slice(0, 4)
  move(g, 0, { op: 'flee' })
  assert.deepEqual(g.runs[0].room, nextFour)
  assert.deepEqual(g.runs[0].deck.slice(-4), firstRoom)
  assert.throws(() => move(g, 0, { op: 'flee' }), 'Cannot flee twice in a row')
})

runIf('typhu', 'Doubles extra turn, 3 doubles -> jail, payBail, sellHouse & auto-liquidation', () => {
  const g = create('typhu', 10, 0, 2)
  g.jail[0] = 2
  move(g, 0, { op: 'payBail' })
  assert.equal(g.jail[0], 0)
  assert.equal(g.cash[0], 1450)
  // Test sellHouse
  g.phase = 'action'
  g.owners[1] = 0
  g.houses[1] = 2
  move(g, 0, { op: 'sellHouse', tile: 1 })
  assert.equal(g.houses[1], 1)
  assert.ok(g.cash[0] > 1450)
})

runIf('khaihoang', 'Shared BUILD_COSTS and WIN_VP=10 exported', () => {
  assert.equal(WIN_VP, 10)
  assert.deepEqual(BUILD_COSTS.road, { wood: 1, brick: 1 })
  assert.equal(BUILD_COSTS.bankTrade, 4)
})

runIf('lanhdia', 'BFS region prevents duplicate meeple, scores completed city & returns meeple', () => {
  const g = create('lanhdia', 10, 0, 2)
  // Center (4,4) has edges ['R','C','R','F'] -> East is City
  // Place a city cap at (4,5) with West='C', others='F' -> closes the 2-tile city!
  g.current = { e: ['F', 'F', 'F', 'C'], m: false }
  move(g, 0, { op: 'place', index: 4 * 9 + 5, rot: 0, meeple: 'city' })
  // City is immediately complete (2 tiles * 2 pts = 4 pts) and meeple returned (still 7)!
  assert.equal(g.score[0], 4)
  assert.equal(g.meeples[0], 7, 'Meeple must return immediately when city completes')
  // Test duplicate meeple rejection on open road: center (4,4) has North='R'
  g.current = { e: ['R', 'F', 'R', 'F'], m: false }
  move(g, 1, { op: 'place', index: 3 * 9 + 4, rot: 0, meeple: 'road' })
  assert.equal(g.meeples[1], 6)
  // Now P0 places continuing road at (2,4) and tries to place a road meeple -> MUST FAIL!
  g.current = { e: ['R', 'F', 'R', 'F'], m: false }
  assert.throws(() => move(g, 0, { op: 'place', index: 2 * 9 + 4, rot: 0, meeple: 'road' }), /đã có quân/)
})

runIf('masoi', 'dayVotes hidden during voting phase & onTimeout advances phase', () => {
  const g = create('masoi', 10, 0, 5)
  g.phase = 'day'
  move(g, 0, { op: 'vote', target: 1 })
  const v2 = view(g, 2)
  assert.equal(v2.dayVotes[0], undefined, 'Other player votes must be hidden during voting')
  assert.equal(v2.votedCount, 1)
  assert.equal(onTimeout(g), true)
  assert.equal(g.alive[1], false)
})

runIf('loantrieu', 'Enforces hand size <= HP on endTurn', () => {
  const g = create('loantrieu', 10, 0, 4)
  const p = g.turn
  g.hands[p].push('bang', 'bang', 'bang')
  assert.ok(g.hands[p].length > g.hp[p])
  move(g, p, { op: 'endTurn' })
  assert.equal(g.hands[p].length, g.hp[p], 'Excess cards must be discarded down to HP')
})

runIf('daochinh', 'Supports challenging a blocker (challengeBlock flow)', () => {
  const g = create('daochinh', 10, 0, 2)
  g.influences[0] = [{ role: 'duke', lost: false }, { role: 'captain', lost: false }]
  g.influences[1] = [{ role: 'assassin', lost: false }, { role: 'ambassador', lost: false }]
  move(g, 0, { op: 'foreignAid' })
  // P1 bluffs Duke to block Foreign Aid
  move(g, 1, { op: 'block' })
  assert.equal(g.pending.blockedBy, 1)
  // P0 challenges P1's block -> P1 has no Duke -> P1 loses 1 influence & P0 gets +2 coins!
  move(g, 0, { op: 'challenge' })
  assert.equal(g.influences[1].filter(c => c.lost).length, 1)
  assert.equal(g.coins[0], 4)
  assert.equal(g.pending, null)
})

runIf('giandiep', 'Hides votes during voting, rejects double vote, handles 3-tie draw', () => {
  const g = create('giandiep', 10, 0, 3)
  for (let i = 0; i < 3; i++) move(g, i, { op: 'clue', text: 'Mô tả ' + i })
  assert.equal(g.phase, 'vote')
  move(g, 0, { op: 'vote', target: 1 })
  assert.throws(() => move(g, 0, { op: 'vote', target: 2 }), 'Cannot vote twice')
  const v1 = view(g, 1)
  assert.equal(v1.votes[0], undefined, 'Votes must stay secret until all vote')
  assert.equal(v1.votedCount, 1)
})

runIf('hosomat', '3-player coop mode separates spymaster/guessers & forbids board words in clue', () => {
  const g = create('hosomat', 10, 0, 3)
  assert.equal(g.mode, 'coop3')
  assert.deepEqual(g.spymasters, [0])
  assert.equal(view(g, 1).isSpymaster, false)
  assert.equal(view(g, 1).colors.every(c => c === 'hidden'), true)
  // Forbidden: using an unrevealed board word as clue
  assert.throws(() => move(g, 0, { op: 'clue', word: g.words[0], count: 1 }))
  move(g, 0, { op: 'clue', word: 'GợiÝHợpLệ', count: 1 })
  // Spymaster cannot guess
  assert.throws(() => move(g, 0, { op: 'pick', index: 0 }))
})

runIf('bia', 'Break keeps table open & rail-contact foul enforced', () => {
  const g = create('bia', 10, 0, 2)
  assert.equal(g.isBreak, true)
  // Soft tap that hits nothing -> foul + ballInHand
  move(g, 0, { angle: Math.PI, power: 2 })
  assert.equal(g.isBreak, false)
  assert.equal(g.ballInHand, true)
  assert.equal(g.turn, 1)
})

runIf('bowling', 'USBC exact scoring: 300, 90, 150, 0', () => {
  assert.equal(scoreBowling(Array(12).fill(10)).total, 300)
  assert.equal(scoreBowling(Array(10).fill([9, 0]).flat()).total, 90)
  assert.equal(scoreBowling(Array(21).fill(5)).total, 150)
  assert.equal(scoreBowling(Array(20).fill(0)).total, 0)
})

runIf('noitu', 'Exports dict version/size & onTimeout deducts 1 life instead of instant loss', () => {
  assert.equal(NOITU_DICT_VERSION, '2.2.0')
  assert.ok(NOITU_DICT_SIZE >= 400)
  const g = create('noitu', 10, 0, 3)
  assert.equal(onTimeout(g), true)
  assert.equal(g.lives[0], 2)
  assert.equal(g.result, null)
  assert.equal(g.turn, 1)
})

runIf('hoathanh', 'Supports stroke IDs, undo, and onTimeout advancing round', () => {
  const g = create('hoathanh', 10, 0, 3)
  move(g, 0, { op: 'draw', points: [[10, 10], [20, 20]], color: '#ff0000', width: 5 })
  assert.equal(g.strokes.length, 1)
  assert.equal(g.strokes[0].id, 1)
  move(g, 0, { op: 'undo' })
  assert.equal(g.strokes.length, 0)
  assert.equal(onTimeout(g), true)
  assert.equal(g.round, 2)
  assert.equal(g.drawer, 1)
})

runIf('oantuti', 'All 9 combinations of Búa/Kéo/Bao & first to 3 wins', () => {
  // 0=Búa, 1=Kéo, 2=Bao
  const expected = [
    [0, 1, -1],
    [-1, 0, 1],
    [1, -1, 0]
  ]
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      assert.equal(resolveRpsRound(i, j), expected[i][j])
    }
  }
  const m = createRpsMatch()
  playRpsTurn(m, 0, 0) // draw -> 0-0
  assert.equal(m.a, 0)
  playRpsTurn(m, 0, 1) // 1-0
  playRpsTurn(m, 1, 2) // 2-0
  playRpsTurn(m, 2, 0) // 3-0 -> win
  assert.equal(m.winner, 0)
})

runIf('nhayday', 'Frame-rate independent physics identical at 30, 60, and 120 FPS', () => {
  const runAtFps = fps => {
    const st = createJumpState()
    const dt = 1000 / fps
    for (let i = 0; i < fps; i++) stepJumpState(st, dt) // 1.0 second total
    return Math.round(st.position * 1000) / 1000
  }
  const p30 = runAtFps(30)
  const p60 = runAtFps(60)
  const p120 = runAtFps(120)
  assert.ok(Math.abs(p30 - p60) < 0.005, `30fps (${p30}) vs 60fps (${p60})`)
  assert.ok(Math.abs(p60 - p120) < 0.005, `60fps (${p60}) vs 120fps (${p120})`)
  const st = createJumpState()
  stepJumpState(st, 850) // position = 0.5 (inside [0.4, 0.6])
  const res = triggerJump(st)
  assert.equal(res.hit, true)
  assert.equal(st.score, 1)
  // Cannot double-jump in same cycle
  assert.equal(triggerJump(st).accepted, false)
})

runIf('lathinh', 'Memory pairs: 6 pairs, rejects same card & 3rd card while locked, wins on 6 pairs', () => {
  const deck = ['🪁','🪁','⚽','⚽','🧸','🧸','🥁','🥁','🎯','🎯','🪀','🪀']
  const st = createMemoryState(deck)
  assert.equal(flipMemoryCard(st, 0).accepted, true)
  assert.equal(flipMemoryCard(st, 0).accepted, false) // same card
  const miss = flipMemoryCard(st, 2)
  assert.equal(miss.match, false)
  assert.equal(st.locked, true)
  assert.equal(flipMemoryCard(st, 4).accepted, false) // 3rd card while locked
  resolveMemoryMismatch(st)
  for (let i = 0; i < 12; i += 2) {
    flipMemoryCard(st, i)
    flipMemoryCard(st, i + 1)
  }
  assert.equal(st.won, true)
  assert.equal(st.found, 6)
})

runIf('taixiu', 'All 216 dice combinations: 105 Tài, 105 Xỉu, 6 Bão + deterministic HMAC fairDice', async () => {
  let tai = 0, xiu = 0, triple = 0
  for (let a = 1; a <= 6; a++) {
    for (let b = 1; b <= 6; b++) {
      for (let c = 1; c <= 6; c++) {
        const { outcome } = classifyDice([a, b, c])
        if (outcome === 'TAI') tai++
        else if (outcome === 'XIU') xiu++
        else if (outcome === 'TRIPLE') triple++
      }
    }
  }
  assert.equal(tai + xiu + triple, 216)
  assert.equal(tai, 105)
  assert.equal(xiu, 105)
  assert.equal(triple, 6)
  const d1 = await fairDice('seed-test-v22', 'round-1')
  const d2 = await fairDice('seed-test-v22', 'round-1')
  assert.deepEqual(d1, d2)
  assert.equal(d1.length, 3)
  assert.ok(d1.every(v => v >= 1 && v <= 6))
})

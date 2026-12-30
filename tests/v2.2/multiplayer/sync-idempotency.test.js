import test from 'node:test'
import assert from 'node:assert/strict'
import { DuelRoom, getPublicState, getSpectatorView } from '../../../src/server/duels.js'

function makeMockDuelRoom() {
  const store = new Map()
  const storage = {
    get: async k => store.get(k),
    put: async (k, v) => { store.set(k, structuredClone(v)) },
    delete: async k => { store.delete(k) },
    setAlarm: async () => {},
    transaction: async fn => fn({
      put: async (k, v) => { store.set(k, structuredClone(v)) },
      setAlarm: async () => {}
    })
  }
  const db = {
    prepare: () => ({
      bind: () => ({
        first: async () => null,
        all: async () => ({ results: [] }),
        run: async () => ({ meta: { changes: 1 } })
      })
    }),
    batch: async () => []
  }
  const room = new DuelRoom({ storage, getWebSockets: () => [] }, { DB: db })
  const call = async (uid, name, code, body, create = false) => {
    const headers = new Headers({ uid: String(uid), name: encodeURIComponent(name), expires: String(Date.now() + 3600000) })
    if (create) headers.set('create', 'yes')
    const req = new Request('https://duel/' + code, {
      method: body ? 'POST' : 'GET',
      headers,
      body: body ? JSON.stringify(body) : undefined
    })
    const res = await room.fetch(req)
    return { status: res.status, data: await res.json() }
  }
  return { room, call, store }
}

test('DuelRoom: actionId idempotency replay returns same snapshot & payload mismatch returns 409', async () => {
  const { call } = makeMockDuelRoom()
  const code = 'AABBCCDDEEFF'
  let r = await call(1, 'An', code, { kind: 'caro', size: 10, public: false }, true)
  assert.equal(r.status, 200)
  assert.equal(r.data.rulesetId, 'caro-freestyle-v2')
  assert.equal(r.data.rulesetVersion, '2.2.0')

  await call(2, 'Binh', code, { type: 'join' })
  r = await call(1, 'An', code, { type: 'ready', rev: 2 })
  r = await call(2, 'Binh', code, { type: 'ready', rev: r.data.rev })
  r = await call(1, 'An', code, { type: 'start', rev: r.data.rev })
  const startRev = r.data.rev
  const matchId = r.data.matchId
  assert.ok(matchId)

  // First move with actionId
  const m1 = await call(1, 'An', code, { type: 'move', rev: startRev, matchId, actionId: 'act-caro-001', index: 44 })
  assert.equal(m1.status, 200)
  assert.equal(m1.data.g.board[44], 0)
  const afterRev = m1.data.rev

  // Exact replay of same actionId -> 200, does NOT advance rev or double-apply
  const m1Replay = await call(1, 'An', code, { type: 'move', rev: startRev, matchId, actionId: 'act-caro-001', index: 44 })
  assert.equal(m1Replay.status, 200)
  assert.equal(m1Replay.data.rev, afterRev)

  // Same actionId with DIFFERENT payload -> 409 Conflict!
  const m1Conflict = await call(1, 'An', code, { type: 'move', rev: startRev, matchId, actionId: 'act-caro-001', index: 45 })
  assert.equal(m1Conflict.status, 409)

  // Wrong matchId -> 409 Conflict!
  const wrongMatch = await call(2, 'Binh', code, { type: 'move', rev: afterRev, matchId: 'wrong-match', actionId: 'act-caro-002', index: 45 })
  assert.equal(wrongMatch.status, 409)
})

test('DuelRoom: simultaneous actions (anyTurn) in same phaseId succeed without false rev rejection', async () => {
  const { call } = makeMockDuelRoom()
  const code = '112233445566'
  await call(1, 'P1', code, { kind: 'giandiep', size: 10, public: false }, true)
  await call(2, 'P2', code, { type: 'join' })
  let r = await call(3, 'P3', code, { type: 'join' })
  for (const [uid, nm] of [[1, 'P1'], [2, 'P2'], [3, 'P3']]) {
    r = await call(uid, nm, code, { type: 'ready', rev: r.data.rev })
  }
  r = await call(1, 'P1', code, { type: 'start', rev: r.data.rev })
  const sharedRev = r.data.rev
  const sharedPhaseId = r.data.phaseId
  const matchId = r.data.matchId

  // All 3 players submit clues using the SAME initial sharedRev & sharedPhaseId!
  const c1 = await call(1, 'P1', code, { type: 'move', rev: sharedRev, phaseId: sharedPhaseId, matchId, actionId: 'clue-1', op: 'clue', text: 'Nóng và thơm' })
  assert.equal(c1.status, 200)
  const c2 = await call(2, 'P2', code, { type: 'move', rev: sharedRev, phaseId: sharedPhaseId, matchId, actionId: 'clue-2', op: 'clue', text: 'Uống buổi sáng' })
  assert.equal(c2.status, 200, 'Concurrent action in same phaseId MUST succeed')
  const c3 = await call(3, 'P3', code, { type: 'move', rev: sharedRev, phaseId: sharedPhaseId, matchId, actionId: 'clue-3', op: 'clue', text: 'Có đá hoặc nóng' })
  assert.equal(c3.status, 200)
  assert.equal(c3.data.g.phase, 'vote')
})

test('DuelRoom: getPublicState converges across players and getSpectatorView hides secrets', async () => {
  const { call, store } = makeMockDuelRoom()
  const code = 'ABCDEF123456'
  await call(1, 'A', code, { kind: 'domino', size: 10, public: false }, true)
  let r = await call(2, 'B', code, { type: 'join' })
  r = await call(1, 'A', code, { type: 'ready', rev: r.data.rev })
  r = await call(2, 'B', code, { type: 'ready', rev: r.data.rev })
  await call(1, 'A', code, { type: 'start', rev: r.data.rev })

  const s = store.get('room')
  const pub = getPublicState(s)
  assert.equal(pub.gameId, 'domino')
  assert.equal(pub.rulesetId, 'domino-block-v2')
  const spec = getSpectatorView(s)
  assert.equal(spec.seat, null)
  assert.equal(spec.g.hands, undefined)
  assert.equal(spec.g.hand, undefined)
})

import WebSocket from 'ws'
import assert from 'node:assert/strict'
const origin = 'http://127.0.0.1:8792'
async function account() {
  let cookie = ''
  async function call(path, body, status = 200, headers = {}) {
    const res = await fetch(origin + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { origin, cookie, 'content-type': 'application/json', ...headers },
      body: body && JSON.stringify(body),
    })
    const value = await res.json()
    if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0]
    assert.equal(res.status, status, path + ' ' + JSON.stringify(value).slice(0, 140))
    return value
  }
  const credentials = {
    username: 'api' + crypto.randomUUID().slice(0, 8),
    password: crypto.randomUUID(),
    ageConfirmed: true,
  }
  await call('register', credentials, 201)
  await call('logout', {})
  await call('login', credentials)
  call.connect = (path) =>
    new Promise((resolve, reject) => {
      const ws = new WebSocket(origin.replace('http', 'ws') + '/api/' + path, { headers: { origin, cookie } })
      ws.on('open', () => resolve(ws))
      ws.on('error', reject)
    })
  return call
}
const [a, b, x] = await Promise.all([account(), account(), account()])
const r = await a('rooms', { gameType: 'sam', maxPlayers: 2 })
const path = 'rooms/' + r.room.roomId + '/'
await b(path + 'join', {})
const sockets = await Promise.all([a, b].map((f) => f.connect(path + 'socket')))
for (const f of [a, b]) await f(path + 'ready', {})
const started = await a(path + 'start', {})
assert.equal(started.hand.length, 10)
const action = (f, name, body) =>
  f(path + name, body, 200, { 'x-action-id': crypto.randomUUID(), 'x-match-id': started.room.matchId })
if (started.room.status === 'sam-check')
  for (const f of [a, b]) await action(f, 'sam-decision', { choice: 'pass' })
const [first, second] = (await a(path + 'state')).yourTurn ? [a, b] : [b, a]
const current = await first(path + 'state')
assert.ok(current.yourTurn)
await action(first, 'play', { cards: [current.openingCard || current.hand[0]] })
assert.ok((await second(path + 'state')).yourTurn)
await action(second, 'pass', {})
await a(path + 'leave', {})
sockets.forEach((ws) => ws.terminate())
console.log('Sam: login, deal, play, sync, pass, leave OK')
const opts = {
  name: 'Private',
  time: '3+2',
  color: 'w',
  private: true,
  password: 'door',
  watch: true,
  undo: true,
}
const created = await a('chess/create', opts)
const id = 'chess/' + created.id
assert.equal(created.password, undefined)
assert.ok(!(await b('chess/rooms')).find((o) => o.id === created.id))
await x(id, { action: 'leave' }, 409)
await b(id, { action: 'join', password: 'no' }, 409)
await b(id, { action: 'join', password: 'door' })
await x(id, { action: 'watch', password: 'door' })
const send = async (f, action, params = {}, status = 200) => {
  const { version, matchId } = await f(id)
  return f(id, { version, matchId, action, ...params }, status)
}
await send(a, 'ready')
await send(b, 'ready')
const match = await send(a, 'start')
await new Promise((resolve) => setTimeout(resolve, 1650))
const move = { action: 'move', matchId: match.matchId, version: match.version, from: 'e2', to: 'e4' }
await x(id, move, 409)
await b(id, move, 409)
await a(id, move)
await a(id, move, 409)
assert.equal((await x(id)).g.moves.length, 1)
await send(a, 'offer', { kind: 'undo' })
await send(b, 'response', { yes: true })
assert.equal((await a(id)).g.moves.length, 0)
await send(a, 'offer', { kind: 'draw' })
assert.equal((await send(b, 'response', { yes: true })).g.result.score, '1/2-1/2')
const quick = { time: '1+1', rated: false }
const q = await a('chess/quick', quick)
assert.equal((await b('chess/quick', quick)).id, q.id)
const currentRoom = await a('chess/' + q.id)
await a('chess/' + q.id, { action: 'leave', version: currentRoom.version })
console.log('Chess: privacy, spectator, retries, undo, draw, matchmaking OK')
if (process.argv.includes('--timeout')) {
  const clock = await a('chess/create', { name: 'Hết giờ', time: '1+0', color: 'w' })
  const path = 'chess/' + clock.id
  await b(path, { action: 'join' })
  for (const [f, action] of [
    [a, 'ready'],
    [b, 'ready'],
    [a, 'start'],
  ])
    await f(path, { action, version: (await f(path)).version })
  const ws = await b.connect(path)
  const result = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error('Alarm did not arrive')), 80000)
    ws.on('message', async () => {
      const s = await b(path)
      if (s.g.result) {
        clearTimeout(timeout)
        resolve(s.g.result)
      }
    })
  })
  ws.terminate()
  assert.equal(result.winner, 'b')
  assert.equal(result.reason, 'Hết giờ')
  console.log('Alarm: timed out after 60 seconds')
}

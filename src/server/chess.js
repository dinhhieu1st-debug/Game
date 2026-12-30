import {
  game,
  begin,
  play,
  undo,
  other,
  finish,
  timeout,
  claim,
  pgn,
  requireThat,
  presets,
} from '../chess/rules.js'
const json = (value, status = 200) =>
  Response.json(value, { status, headers: { 'cache-control': 'no-store' } })
const code = () => crypto.randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()
const ttl = 30 * 60 * 1000
async function digest(password, salt) {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  return btoa(
    String.fromCharCode(
      ...new Uint8Array(
        await crypto.subtle.deriveBits(
          { name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' },
          key,
          256,
        ),
      ),
    ),
  )
}
export async function chessAPI(req, env, url, user) {
  if (!user) return json({ error: 'Hãy đăng nhập lại' }, 401)
  const path = url.pathname.slice('/api/chess/'.length),
    db = env.DB
  if (['create', 'quick'].includes(path) && env.ROOM_CREATE_LIMITER) {
    const result = await env.ROOM_CREATE_LIMITER.limit({ key: 'chess-' + user.id })
    if (!result.success) return json({ error: 'Tạo phòng quá nhanh. Vui lòng chờ một phút.' }, 429)
  }
  if (req.method === 'GET' && path === 'rooms') {
    const rooms = await db
      .prepare(
        "SELECT * FROM chess_rooms WHERE (private=0 OR owner=? OR guest=?) AND (status IN ('waiting','playing') OR (status='finished' AND (owner=? OR guest=?))) ORDER BY updated DESC LIMIT 100",
      )
      .bind(user.id, user.id, user.id, user.id)
      .all()
    return json(rooms.results)
  }
  if (req.method === 'GET' && path === 'ranking') {
    return json(
      (
        await db
          .prepare(
            'SELECT u.username,r.* FROM chess_ratings r JOIN users u ON u.id=r.user_id ORDER BY rating DESC,games DESC LIMIT 100',
          )
          .all()
      ).results,
    )
  }
  if (req.method === 'GET' && path === 'history') {
    const page = Math.min(10000, Math.max(0, parseInt(url.searchParams.get('page')) || 0))
    const choice = url.searchParams.get('filter')
    const filter = choice === 'rated' ? 'AND m.rated=1' : choice === 'casual' ? 'AND m.rated=0' : ''
    return json(
      (
        await db
          .prepare(
            `SELECT m.id,m.record,e.before,e.delta FROM chess_matches m LEFT JOIN chess_rating_events e ON e.match_id=m.id AND e.user_id=? WHERE (m.white_id=? OR m.black_id=?) ${filter} ORDER BY m.finished DESC LIMIT 11 OFFSET ?`,
          )
          .bind(user.id, user.id, user.id, page * 10)
          .all()
      ).results,
    )
  }
  const socket = req.headers.get('Upgrade')?.toLowerCase() === 'websocket'
  if (socket && req.headers.get('Origin') !== url.origin) return json({ error: 'Sai nguồn' }, 403)
  if (!['GET', 'POST'].includes(req.method)) return json({}, 405)
  const isNew = ['create', 'quick'].includes(path)
  if (isNew && (req.method !== 'POST' || socket)) return json({}, 405)
  if (!isNew && !/^[A-F0-9]{12}$/.test(path)) return json({}, 404)
  if (
    req.method === 'POST' &&
    (!req.headers.has('Content-Length') || Number(req.headers.get('Content-Length')) > 4096)
  )
    return json({}, 413)
  const headers = new Headers()
  if (socket) headers.set('Upgrade', 'websocket')
  headers.set('uid', String(user.id))
  headers.set('name', encodeURIComponent(user.display_name || user.username))
  headers.set('expiry', String(Date.parse(user.expires_at)))
  const id = path === 'quick' ? 'queue' : isNew ? code() : path
  let body
  if (req.method === 'POST') {
    if (!req.headers.get('content-type')?.startsWith('application/json')) return json({}, 415)
    body = await req.text()
    if (body.length > 4096) return json({}, 413)
  }
  return env.CHESS.get(env.CHESS.idFromName(id)).fetch(
    new Request('https://chess/' + id + (path === 'create' ? '/create' : ''), {
      headers,
      method: req.method,
      body,
    }),
  )
}
async function saveResult(db, s) {
  const { g, players: p, matchId: id } = s
  const rated = s.rated && g.moves.length >= 2
  const steps = []
  const write = (sql, ...args) => steps.push(db.prepare(sql).bind(...args))
  if (rated) {
    for (const color of ['w', 'b']) {
      const uid = p[color].id
      write('INSERT OR IGNORE INTO chess_ratings(user_id) VALUES(?)', uid)
    }
    for (const color of ['w', 'b']) {
      const uid = p[color].id,
        score = g.result.winner === null ? 0.5 : g.result.winner === color ? 1 : 0
      const d = Math.round(32 * (score - 1 / (1 + 10 ** ((p[other(color)].elo - p[color].elo) / 400))))
      write(
        `UPDATE chess_ratings SET rating=rating+?,games=games+1,wins=wins+?,draws=draws+?,losses=losses+?,highest=max(highest,rating+?),updated=? WHERE user_id=? AND NOT EXISTS(SELECT 1 FROM chess_matches WHERE id=?)`,
        d,
        +(score === 1),
        +(score === 0.5),
        +(score === 0),
        d,
        g.result.at,
        uid,
        id,
      )
      p[color].delta = d
    }
  }
  write(
    'INSERT OR IGNORE INTO chess_matches VALUES(?,?,?,?,?,?,?,?,?,?,?)',
    id,
    s.id,
    p.w.id,
    p.b.id,
    +rated,
    g.start,
    g.result.at,
    g.result.score,
    g.result.reason,
    pgn(g, p),
    JSON.stringify({ g, players: p, rated, time: s.time }),
  )
  write(
    `INSERT OR IGNORE INTO chess_moves SELECT ?,key+1,
   json_extract(value,'$.from'), json_extract(value,'$.to'), json_extract(value,'$.promotion'),
   json_extract(value,'$.san'), json_extract(value,'$.uci'), json_extract(value,'$.fen'),
   json_extract(value,'$.clock.w'), json_extract(value,'$.clock.b'), json_extract(value,'$.at')
   FROM json_each(?)`,
    id,
    JSON.stringify(g.moves),
  )
  if (rated)
    for (const color of ['w', 'b']) {
      const player = p[color]
      write(
        'INSERT OR IGNORE INTO chess_rating_events SELECT ?,user_id,rating-?,? FROM chess_ratings WHERE user_id=?',
        id,
        player.delta,
        player.delta,
        player.id,
      )
    }
  await db.batch(steps)
}
export class ChessRoom {
  constructor(ctx, env) {
    this.ctx = ctx
    this.store = ctx.storage
    this.db = env.DB
    this.env = env
    this.chain = Promise.resolve()
    this.rates = new Map()
  }
  serial(fn) {
    const result = this.chain.then(fn)
    this.chain = result.catch(() => {})
    return result
  }
  async rating(id) {
    return (
      (await this.db.prepare('SELECT rating FROM chess_ratings WHERE user_id=?').bind(id).first())?.rating ??
      1200
    )
  }
  async queue(body, user, headers) {
    headers = new Headers(headers)
    headers.set('quick', 'yes')
    const { time, rated } = body
    requireThat(presets.includes(time) && typeof rated === 'boolean')
    const elo = await this.rating(user.id)
    const existing = await this.db
      .prepare(
        "SELECT id FROM chess_rooms WHERE quick=1 AND (owner=? OR guest=?) AND status IN ('waiting','playing') LIMIT 1",
      )
      .bind(user.id, user.id)
      .first()
    if (existing) return json({ id: existing.id })
    const candidates = (
      await this.db
        .prepare(
          "SELECT id FROM chess_rooms WHERE quick=1 AND time=? AND rated=? AND status='waiting' AND guest IS NULL AND ABS(elo-?)<=150+(?-created)/100 ORDER BY ABS(elo-?),created LIMIT 5",
        )
        .bind(time, +rated, elo, Date.now(), elo)
        .all()
    ).results
    for (const { id } of [...candidates, { id: null }]) {
      const target = id || code()
      const res = await this.env.CHESS.get(this.env.CHESS.idFromName(target)).fetch(
        'https://chess/' + target + (id ? '' : '/create'),
        {
          method: 'POST',
          headers,
          body: JSON.stringify(id ? { action: 'join' } : { time, rated, quick: true, name: 'Ghép nhanh' }),
        },
      )
      if (res.ok) return json({ id: target })
      if (!id) return res
    }
  }
  fetch(req) {
    const now = Date.now()
    return this.serial(async () => {
      try {
        return await this.handle(req, now)
      } catch (e) {
        if (e.name === 'ChessError') return json({ error: e.message }, 409)
        console.error('Chess room', e.message)
        return json({ error: 'Không đồng bộ được phòng. Hãy thử lại.' }, 503)
      }
    })
  }
  async handle(req, now) {
    const [, id, create] = new URL(req.url).pathname.split('/')
    const uid = Number(req.headers.get('uid')),
      user = { id: uid, name: decodeURIComponent(req.headers.get('name')) }
    const post = req.method === 'POST',
      b = post ? await req.json().catch(() => null) : {}
    requireThat(uid && b && typeof b === 'object')
    const prev = this.rates.get(uid) || []
    const recent = prev.filter((t) => now - t < 5000)
    requireThat(recent.length < 40, 'Thao tác quá nhanh')
    recent.push(now)
    this.rates.set(uid, recent)
    if (this.rates.size > 500) this.rates.delete(this.rates.keys().next().value)
    if (id === 'queue') return this.queue(b, user, req.headers)
    let s = await this.store.get('state')
    if (create) {
      requireThat(!s && post && typeof b.name === 'string' && b.name.trim().length && b.name.length <= 48)
      requireThat(typeof b.time === 'string' && (!b.rated || presets.includes(b.time)))
      requireThat(!b.password || (typeof b.password === 'string' && b.password.length <= 64))
      const color = ['w', 'b'].includes(b.color)
        ? b.color
        : crypto.getRandomValues(new Uint8Array(1))[0] % 2
          ? 'w'
          : 'b'
      user.elo = await this.rating(uid)
      s = {
        gameType: 'chess',
        maxPlayers: 2,
        id,
        name: b.name.trim(),
        owner: uid,
        players: { [color]: user },
        created: now,
        version: 0,
        status: 'waiting',
        time: b.time,
        g: game(b.time),
        private: !!b.private,
        quick: req.headers.has('quick'),
        rated: !!b.rated,
        watch: !!b.watch,
        undo: !b.rated && !!b.undo,
        chat: [],
        guests: [],
        password: b.password ? await digest(b.password, id) : null,
      }
      await this.save(s)
    }
    requireThat(s && s.status !== 'closed', 'Phòng đã đóng hoặc không tồn tại')
    if (await this.store.get('pending')) await this.project(s)
    const p = s.players
    let seat = ['w', 'b'].find((c) => p[c]?.id === uid)
    const allowed = () => seat || s.guests.includes(uid)
    if (!post && req.headers.has('Upgrade')) {
      requireThat(allowed())
      const [client, server] = Object.values(new WebSocketPair())
      requireThat(
        this.ctx.getWebSockets().filter((ws) => ws.deserializeAttachment().uid === uid).length < 8,
        'Quá nhiều tab trong một phòng',
      )
      this.ctx.acceptWebSocket(server)
      server.serializeAttachment({ uid, expiry: Number(req.headers.get('expiry')) })
      this.broadcast()
      return new Response(null, { status: 101, webSocket: client })
    }
    if (s.status === 'playing' && timeout(s.g, now)) {
      s.status = 'finished'
      s.offer = null
      await this.save(s)
    }
    if (post && !create) {
      const action = b.action
      const reqMoveId = b.moveId || b.actionId
      if (action === 'move' && reqMoveId) {
        requireThat(typeof reqMoveId === 'string' && reqMoveId.length <= 64)
        const dup = s.g.moves.find((m) => m.moveId === reqMoveId)
        if (dup) {
          if (dup.from === b.from && dup.to === b.to && (dup.promotion || undefined) === (b.promotion || undefined)) {
            const { password, guests, ...safe } = s
            return json({
              ...safe,
              gameId: 'chess',
              rulesetId: 'chess-fide-v2',
              rulesetVersion: '2.2.0',
              stateVersion: s.version,
              serverTime: Date.now(),
              seat: seat || null,
              watchers: guests.length,
              connected: this.ctx.getWebSockets().map((ws) => ws.deserializeAttachment().uid),
              now: Date.now(),
            })
          }
          requireThat(false, 'Nước đi này đã được xử lý')
        }
      }
      if (action === 'join' || action === 'watch') {
        if (!allowed() && s.password)
          requireThat(
            typeof b.password === 'string' && (await digest(b.password, id)) === s.password,
            'Sai mật khẩu',
          )
        if (!seat && action === 'join') {
          requireThat(!s.quick || req.headers.has('quick'), 'Hãy sử dụng ghép nhanh')
          requireThat(s.status === 'waiting' && (!p.w || !p.b), 'Phòng đã đủ người')
          seat = p.w ? 'b' : 'w'
          user.elo = await this.rating(uid)
          p[seat] = user
          s.guests = s.guests.filter((v) => v !== uid)
        } else if (!allowed()) {
          requireThat(s.watch && s.guests.length < 64, 'Không thể xem phòng này')
          s.guests.push(uid)
        }
      } else if (action === 'leave' && !seat) {
        requireThat(allowed(), 'Bạn không ở phòng này')
        s.guests = s.guests.filter((v) => v !== uid)
      } else {
        requireThat(seat, 'Bạn không có quyền điều khiển')
        const me = p[seat],
          opp = p[other(seat)],
          g = s.g
        const waiting = s.status === 'waiting',
          playing = s.status === 'playing'
        if (action === 'chat') {
          requireThat(now - (me.lastChat || 0) >= 650, 'Hãy chờ trước khi gửi tin tiếp theo')
          me.lastChat = now
          requireThat(typeof b.message === 'string' && b.message.trim() && b.message.length <= 280)
          s.chat.push({ name: me.name, message: b.message.trim() })
          s.chat = s.chat.slice(-40)
        } else {
          requireThat(b.version === s.version, 'Trạng thái đã thay đổi. Vui lòng thử lại.')
          if (action === 'leave') {
            requireThat(!playing, 'Hãy đầu hàng trước khi rời bàn')
            if (waiting && uid === s.owner) s.status = 'closed'
            else if (waiting) {
              delete p[seat]
              opp.ready = false
              s.offer = null
            } else s.status = 'closed'
          } else if (action === 'ready' && waiting) me.ready = !me.ready
          else if (action === 'start' && waiting) {
            requireThat(uid === s.owner && me.ready && opp?.ready, 'Hai người cần sẵn sàng')
            s.status = 'playing'
            s.matchId = crypto.randomUUID()
            s.offer = null
            begin(g, Date.now() + 1500)
          } else if (action === 'move' && playing) {
            requireThat(seat === g.turn && b.matchId === s.matchId, 'Chưa đến lượt bạn')
            play(g, b, now)
            if (reqMoveId) g.moves.at(-1).moveId = reqMoveId
            s.offer = null
          } else if (action === 'claim' && playing) {
            requireThat(seat === g.turn)
            const reason = claim(g, b.intended)
            requireThat(reason, 'Chưa đủ điều kiện hòa')
            finish(g, null, reason, now)
          } else if (action === 'resign' && playing) finish(g, other(seat), 'Đầu hàng', now)
          else if (action === 'offer' && opp) {
            requireThat(
              (playing && (b.kind === 'draw' || (b.kind === 'undo' && s.undo && g.moves.length))) ||
                (waiting && b.kind === 'swap') ||
                (s.status === 'finished' && b.kind === 'again'),
            )
            s.offer = { from: uid, kind: b.kind }
          } else if (action === 'response' && s.offer && s.offer.from !== uid) {
            if (b.yes === true) {
              if (s.offer.kind === 'draw') finish(g, null, 'Thỏa thuận hòa', now)
              if (s.offer.kind === 'undo') undo(g, 1, now)
              if (['again', 'swap'].includes(s.offer.kind)) {
                ;[p.w, p.b] = [p.b, p.w]
                seat = other(seat)
                for (const player of Object.values(p)) {
                  player.ready = false
                  player.elo = await this.rating(player.id)
                  delete player.delta
                }
                s.status = 'waiting'
                s.saved = false
                s.g = game(s.time)
                s.matchId = null
              }
            }
            s.offer = null
          } else requireThat(false)
          if (s.g.result) {
            s.status = 'finished'
            if (action !== 'offer') s.offer = null
          }
        }
      }
      await this.save(s)
    }
    requireThat(allowed() || b.action === 'leave', 'Cần tham gia phòng trước')
    if (b.action === 'leave') return json({ ok: true })
    const { password, guests, ...safe } = s
    return json({
      ...safe,
      gameId: 'chess',
      rulesetId: 'chess-fide-v2',
      rulesetVersion: '2.2.0',
      stateVersion: s.version,
      serverTime: Date.now(),
      seat: seat || null,
      watchers: guests.length,
      connected: this.ctx.getWebSockets().map((ws) => ws.deserializeAttachment().uid),
      now: Date.now(),
    })
  }
  async save(s) {
    s.version++
    s.updated = Date.now()
    await this.store.setAlarm(Date.now() + 5000)
    await this.store.put({ state: s, pending: true })
    await this.project(s)
    this.broadcast()
  }
  async project(s) {
    const p = Object.values(s.players),
      owner = p.find((u) => u.id === s.owner)
    if (s.g.result && !s.saved) {
      await saveResult(this.db, s)
      s.saved = true
      await this.store.put('state', s)
    }
    if (s.status === 'closed') await this.db.prepare('DELETE FROM chess_rooms WHERE id=?').bind(s.id).run()
    else
      await this.db
        .prepare('INSERT OR REPLACE INTO chess_rooms VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(
          s.id,
          s.name,
          s.owner,
          p.find((u) => u.id !== s.owner)?.id ?? null,
          s.status,
          +s.private,
          +!!s.password,
          +s.watch,
          s.time,
          +s.rated,
          +s.quick,
          owner.elo,
          s.created,
          s.updated,
          s.version,
        )
        .run()
    await this.store.delete('pending')
    const deadline =
      s.status === 'playing' && s.g.base
        ? s.g.since + s.g.clock[s.g.turn]
        : s.updated + (s.status === 'closed' ? 1000 : s.status === 'playing' ? 86400000 : ttl)
    await this.store.setAlarm(deadline)
  }
  alarm() {
    return this.serial(async () => {
      const s = await this.store.get('state')
      if (!s) return
      if (await this.store.get('pending')) await this.project(s)
      if (s.status === 'closed') {
        this.ctx.getWebSockets().forEach((ws) => ws.close(1000))
        return this.store.deleteAll()
      }
      if (s.status === 'playing' && s.g.base) {
        if (!timeout(s.g, Date.now())) return this.project(s)
        s.status = 'finished'
        s.offer = null
      } else if (Date.now() - s.updated >= (s.status === 'playing' ? 86400000 : ttl)) s.status = 'closed'
      else return this.project(s)
      await this.save(s)
    })
  }
  broadcast() {
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.deserializeAttachment().expiry < Date.now()) ws.close(1008)
      else
        try {
          ws.send('sync')
        } catch {}
    }
  }
  webSocketClose(ws) {
    ws.close(1000)
    this.broadcast()
  }
  webSocketMessage(ws, msg) {
    const data = ws.deserializeAttachment(),
      now = Date.now()
    if (msg !== 'ping' || now >= data.expiry || now - (data.last || 0) < 2000) {
      ws.close(1008)
      return
    }
    ws.serializeAttachment({ ...data, last: now })
    ws.send('pong')
  }
}

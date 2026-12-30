const json = (value, status = 200) => Response.json(value, { status });
const WAIT_MS = 3_000;
const BET_MS = 20_000;
const LOCK_MS = 2_000;
const ROLL_MS = 3_000;
const RESULT_MS = 5_000;
const REVEAL_MS = 1_800;

const bytesToHex = bytes => [...new Uint8Array(bytes)].map(value => value.toString(16).padStart(2, '0')).join('');
async function sha256Hex(value) {
  return bytesToHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
}
async function fairDice(seed, roundId) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(seed), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const dice = [];
  for (let counter = 0; dice.length < 3; counter++) {
    const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${roundId}:${counter}`)));
    for (const byte of bytes) {
      if (byte >= 252) continue;
      dice.push(byte % 6 + 1);
      if (dice.length === 3) break;
    }
  }
  return dice;
}
function classifyDice(dice) {
  const total = dice.reduce((sum, value) => sum + value, 0);
  const triple = dice[0] === dice[1] && dice[1] === dice[2];
  return { total, outcome: triple ? 'TRIPLE' : total <= 10 ? 'XIU' : 'TAI' };
}

export class TaiXiuRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.serial = Promise.resolve();
  }

  run(task) {
    const next = this.serial.then(task);
    this.serial = next.catch(() => {});
    return next;
  }

  async state() { return this.ctx.storage.get('room'); }
  async save(state) { state.sequence = (state.sequence || 0) + 1; await this.ctx.storage.put('room', state); }
  async readMembers(roomId) {
    return (await this.env.DB.prepare(`SELECT user_id AS userId,nickname,connection_status AS connectionStatus,joined_at AS joinedAt
      FROM tai_xiu_room_members WHERE room_id=? AND membership_status='JOINED' ORDER BY joined_at LIMIT 100`).bind(roomId).all()).results || [];
  }
  async snapshot(state, userId) {
    const [members, memberCount, wallet, bets, totals, history] = await Promise.all([
      this.readMembers(state.roomId),
      this.env.DB.prepare("SELECT COUNT(*) AS count FROM tai_xiu_room_members WHERE room_id=? AND membership_status='JOINED'").bind(state.roomId).first(),
      this.env.DB.prepare('SELECT coins FROM users WHERE id=?').bind(userId).first(),
      state.roundId ? this.env.DB.prepare(`SELECT id,bet_type AS betType,bet_amount AS amount,status FROM tai_xiu_bets
        WHERE round_id=? AND user_id=? ORDER BY created_at,id`).bind(state.roundId, userId).all() : { results: [] },
      state.roundId ? this.env.DB.prepare(`SELECT bet_type AS betType,SUM(bet_amount) AS amount,COUNT(*) AS count FROM tai_xiu_bets
        WHERE round_id=? AND status='ACCEPTED' GROUP BY bet_type`).bind(state.roundId).all() : { results: [] },
      this.env.DB.prepare(`SELECT id,round_number AS roundNumber,dice_1 AS die1,dice_2 AS die2,dice_3 AS die3,total,outcome,server_seed_hash AS seedHash,server_seed AS revealedSeed,settled_at AS settledAt
        FROM tai_xiu_rounds WHERE room_id=? AND status='FINISHED' AND server_seed_hash NOT LIKE 'DEMO:%' ORDER BY round_number DESC LIMIT 10`).bind(state.roomId).all(),
    ]);
    return {
      room: { roomId: state.roomId, roomName: state.roomName, status: state.status, playerCount: Number(memberCount?.count || 0), maxPlayers: state.maxPlayers, minBet: state.minBet, maxBet: state.maxBet, totalBetLimit: state.totalBetLimit, bettingDuration: state.bettingDuration, resultDuration: state.resultDuration, ownerId: state.ownerId },
      members,
      round: state.roundId ? {
        roundId: state.roundId, roundNumber: state.roundNumber, phase: state.phase, demo: state.demo || null,
        serverTime: Date.now(), phaseStartedAt: state.phaseStartedAt, phaseEndsAt: state.phaseEndsAt,
        remainingTime: Math.max(0, state.phaseEndsAt - Date.now()), seedHash: state.seedHash,
        dice: state.bowlOpen || state.phase === 'FINISHED' ? state.dice || null : null,
        total: state.bowlOpen || state.phase === 'FINISHED' ? state.total ?? null : null,
        outcome: state.bowlOpen || state.phase === 'FINISHED' ? state.outcome || null : null,
        bowlOpen: !!state.bowlOpen,
        revealedSeed: state.phase === 'FINISHED' ? state.serverSeed : null,
      } : null,
      myBets: bets.results || [],
      totals: totals.results || [],
      history: history.results || [],
      coins: wallet?.coins ?? 0,
      sequence: state.sequence || 0,
      stateVersion: state.sequence || 0,
      gameId: 'taixiu',
      rulesetId: 'taixiu-hoiquan-v2',
      rulesetVersion: '2.2.0',
      serverTime: Date.now(),
    };
  }

  async broadcast(state, type = 'room:updated') {
    const sockets = this.ctx.getWebSockets();
    const eventId = crypto.randomUUID();
    for (const socket of sockets) {
      const userId = socket.deserializeAttachment()?.userId;
      if (!userId) continue;
      try {
        const snapshot = await this.snapshot(state, userId);
        socket.send(JSON.stringify({ type, eventId, roomId: state.roomId, roundId: state.roundId, sequence: state.sequence, serverTimestamp: Date.now(), payload: snapshot }));
      } catch { /* a disconnected socket is removed by its close callback */ }
    }
  }

  async startRound(state) {
    const roundId = crypto.randomUUID();
    const seedBytes = crypto.getRandomValues(new Uint8Array(32));
    const serverSeed = bytesToHex(seedBytes);
    const demo = state.nextDemo || null;
    const seedHash = demo ? 'DEMO:' + demo : await sha256Hex(serverSeed);
    const now = Date.now();
    const roundNumber = state.roundNumber + 1;
    await this.env.DB.prepare(`INSERT INTO tai_xiu_rounds
      (id,room_id,round_number,status,server_seed_hash,phase,phase_started_at,phase_ends_at)
      VALUES(?,?,?,'WAITING',?,'WAITING',?,?)`).bind(roundId, state.roomId, roundNumber, seedHash, now, now + WAIT_MS).run();
    state.roundId = roundId;
    state.roundNumber = roundNumber;
    state.demo = demo;
    state.nextDemo = null;
    state.serverSeed = demo ? null : serverSeed;
    state.seedHash = seedHash;
    state.phase = 'WAITING';
    state.phaseStartedAt = now;
    state.phaseEndsAt = now + WAIT_MS;
    state.dice = null;
    state.total = null;
    state.outcome = null;
    state.bowlOpen = false;
    await this.env.DB.prepare("UPDATE tai_xiu_rooms SET room_status='ACTIVE',current_round_id=?,updated_at=CURRENT_TIMESTAMP WHERE room_id=?").bind(roundId, state.roomId).run();
    await this.save(state);
    await this.ctx.storage.setAlarm(state.phaseEndsAt);
    await this.broadcast(state, 'round:created');
  }

  async setPhase(state, phase, duration) {
    const now = Date.now();
    state.phase = phase;
    state.phaseStartedAt = now;
    state.phaseEndsAt = now + duration;
    await this.env.DB.prepare('UPDATE tai_xiu_rounds SET status=?,phase=?,phase_started_at=?,phase_ends_at=? WHERE id=?')
      .bind(phase, phase, now, state.phaseEndsAt, state.roundId).run();
    await this.save(state);
    await this.ctx.storage.setAlarm(state.phaseEndsAt);
    await this.broadcast(state, phase === 'LOCKED' ? 'round:betting_locked' : phase === 'ROLLING' ? 'round:rolling' : 'round:phase_changed');
  }

  async settleRound(state) {
    if (state.phase !== 'SETTLING') {
      const settlingAt = Date.now();
      state.phase = 'SETTLING'; state.phaseStartedAt = settlingAt; state.phaseEndsAt = settlingAt + REVEAL_MS;
      await this.env.DB.prepare(`UPDATE tai_xiu_rounds SET status='SETTLING',phase='SETTLING',phase_started_at=?,phase_ends_at=? WHERE id=? AND status<>'FINISHED'`)
        .bind(settlingAt, state.phaseEndsAt, state.roundId).run();
      await this.save(state); await this.ctx.storage.setAlarm(state.phaseEndsAt); await this.broadcast(state, 'round:settling');
      return;
    }
    const bets = (await this.env.DB.prepare(`SELECT id,user_id,bet_type,bet_amount FROM tai_xiu_bets
      WHERE round_id=? AND status='ACCEPTED' ORDER BY id`).bind(state.roundId).all()).results || [];
    for (const bet of bets) {
      const won = state.outcome !== 'TRIPLE' && bet.bet_type === state.outcome;
      const payout = won ? bet.bet_amount * 2 : 0;
      const settlementId = crypto.randomUUID();
      const transactionId = crypto.randomUUID();
      const nextStatus = won ? 'WON' : 'LOST';
      await this.env.DB.batch([
        this.env.DB.prepare(`INSERT OR IGNORE INTO tai_xiu_settlements
          (id,bet_id,user_id,round_id,stake_amount,payout_amount,profit_amount)
          SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM tai_xiu_bets WHERE id=? AND status='ACCEPTED')`)
          .bind(settlementId, bet.id, bet.user_id, state.roundId, bet.bet_amount, payout, payout - bet.bet_amount, bet.id),
        this.env.DB.prepare('UPDATE users SET coins=coins+? WHERE id=? AND changes()=1').bind(payout, bet.user_id),
        this.env.DB.prepare(`INSERT INTO tai_xiu_wallet_transactions
          (id,user_id,transaction_type,amount,balance_before,balance_after,reference_id,idempotency_key)
          SELECT ?,?,'WIN_CREDIT',?,coins-?,coins,?,? FROM users WHERE id=? AND changes()=1 AND ?>0`)
          .bind(transactionId, bet.user_id, payout, payout, bet.id, `settlement:${bet.id}`, bet.user_id, payout),
        this.env.DB.prepare(`UPDATE tai_xiu_bets SET status=?,settled_at=CURRENT_TIMESTAMP
          WHERE id=? AND EXISTS(SELECT 1 FROM tai_xiu_settlements WHERE bet_id=?)`)
          .bind(nextStatus, bet.id, bet.id),
      ]);
    }
    const now = Date.now();
    await this.env.DB.prepare(`UPDATE tai_xiu_rounds SET status='FINISHED',phase='FINISHED',server_seed=?,
      dice_1=?,dice_2=?,dice_3=?,total=?,outcome=?,generated_at=COALESCE(generated_at,CURRENT_TIMESTAMP),
      settled_at=?,fairness_proof=? WHERE id=? AND status<>'FINISHED'`)
      .bind(state.serverSeed, ...state.dice, state.total, state.outcome, now, state.demo ? null : `${state.seedHash}.${state.serverSeed}`, state.roundId).run();
    state.phase = 'FINISHED';
    state.phaseStartedAt = now;
    state.phaseEndsAt = now + (state.resultDuration || RESULT_MS);
    await this.env.DB.prepare("UPDATE tai_xiu_rooms SET room_status='ACTIVE',updated_at=CURRENT_TIMESTAMP WHERE room_id=?").bind(state.roomId).run();
    await this.save(state);
    await this.ctx.storage.setAlarm(state.phaseEndsAt);
    await this.broadcast(state, 'round:settled');
  }

  async openBowl(state) {
    if (state.phase !== 'RESULT' || !state.dice || state.bowlOpen) return false;
    const openedAt = Date.now();
    state.bowlOpen = true;
    state.phase = 'SETTLING';
    state.phaseStartedAt = openedAt;
    state.phaseEndsAt = openedAt + REVEAL_MS;
    await this.env.DB.prepare(`UPDATE tai_xiu_rounds SET status='SETTLING',phase='SETTLING',phase_started_at=?,phase_ends_at=? WHERE id=? AND status='RESULT'`)
      .bind(openedAt, state.phaseEndsAt, state.roundId).run();
    await this.save(state);
    await this.ctx.storage.setAlarm(state.phaseEndsAt);
    await this.broadcast(state, 'bowl:opened');
    return true;
  }

  async transition(state) {
    const now = Date.now();
    if (!state || state.status !== 'ACTIVE' || !state.roundId || now < state.phaseEndsAt) return;
    if (state.phase === 'WAITING') return state.demo
      ? this.setPhase(state, 'LOCKED', LOCK_MS)
      : this.setPhase(state, 'BETTING', state.bettingDuration);
    if (state.phase === 'BETTING') return this.setPhase(state, 'LOCKED', LOCK_MS);
    if (state.phase === 'LOCKED') {
      state.dice = state.demo === 'TAI' ? [6,4,3] : state.demo === 'XIU' ? [2,3,4] : await fairDice(state.serverSeed, state.roundId);
      ({ total: state.total, outcome: state.outcome } = classifyDice(state.dice));
      await this.env.DB.prepare(`UPDATE tai_xiu_rounds SET status='ROLLING',phase='ROLLING',phase_started_at=?,phase_ends_at=?,
        dice_1=?,dice_2=?,dice_3=?,total=?,outcome=? WHERE id=? AND status='LOCKED'`)
        .bind(now, now + ROLL_MS, ...state.dice, state.total, state.outcome, state.roundId).run();
      state.phase = 'ROLLING'; state.phaseStartedAt = now; state.phaseEndsAt = now + ROLL_MS;
      await this.save(state); await this.ctx.storage.setAlarm(state.phaseEndsAt); await this.broadcast(state, 'round:result');
      return;
    }
    if (state.phase === 'ROLLING') return this.setPhase(state, 'RESULT', state.resultDuration || RESULT_MS);
    if (state.phase === 'RESULT') return this.openBowl(state);
    if (state.phase === 'SETTLING') return this.settleRound(state);
    if (state.phase === 'FINISHED') return this.startRound(state);
    await this.ctx.storage.deleteAlarm();
  }

  fetch(request) {
    return this.run(async () => {
      const url = new URL(request.url);
      const userId = String(request.headers.get('x-tx-user-id') || '');
      const nickname = String(request.headers.get('x-tx-nickname') || 'Người chơi').slice(0, 30);
      if (url.pathname === '/initialize' && request.method === 'POST') {
        if (await this.state()) return json({ error: 'Phòng đã được khởi tạo.' }, 409);
        const room = await request.json();
        const state = { ...room, status: 'ACTIVE', roundNumber: 0, roundId: null, phase: 'WAITING', sequence: 0 };
        await this.env.DB.prepare(`INSERT OR IGNORE INTO tai_xiu_rooms(room_id,room_name,owner_id,room_status,player_count,max_players,min_bet,max_bet,total_bet_limit,betting_duration,result_duration)
          VALUES(?,?,?,'ACTIVE',0,?,1000,1000000,1000000000,20000,5000)`).bind(room.roomId, room.roomName, userId, room.maxPlayers).run();
        await this.env.DB.prepare(`INSERT INTO tai_xiu_room_members(room_id,user_id,nickname,connection_status,membership_status)
          VALUES(?,?,?,'ONLINE','JOINED') ON CONFLICT(room_id,user_id) DO UPDATE SET nickname=excluded.nickname,connection_status='ONLINE',membership_status='JOINED',last_seen_at=CURRENT_TIMESTAMP`).bind(room.roomId, userId, nickname).run();
        await this.env.DB.prepare("UPDATE tai_xiu_rooms SET player_count=(SELECT COUNT(*) FROM tai_xiu_room_members WHERE room_id=? AND membership_status='JOINED'),updated_at=CURRENT_TIMESTAMP WHERE room_id=?").bind(room.roomId, room.roomId).run();
        await this.save(state);
        await this.startRound(state);
        return json({ snapshot: await this.snapshot(state, userId) });
      }
      let state = await this.state();
      if (url.pathname === '/admin-demo') {
        if (request.headers.get('x-tx-admin') !== 'true') return json({error:'Không có quyền.'},403);
        if (!state) return json({error:'Vào bàn Tài Xỉu trước để khởi tạo phiên.'},409);
        if (request.method === 'GET') return json({next:state.nextDemo || null, current:state.demo || null});
        const body = await request.json().catch(()=>null);
        if (!['TAI','XIU',null].includes(body?.next)) return json({error:'Lựa chọn không hợp lệ.'},400);
        await this.env.DB.prepare(`INSERT INTO tai_xiu_audit_logs(id,actor_id,action,entity_type,entity_id,old_value,new_value)
          VALUES(?,?,'SCHEDULE_DEMO','tai_xiu_room',?,?,?)`).bind(crypto.randomUUID(),userId,state.roomId,
          JSON.stringify({next:state.nextDemo || null}), JSON.stringify({next:body.next,after:state.roundId})).run();
        state.nextDemo = body.next;
        await this.save(state);
        return json({next:state.nextDemo,current:state.demo || null});
      }
      if (!state) return json({ error: 'Không tìm thấy phòng Tài Xỉu.' }, 404);
      if (url.pathname === '/socket' && request.method === 'GET') {
        if (!userId || !(await this.env.DB.prepare("SELECT 1 AS joined FROM tai_xiu_room_members WHERE room_id=? AND user_id=? AND membership_status='JOINED'").bind(state.roomId, userId).first())) return json({ error: 'Bạn chưa tham gia phòng này.' }, 403);
        if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket required', { status: 426 });
        const pair = new WebSocketPair();
        this.ctx.acceptWebSocket(pair[1]); pair[1].serializeAttachment({ userId });
        await this.env.DB.prepare("UPDATE tai_xiu_room_members SET connection_status='ONLINE',last_seen_at=CURRENT_TIMESTAMP WHERE room_id=? AND user_id=?").bind(state.roomId, userId).run();
        await this.save(state); await this.broadcast(state, 'player:reconnected');
        return new Response(null, { status: 101, webSocket: pair[0] });
      }
      if (url.pathname === '/snapshot' && request.method === 'GET') {
        const member = await this.env.DB.prepare("SELECT 1 AS joined FROM tai_xiu_room_members WHERE room_id=? AND user_id=? AND membership_status='JOINED'").bind(state.roomId, userId).first();
        if (!member) return json({ error: 'Bạn chưa tham gia phòng này.' }, 403);
        return json(await this.snapshot(state, userId));
      }
      if (url.pathname === '/join' && request.method === 'POST') {
        if (!userId) return json({ error: 'Chưa đăng nhập.' }, 401);
        const existing = await this.env.DB.prepare('SELECT membership_status FROM tai_xiu_room_members WHERE room_id=? AND user_id=?').bind(state.roomId, userId).first();
        if (existing?.membership_status === 'JOINED') return json(await this.snapshot(state, userId));
        if (state.status !== 'ACTIVE') return json({ error: 'Bàn chung đang tạm bảo trì.' }, 409);
        await this.env.DB.prepare(`INSERT INTO tai_xiu_room_members(room_id,user_id,nickname,connection_status,membership_status)
          VALUES(?,?,?,'ONLINE','JOINED') ON CONFLICT(room_id,user_id) DO UPDATE SET nickname=excluded.nickname,connection_status='ONLINE',membership_status='JOINED',joined_at=CURRENT_TIMESTAMP,last_seen_at=CURRENT_TIMESTAMP`)
          .bind(state.roomId, userId, nickname).run();
        await this.env.DB.prepare(`UPDATE tai_xiu_rooms SET player_count=(SELECT COUNT(*) FROM tai_xiu_room_members WHERE room_id=? AND membership_status='JOINED'),updated_at=CURRENT_TIMESTAMP WHERE room_id=?`).bind(state.roomId, state.roomId).run();
        await this.save(state); await this.broadcast(state, 'player:joined');
        return json(await this.snapshot(state, userId));
      }
      if (url.pathname === '/leave' && request.method === 'POST') {
        await this.env.DB.prepare("UPDATE tai_xiu_room_members SET membership_status='LEFT',connection_status='OFFLINE',last_seen_at=CURRENT_TIMESTAMP WHERE room_id=? AND user_id=?").bind(state.roomId, userId).run();
        for (const socket of this.ctx.getWebSockets()) if (socket.deserializeAttachment()?.userId === userId) { try { socket.send(JSON.stringify({ type: 'room:removed', roomId: state.roomId })); socket.close(4003, 'left'); } catch {} }
        await this.env.DB.prepare(`UPDATE tai_xiu_rooms SET player_count=(SELECT COUNT(*) FROM tai_xiu_room_members WHERE room_id=? AND membership_status='JOINED'),updated_at=CURRENT_TIMESTAMP WHERE room_id=?`).bind(state.roomId, state.roomId).run();
        await this.save(state); await this.broadcast(state, 'player:left');
        return json({ ok: true });
      }
      if (url.pathname === '/start' && request.method === 'POST') {
        return json({ error: 'Bàn chung tự chạy phiên, không cần chủ phòng bắt đầu.' }, 405);
      }
      if (url.pathname === '/bet' && request.method === 'POST') {
        if (!userId) return json({ error: 'Chưa đăng nhập.' }, 401);
        if (state.demo || state.phase !== 'BETTING' || Date.now() >= state.phaseEndsAt) return json({ error: 'Phiên đã khóa cược.' }, 409);
        if (!(await this.env.DB.prepare("SELECT 1 AS joined FROM tai_xiu_room_members WHERE room_id=? AND user_id=? AND membership_status='JOINED'").bind(state.roomId, userId).first())) return json({ error: 'Bạn không ở trong phòng này.' }, 403);
        let body; try { body = await request.json(); } catch { return json({ error: 'Dữ liệu cược không hợp lệ.' }, 400); }
        const requestId = String(body.requestId || '');
        const bets = body.bets;
        if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(requestId)) return json({ error: 'Mã yêu cầu không hợp lệ.' }, 400);
        if (!Array.isArray(bets) || bets.length < 1 || bets.length > 2 || bets.some(bet => !['TAI', 'XIU'].includes(bet.betType) || !Number.isSafeInteger(bet.amount) || bet.amount < state.minBet || bet.amount > state.maxBet)) return json({ error: 'Cửa cược hoặc mức xu không hợp lệ.' }, 400);
        const prior = await this.env.DB.prepare('SELECT id,bet_type AS betType,bet_amount AS amount,status FROM tai_xiu_bets WHERE user_id=? AND idempotency_key LIKE ?').bind(userId, `${requestId}:%`).all();
        if (prior.results?.length) return json({ accepted: true, replayed: true, bets: prior.results, snapshot: await this.snapshot(state, userId) });
        const total = bets.reduce((sum, bet) => sum + bet.amount, 0);
        if (!Number.isSafeInteger(total)) return json({ error: 'Tổng cược vượt giới hạn.' }, 400);
        const totals = await this.env.DB.prepare("SELECT COALESCE(SUM(bet_amount),0) AS amount FROM tai_xiu_bets WHERE round_id=? AND status='ACCEPTED'").bind(state.roundId).first();
        if (Number(totals?.amount || 0) + total > state.totalBetLimit) return json({ error: 'Phiên đã đạt giới hạn tổng cược.' }, 409);
        const statements = [this.env.DB.prepare(`UPDATE users SET coins=coins-? WHERE id=? AND coins>=?
          AND NOT EXISTS(SELECT 1 FROM tai_xiu_bets WHERE user_id=? AND idempotency_key LIKE ?)`).bind(total, userId, total, userId, `${requestId}:%`)];
        for (let index = 0; index < bets.length; index++) {
          const bet = bets[index];
          statements.push(this.env.DB.prepare(`INSERT INTO tai_xiu_bets(id,user_id,room_id,round_id,bet_type,bet_amount,payout_multiplier,status,idempotency_key)
            SELECT ?,?,?,?,?,?,2,'ACCEPTED',? WHERE changes()=1`).bind(crypto.randomUUID(), userId, state.roomId, state.roundId, bet.betType, bet.amount, `${requestId}:${index}`));
        }
        statements.push(this.env.DB.prepare(`INSERT INTO tai_xiu_wallet_transactions(id,user_id,transaction_type,amount,balance_before,balance_after,reference_id,idempotency_key)
          SELECT ?,?,'BET_DEBIT',-?,coins+?,coins,?,? FROM users WHERE id=? AND changes()=1`).bind(crypto.randomUUID(), userId, total, total, state.roundId, `debit:${requestId}`, userId));
        const result = await this.env.DB.batch(statements);
        if (!result[0]?.meta?.changes) {
          const duplicate = await this.env.DB.prepare('SELECT id,bet_type AS betType,bet_amount AS amount,status FROM tai_xiu_bets WHERE user_id=? AND idempotency_key LIKE ?').bind(userId, `${requestId}:%`).all();
          if (duplicate.results?.length) return json({ accepted: true, replayed: true, bets: duplicate.results, snapshot: await this.snapshot(state, userId) });
          return json({ error: 'Xu ảo không đủ hoặc lượt cược đã được xử lý.' }, 409);
        }
        await this.save(state); await this.broadcast(state, 'bet:accepted');
        return json({ accepted: true, snapshot: await this.snapshot(state, userId) });
      }
      if (url.pathname === '/open-bowl' && request.method === 'POST') {
        if (!(await this.env.DB.prepare("SELECT 1 AS joined FROM tai_xiu_room_members WHERE room_id=? AND user_id=? AND membership_status='JOINED'").bind(state.roomId, userId).first())) return json({ error: 'Bạn không ở bàn Tài Xỉu chung.' }, 403);
        // Another participant may have opened the same round during the gesture.
        if (state.bowlOpen && ['SETTLING', 'FINISHED'].includes(state.phase)) {
          return json({ opened: true, snapshot: await this.snapshot(state, userId) });
        }
        if (!(await this.openBowl(state))) return json({ error: 'Chưa thể mở bát trước khi xúc xắc sẵn sàng.' }, 409);
        return json({ opened: true, snapshot: await this.snapshot(state, userId) });
      }
      if (url.pathname === '/close' && request.method === 'POST') {
        return json({ error: 'Bàn Tài Xỉu toàn server không thể bị đóng bởi người chơi.' }, 403);
      }
      if (url.pathname === '/admin' && request.method === 'POST') {
        if (request.headers.get('x-tx-admin') !== 'true') return json({ error: 'Không có quyền quản trị.' }, 403);
        const body = await request.json();
        if (!['PAUSED', 'ACTIVE'].includes(body.status)) return json({ error: 'Bàn chung không thể bị đóng; có thể tạm dừng bảo trì.' }, 400);
        if (!String(body.reason || '').trim() || String(body.reason).trim().length < 10) return json({ error: 'Cần ghi lý do quản trị tối thiểu 10 ký tự.' }, 400);
        if (body.status === 'PAUSED' && state.status !== 'PAUSED') state.pausedAt = Date.now();
        if (body.status === 'ACTIVE' && state.status === 'PAUSED' && state.pausedAt) {
          const pausedDuration = Date.now() - state.pausedAt;
          state.phaseStartedAt += pausedDuration; state.phaseEndsAt += pausedDuration;
          if (state.roundId) await this.env.DB.prepare('UPDATE tai_xiu_rounds SET phase_started_at=?,phase_ends_at=? WHERE id=?').bind(state.phaseStartedAt, state.phaseEndsAt, state.roundId).run();
          delete state.pausedAt;
        }
        const effectiveStatus = body.status === 'ACTIVE' && !state.roundId ? 'WAITING' : body.status;
        state.status = effectiveStatus;
        await this.env.DB.prepare('UPDATE tai_xiu_rooms SET room_status=?,updated_at=CURRENT_TIMESTAMP WHERE room_id=?').bind(effectiveStatus, state.roomId).run();
        await this.save(state);
        if (effectiveStatus === 'PAUSED') await this.ctx.storage.deleteAlarm();
        else if (state.roundId) await this.ctx.storage.setAlarm(Math.max(Date.now() + 250, state.phaseEndsAt));
        await this.broadcast(state, 'room:updated');
        return json(await this.snapshot(state, userId));
      }
      if (url.pathname === '/admin-open-bowl' && request.method === 'POST') {
        if (request.headers.get('x-tx-admin') !== 'true') return json({ error: 'Không có quyền quản trị.' }, 403);
        if (!(await this.openBowl(state))) return json({ error: 'Chưa thể mở bát trước khi xúc xắc sẵn sàng.' }, 409);
        return json({ opened: true, snapshot: await this.snapshot(state, userId) });
      }
      if (url.pathname === '/admin-config' && request.method === 'POST') {
        if (request.headers.get('x-tx-admin') !== 'true') return json({ error: 'Không có quyền quản trị.' }, 403);
        if (state.phase !== 'WAITING' && state.phase !== 'FINISHED') return json({ error: 'Chỉ sửa cấu hình giữa các phiên.' }, 409);
        let body; try { body = await request.json(); } catch { return json({ error: 'Cấu hình không hợp lệ.' }, 400); }
        if (String(body.reason || '').trim().length < 10) return json({ error: 'Cần ghi lý do quản trị tối thiểu 10 ký tự.' }, 400);
        const config = {
          maxPlayers: Number(body.maxPlayers), minBet: Number(body.minBet), maxBet: Number(body.maxBet),
          totalBetLimit: Number(body.totalBetLimit), bettingDuration: Number(body.bettingDuration), resultDuration: Number(body.resultDuration),
        };
        const memberCount = await this.env.DB.prepare("SELECT COUNT(*) AS count FROM tai_xiu_room_members WHERE room_id=? AND membership_status='JOINED'").bind(state.roomId).first();
        if (!Number.isSafeInteger(config.maxPlayers) || config.maxPlayers < 1 || config.maxPlayers > 1000000
          || !Number.isSafeInteger(config.minBet) || config.minBet < 1000 || config.minBet > 1000000
          || !Number.isSafeInteger(config.maxBet) || config.maxBet < config.minBet || config.maxBet > 1000000
          || !Number.isSafeInteger(config.totalBetLimit) || config.totalBetLimit < config.maxBet || config.totalBetLimit > 1000000000
          || !Number.isSafeInteger(config.bettingDuration) || config.bettingDuration < 5000 || config.bettingDuration > 60000
          || !Number.isSafeInteger(config.resultDuration) || config.resultDuration < 2000 || config.resultDuration > 30000) return json({ error: 'Một hoặc nhiều thông số nằm ngoài giới hạn cho phép.' }, 400);
        const previous = { maxPlayers: state.maxPlayers, minBet: state.minBet, maxBet: state.maxBet, totalBetLimit: state.totalBetLimit, bettingDuration: state.bettingDuration, resultDuration: state.resultDuration };
        Object.assign(state, config);
        await this.env.DB.prepare(`UPDATE tai_xiu_rooms SET max_players=?,min_bet=?,max_bet=?,total_bet_limit=?,betting_duration=?,result_duration=?,updated_at=CURRENT_TIMESTAMP WHERE room_id=?`)
          .bind(config.maxPlayers, config.minBet, config.maxBet, config.totalBetLimit, config.bettingDuration, config.resultDuration, state.roomId).run();
        await this.env.DB.prepare(`INSERT INTO tai_xiu_audit_logs(id,actor_id,action,entity_type,entity_id,old_value,new_value)
          VALUES(?,?,'ROOM_CONFIG','tai_xiu_room',?,?,?)`).bind(crypto.randomUUID(), userId, state.roomId, JSON.stringify(previous), JSON.stringify({ ...config, reason: String(body.reason).slice(0, 300) })).run();
        await this.save(state); await this.broadcast(state, 'room:updated');
        return json(await this.snapshot(state, userId));
      }
      if (url.pathname === '/socket' && request.method !== 'GET') return json({ error: 'WebSocket required.' }, 426);
      return json({ error: 'Không tìm thấy thao tác trong phòng.' }, 404);
    });
  }

  alarm() {
    return this.run(async () => {
      try { await this.transition(await this.state()); }
      catch (error) { await this.ctx.storage.setAlarm(Date.now() + 5_000); throw error; }
    });
  }

  webSocketMessage(socket, message) {
    return this.run(async () => {
      if (message === 'ping') { socket.send('pong'); return; }
      const attachment = socket.deserializeAttachment() || {};
      if (message === 'sync') {
        const state = await this.state();
        if (state) socket.send(JSON.stringify({ type: 'room:snapshot', eventId: crypto.randomUUID(), roomId: state.roomId, roundId: state.roundId, sequence: state.sequence, serverTimestamp: Date.now(), payload: await this.snapshot(state, attachment.userId) }));
      }
    });
  }

  webSocketClose(socket) {
    return this.run(async () => {
      const userId = socket.deserializeAttachment()?.userId;
      if (!userId) return;
      const other = this.ctx.getWebSockets().some(item => item !== socket && item.deserializeAttachment()?.userId === userId);
      if (other) return;
      const state = await this.state();
      if (!state) return;
      await this.env.DB.prepare("UPDATE tai_xiu_room_members SET connection_status='DISCONNECTED',last_seen_at=CURRENT_TIMESTAMP WHERE room_id=? AND user_id=? AND membership_status='JOINED'").bind(state.roomId, userId).run();
      await this.save(state); await this.broadcast(state, 'player:disconnected');
    });
  }
}

export { classifyDice, fairDice };

const reply = (data, status = 200) => Response.json(data, { status });
const roomIdPattern = /^[a-f0-9-]{36}$/i;

async function isAdmin(env, userId) {
  return !!(await env.DB.prepare('SELECT 1 AS allowed FROM admin_roles WHERE user_id=?').bind(userId).first());
}

async function forwardRoom(req, env, roomId, path, user, admin = false) {
  const id = env.TAIXIU.idFromName(roomId);
  const stub = env.TAIXIU.get(id);
  const headers = new Headers(req.headers);
  headers.set('x-tx-user-id', String(user.id));
  headers.set('x-tx-nickname', String(user.display_name || user.username || 'Người chơi').slice(0, 30));
  if (admin) headers.set('x-tx-admin', 'true');
  const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await req.arrayBuffer();
  return stub.fetch(new Request(`https://tx-room.internal${path}`, {
    method: req.method,
    headers,
    ...(body ? { body } : {}),
  }));
}

export async function taiXiuRoutes(req, env, url, getUser) {
  const path = url.pathname;
  if (!path.startsWith('/api/tai-xiu') && !path.startsWith('/api/wallet') && !path.startsWith('/api/rounds/') && !path.startsWith('/api/bets')) return null;
  const user = await getUser();
  if (!user) return reply({ error: 'Chưa đăng nhập.' }, 401);

  if (path === '/api/tai-xiu/rooms' && req.method === 'GET') {
    const rows = await env.DB.prepare(`SELECT r.room_id AS roomId,r.room_name AS roomName,r.room_status AS status,
      r.max_players AS maxPlayers,r.min_bet AS minBet,r.max_bet AS maxBet,r.betting_duration AS bettingDuration,
      r.current_round_id AS roundId,r.updated_at AS updatedAt,
      (SELECT COUNT(*) FROM tai_xiu_room_members m WHERE m.room_id=r.room_id AND m.membership_status='JOINED') AS playerCount,
      rd.phase,rd.phase_ends_at AS phaseEndsAt
      FROM tai_xiu_rooms r LEFT JOIN tai_xiu_rounds rd ON rd.id=r.current_round_id
      WHERE r.room_status IN ('WAITING','ACTIVE','PAUSED') ORDER BY r.updated_at DESC LIMIT 100`).all();
    return reply({ rooms: rows.results || [] });
  }

  if (path === '/api/tai-xiu/rooms' && req.method === 'POST') {
    let body;
    try { body = await req.json(); } catch { return reply({ error: 'Thông tin phòng không hợp lệ.' }, 400); }
    const roomName = String(body.roomName || '').trim().slice(0, 40);
    const maxPlayers = Number(body.maxPlayers || 10);
    if (roomName.length < 3 || ![10, 25, 50, 100].includes(maxPlayers)) return reply({ error: 'Tên phòng cần 3–40 ký tự; số người tối đa phải là 10, 25, 50 hoặc 100.' }, 400);
    const roomId = crypto.randomUUID();
    const room = { roomId, roomName, ownerId: String(user.id), maxPlayers, minBet: 1000, maxBet: 1000000, totalBetLimit: 100000000, bettingDuration: 20000, resultDuration: 5000 };
    const limiter = await env.ROOM_CREATE_LIMITER?.limit({ key: `taixiu:${user.id}` });
    if (limiter && !limiter.success) return reply({ error: 'Bạn tạo phòng quá nhanh. Vui lòng thử lại sau.' }, 429);
    await env.DB.prepare(`INSERT INTO tai_xiu_rooms(room_id,room_name,owner_id,room_status,player_count,max_players,min_bet,max_bet,total_bet_limit,betting_duration,result_duration)
      VALUES(?,?,?,'WAITING',1,?,1000,1000000,100000000,20000,5000)`).bind(roomId, roomName, user.id, maxPlayers).run();
    try {
      const initReq = new Request('https://tx-room.internal/initialize', { method: 'POST', headers: { 'content-type': 'application/json', 'x-tx-user-id': String(user.id), 'x-tx-nickname': String(user.display_name || user.username).slice(0, 30) }, body: JSON.stringify(room) });
      const response = await env.TAIXIU.get(env.TAIXIU.idFromName(roomId)).fetch(initReq);
      if (!response.ok) throw new Error('Room initialization failed');
      return reply({ ...(await response.json()), room: { ...room, status: 'WAITING', playerCount: 1 } }, 201);
    } catch {
      await env.DB.prepare('DELETE FROM tai_xiu_rooms WHERE room_id=?').bind(roomId).run();
      return reply({ error: 'Chưa thể tạo phòng. Hãy thử lại.' }, 503);
    }
  }

  if (path === '/api/tai-xiu/rooms/joined' && req.method === 'GET') {
    const rows = await env.DB.prepare(`SELECT r.room_id AS roomId,r.room_name AS roomName,r.room_status AS status
      FROM tai_xiu_room_members m JOIN tai_xiu_rooms r ON r.room_id=m.room_id
      WHERE m.user_id=? AND m.membership_status='JOINED' AND r.room_status<>'CLOSED' ORDER BY m.last_seen_at DESC`).bind(user.id).all();
    return reply({ rooms: rows.results || [] });
  }

  if (path === '/api/bets' && req.method === 'POST') {
    let body; try { body = await req.json(); } catch { return reply({ error: 'Dữ liệu cược không hợp lệ.' }, 400); }
    const roomId = String(body.roomId || '');
    if (!roomIdPattern.test(roomId)) return reply({ error: 'Mã phòng không hợp lệ.' }, 400);
    if (!(await env.DB.prepare('SELECT 1 AS found FROM tai_xiu_rooms WHERE room_id=?').bind(roomId).first())) return reply({ error: 'Không tìm thấy phòng.' }, 404);
    const proxyReq = new Request(req.url, { method: 'POST', headers: req.headers, body: JSON.stringify(body) });
    return forwardRoom(proxyReq, env, roomId, '/bet', user);
  }

  const adminMatch = path.match(/^\/api\/tai-xiu\/admin(?:\/rooms(?:\/([a-f0-9-]{36}))?)?$/i);
  if (adminMatch) {
    if (!(await isAdmin(env, user.id))) return reply({ error: 'Không có quyền quản trị Tài Xỉu.' }, 403);
    if (req.method === 'GET' && !adminMatch[1]) {
      const [rooms, metrics, rounds, bets, transactions, audit] = await Promise.all([
        env.DB.prepare(`SELECT r.room_id AS roomId,r.room_name AS roomName,r.room_status AS status,r.owner_id AS ownerId,
          r.player_count AS playerCount,r.max_players AS maxPlayers,r.min_bet AS minBet,r.max_bet AS maxBet,r.total_bet_limit AS totalBetLimit,
          r.betting_duration AS bettingDuration,r.result_duration AS resultDuration,r.current_round_id AS roundId,r.updated_at AS updatedAt
          FROM tai_xiu_rooms r ORDER BY r.updated_at DESC LIMIT 100`).all(),
        env.DB.prepare(`SELECT (SELECT COUNT(*) FROM tai_xiu_rooms WHERE room_status IN ('WAITING','ACTIVE','PAUSED')) AS activeRooms,
          (SELECT COUNT(*) FROM tai_xiu_room_members WHERE membership_status='JOINED' AND connection_status='ONLINE') AS onlinePlayers,
          (SELECT COUNT(*) FROM tai_xiu_rounds) AS rounds,
          (SELECT COUNT(*) FROM tai_xiu_bets) AS bets`).first(),
        env.DB.prepare(`SELECT id,room_id AS roomId,round_number AS roundNumber,status,total,outcome,settled_at AS settledAt
          FROM tai_xiu_rounds ORDER BY started_at DESC LIMIT 50`).all(),
        env.DB.prepare(`SELECT id,user_id AS userId,room_id AS roomId,round_id AS roundId,bet_type AS betType,bet_amount AS amount,status,created_at AS createdAt
          FROM tai_xiu_bets ORDER BY created_at DESC,id DESC LIMIT 50`).all(),
        env.DB.prepare(`SELECT id,user_id AS userId,transaction_type AS transactionType,amount,balance_before AS balanceBefore,balance_after AS balanceAfter,reference_id AS referenceId,created_at AS createdAt
          FROM tai_xiu_wallet_transactions ORDER BY created_at DESC,id DESC LIMIT 50`).all(),
        env.DB.prepare(`SELECT id,actor_id AS actorId,action,entity_type AS entityType,entity_id AS entityId,old_value AS oldValue,new_value AS newValue,created_at AS createdAt
          FROM tai_xiu_audit_logs ORDER BY created_at DESC,id DESC LIMIT 50`).all(),
      ]);
      return reply({ rooms: rooms.results || [], metrics, rounds: rounds.results || [], bets: bets.results || [], transactions: transactions.results || [], audit: audit.results || [] });
    }
    if (req.method === 'POST' && adminMatch[1]) {
      const roomId = adminMatch[1];
      if (!(await env.DB.prepare('SELECT 1 AS found FROM tai_xiu_rooms WHERE room_id=?').bind(roomId).first())) return reply({ error: 'Không tìm thấy phòng.' }, 404);
      let body; try { body = await req.json(); } catch { return reply({ error: 'Cấu hình không hợp lệ.' }, 400); }
      if (!['PAUSED', 'ACTIVE', 'CLOSED'].includes(body.status)) return reply({ error: 'Trạng thái phòng không hợp lệ.' }, 400);
      const auditId = crypto.randomUUID();
      const old = await env.DB.prepare('SELECT room_status FROM tai_xiu_rooms WHERE room_id=?').bind(roomId).first();
      const proxyReq = new Request(req.url, { method: 'POST', headers: req.headers, body: JSON.stringify(body) });
      const response = await forwardRoom(proxyReq, env, roomId, '/admin', user, true);
      if (response.ok) await env.DB.prepare('INSERT INTO tai_xiu_audit_logs(id,actor_id,action,entity_type,entity_id,old_value,new_value) VALUES(?,?,?,?,?,?,?)')
        .bind(auditId, user.id, 'ROOM_STATUS', 'tai_xiu_room', roomId, JSON.stringify(old), JSON.stringify({ status: body.status, reason: String(body.reason || '').slice(0, 300) })).run();
      return response;
    }
    if (req.method === 'PATCH' && adminMatch[1]) {
      const roomId = adminMatch[1];
      if (!(await env.DB.prepare('SELECT 1 AS found FROM tai_xiu_rooms WHERE room_id=?').bind(roomId).first())) return reply({ error: 'Không tìm thấy phòng.' }, 404);
      let body; try { body = await req.json(); } catch { return reply({ error: 'Cấu hình không hợp lệ.' }, 400); }
      const proxyReq = new Request(req.url, { method: 'POST', headers: req.headers, body: JSON.stringify(body) });
      return forwardRoom(proxyReq, env, roomId, '/admin-config', user, true);
    }
    return reply({ error: 'Không tìm thấy thao tác quản trị.' }, 404);
  }

  if (path === '/api/wallet' && req.method === 'GET') {
    const wallet = await env.DB.prepare('SELECT coins AS balance FROM users WHERE id=?').bind(user.id).first();
    return reply({ balance: wallet?.balance ?? 0, unit: 'xu ảo', redeemable: false });
  }
  if (path === '/api/wallet/transactions' && req.method === 'GET') {
    const transactions = await env.DB.prepare(`SELECT id,transaction_type AS transactionType,amount,balance_before AS balanceBefore,
      balance_after AS balanceAfter,reference_id AS referenceId,created_at AS createdAt
      FROM tai_xiu_wallet_transactions WHERE user_id=? ORDER BY created_at DESC,id DESC LIMIT 100`).bind(user.id).all();
    return reply({ transactions: transactions.results || [] });
  }

  const roomPath = path.match(/^\/api\/tai-xiu\/rooms\/([a-f0-9-]{36})(?:\/(join|leave|start|bet|socket|snapshot|current-round|history|my-bets|close))?$/i);
  if (roomPath) {
    const roomId = roomPath[1];
    const action = roomPath[2] || 'snapshot';
    const roomExists = await env.DB.prepare('SELECT 1 AS found FROM tai_xiu_rooms WHERE room_id=?').bind(roomId).first();
    if (!roomExists) return reply({ error: 'Không tìm thấy phòng Tài Xỉu.' }, 404);
    if (action === 'history' && req.method === 'GET') {
      const allowed = await env.DB.prepare("SELECT 1 AS joined FROM tai_xiu_room_members WHERE room_id=? AND user_id=? AND membership_status='JOINED'").bind(roomId, user.id).first();
      if (!allowed) return reply({ error: 'Bạn chưa tham gia phòng này.' }, 403);
      const history = await env.DB.prepare(`SELECT id,round_number AS roundNumber,status,server_seed_hash AS seedHash,
        server_seed AS revealedSeed,dice_1 AS die1,dice_2 AS die2,dice_3 AS die3,total,outcome,started_at AS startedAt,settled_at AS settledAt
        FROM tai_xiu_rounds WHERE room_id=? ORDER BY round_number DESC LIMIT 50`).bind(roomId).all();
      return reply({ rounds: history.results || [] });
    }
    if (action === 'my-bets' && req.method === 'GET') {
      const history = await env.DB.prepare(`SELECT id,room_id AS roomId,round_id AS roundId,bet_type AS betType,bet_amount AS amount,
        payout_multiplier AS payoutMultiplier,status,idempotency_key AS idempotencyKey,created_at AS createdAt,settled_at AS settledAt
        FROM tai_xiu_bets WHERE room_id=? AND user_id=? ORDER BY created_at DESC,id DESC LIMIT 100`).bind(roomId, user.id).all();
      return reply({ bets: history.results || [] });
    }
    const methods = { join: 'POST', leave: 'POST', start: 'POST', bet: 'POST', close: 'POST', socket: 'GET', snapshot: 'GET', 'current-round': 'GET' };
    if (req.method !== methods[action]) return reply({ error: 'Phương thức không được hỗ trợ.' }, 405);
    return forwardRoom(req, env, roomId, action === 'current-round' ? '/snapshot' : `/${action}`, user);
  }

  const fairnessMatch = path.match(/^\/(?:api\/tai-xiu\/rounds|api\/rounds)\/([a-f0-9-]{36})\/fairness$/i);
  if (fairnessMatch && req.method === 'GET') {
    const round = await env.DB.prepare(`SELECT id,room_id AS roomId,round_number AS roundNumber,status,server_seed_hash AS seedHash,
      server_seed AS serverSeed,dice_1 AS die1,dice_2 AS die2,dice_3 AS die3,total,outcome,fairness_proof AS proof
      FROM tai_xiu_rounds WHERE id=?`).bind(fairnessMatch[1]).first();
    if (!round) return reply({ error: 'Không tìm thấy phiên.' }, 404);
    if (round.status !== 'FINISHED') return reply({ error: 'Seed chỉ được công bố sau khi phiên hoàn tất.' }, 409);
    return reply({ roundId: round.id, roomId: round.roomId, roundNumber: round.roundNumber, seedHash: round.seedHash, serverSeed: round.serverSeed, dice: [round.die1, round.die2, round.die3], total: round.total, outcome: round.outcome, proof: round.proof });
  }

  const roundMatch = path.match(/^\/api\/rounds\/([a-f0-9-]{36})$/i);
  if (roundMatch && req.method === 'GET') {
    const round = await env.DB.prepare(`SELECT id,room_id AS roomId,round_number AS roundNumber,status,phase,
      server_seed_hash AS seedHash,server_seed AS revealedSeed,dice_1 AS die1,dice_2 AS die2,dice_3 AS die3,total,outcome,
      started_at AS startedAt,generated_at AS generatedAt,settled_at AS settledAt FROM tai_xiu_rounds WHERE id=?`).bind(roundMatch[1]).first();
    return round ? reply({ round }) : reply({ error: 'Không tìm thấy phiên.' }, 404);
  }
  if (path === '/api/bets/my' && req.method === 'GET') {
    const bets = await env.DB.prepare(`SELECT id,room_id AS roomId,round_id AS roundId,bet_type AS betType,bet_amount AS amount,
      payout_multiplier AS payoutMultiplier,status,created_at AS createdAt,settled_at AS settledAt FROM tai_xiu_bets
      WHERE user_id=? ORDER BY created_at DESC,id DESC LIMIT 100`).bind(user.id).all();
    return reply({ bets: bets.results || [] });
  }
  const betMatch = path.match(/^\/api\/bets\/([a-f0-9-]{36})$/i);
  if (betMatch && req.method === 'GET') {
    const bet = await env.DB.prepare(`SELECT id,user_id AS userId,room_id AS roomId,round_id AS roundId,bet_type AS betType,
      bet_amount AS amount,payout_multiplier AS payoutMultiplier,status,created_at AS createdAt,settled_at AS settledAt
      FROM tai_xiu_bets WHERE id=? AND user_id=?`).bind(betMatch[1], user.id).first();
    return bet ? reply({ bet }) : reply({ error: 'Không tìm thấy cược của bạn.' }, 404);
  }

  return reply({ error: 'Không tìm thấy API Tài Xỉu.' }, 404);
}

export { roomIdPattern };

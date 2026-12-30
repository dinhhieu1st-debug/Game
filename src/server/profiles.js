const levelName = xp => xp >= 5000 ? 'Huyền Thoại' : xp >= 2500 ? 'Đại Cao Thủ' : xp >= 1200 ? 'Kỳ Thủ' : xp >= 500 ? 'Cao Thủ' : xp >= 150 ? 'Học Bài' : 'Tân Thủ';
const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
const passwordEncoder = new TextEncoder();
const base64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const unbase64 = value => Uint8Array.from(atob(value), character => character.charCodeAt(0));

async function derivePassword(password, salt) {
  const key = await crypto.subtle.importKey('raw', passwordEncoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, key, 256));
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$100000$${base64(salt)}$${base64(await derivePassword(password, salt))}`;
}

async function passwordMatches(password, stored) {
  try {
    const [scheme, iterations, encodedSalt, encodedHash] = String(stored).split('$');
    if (scheme !== 'pbkdf2' || iterations !== '100000') return false;
    const actual = await derivePassword(password, unbase64(encodedSalt));
    const expected = unbase64(encodedHash);
    if (actual.length !== expected.length) return false;
    let difference = 0;
    for (let index = 0; index < actual.length; index++) difference |= actual[index] ^ expected[index];
    return difference === 0;
  } catch { return false; }
}

async function currentSessionHash(request) {
  const token = request.headers.get('Cookie')?.split(';').map(value => value.trim()).find(value => value.startsWith('sam_session='))?.slice(12);
  return token ? base64(await crypto.subtle.digest('SHA-256', passwordEncoder.encode(token))) : null;
}

async function ensureProfile(env, userId, username) {
  const user = await env.DB.prepare('SELECT username FROM users WHERE id=?').bind(userId).first();
  if (!user) return null;
  await env.DB.prepare('INSERT INTO player_profiles(user_id,display_name) VALUES(?,?) ON CONFLICT(user_id) DO NOTHING').bind(userId, username || user.username).run();
  return env.DB.prepare('SELECT p.*,u.username,u.created_at AS joinedAt FROM player_profiles p JOIN users u ON u.id=p.user_id WHERE p.user_id=?').bind(userId).first();
}

function presentProfile(profile) {
  return {
    id: profile.user_id, username: profile.username, displayName: profile.display_name || profile.username,
    avatarId: profile.avatar_id, themeId: profile.theme_id, cardBackId: profile.card_back_id, titleId: profile.title_id,
    xp: profile.xp, level: Math.floor(profile.xp / 100) + 1, levelName: levelName(profile.xp),
    stylePoints: profile.style_points, gamesPlayed: profile.games_played, wins: profile.wins,
    winRate: profile.games_played ? Math.round(profile.wins * 100 / profile.games_played) : 0,
    currentStreak: profile.current_streak, bestStreak: profile.best_streak, joinedAt: profile.joinedAt,
  };
}

export async function profileRoutes(req, env, url, getUser) {
  if (url.pathname === '/api/welcome-gift' && req.method === 'GET') {
    const user = await getUser();
    if (!user) return reply({ error: 'Chưa đăng nhập.' }, 401);
    const status = await env.DB.prepare("SELECT EXISTS(SELECT 1 FROM notifications WHERE id=? AND user_id=? AND kind='welcome-offer') AS offered,EXISTS(SELECT 1 FROM notifications WHERE id=? AND user_id=? AND kind='welcome-claim') AS claimed").bind(`welcome-offer-${user.id}`, user.id, `welcome-claim-${user.id}`, user.id).first();
    return reply({ available: !!status?.offered && !status?.claimed, claimed: !!status?.claimed });
  }

  if (url.pathname === '/api/welcome-gift/claim' && req.method === 'POST') {
    const user = await getUser();
    if (!user) return reply({ error: 'Chưa đăng nhập.' }, 401);
    const grant = 1_000_000_000;
    const results = await env.DB.batch([
      env.DB.prepare(`INSERT OR IGNORE INTO notifications(id,user_id,kind,payload)
        SELECT 'welcome-claim-'||id,id,'welcome-claim','{}' FROM users
        WHERE id=? AND coins<=? AND EXISTS(
          SELECT 1 FROM notifications WHERE id=? AND user_id=users.id AND kind='welcome-offer'
        )`).bind(user.id, 9_007_199_254_740_000 - grant, `welcome-offer-${user.id}`),
      env.DB.prepare('UPDATE users SET coins=coins+? WHERE id=? AND changes()=1 AND coins<=?').bind(grant, user.id, 9_007_199_254_740_000 - grant),
    ]);
    if (!results[0]?.meta?.changes || !results[1]?.meta?.changes) return reply({ error: 'Quà chào mừng không còn khả dụng.' }, 409);
    const balance = await env.DB.prepare('SELECT coins FROM users WHERE id=?').bind(user.id).first();
    return reply({ ok: true, granted: grant, balance: balance?.coins });
  }

  if (url.pathname === '/api/account/sessions' && req.method === 'GET') {
    const user = await getUser();
    if (!user) return reply({ error: 'Chưa đăng nhập.' }, 401);
    const sessionHash = await currentSessionHash(req);
    if (!sessionHash) return reply({ error: 'Phiên đăng nhập không hợp lệ.' }, 401);
    const sessions = await env.DB.prepare('SELECT created_at AS createdAt,expires_at AS expiresAt,token_hash=? AS isCurrent FROM sessions WHERE user_id=? AND expires_at>CURRENT_TIMESTAMP ORDER BY created_at DESC').bind(sessionHash, user.id).all();
    return reply({ sessions: (sessions.results || []).map(session => ({ createdAt: session.createdAt, expiresAt: session.expiresAt, current: !!session.isCurrent })) });
  }

  if (url.pathname === '/api/account/sessions/revoke-others' && req.method === 'POST') {
    const user = await getUser();
    if (!user) return reply({ error: 'Chưa đăng nhập.' }, 401);
    const sessionHash = await currentSessionHash(req);
    if (!sessionHash) return reply({ error: 'Phiên đăng nhập không hợp lệ.' }, 401);
    if (env.AUTH_NAME_LIMITER) {
      try {
        if (!(await env.AUTH_NAME_LIMITER.limit({ key: `session-revoke:${user.id}` })).success) return reply({ error: 'Bạn thao tác quá nhanh. Hãy thử lại sau.' }, 429);
      } catch { return reply({ error: 'Dịch vụ bảo vệ tài khoản tạm thời không khả dụng.' }, 503); }
    }
    const result = await env.DB.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash<>?').bind(user.id, sessionHash).run();
    return reply({ ok: true, revokedCount: result.meta?.changes || 0 });
  }

  if (url.pathname === '/api/account/password' && req.method === 'PUT') {
    const user = await getUser();
    if (!user) return reply({ error: 'Chưa đăng nhập.' }, 401);
    if (env.AUTH_NAME_LIMITER) {
      try {
        if (!(await env.AUTH_NAME_LIMITER.limit({ key: `password-change:${user.id}` })).success) return reply({ error: 'Bạn thao tác quá nhanh. Hãy thử lại sau.' }, 429);
      } catch { return reply({ error: 'Dịch vụ bảo vệ tài khoản tạm thời không khả dụng.' }, 503); }
    }
    const sessionHash = await currentSessionHash(req);
    if (!sessionHash) return reply({ error: 'Phiên đăng nhập không hợp lệ.' }, 401);
    let data;
    try { data = await req.json(); } catch { return reply({ error: 'Dữ liệu yêu cầu không hợp lệ.' }, 400); }
    if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.currentPassword !== 'string' || typeof data.newPassword !== 'string') return reply({ error: 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới.' }, 400);
    const currentPassword = data.currentPassword;
    const newPassword = data.newPassword;
    if (!currentPassword.length || currentPassword.length > 128) return reply({ error: 'Mật khẩu hiện tại cần từ 1 đến 128 ký tự.' }, 400);
    if (newPassword.length < 8 || newPassword.length > 128) return reply({ error: 'Mật khẩu mới cần từ 8 đến 128 ký tự.' }, 400);
    if (currentPassword === newPassword) return reply({ error: 'Mật khẩu mới phải khác mật khẩu hiện tại.' }, 400);
    const account = await env.DB.prepare('SELECT password_hash FROM users WHERE id=?').bind(user.id).first();
    if (!account || !await passwordMatches(currentPassword, account.password_hash)) return reply({ error: 'Mật khẩu hiện tại chưa đúng.' }, 401);
    const newHash = await hashPassword(newPassword);
    const [changed] = await env.DB.batch([
      env.DB.prepare('UPDATE users SET password_hash=? WHERE id=? AND password_hash=?').bind(newHash, user.id, account.password_hash),
      env.DB.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash<>? AND EXISTS (SELECT 1 FROM users WHERE id=? AND password_hash=?)').bind(user.id, sessionHash, user.id, newHash),
    ]);
    if (!changed?.meta?.changes) return reply({ error: 'Mật khẩu vừa được thay đổi ở nơi khác. Hãy tải lại và thử lại.' }, 409);
    return reply({ ok: true, revokedOtherSessions: true });
  }

  if (url.pathname === '/api/profile' && ['GET', 'PATCH'].includes(req.method)) {
    const user = await getUser();
    if (!user) return reply({ error: 'Chưa đăng nhập.' }, 401);
    if (req.method === 'PATCH') {
      const data = await req.json();
      const displayName = String(data.displayName || '').trim();
      if (displayName.length < 2 || displayName.length > 20) return reply({ error: 'Tên hiển thị cần từ 2 đến 20 ký tự.' }, 400);
      await env.DB.prepare('INSERT INTO player_profiles(user_id,display_name) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET display_name=excluded.display_name,updated_at=CURRENT_TIMESTAMP').bind(user.id, displayName).run();
    }
    const profile = await ensureProfile(env, user.id, user.username);
    return reply({ profile: presentProfile(profile) });
  }

  const publicProfile = url.pathname.match(/^\/api\/profile\/(\d+)$/);
  if (publicProfile && req.method === 'GET') {
    const profile = await ensureProfile(env, Number(publicProfile[1]), '');
    if (!profile) return reply({ error: 'Không tìm thấy hồ sơ.' }, 404);
    const earned = (await env.DB.prepare('SELECT achievement_key AS key,earned_at AS earnedAt FROM user_achievements WHERE user_id=? ORDER BY earned_at DESC').bind(profile.user_id).all()).results;
    return reply({ profile: presentProfile(profile), achievements: earned });
  }

  if (url.pathname === '/api/history' && req.method === 'GET') {
    const user = await getUser();
    if (!user) return reply({ error: 'Chưa đăng nhập.' }, 401);
    const history = (await env.DB.prepare(`SELECT room_id AS roomId,game_type AS gameType,is_winner AS won,points_delta AS pointsDelta,
      cards_left AS cardsLeft,completed_at AS completedAt,NULL AS outcome,0 AS gain
      FROM game_history WHERE user_id=?
      UNION ALL
      SELECT u.username,d.game,d.outcome='win',d.points,NULL,datetime(d.ended/1000,'unixepoch'),d.outcome,COALESCE(r.amount,0)
      FROM duel_results d JOIN users u ON u.id=d.opponent
      LEFT JOIN duel_rewards r ON r.match_id=d.match_id AND r.user_id=d.user_id
      WHERE d.user_id=? ORDER BY completedAt DESC LIMIT 50`).bind(user.id,user.id).all()).results;
    return reply({ history });
  }

  if (url.pathname === '/api/leaderboard' && req.method === 'GET') {
    const metric = ['xp', 'wins', 'games'].includes(url.searchParams.get('metric')) ? url.searchParams.get('metric') : 'xp';
    const period = ['today', 'week', 'month', 'all'].includes(url.searchParams.get('period')) ? url.searchParams.get('period') : 'all';
    const cutoff = period === 'today' ? "date('now')" : period === 'week' ? "datetime('now','-7 days')" : period === 'month' ? "datetime('now','-30 days')" : null;
    const dateClause = cutoff ? ` AND h.completed_at >= ${cutoff}` : '';
    const order = metric === 'xp' ? 'xp' : metric;
    const query = `SELECT u.id,u.username,COALESCE(p.xp,0) AS xp,COUNT(h.id) AS games,COALESCE(SUM(CASE WHEN h.is_winner=1 THEN 1 ELSE 0 END),0) AS wins FROM users u LEFT JOIN player_profiles p ON p.user_id=u.id LEFT JOIN (
      SELECT id,user_id,is_winner,completed_at FROM game_history
      UNION ALL SELECT match_id,user_id,outcome='win',datetime(ended/1000,'unixepoch') FROM duel_results
    ) h ON h.user_id=u.id${dateClause} GROUP BY u.id ORDER BY ${order} DESC,u.username LIMIT 50`;
    const rows = (await env.DB.prepare(query).all()).results;
    return reply({ metric, period, players: rows.map((row, index) => ({ ...row, rank: index + 1, level: Math.floor(row.xp / 100) + 1, levelName: levelName(row.xp) })) });
  }
  return null;
}

export async function recordCompletedRoom(env, room) {
  if (!env?.DB || !room.roundId || room.recordedRoundId === room.roundId || !room.roundWinner) return;
  for (const player of room.players) {
    const result = room.results?.find(row => String(row.id) === String(player.id));
    if (!result) continue;
    const userId = Number(player.id);
    const user = await env.DB.prepare('SELECT username FROM users WHERE id=?').bind(userId).first();
    if (!user) continue;
    const won = player.id === room.roundWinner ? 1 : 0;
    const stake = room.stakeReservedRoundId === room.roundId && Number.isSafeInteger(room.stake) && room.stake > 0 ? room.stake : 0;
    const winnerBonus = won && stake ? stake * room.players.length : 0;
    const recorded = await env.DB.batch([
      env.DB.prepare('INSERT INTO player_profiles(user_id,display_name) VALUES(?,?) ON CONFLICT(user_id) DO NOTHING').bind(userId, user.username),
      env.DB.prepare('INSERT OR IGNORE INTO game_history(round_id,user_id,room_id,game_type,is_winner,points_delta,cards_left) VALUES(?,?,?,?,?,?,?)').bind(room.roundId, userId, room.roomId, room.gameType || 'sam', won, result.delta, room.hands?.[player.id]?.length || 0),
      env.DB.prepare('UPDATE player_profiles SET xp=xp+?,style_points=style_points+?,games_played=games_played+1,wins=wins+?,current_streak=CASE WHEN ?=1 THEN current_streak+1 ELSE 0 END,best_streak=MAX(best_streak,CASE WHEN ?=1 THEN current_streak+1 ELSE 0 END),updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND changes()=1').bind(10 + won * 10, 3 + won * 7, won, won, won, userId),
      ...(winnerBonus ? [env.DB.prepare('UPDATE users SET coins=coins+? WHERE id=? AND changes()=1').bind(winnerBonus, userId)] : []),
    ]);
    if (!recorded[1]?.meta?.changes) continue;
    const stats = await env.DB.prepare('SELECT games_played,wins FROM player_profiles WHERE user_id=?').bind(userId).first();
    if (stats?.games_played >= 1) await env.DB.prepare("INSERT OR IGNORE INTO user_achievements(user_id,achievement_key) VALUES(?,'first-game')").bind(userId).run();
    if (stats?.games_played >= 10) await env.DB.prepare("INSERT OR IGNORE INTO user_achievements(user_id,achievement_key) VALUES(?,'ten-games')").bind(userId).run();
    if (stats?.wins >= 1) await env.DB.prepare("INSERT OR IGNORE INTO user_achievements(user_id,achievement_key) VALUES(?,'first-win')").bind(userId).run();
  }
  room.recordedRoundId = room.roundId;
}

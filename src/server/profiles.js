const levelName = xp => xp >= 5000 ? 'Huyền Thoại' : xp >= 2500 ? 'Đại Cao Thủ' : xp >= 1200 ? 'Kỳ Thủ' : xp >= 500 ? 'Cao Thủ' : xp >= 150 ? 'Học Bài' : 'Tân Thủ';
const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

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
    const history = (await env.DB.prepare('SELECT room_id AS roomId,game_type AS gameType,is_winner AS won,points_delta AS pointsDelta,cards_left AS cardsLeft,completed_at AS completedAt FROM game_history WHERE user_id=? ORDER BY completed_at DESC LIMIT 50').bind(user.id).all()).results;
    return reply({ history });
  }

  if (url.pathname === '/api/leaderboard' && req.method === 'GET') {
    const metric = ['xp', 'wins', 'games'].includes(url.searchParams.get('metric')) ? url.searchParams.get('metric') : 'xp';
    const period = ['today', 'week', 'month', 'all'].includes(url.searchParams.get('period')) ? url.searchParams.get('period') : 'all';
    const cutoff = period === 'today' ? "date('now')" : period === 'week' ? "datetime('now','-7 days')" : period === 'month' ? "datetime('now','-30 days')" : null;
    const dateClause = cutoff ? ` AND h.completed_at >= ${cutoff}` : '';
    const order = metric === 'xp' ? 'xp' : metric;
    const query = `SELECT u.id,u.username,COALESCE(p.xp,0) AS xp,COUNT(h.id) AS games,COALESCE(SUM(CASE WHEN h.is_winner=1 THEN 1 ELSE 0 END),0) AS wins FROM users u LEFT JOIN player_profiles p ON p.user_id=u.id LEFT JOIN game_history h ON h.user_id=u.id${dateClause} GROUP BY u.id ORDER BY ${order} DESC,u.username LIMIT 50`;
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
    const inserted = await env.DB.prepare('INSERT OR IGNORE INTO game_history(round_id,user_id,room_id,game_type,is_winner,points_delta,cards_left) VALUES(?,?,?,?,?,?,?)').bind(room.roundId, userId, room.roomId, room.gameType || 'sam', player.id === room.roundWinner ? 1 : 0, result.delta, room.hands?.[player.id]?.length || 0).run();
    if (!inserted.meta?.changes) continue;
    const user = await env.DB.prepare('SELECT username FROM users WHERE id=?').bind(userId).first();
    if (!user) continue;
    await env.DB.prepare('INSERT INTO player_profiles(user_id,display_name) VALUES(?,?) ON CONFLICT(user_id) DO NOTHING').bind(userId, user.username).run();
    const won = player.id === room.roundWinner ? 1 : 0;
    await env.DB.prepare('UPDATE player_profiles SET xp=xp+?,style_points=style_points+?,games_played=games_played+1,wins=wins+?,current_streak=CASE WHEN ?=1 THEN current_streak+1 ELSE 0 END,best_streak=MAX(best_streak,CASE WHEN ?=1 THEN current_streak+1 ELSE 0 END),updated_at=CURRENT_TIMESTAMP WHERE user_id=?').bind(10 + won * 10, 3 + won * 7, won, won, won, userId).run();
    const stats = await env.DB.prepare('SELECT games_played,wins FROM player_profiles WHERE user_id=?').bind(userId).first();
    if (stats?.games_played >= 1) await env.DB.prepare("INSERT OR IGNORE INTO user_achievements(user_id,achievement_key) VALUES(?,'first-game')").bind(userId).run();
    if (stats?.games_played >= 10) await env.DB.prepare("INSERT OR IGNORE INTO user_achievements(user_id,achievement_key) VALUES(?,'ten-games')").bind(userId).run();
    if (stats?.wins >= 1) await env.DB.prepare("INSERT OR IGNORE INTO user_achievements(user_id,achievement_key) VALUES(?,'first-win')").bind(userId).run();
  }
  room.recordedRoundId = room.roundId;
}

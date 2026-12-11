const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

export async function addNotification(env, userId, kind, payload) {
  await env.DB.prepare('INSERT INTO notifications(id,user_id,kind,payload) VALUES(?,?,?,?)').bind(crypto.randomUUID(), userId, kind, JSON.stringify(payload || {})).run();
}

export async function socialRoutes(req, env, url, getUser) {
  const user = await getUser();
  const path = url.pathname;
  if (!path.startsWith('/api/friends') && !path.startsWith('/api/blocks') && !path.startsWith('/api/reports') && !path.startsWith('/api/notifications') && path !== '/api/invitations' && !path.startsWith('/api/invitations/')) return null;
  if (!user) return reply({ error: 'Chưa đăng nhập.' }, 401);

  if (path === '/api/invitations' && req.method === 'GET') {
    const invitations = (await env.DB.prepare("SELECT i.id,i.room_id AS roomId,i.created_at AS createdAt,COALESCE(NULLIF(p.display_name,''),u.username) AS fromName FROM invitations i JOIN users u ON u.id=i.from_user LEFT JOIN player_profiles p ON p.user_id=u.id WHERE i.to_user=? AND i.status='pending' ORDER BY i.created_at DESC LIMIT 20").bind(user.id).all()).results;
    return reply({ invitations });
  }

  if (path === '/api/invitations' && req.method === 'POST') {
    const data = await req.json(), targetId = Number(data.targetUserId), roomId = String(data.roomId || '').toUpperCase();
    if (!Number.isInteger(targetId) || targetId === user.id || !/^[A-Z0-9]{6,12}$/.test(roomId)) return reply({ error: 'Choose a player and a valid room.' }, 400);
    if (!(await env.DB.prepare('SELECT id FROM users WHERE id=?').bind(targetId).first())) return reply({ error: 'Player not found.' }, 404);
    const blocked = await env.DB.prepare('SELECT 1 AS found FROM blocked_users WHERE (user_id=? AND blocked_user_id=?) OR (user_id=? AND blocked_user_id=?)').bind(user.id,targetId,targetId,user.id).first();
    if (blocked) return reply({ error: 'Cannot invite this player.' }, 403);
    const headers = new Headers({ 'x-uid': String(user.id), 'x-name': user.display_name || user.username });
    const roomResponse = await env.ROOMS.get(env.ROOMS.idFromName(roomId)).fetch(new Request('https://room/state', { headers }));
    if (!roomResponse.ok) return reply({ error: 'Room not found.' }, 404);
    const room = (await roomResponse.json()).room;
    if (room?.status !== 'waiting' || !room.players.some(player => String(player.id) === String(user.id))) return reply({ error: 'Join a waiting room before inviting players.' }, 409);
    if (String(room.owner) !== String(user.id)) return reply({ error: 'Only the room host can invite players.' }, 403);
    const findPending = () => env.DB.prepare("SELECT id FROM invitations WHERE from_user=? AND to_user=? AND room_id=? AND status='pending'").bind(user.id,targetId,roomId).first();
    if (await findPending()) return reply({ error: 'An invitation is already pending for this player and room.' }, 409);
    const id = crypto.randomUUID(), notificationId = crypto.randomUUID();
    try {
      await env.DB.batch([
        env.DB.prepare("INSERT INTO invitations(id,from_user,to_user,room_id,status) VALUES(?,?,?,?,'pending')").bind(id,user.id,targetId,roomId),
        env.DB.prepare('INSERT INTO notifications(id,user_id,kind,payload) VALUES(?,?,?,?)').bind(notificationId,targetId,'room-invitation',JSON.stringify({roomId,fromName:user.username})),
      ]);
    } catch {
      if (await findPending()) return reply({ error: 'An invitation is already pending for this player and room.' }, 409);
      throw new Error('Could not save room invitation.');
    }
    return reply({ ok: true, id, roomId }, 201);
  }

  const roomInvitation = path.match(/^\/api\/invitations\/([\w-]+)\/(accept|decline)$/);
  if (roomInvitation && req.method === 'POST') {
    const invite = await env.DB.prepare('SELECT id,from_user,to_user,room_id,status FROM invitations WHERE id=? AND to_user=?').bind(roomInvitation[1],user.id).first();
    if (!invite) return reply({ error: 'Invitation not found.' }, 404);
    if (roomInvitation[2] === 'decline') {
      if (invite.status !== 'pending') return reply({ error: 'Invitation is no longer pending.' }, 409);
      const changed = await env.DB.prepare("UPDATE invitations SET status='declined' WHERE id=? AND to_user=? AND status='pending'").bind(invite.id,user.id).run();
      return changed.meta?.changes ? reply({ ok: true }) : reply({ error: 'Invitation is no longer pending.' }, 409);
    }
    if (!['pending','accepted'].includes(invite.status)) return reply({ error: 'Invitation is no longer available.' }, 409);
    const blocked = await env.DB.prepare('SELECT 1 AS found FROM blocked_users WHERE (user_id=? AND blocked_user_id=?) OR (user_id=? AND blocked_user_id=?)').bind(invite.from_user,invite.to_user,invite.to_user,invite.from_user).first();
    if (blocked) return reply({ error: 'This invitation is unavailable because one player blocked the other.' }, 403);
    if (invite.status === 'pending') {
      const claimed = await env.DB.prepare("UPDATE invitations SET status='accepted' WHERE id=? AND to_user=? AND status='pending' AND NOT EXISTS (SELECT 1 FROM blocked_users WHERE (user_id=? AND blocked_user_id=?) OR (user_id=? AND blocked_user_id=?))").bind(invite.id,user.id,invite.from_user,invite.to_user,invite.to_user,invite.from_user).run();
      if (!claimed.meta?.changes) {
        const latest = await env.DB.prepare('SELECT status FROM invitations WHERE id=? AND to_user=?').bind(invite.id,user.id).first();
        if (latest?.status !== 'accepted') {
          const nowBlocked = await env.DB.prepare('SELECT 1 AS found FROM blocked_users WHERE (user_id=? AND blocked_user_id=?) OR (user_id=? AND blocked_user_id=?)').bind(invite.from_user,invite.to_user,invite.to_user,invite.from_user).first();
          return nowBlocked
            ? reply({ error: 'This invitation is unavailable because one player blocked the other.' }, 403)
            : reply({ error: 'Invitation is no longer pending.' }, 409);
        }
      }
    }
    const headers = new Headers({ 'x-uid': String(user.id), 'x-name': user.display_name || user.username, 'x-invitation-id': invite.id });
    const joined = await env.ROOMS.get(env.ROOMS.idFromName(invite.room_id)).fetch(new Request('https://room/join', { method: 'POST', headers }));
    if (!joined.ok && invite.status === 'pending') await env.DB.prepare("UPDATE invitations SET status='pending' WHERE id=? AND to_user=? AND status='accepted'").bind(invite.id,user.id).run();
    return joined;
  }
  if (path.startsWith('/api/invitations/')) return reply({ error: 'Unknown invitation action.' }, 404);

  if (path === '/api/friends' && req.method === 'GET') {
    const friends = (await env.DB.prepare('SELECT u.id,u.username,p.display_name AS displayName,p.xp FROM friends f JOIN users u ON u.id=f.friend_id LEFT JOIN player_profiles p ON p.user_id=u.id WHERE f.user_id=? ORDER BY u.username').bind(user.id).all()).results;
    const incoming = (await env.DB.prepare("SELECT r.id,r.created_at AS createdAt,u.id AS userId,u.username FROM friend_requests r JOIN users u ON u.id=r.from_user WHERE r.to_user=? AND r.status='pending' ORDER BY r.created_at DESC").bind(user.id).all()).results;
    const outgoing = (await env.DB.prepare("SELECT r.id,r.created_at AS createdAt,u.id AS userId,u.username FROM friend_requests r JOIN users u ON u.id=r.to_user WHERE r.from_user=? AND r.status='pending' ORDER BY r.created_at DESC").bind(user.id).all()).results;
    return reply({ friends, incoming, outgoing });
  }

  if (path === '/api/friends/request' && req.method === 'POST') {
    const data = await req.json(), targetId = Number(data.userId);
    if (!Number.isInteger(targetId) || targetId === user.id) return reply({ error: 'Chọn một người chơi hợp lệ.' }, 400);
    if (!(await env.DB.prepare('SELECT id FROM users WHERE id=?').bind(targetId).first())) return reply({ error: 'Không tìm thấy người chơi.' }, 404);
    const blocked = await env.DB.prepare('SELECT 1 AS found FROM blocked_users WHERE (user_id=? AND blocked_user_id=?) OR (user_id=? AND blocked_user_id=?)').bind(user.id,targetId,targetId,user.id).first();
    if (blocked) return reply({ error: 'Không thể gửi lời mời tới người chơi này.' }, 403);
    if (await env.DB.prepare('SELECT 1 AS found FROM friends WHERE user_id=? AND friend_id=?').bind(user.id,targetId).first()) return reply({ error: 'Hai người đã là bạn.' }, 409);
    const reverse = await env.DB.prepare("SELECT id FROM friend_requests WHERE from_user=? AND to_user=? AND status='pending'").bind(targetId,user.id).first();
    if (reverse) return reply({ error: 'Người chơi này đã gửi lời mời cho bạn. Hãy chấp nhận lời mời đang chờ.' }, 409);
    const previous = await env.DB.prepare('SELECT id,status FROM friend_requests WHERE from_user=? AND to_user=?').bind(user.id,targetId).first();
    if (previous?.status === 'pending') return reply({ error: 'A friend request is already pending.' }, 409);
    if (previous?.status === 'accepted') return reply({ error: 'This friend request was already accepted.' }, 409);
    const id = crypto.randomUUID(), statements = [];
    if (previous?.status === 'declined') statements.push(env.DB.prepare("DELETE FROM friend_requests WHERE id=? AND status='declined'").bind(previous.id));
    statements.push(
      env.DB.prepare("INSERT INTO friend_requests(id,from_user,to_user,status) VALUES(?,?,?,'pending')").bind(id,user.id,targetId),
      env.DB.prepare('INSERT INTO notifications(id,user_id,kind,payload) VALUES(?,?,?,?)').bind(crypto.randomUUID(),targetId,'friend-request',JSON.stringify({requestId:id,fromUserId:user.id,fromName:user.username})),
    );
    try { await env.DB.batch(statements); }
    catch {
      const pending = await env.DB.prepare("SELECT id FROM friend_requests WHERE from_user=? AND to_user=? AND status='pending'").bind(user.id,targetId).first();
      if (pending) return reply({ error: 'A friend request is already pending.' }, 409);
      throw new Error('Could not save friend request.');
    }
    return reply({ ok: true, requestId: id }, 201);
  }

  const friendRequest = path.match(/^\/api\/friends\/requests\/([\w-]+)\/(accept|decline)$/);
  if (friendRequest && req.method === 'POST') {
    const request = await env.DB.prepare("SELECT id,from_user,to_user,status FROM friend_requests WHERE id=? AND to_user=? AND status='pending'").bind(friendRequest[1],user.id).first();
    if (!request) return reply({ error: 'Lời mời không còn hiệu lực.' }, 404);
    if (friendRequest[2] === 'decline') {
      const declined = await env.DB.prepare("UPDATE friend_requests SET status='declined' WHERE id=? AND to_user=? AND status='pending'").bind(request.id,user.id).run();
      return declined.meta?.changes ? reply({ ok: true }) : reply({ error: 'Friend request is no longer pending.' }, 409);
    }
    const blocked = await env.DB.prepare('SELECT 1 AS found FROM blocked_users WHERE (user_id=? AND blocked_user_id=?) OR (user_id=? AND blocked_user_id=?)').bind(user.id,request.from_user,request.from_user,user.id).first();
    if (blocked) return reply({ error: 'Không thể chấp nhận lời mời này.' }, 403);
    const transition = await env.DB.batch([
      env.DB.prepare("UPDATE friend_requests SET status='accepted' WHERE id=? AND to_user=? AND status='pending'").bind(request.id,user.id),
      env.DB.prepare("INSERT OR IGNORE INTO friends(user_id,friend_id) SELECT ?,? WHERE EXISTS (SELECT 1 FROM friend_requests WHERE id=? AND to_user=? AND status='accepted') AND NOT EXISTS (SELECT 1 FROM blocked_users WHERE (user_id=? AND blocked_user_id=?) OR (user_id=? AND blocked_user_id=?))").bind(user.id,request.from_user,request.id,user.id,user.id,request.from_user,request.from_user,user.id),
      env.DB.prepare("INSERT OR IGNORE INTO friends(user_id,friend_id) SELECT ?,? WHERE EXISTS (SELECT 1 FROM friend_requests WHERE id=? AND to_user=? AND status='accepted') AND NOT EXISTS (SELECT 1 FROM blocked_users WHERE (user_id=? AND blocked_user_id=?) OR (user_id=? AND blocked_user_id=?))").bind(request.from_user,user.id,request.id,user.id,user.id,request.from_user,request.from_user,user.id),
    ]);
    if (!transition[0]?.meta?.changes) return reply({ error: 'Friend request is no longer pending.' }, 409);
    const sender = await env.DB.prepare('SELECT username FROM users WHERE id=?').bind(user.id).first();
    await addNotification(env,request.from_user,'friend-accepted',{userId:user.id,username:sender.username});
    return reply({ ok: true });
  }

  const removeFriend = path.match(/^\/api\/friends\/(\d+)$/);
  if (removeFriend && req.method === 'DELETE') {
    const friendId = Number(removeFriend[1]);
    await env.DB.batch([
      env.DB.prepare('DELETE FROM friends WHERE (user_id=? AND friend_id=?) OR (user_id=? AND friend_id=?)').bind(user.id,friendId,friendId,user.id),
      env.DB.prepare("UPDATE friend_requests SET status='declined' WHERE status='pending' AND ((from_user=? AND to_user=?) OR (from_user=? AND to_user=?))").bind(user.id,friendId,friendId,user.id),
    ]);
    return reply({ ok: true });
  }

  const block = path.match(/^\/api\/blocks\/(\d+)$/);
  if (block && req.method === 'POST') {
    const targetId = Number(block[1]);
    if (targetId === user.id || !(await env.DB.prepare('SELECT id FROM users WHERE id=?').bind(targetId).first())) return reply({ error: 'Người chơi không hợp lệ.' }, 400);
    await env.DB.batch([
      env.DB.prepare('INSERT OR IGNORE INTO blocked_users(user_id,blocked_user_id) VALUES(?,?)').bind(user.id,targetId),
      env.DB.prepare('DELETE FROM friends WHERE (user_id=? AND friend_id=?) OR (user_id=? AND friend_id=?)').bind(user.id,targetId,targetId,user.id),
      env.DB.prepare("UPDATE friend_requests SET status='declined' WHERE status='pending' AND ((from_user=? AND to_user=?) OR (from_user=? AND to_user=?))").bind(user.id,targetId,targetId,user.id),
    ]);
    return reply({ ok: true });
  }
  if (block && req.method === 'DELETE') {
    await env.DB.prepare('DELETE FROM blocked_users WHERE user_id=? AND blocked_user_id=?').bind(user.id,Number(block[1])).run();
    return reply({ ok: true });
  }

  if (path === '/api/reports' && req.method === 'POST') {
    const data = await req.json(), targetId = Number(data.userId), reason = String(data.reason || '').trim(), details = String(data.details || '').trim();
    if (!Number.isInteger(targetId) || targetId === user.id || !['abuse','cheating','harassment','other'].includes(reason) || details.length > 500) return reply({ error: 'Thông tin báo cáo không hợp lệ.' }, 400);
    if (!(await env.DB.prepare('SELECT id FROM users WHERE id=?').bind(targetId).first())) return reply({ error: 'Không tìm thấy người chơi.' }, 404);
    const id=crypto.randomUUID();
    await env.DB.prepare('INSERT INTO player_reports(id,reporter_id,reported_user_id,reason,details) VALUES(?,?,?,?,?)').bind(id,user.id,targetId,reason,details).run();
    return reply({ ok:true,reportId:id },201);
  }

  if (path === '/api/notifications' && req.method === 'GET') {
    const rows=(await env.DB.prepare('SELECT id,kind,payload,is_read AS isRead,created_at AS createdAt FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50').bind(user.id).all()).results;
    const count=await env.DB.prepare('SELECT COUNT(*) AS unread FROM notifications WHERE user_id=? AND is_read=0').bind(user.id).first();
    return reply({ notifications: rows.map(row=>({...row,payload:JSON.parse(row.payload||'{}')})),unread:Number(count?.unread||0) });
  }
  if (path === '/api/notifications/read-all' && req.method === 'POST') {
    await env.DB.prepare('UPDATE notifications SET is_read=1 WHERE user_id=? AND is_read=0').bind(user.id).run();
    return reply({ok:true});
  }
  const markRead=path.match(/^\/api\/notifications\/([\w-]+)\/read$/);
  if (markRead && req.method==='POST') {
    await env.DB.prepare('UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?').bind(markRead[1],user.id).run();
    return reply({ok:true});
  }
  return reply({error:'Không rõ thao tác.'},404);
}

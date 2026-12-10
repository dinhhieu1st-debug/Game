const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8'}});

export async function adminRoutes(req,env,url,getUser){
  if(!url.pathname.startsWith('/api/admin/'))return null;
  const user=await getUser();if(!user)return reply({error:'Chưa đăng nhập.'},401);
  const role=await env.DB.prepare("SELECT role FROM admin_roles WHERE user_id=? AND role='admin'").bind(user.id).first();if(!role)return reply({error:'Bạn không có quyền quản trị.'},403);
  if(url.pathname==='/api/admin/overview'&&req.method==='GET'){
    const [users,newUsers,rooms,games,reports]=await Promise.all([
      env.DB.prepare('SELECT COUNT(*) AS n FROM users').first(),
      env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE created_at>=datetime('now','-7 days')").first(),
      env.DB.prepare("SELECT COUNT(*) AS n FROM rooms WHERE status IN ('waiting','playing','sam-check')").first(),
      env.DB.prepare('SELECT COUNT(DISTINCT round_id) AS n FROM game_history').first(),
      env.DB.prepare("SELECT COUNT(*) AS n FROM player_reports WHERE status='pending'").first(),
    ]);
    return reply({users:users.n,newUsers:newUsers.n,activeRooms:rooms.n,completedRounds:games.n,pendingReports:reports.n});
  }
  if(url.pathname==='/api/admin/users'&&req.method==='GET'){
    const query=(url.searchParams.get('q')||'').trim();const rows=(await env.DB.prepare('SELECT u.id,u.username,u.created_at AS createdAt,u.is_suspended AS suspended,COALESCE(p.xp,0) AS xp,COALESCE(p.games_played,0) AS games FROM users u LEFT JOIN player_profiles p ON p.user_id=u.id WHERE (?=\'\' OR u.username LIKE ?) ORDER BY u.created_at DESC LIMIT 100').bind(query,'%'+query+'%').all()).results;
    return reply({users:rows});
  }
  if(url.pathname==='/api/admin/rooms'&&req.method==='GET'){
    const rooms=(await env.DB.prepare('SELECT room_id AS roomId,name,game_type AS gameType,owner_id AS ownerId,max_players AS maxPlayers,player_count AS playerCount,status,updated_at AS updatedAt FROM rooms ORDER BY updated_at DESC LIMIT 100').all()).results;
    return reply({rooms});
  }
  const userAction=url.pathname.match(/^\/api\/admin\/users\/(\d+)\/(suspend|unsuspend)$/);
  if(userAction&&req.method==='POST'){
    const targetId=Number(userAction[1]);if(targetId===user.id&&userAction[2]==='suspend')return reply({error:'Không thể tự khóa tài khoản quản trị.'},409);
    const suspended=userAction[2]==='suspend'?1:0;
    const changed=await env.DB.batch([
      env.DB.prepare('UPDATE users SET is_suspended=? WHERE id=? AND is_suspended<>?').bind(suspended,targetId,suspended),
      env.DB.prepare('INSERT INTO admin_logs(admin_id,action,target_type,target_id,details) SELECT ?,?,?,?,? WHERE changes()=1').bind(user.id,userAction[2],'user',String(targetId),JSON.stringify({suspended})),
      ...(suspended?[env.DB.prepare('DELETE FROM sessions WHERE user_id=? AND changes()=1').bind(targetId)]:[]),
    ]);
    if(!changed[0]?.meta?.changes){const target=await env.DB.prepare('SELECT id,is_suspended FROM users WHERE id=?').bind(targetId).first();return target?reply({error:'Account is already in the requested state.'},409):reply({error:'Account not found.'},404)}
    return reply({ok:true,suspended:!!suspended});
  }
  const close=url.pathname.match(/^\/api\/admin\/rooms\/([A-Z0-9]{6,12})\/close$/);
  if(close&&req.method==='POST'){
    let data;try{data=await req.json()}catch{return reply({error:'A reason is required to close a room.'},400)}
    const reason=String(data?.reason||'').trim();if(reason.length<10||reason.length>500)return reply({error:'The reason must be between 10 and 500 characters.'},400);
    const operationId=crypto.randomUUID(),requestedDetails=JSON.stringify({operationId,reason,outcome:'requested'});
    await env.DB.prepare('INSERT INTO admin_logs(admin_id,action,target_type,target_id,details) VALUES(?,?,?,?,?)').bind(user.id,'close-room-requested','room',close[1],requestedDetails).run();
    const recordOutcome=async(outcome,action)=>{const details=JSON.stringify({operationId,reason,outcome});try{await env.DB.prepare('UPDATE admin_logs SET action=?,details=? WHERE admin_id=? AND target_type=? AND target_id=? AND details=?').bind(action,details,user.id,'room',close[1],requestedDetails).run()}catch{}};
    let result;try{const id=env.ROOMS.idFromName(close[1]);result=await env.ROOMS.get(id).fetch(new Request('https://room/admin-close',{method:'POST',headers:{'x-admin':'true','x-uid':String(user.id)}}))}catch{await recordOutcome('uncertain','close-room-uncertain');return reply({error:'Room close outcome is uncertain. Refresh the room list before retrying.'},503)}
    if(!result.ok){await recordOutcome('rejected','close-room-rejected');return result}
    await recordOutcome('applied','close-room');return reply({ok:true});
  }
  if(url.pathname==='/api/admin/reports'&&req.method==='GET'){
    const reports=(await env.DB.prepare('SELECT r.id,r.reason,r.details,r.status,r.created_at AS createdAt,a.username AS reporter,b.username AS reported FROM player_reports r JOIN users a ON a.id=r.reporter_id JOIN users b ON b.id=r.reported_user_id ORDER BY CASE r.status WHEN \'pending\' THEN 0 ELSE 1 END,r.created_at DESC LIMIT 100').all()).results;
    return reply({reports});
  }
  const report=url.pathname.match(/^\/api\/admin\/reports\/([\w-]+)\/(reviewing|resolved|dismissed)$/);
  if(report&&req.method==='POST'){
    const changed=await env.DB.batch([
      env.DB.prepare('UPDATE player_reports SET status=? WHERE id=? AND status<>?').bind(report[2],report[1],report[2]),
      env.DB.prepare('INSERT INTO admin_logs(admin_id,action,target_type,target_id,details) SELECT ?,?,?,?,? WHERE changes()=1').bind(user.id,'report-'+report[2],'report',report[1],'{}'),
    ]);
    if(!changed[0]?.meta?.changes){const existing=await env.DB.prepare('SELECT id FROM player_reports WHERE id=?').bind(report[1]).first();return existing?reply({error:'Report is already in the requested state.'},409):reply({error:'Report not found.'},404)}
    return reply({ok:true});
  }
  if(url.pathname==='/api/admin/logs'&&req.method==='GET'){
    const logs=(await env.DB.prepare('SELECT l.action,l.target_type AS targetType,l.target_id AS targetId,l.details,l.created_at AS createdAt,u.username AS admin FROM admin_logs l JOIN users u ON u.id=l.admin_id ORDER BY l.created_at DESC LIMIT 100').all()).results;
    return reply({logs});
  }
  return reply({error:'Không rõ thao tác quản trị.'},404);
}

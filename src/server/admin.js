const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8'}});
const encodeBase64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes)));
async function hashAdminPassword(password){const encoder=new TextEncoder(),salt=crypto.getRandomValues(new Uint8Array(16)),key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']),bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:100000,hash:'SHA-256'},key,256);return `pbkdf2$100000$${encodeBase64(salt)}$${encodeBase64(bits)}`}

export async function adminRoutes(req,env,url,getUser){
  if(!url.pathname.startsWith('/api/admin/'))return null;
  const user=await getUser();if(!user)return reply({error:'Chưa đăng nhập.'},401);
  const role=await env.DB.prepare("SELECT role FROM admin_roles WHERE user_id=? AND role='admin'").bind(user.id).first();
  if(url.pathname==='/api/admin/access'&&req.method==='GET')return reply({allowed:!!role});
  if(!role)return reply({error:'Bạn không có quyền quản trị.'},403);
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
  if(url.pathname==='/api/admin/announcements'&&req.method==='POST'){
    let data;try{data=await req.json()}catch{return reply({error:'Nội dung thông báo không hợp lệ.'},400)}
    const title=String(data?.title||'').trim(),message=String(data?.message||'').trim();
    if(title.length<3||title.length>100)return reply({error:'Tiêu đề cần từ 3 đến 100 ký tự.'},400);
    if(message.length<5||message.length>1200)return reply({error:'Nội dung cần từ 5 đến 1.200 ký tự.'},400);
    const recipients=await env.DB.prepare('SELECT COUNT(*) AS count FROM users WHERE is_suspended=0').first();
    const recipientCount=Number(recipients?.count||0);if(!recipientCount)return reply({error:'Hiện không có tài khoản đang hoạt động để nhận thông báo.'},409);
    const payload=JSON.stringify({title,message,sentBy:user.username});
    const details=JSON.stringify({title,message,recipientCount});
    const result=await env.DB.batch([
      env.DB.prepare("INSERT INTO notifications(id,user_id,kind,payload) SELECT lower(hex(randomblob(16))),id,'announcement',? FROM users WHERE is_suspended=0").bind(payload),
      env.DB.prepare('INSERT INTO admin_logs(admin_id,action,target_type,target_id,details) VALUES(?,?,?,?,?)').bind(user.id,'broadcast-announcement','users','all',details),
    ]);
    if(!result[0]?.meta?.changes)return reply({error:'Không gửi được thông báo.'},500);
    return reply({ok:true,recipients:result[0].meta.changes});
  }
  if(url.pathname==='/api/admin/users'&&req.method==='GET'){
    const query=(url.searchParams.get('q')||'').trim();const rows=(await env.DB.prepare("SELECT u.id,u.username,u.created_at AS createdAt,u.is_suspended AS suspended,u.coins,COALESCE(NULLIF(p.display_name,''),u.username) AS displayName,COALESCE(p.style_points,0) AS stylePoints,COALESCE(p.xp,0) AS xp,COALESCE(p.games_played,0) AS games FROM users u LEFT JOIN player_profiles p ON p.user_id=u.id WHERE (?='' OR u.username LIKE ? OR COALESCE(p.display_name,'') LIKE ?) ORDER BY u.created_at DESC LIMIT 100").bind(query,'%'+query+'%','%'+query+'%').all()).results;
    return reply({users:rows});
  }
  const accountAction=url.pathname.match(/^\/api\/admin\/users\/(\d+)\/(display-name|adjust|password)$/);
  if(accountAction&&req.method==='POST'){
    const targetId=Number(accountAction[1]),action=accountAction[2];let data;try{data=await req.json()}catch{return reply({error:'Invalid JSON body.'},400)}
    const reason=String(data?.reason||'').trim();if(reason.length<10||reason.length>500)return reply({error:'A 10–500 character reason is required.'},400);
    if(action==='display-name'){
      const displayName=String(data.displayName||'').trim();if(displayName.length<2||displayName.length>20)return reply({error:'Display name must be 2–20 characters.'},400);
      const result=await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO player_profiles(user_id,display_name) SELECT id,username FROM users WHERE id=?").bind(targetId),
        env.DB.prepare('UPDATE player_profiles SET display_name=?,updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND display_name<>?').bind(displayName,targetId,displayName),
        env.DB.prepare("INSERT INTO admin_logs(admin_id,action,target_type,target_id,details) SELECT ?,?,?,?,? WHERE changes()=1").bind(user.id,'edit-display-name','user',String(targetId),JSON.stringify({displayName,reason})),
      ]);
      if(!result[1]?.meta?.changes){const target=await env.DB.prepare('SELECT id FROM users WHERE id=?').bind(targetId).first();return target?reply({error:'Display name is already set to that value.'},409):reply({error:'Account not found.'},404)}
      return reply({ok:true,displayName});
    }
    if(action==='adjust'){
      const currency=String(data.currency||''),delta=Number(data.delta);if(!['coins','style_points'].includes(currency)||!Number.isSafeInteger(delta)||delta===0||Math.abs(delta)>1000000)return reply({error:'Choose coins or style points and an integer adjustment between -1,000,000 and 1,000,000.'},400);
      const maximum=9007199254740000,details=JSON.stringify({currency,delta,reason});let result;
      if(currency==='coins')result=await env.DB.batch([
        env.DB.prepare('UPDATE users SET coins=coins+? WHERE id=? AND coins+? BETWEEN 0 AND ?').bind(delta,targetId,delta,maximum),
        env.DB.prepare("INSERT INTO admin_logs(admin_id,action,target_type,target_id,details) SELECT ?,?,?,?,? WHERE changes()=1").bind(user.id,'adjust-coins','user',String(targetId),details),
      ]);
      else result=await env.DB.batch([
        env.DB.prepare('INSERT OR IGNORE INTO player_profiles(user_id,display_name) SELECT id,username FROM users WHERE id=?').bind(targetId),
        env.DB.prepare(`UPDATE player_profiles SET style_points=style_points+?,updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND style_points+? BETWEEN 0 AND ?`).bind(delta,targetId,delta,maximum),
        env.DB.prepare("INSERT INTO admin_logs(admin_id,action,target_type,target_id,details) SELECT ?,?,?,?,? WHERE changes()=1").bind(user.id,'adjust-style-points','user',String(targetId),details),
      ]);
      const updateIndex=currency==='coins'?0:1;if(!result[updateIndex]?.meta?.changes){const target=await env.DB.prepare('SELECT id FROM users WHERE id=?').bind(targetId).first();return target?reply({error:'Adjustment would exceed balance limits or make the balance negative.'},409):reply({error:'Account not found.'},404)}
      const balance=currency==='coins'?await env.DB.prepare('SELECT coins AS balance FROM users WHERE id=?').bind(targetId).first():await env.DB.prepare('SELECT style_points AS balance FROM player_profiles WHERE user_id=?').bind(targetId).first();return reply({ok:true,currency,delta,balance:balance?.balance});
    }
    const password=String(data.password||'');if(password.length<12||password.length>128)return reply({error:'Temporary password must be 12–128 characters.'},400);if(targetId===user.id)return reply({error:'Use account settings to change your own password.'},409);
    const changed=await env.DB.prepare('UPDATE users SET password_hash=? WHERE id=?').bind(await hashAdminPassword(password),targetId).run();
    if(!changed.meta?.changes)return reply({error:'Account not found.'},404);
    await env.DB.prepare('INSERT INTO admin_logs(admin_id,action,target_type,target_id,details) VALUES(?,?,?,?,?)').bind(user.id,'reset-password','user',String(targetId),JSON.stringify({reason,sessionRevocation:true})).run();
    const revoked=await env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(targetId).run();
    return reply({ok:true,sessionsRevoked:revoked.meta?.changes||0});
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

const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
const missions = [
  { key:'daily-one', title:'Một ván vui', description:'Hoàn thành một ván online hôm nay.', scope:'daily', metric:'games', target:1, xp:15, points:10 },
  { key:'daily-three', title:'Khách quen', description:'Hoàn thành ba ván online hôm nay.', scope:'daily', metric:'games', target:3, xp:30, points:20 },
  { key:'daily-win', title:'Thắng lợi trong ngày', description:'Thắng một ván online hôm nay.', scope:'daily', metric:'wins', target:1, xp:20, points:15 },
  { key:'weekly-five', title:'Hội quán thân quen', description:'Hoàn thành năm ván online trong tuần này.', scope:'weekly', metric:'games', target:5, xp:50, points:35 },
];

async function progressFor(env,userId,mission) {
  const dateCondition = mission.scope==='daily' ? "date(completed_at)=date('now')" : "completed_at>=datetime('now','-7 days')";
  const metric = mission.metric==='wins' ? 'COALESCE(SUM(is_winner),0)' : 'COUNT(*)';
  const row = await env.DB.prepare(`SELECT ${metric} AS progress FROM game_history WHERE user_id=? AND ${dateCondition}`).bind(userId).first();
  const period = mission.scope==='daily' ? new Date().toISOString().slice(0,10) : (await env.DB.prepare("SELECT strftime('%Y-%W','now') AS period").first()).period;
  const claim = await env.DB.prepare('SELECT 1 AS claimed FROM mission_claims WHERE user_id=? AND mission_key=? AND period_key=?').bind(userId,mission.key,period).first();
  return { ...mission, period, progress:Math.min(mission.target,Number(row?.progress||0)), claimed:!!claim, complete:Number(row?.progress||0)>=mission.target };
}

export async function rewardsRoutes(req,env,url,getUser) {
  const path=url.pathname;
  if(!path.startsWith('/api/missions')&&!path.startsWith('/api/store')&&!path.startsWith('/api/inventory'))return null;
  const user=await getUser();if(!user)return reply({error:'Chưa đăng nhập.'},401);
  if(path==='/api/missions'&&req.method==='GET'){
    const result=[];for(const mission of missions)result.push(await progressFor(env,user.id,mission));return reply({missions:result});
  }
  const claim=path.match(/^\/api\/missions\/([\w-]+)\/claim$/);
  if(claim&&req.method==='POST'){
    const mission=missions.find(item=>item.key===claim[1]);if(!mission)return reply({error:'Không tìm thấy nhiệm vụ.'},404);
    const state=await progressFor(env,user.id,mission);if(!state.complete)return reply({error:'Bạn chưa hoàn thành nhiệm vụ.'},409);if(state.claimed)return reply({error:'Phần thưởng đã được nhận.'},409);
    const inserted=await env.DB.prepare('INSERT OR IGNORE INTO mission_claims(user_id,mission_key,period_key) VALUES(?,?,?)').bind(user.id,mission.key,state.period).run();if(!inserted.meta?.changes)return reply({error:'Phần thưởng đã được nhận.'},409);
    await env.DB.prepare('INSERT INTO player_profiles(user_id,display_name) VALUES(?,?) ON CONFLICT(user_id) DO NOTHING').bind(user.id,user.username).run();
    await env.DB.prepare('UPDATE player_profiles SET xp=xp+?,style_points=style_points+?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?').bind(mission.xp,mission.points,user.id).run();
    await env.DB.prepare('INSERT INTO notifications(id,user_id,kind,payload) VALUES(?,?,?,?)').bind(crypto.randomUUID(),user.id,'mission-reward',JSON.stringify({title:mission.title,xp:mission.xp,points:mission.points})).run();
    return reply({ok:true,xp:mission.xp,stylePoints:mission.points});
  }
  if(path==='/api/store'&&req.method==='GET'){
    const rows=(await env.DB.prepare('SELECT i.id,i.name,i.description,i.kind,i.cost,CASE WHEN v.item_id IS NULL THEN 0 ELSE 1 END AS owned FROM store_items i LEFT JOIN user_inventory v ON v.item_id=i.id AND v.user_id=? WHERE i.active=1 ORDER BY i.cost,i.name').bind(user.id).all()).results;
    const profile=await env.DB.prepare('SELECT style_points AS stylePoints FROM player_profiles WHERE user_id=?').bind(user.id).first();return reply({items:rows,stylePoints:profile?.stylePoints||0});
  }
  const buy=path.match(/^\/api\/store\/([\w-]+)\/buy$/);
  if(buy&&req.method==='POST'){
    const item=await env.DB.prepare('SELECT id,cost FROM store_items WHERE id=? AND active=1').bind(buy[1]).first();if(!item)return reply({error:'Vật phẩm không còn trong cửa hàng.'},404);
    if(await env.DB.prepare('SELECT 1 AS owned FROM user_inventory WHERE user_id=? AND item_id=?').bind(user.id,item.id).first())return reply({error:'Bạn đã sở hữu vật phẩm này.'},409);
    const debit=await env.DB.prepare('UPDATE player_profiles SET style_points=style_points-? WHERE user_id=? AND style_points>=?').bind(item.cost,user.id,item.cost).run();if(!debit.meta?.changes)return reply({error:'Chưa đủ điểm phong cách.'},409);
    const bought=await env.DB.prepare('INSERT OR IGNORE INTO user_inventory(user_id,item_id) VALUES(?,?)').bind(user.id,item.id).run();if(!bought.meta?.changes){await env.DB.prepare('UPDATE player_profiles SET style_points=style_points+? WHERE user_id=?').bind(item.cost,user.id).run();return reply({error:'Vật phẩm vừa được mua ở phiên khác.'},409)}
    return reply({ok:true});
  }
  if(path==='/api/inventory'&&req.method==='GET'){
    const profile=await env.DB.prepare('SELECT theme_id,card_back_id,title_id,style_points FROM player_profiles WHERE user_id=?').bind(user.id).first();
    const items=(await env.DB.prepare('SELECT i.id,i.name,i.kind,i.description,v.acquired_at AS acquiredAt FROM user_inventory v JOIN store_items i ON i.id=v.item_id WHERE v.user_id=? ORDER BY v.acquired_at').bind(user.id).all()).results;
    return reply({items,profile});
  }
  const equip=path.match(/^\/api\/inventory\/([\w-]+)\/equip$/);
  if(equip&&req.method==='POST'){
    const item=await env.DB.prepare('SELECT i.id,i.kind FROM store_items i JOIN user_inventory v ON v.item_id=i.id WHERE i.id=? AND v.user_id=? AND i.active=1').bind(equip[1],user.id).first();if(!item)return reply({error:'Bạn chưa sở hữu vật phẩm này.'},403);
    const column=item.kind==='theme'?'theme_id':item.kind==='card-back'?'card_back_id':item.kind==='title'?'title_id':null;if(!column)return reply({error:'Loại vật phẩm không hỗ trợ.'},400);
    await env.DB.prepare(`UPDATE player_profiles SET ${column}=?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?`).bind(item.id,user.id).run();return reply({ok:true,itemId:item.id});
  }
  return reply({error:'Không rõ thao tác.'},404);
}

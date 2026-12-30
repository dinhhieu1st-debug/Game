import {deploy,create,move,check,view,finish,catalog,onTimeout,onResign} from '../../public/js/duel-rules.js'
import {getRuleset} from '../../public/js/rulesets.js'

const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const idle=30*60*1000, turn=60000
const enc=new TextEncoder()

async function hashPayload(action){
  const {rev,expectedVersion,actionId,matchId,phaseId,...rest}=action||{}
  const bytes=await crypto.subtle.digest('SHA-256',enc.encode(JSON.stringify(rest)))
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}

function computePhase(s){
  if(s.closed) return 'CLOSED'
  if(!s.g){
    const minP=catalog[s.kind]?.min||2
    return (s.players.length>=minP&&s.ready?.every(Boolean))?'READY':'WAITING'
  }
  if(s.g.result) return 'FINISHED'
  if(s.g.deploy) return 'DEPLOY'
  return String(s.g.phase||s.g.street||'PLAYING').toUpperCase()
}

function computePhaseId(s){
  if(!s.g) return `lobby:${s.code}`
  const g=s.g
  const sub=g.deploy?'deploy':(g.phase||g.street||'play')
  const round=g.round??g.day??0
  const pend=g.pending?`p:${g.pending.op}:${g.pending.blockedBy??''}`:g.pendingWild4?'w4':g.pendingDefuse!=null?'df':''
  return `${s.match||''}:${sub}:${round}:${pend}`
}

export function getPublicState(s){
  const rs=getRuleset(s.kind)
  return {
    roomId:s.code,
    matchId:s.match||null,
    gameId:s.kind,
    rulesetId:rs?.rulesetId||`${s.kind}-v2`,
    rulesetVersion:rs?.rulesetVersion||'2.2.0',
    stateVersion:s.rev,
    phase:computePhase(s),
    phaseId:computePhaseId(s),
    currentPlayer:s.g&&!s.g.result?s.g.turn:null,
    players:s.players,
    ready:s.ready,
    serverTime:Date.now(),
    deadline:s.deadline||0,
    result:s.g?.result||null
  }
}

export function getSpectatorView(s){
  const {g,actionReceipts,...room}=s
  return {...room,...getPublicState(s),g:g?view(g,-1):null,seat:null,now:Date.now()}
}
export async function duelAPI(req,env,url,user){
  if(!user) return reply({error:'Cần đăng nhập'},401)
  const socket=req.headers.get('Upgrade')?.toLowerCase()==='websocket'
  if(socket && req.headers.get('Origin')!==url.origin) return reply({error:'Sai nguồn'},403)
  let code=url.pathname.slice('/api/duels/'.length)
  if(['open','ranking'].includes(code)&&req.method==='GET'){
    const game=url.searchParams.get('game')
    if(!Object.hasOwn(catalog,game)) return reply({},400)
    if(code==='open'){
      const rows=await env.DB.prepare(
        'SELECT d.code,u.username FROM duel_public d JOIN users u ON u.id=d.host WHERE game=? AND expires>? AND u.is_suspended=0 AND NOT EXISTS (SELECT 1 FROM blocked_users WHERE (user_id=? AND blocked_user_id=d.host) OR (user_id=d.host AND blocked_user_id=?)) ORDER BY expires DESC LIMIT 30'
      ).bind(game,Date.now(),user.id,user.id).all()
      return reply(rows.results)
    }
    const days=Number(url.searchParams.get('days'))
    const since=[7,30].includes(days)?Date.now()-days*86400000:0
    const rows=await env.DB.prepare(
      "SELECT u.username,COUNT(*) games,SUM(d.outcome='win') wins,SUM(d.outcome='draw') draws FROM duel_results d JOIN users u ON u.id=d.user_id WHERE d.game=? AND d.ended>=? AND u.is_suspended=0 GROUP BY d.user_id ORDER BY wins DESC,draws DESC,games ASC,u.id LIMIT 20"
    ).bind(game,since).all()
    return reply(rows.results)
  }
  if(code==='history'&&req.method==='GET'){
    const rows=await env.DB.prepare(
      'SELECT d.game,d.outcome,d.points,d.ended,u.username,COALESCE(r.amount,0) AS gain FROM duel_results d JOIN users u ON u.id=d.opponent LEFT JOIN duel_rewards r ON r.match_id=d.match_id AND r.user_id=d.user_id WHERE d.user_id=? ORDER BY d.ended DESC LIMIT 20'
    ).bind(user.id).all()
    return reply(rows.results)
  }
  const creating=code==='new'
  if(creating){
    if(req.method!=='POST') return reply({},405)
    if(env.ROOM_CREATE_LIMITER && !(await env.ROOM_CREATE_LIMITER.limit({key:'duel-'+user.id})).success)
      return reply({error:'Tạo phòng quá nhanh'},429)
    code=crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase()
  }
  if(!/^[A-F0-9]{12}$/.test(code)||!['GET','POST'].includes(req.method)) return reply({},404)
  const headers=new Headers()
  headers.set('uid',String(user.id))
  headers.set('name',encodeURIComponent(user.display_name))
  headers.set('expires',String(Date.parse(user.expires_at)))
  if(creating) headers.set('create','yes')
  if(socket) headers.set('Upgrade','websocket')
  const target=env.DUELS.get(env.DUELS.idFromName('duels:'+code))
  return target.fetch('https://duel/'+code,{method:req.method,headers,body:req.body})
}

export class DuelRoom {
  constructor(ctx,env){
    this.ctx=ctx
    this.db=env.DB
    this.tail=Promise.resolve()
  }
  serial(task){
    const next=this.tail.then(task)
    this.tail=next.catch(()=>{})
    return next
  }
  fetch(req){
    return this.serial(()=>this.handle(req)).catch(e=>{
      if(e.name==='ConflictError') return reply({error:e.message},409)
      if(e.name==='Error' && !e.message.startsWith('D1_')) return reply({error:e.message},400)
      return reply({error:'Không thể cập nhật phòng'},503)
    })
  }
  snapshot(s,p){
    const {g,actionReceipts,...room}=s
    const connected=[...new Set(this.ctx.getWebSockets().map(ws=>ws.deserializeAttachment()?.id).filter(Boolean))]
    return {
      ...room,
      ...getPublicState(s),
      g:g?view(g,p):null,
      seat:p,
      connected,
      now:Date.now()
    }
  }
  push(s){
    for(const ws of this.ctx.getWebSockets()){
      const {id,expires}=ws.deserializeAttachment()
      const p=s.players.findIndex(u=>u.id===id)
      if(p<0||s.closed||expires<Date.now()){ws.close(1000,'Đã rời phòng');continue}
      try {ws.send(JSON.stringify(this.snapshot(s,p)))} catch {}
    }
  }
  async save(s,chat=false){
    s.rev++
    if(!chat) s.actionRev=s.rev
    if(s.g?.result&&!s.ended){
      s.ended=Date.now()
      s.pending=true
      s.ready=(s.players||[0,1]).map(()=>false)
      s.deadline=0
    }
    s.expires=Date.now()+idle
    const publish=s.public&&!s.g
    if(publish) s.listPending=true
    await this.ctx.storage.transaction(async tx=>{
      await tx.put('room',s)
      await tx.setAlarm(s.pending||s.listPending?Date.now()+2000:s.deadline||s.expires)
    })
    this.push(s)
    if(publish) await this.syncList(s).catch(()=>{})
  }
  async syncList(s){
    const maxP=catalog[s.kind]?.max||2
    if(s.closed||s.players.length>=maxP||s.g||s.expires<=Date.now()){
      await this.db.prepare('DELETE FROM duel_public WHERE code=?').bind(s.code).run()
    }else{
      await this.db.prepare('INSERT OR REPLACE INTO duel_public(code,game,host,expires) VALUES(?,?,?,?)')
        .bind(s.code,s.kind,s.players[0].id,s.expires).run()
    }
    s.listPending=false
    await this.ctx.storage.transaction(async tx=>{
      await tx.put('room',s)
      await tx.setAlarm(s.pending?Date.now()+2000:s.deadline||s.expires)
    })
  }
  async record(s){
    const eligible=Number(s.players.length>=2&&s.g.steps>=8&&s.ended-s.started>=60000&&!s.forfeit)
    const winner=s.g.result.winner
    const results=s.players.map(({id},p)=>{
      const isWin=Array.isArray(winner)?winner.includes(p):winner===p
      const outcome=winner===null?'draw':isWin?'win':'loss'
      const opp=s.players.length===2?s.players[1-p].id:(s.players.find((_,q)=>q!==p)?.id??id)
      return this.db.prepare(
        'INSERT INTO duel_results(match_id,user_id,opponent,game,outcome,points,ended,eligible) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(match_id,user_id) DO NOTHING'
      ).bind(s.match,id,opp,s.kind,outcome,s.g.score?.[p]??0,s.ended,eligible)
    })
    await this.db.batch(results)
    const placeholders=s.players.map(()=>'?').join(',')
    const data=await this.db.prepare(`SELECT u.id,u.coins,COALESCE(r.amount,0) AS gain FROM users u LEFT JOIN duel_rewards r ON r.user_id=u.id AND r.match_id=? WHERE u.id IN (${placeholders})`)
      .bind(s.match,...s.players.map(u=>u.id)).all()
    s.gain=s.players.map(u=>data.results.find(r=>r.id===u.id)?.gain||0)
    s.pending=false
    await this.save(s)
  }
  alarm(){
    return this.serial(async()=>{
      const s=await this.ctx.storage.get('room')
      if(!s) return
      if(s.listPending){
        try {await this.syncList(s)} catch {await this.ctx.storage.setAlarm(Date.now()+15000)}
        return
      }
      if(s.pending){
        try {await this.record(s)} catch {await this.ctx.storage.setAlarm(Date.now()+15000)}
      } else if(s.deadline&&s.deadline<=Date.now()) await this.timeout(s)
      else if(s.expires<=Date.now()){
        s.closed=true
        this.push(s)
        if(s.public) await this.db.prepare('DELETE FROM duel_public WHERE code=?').bind(s.code).run()
        await this.ctx.storage.delete('room')
      } else await this.ctx.storage.setAlarm(s.deadline||s.expires)
    })
  }
  async timeout(s){
    if(s.g.deploy){
      s.g.deploy=false
      s.g.placed=[true,true]
      s.deadline=Date.now()+turn
      return this.save(s)
    }
    if(onTimeout(s.g)){
      s.deadline=s.g.result?0:Date.now()+turn
      return this.save(s)
    }
    if(!s.players||s.players.length===2) finish(s.g,1-s.g.turn,'Hết giờ')
    else finish(s.g,null,'Hết giờ')
    s.forfeit=true
    await this.save(s)
  }
  async handle(req){
    const id=Number(req.headers.get('uid')), code=new URL(req.url).pathname.slice(1)
    const player={id,name:decodeURIComponent(req.headers.get('name'))}
    const post=req.method==='POST'
    let a={}
    if(post){
      const raw=await req.text()
      check(raw.length<16000)
      a=JSON.parse(raw)
      check(a && typeof a==='object')
    }
    let s=await this.ctx.storage.get('room')
    if(req.headers.has('create')){
      check(!s&&Object.hasOwn(catalog,a.kind)&&[10,12,15].includes(a.size))
      s={code,public:a.public===true,kind:a.kind,size:a.size,players:[player],ready:[false],rev:0,round:0,chat:[],deadline:0}
      await this.save(s)
      return reply(this.snapshot(s,0))
    }
    check(s&&!s.closed&&s.expires>Date.now(),'Phòng đã đóng hoặc không tồn tại')
    if(s.deadline&&s.deadline<=Date.now()) await this.timeout(s)
    let p=s.players.findIndex(u=>u.id===id)
    const meta=catalog[s.kind]||{}
    const minP=meta.min||2, maxP=meta.max||2
    if(p<0&&a.type==='join'){
      check(s.players.length<maxP&&!s.g,'Phòng đã đủ người')
      const host=s.players[0].id
      const blocked=await this.db.prepare('SELECT 1 FROM blocked_users WHERE (user_id=? AND blocked_user_id=?) OR (user_id=? AND blocked_user_id=?)').bind(host,id,id,host).first()
      check(!blocked,'Không thể vào phòng này')
      s.players.push(player)
      s.ready.push(false)
      await this.save(s)
      return reply(this.snapshot(s,s.players.length-1))
    }
    check(p>=0,'Bạn chưa tham gia phòng')
    if(req.headers.has('Upgrade')){
      check(this.ctx.getWebSockets(String(id)).length<5,'Quá nhiều cửa sổ')
      const pair=new WebSocketPair()
      this.ctx.acceptWebSocket(pair[1],[String(id)])
      pair[1].serializeAttachment({id,expires:Number(req.headers.get('expires'))})
      this.push(s)
      return new Response(null,{status:101,webSocket:pair[0]})
    }
    if(!post||a.type==='join') return reply(this.snapshot(s,p))
    const playing=s.g&&!s.g.result
    if(a.type==='invite'){
      check(p===0&&s.players.length<maxP&&!s.g&&Number.isSafeInteger(a.target),'Không thể mời lúc này')
      const result=await this.db.prepare(
        "INSERT OR IGNORE INTO notifications(id,user_id,kind,payload) SELECT ?,friend_id,'duel-invite',? FROM friends WHERE user_id=? AND friend_id=? AND NOT EXISTS (SELECT 1 FROM blocked_users WHERE (user_id=? AND blocked_user_id=?) OR (user_id=? AND blocked_user_id=?))"
      ).bind('duel-'+code+'-'+a.target,JSON.stringify({code,fromName:player.name,game:catalog[s.kind].name}),id,a.target,id,a.target,a.target,id).run()
      check(result.meta.changes===1,'Đã mời hoặc không thể mời bạn này')
      return reply(this.snapshot(s,p))
    }
    if(a.type==='chat'){
      check(typeof a.text==='string'&&a.text.trim()&&a.text.length<=180)
      check(!s.chat.some(m=>m.p===p&&Date.now()-m.at<1000),'Hãy gửi chậm lại')
      s.chat=[...s.chat.slice(-29),{p,text:a.text.trim(),at:Date.now()}]
    } else {
      const conflict=(msg)=>{const err=new Error(msg);err.name='ConflictError';throw err}
      const actionId=typeof a.actionId==='string'&&a.actionId.trim()?a.actionId.trim():null
      if(actionId) check(/^[-\w:.]{6,100}$/.test(actionId),'Mã hành động không hợp lệ')
      if(a.matchId&&playing&&a.matchId!==s.match) conflict('Hành động thuộc ván khác, hãy đồng bộ lại bàn chơi')
      const matchKey=s.match||'lobby'
      let receiptEntry=null
      if(actionId){
        s.actionReceipts||=[]
        const fp=await hashPayload(a)
        const existing=s.actionReceipts.find(r=>r.uid===id&&r.actionId===actionId)
        if(existing){
          if(existing.match!==matchKey||existing.fp!==fp) conflict('Mã hành động đã được dùng cho yêu cầu khác')
          return reply(this.snapshot(s,p))
        }
        receiptEntry={uid:id,match:matchKey,actionId,fp,at:Date.now()}
      }
      const expectedRev=Number.isSafeInteger(a.rev)?a.rev:(Number.isSafeInteger(a.expectedVersion)?a.expectedVersion:null)
      const currentPhaseId=computePhaseId(s)
      const concurrentAllowed=playing&&(meta.anyTurn||s.g?.deploy)&&(a.type==='move'||a.type==='deploy')&&(!a.phaseId||a.phaseId===currentPhaseId)
      if(concurrentAllowed){
        check(expectedRev!==null&&expectedRev>=0&&expectedRev<=s.rev,'Phòng vừa cập nhật, hãy thử lại')
      } else {
        check(expectedRev!==null&&expectedRev>=s.actionRev&&expectedRev<=s.rev,'Phòng vừa cập nhật, hãy thử lại')
      }
      if(a.type==='leave'&&!playing){
        if(s.g||p===0) s.closed=true
        else {s.players.splice(p,1);s.ready.splice(p,1);if(s.players.length===1){s.ready[0]=false;s.chat=[]}}
      } else if(a.type==='ready'){
        check(!playing&&!s.pending)
        s.ready[p]=!s.ready[p]
      } else if(a.type==='start'){
        check(!playing&&!s.pending&&p===0&&s.players.length>=minP&&s.players.length<=maxP&&s.ready.every(Boolean))
        s.g=create(s.kind,s.size,s.round++%s.players.length,s.players.length)
        s.started=Date.now()
        s.match=crypto.randomUUID()
        s.actionReceipts=[]
        s.deadline=s.started+turn
        s.forfeit=false
        s.ended=null
        s.gain=null
        s.draw=null
      } else {
        check(playing,'Ván chưa bắt đầu hoặc đã kết thúc')
        if(a.type==='deploy'){
          deploy(s.g,p,a.ships)
          if(!s.g.deploy) s.deadline=Date.now()+turn
        } else if(a.type==='resign'||a.type==='leave'){
          if(!onResign(s.g,p)){
            finish(s.g,s.players.length===2?1-p:null,s.players.length===1?'Đã dừng ván':'Đầu hàng')
            s.forfeit=true
          }
        } else if(a.type==='draw'){
          check(s.players.length===2,'Chỉ đề nghị hòa ở ván 2 người')
          if(s.draw===1-p) finish(s.g,null,'Hai bên đồng ý hòa')
          else s.draw=s.draw===p?null:p
        } else {
          check(a.type==='move')
          move(s.g,p,a)
          s.draw=null
          s.deadline=s.g.result?0:Date.now()+turn
        }
      }
      if(receiptEntry){
        s.actionReceipts.push(receiptEntry)
        if(s.actionReceipts.length>256) s.actionReceipts=s.actionReceipts.slice(-256)
      }
    }
    await this.save(s,a.type==='chat')
    return reply(this.snapshot(s,p))
  }
  webSocketMessage(ws,msg){
    if(msg==='ping'){try{ws.send('pong')}catch{};return}
    ws.close(1008,'Kênh chỉ nhận trạng thái')
  }
  webSocketClose(ws){
    try{ws.close()}catch{}
    this.serial(async()=>{
      const s=await this.ctx.storage.get('room')
      if(s&&!s.closed) this.push(s)
    })
  }
}

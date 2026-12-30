import assert from 'node:assert/strict'
import WebSocket from 'ws'
import {once} from 'node:events'
import {fits,rows} from '../../public/js/duel-rules.js'
const base=process.env.LOCAL_HUB||'http://127.0.0.1:8793'
assert.equal(new URL(base).hostname,'127.0.0.1')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function user(){
  const headers={origin:base,'content-type':'application/json'}
  const res=await fetch(base+'/api/register',{method:'POST',headers,body:JSON.stringify({
    username:'d'+crypto.randomUUID().slice(0,10),password:crypto.randomUUID(),ageConfirmed:true
  })})
  assert.equal(res.status,201,await res.text())
  headers.cookie=res.headers.get('set-cookie').split(';')[0]
  return {
    async call(code,data,status=200){
      const r=await fetch(base+'/api/duels/'+code,{headers,method:data?'POST':'GET',body:data?JSON.stringify(data):undefined})
      const body=await r.text()
      assert.equal(r.status,status,body.slice(0,240))
      return JSON.parse(body)
    },
    async history(){return (await (await fetch(base+'/api/history',{headers})).json()).history},
    async balance(){return (await (await fetch(base+'/api/me',{headers})).json()).user.coins},
    socket(code){
      return new WebSocket(base.replace('http','ws')+'/api/duels/'+code,{headers:{cookie:headers.cookie,origin:base}})
    }
  }
}
const slow=process.argv.includes('--reward')
const users=[await user(),await user(),await user()]
for(const kind of ['caro','quan','domino','fleet','xiangqi']){
  const coins=await users[0].balance()
  const visible=kind==='quan'||kind==='fleet'
  const {code}=await users[0].call('new',{kind,size:10,public:visible})
  const listed=async()=> (await users[1].call('open?game='+kind)).some(r=>r.code===code)
  assert.equal(await listed(),visible)
  let s=await users[1].call(code,{type:'join'})
  assert(!await listed())
  await users[2].call(code,{type:'join'},400)
  await users[2].call(code,null,400)
  const act=async(p,type,data={})=>s=await users[p].call(code,{type,rev:s.rev,...data})
  await act(0,'ready')
  await act(1,'ready')
  await act(0,'start')
  if(kind==='fleet'){
    const ships=s.g.ships
    assert.equal(s.g.fleets,undefined)
    await act(0,'deploy',{ships})
    const guest=await users[1].call(code)
    assert.equal(guest.g.fleets,undefined)
    await act(1,'deploy',{ships:guest.g.ships})
    assert.equal(s.g.deploy,false)
  }
  const ws=users[1].socket(code)
  const read=async()=>JSON.parse((await once(ws,'message',{signal:AbortSignal.timeout(5000)}))[0])
  const initial=await read()
  assert.equal(initial.seat,1)
  if(kind==='domino'){
    assert.equal(initial.g.hand.length,7)
    assert(!initial.g.hands)
    assert(!initial.g.hand.some(a=>s.g.hand.some(b=>String(a)===String(b))))
  }
  await users[1].call(code,{type:'move',index:1,rev:s.rev},400)
  const next=read()
  await act(0,'chat',{text:'Xin chào'})
  assert.equal((await next).chat[0].text,'Xin chào')
  ws.close()
  for(let k=0;k<200&&!s.g.result;k++){
    const p=s.g.turn
    const {g,rev}=await users[p].call(code)
    assert.equal(rev,s.rev)
    let action
    if(kind==='xiangqi'){
      if(k===3){await act(p,'resign');break}
      action=[{from:64,to:67},{from:1,to:20},{from:82,to:65}][k]
    }
    if(kind==='fleet') action={index:Math.floor(k/2)}
    if(kind==='caro'&&slow&&[2,5,8].includes(k))await sleep(20100)
    if(kind==='caro')action={index:[0,10,1,11,2,12,3,13,4][k]}
    if(kind==='quan')action={index:rows[p].find(i=>g.board[i]),dir:1}
    if(kind==='domino'){
      const index=g.hand.findIndex(t=>fits(g.line,t,0)||fits(g.line,t,1))
      action={index,side:index<0||fits(g.line,g.hand[index],0)?0:1}
    }
    await act(p,'move',action)
    if(k===0)await users[p].call(code,{type:'move',rev,...action},400)
  }
  assert(s.g.result)
  console.log(kind,s.g.result,s.g.steps)
  await sleep(2600)
  s=await users[0].call(code)
  assert.equal(s.pending,false)
  const [recent]=await users[0].call('history')
  assert.equal(recent.game,kind)
  const profile=await users[0].history()
  assert(profile.some(h=>h.gameType===kind&&h.outcome===recent.outcome))
  assert((await users[0].call('ranking?game='+kind+'&days=7')).length>=2)
  const reward=slow&&kind==='caro'?5:0
  assert.equal(recent.gain,reward)
  assert.equal(await users[0].balance(),coins+reward)
  if(reward)console.log('Real D1 balance +5 verified')
  await act(1,'ready')
  await act(0,'ready')
  await act(0,'start')
  assert.equal(s.g.turn,1)
  await act(0,'draw')
  await act(1,'draw')
  assert.equal(s.g.result.winner,null)
}

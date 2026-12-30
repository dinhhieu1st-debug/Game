import {fleetBoard} from './fleet.js'
import {xiangqiBoard} from './xiangqi.js'
import {catalog,create,move,rows,fits} from './duel-rules.js'
import {gameArtworkSvg} from './game-artwork.js'
import {mountUnifiedLobby} from './lobby-v21.js'
import {openRulesModal} from './rules-modal.js'
const $=s=>document.querySelector(s)
function add(parent,tag,text,cls=''){
  const el=document.createElement(tag)
  el.className=cls
  el.textContent=text
  parent.append(el)
  return el
}
function button(parent,text,fn,off=false,cls=''){
  const el=add(parent,'button',text,cls)
  el.type='button'
  el.disabled=off
  el.onclick=fn
  return el
}
function board(stage,g,seat,send){
  stage.replaceChildren()
  const local=seat==null,p=local?g.turn:seat
  const off=!!g.result||g.turn!==p
  if(g.kind==='caro'){
    stage.style.gridTemplateColumns='repeat('+g.size+',minmax(0,1fr))'
    g.board.forEach((x,index)=>{
      const mark=x===null?'':x===g.first?'X':'O'
      const cell=button(stage,mark,()=>send({index}),off||!!mark,mark)
      cell.setAttribute('aria-label',mark||'Ô '+(index+1))
      if(g.line?.includes(index)) cell.classList.add('win')
      if(index===g.last) cell.classList.add('latest')
    })
    return
  }
  if(g.kind==='quan'){
    const grid=add(stage,'div','')
    let selected
    const left=button(stage,'← Trái',()=>send({index:selected,dir:p===0?1:-1}),true)
    const right=button(stage,'Phải →',()=>send({index:selected,dir:p===0?-1:1}),true)
    for(const i of [0,...rows[1],6,...rows[0]]){
      const pit=button(grid,(g.stars.includes(i)?'★ ':'')+g.board[i],()=>{
        grid.querySelector('.win')?.classList.remove('win')
        selected=i
        pit.classList.add('win')
        left.disabled=right.disabled=false
      },off||!rows[p].includes(i)||!g.board[i],i%6?'':'quan')
    }
    return
  }
  const tile=(node,t)=>{
    node.setAttribute('aria-label',t.join(' – '))
    for(const n of t) add(node,'span',n?String.fromCodePoint(0x267f+n):'','pip')
  }
  add(stage,'small','Đối thủ còn '+g.counts[1-p]+' quân')
  const chain=add(stage,'div',g.line.length?'':'Chọn một quân để mở bàn','chain')
  for(const t of g.line) tile(add(chain,'div','','bone'),t)
  const hand=add(stage,'div','','bones')
  const actions=add(stage,'div','','duel-actions')
  let selected
  const ends=[0,1].map(side=>button(actions,side?'Phải →':'← Trái',()=>send({index:selected,side}),true))
  const can=t=>fits(g.line,t,0)||fits(g.line,t,1)
  g.hand.forEach((t,index)=>{
    const bone=button(hand,'',()=>{
      hand.querySelector('.picked')?.classList.remove('picked')
      bone.classList.add('picked')
      selected=index
      ends.forEach((b,side)=>b.disabled=!fits(g.line,t,side))
    },off||!can(t),'bone')
    tile(bone,t)
  })
  button(actions,'Bỏ lượt',()=>send({index:-1}),off||g.hand.some(can))
}

export function localBoard(kind,stage,say){
  const g=create(kind)
  function render(){
    const names=kind==='caro'?['X','O']:['dưới','trên']
    const prefix=kind==='quan'?'Trên '+g.score[1]+' · Dưới '+g.score[0]+' — ':''
    say(prefix+(g.result?(g.result.winner==null?'Hòa':names[g.result.winner]+' thắng!'):'Lượt '+names[g.turn]),!!g.result)
    board(stage,g,null,action=>{move(g,g.turn,action);render()})
  }
  render()
}

const dialog=add(document.body,'dialog','','duel')
dialog.id='duel'
dialog.setAttribute('aria-labelledby','duelTitle')
const header=add(dialog,'header','','ui-lobby')
const title=add(header,'h2','Phòng hai người')
title.id='duelTitle'
let room,ws,retry,tick,locked=false,epoch=0
const uiCache={}
function renderLazy(id,stage,s,act){
  if(uiCache[id]) return uiCache[id](stage,s,act)
  stage.textContent='Đang tải giao diện trò chơi…'
  import(`./games/${id}-ui.js`).then(m=>{
    uiCache[id]=m.render
    if(room&&room.kind===id&&room.g) m.render(stage,room,act)
  }).catch(()=>{stage.textContent='Không tải được giao diện trò chơi.'})
}
const tools=GameUI.toolbar(header,()=>{
  const gid=room?.kind||kind.value
  if(openRulesModal(gid,'quick')) return ''
  return catalog[gid].help
})
const helpIcon=tools.querySelector('[aria-label="Hướng dẫn"]')
if(helpIcon) helpIcon.onclick=()=>openRulesModal(room?.kind||kind.value,'quick')
const error=add(dialog,'output','','duel-error')
error.setAttribute('role','alert')
const main=add(dialog,'div','')
const chatBox=add(dialog,'details','')
add(chatBox,'summary','Trò chuyện')
const log=add(chatBox,'div','','ui-chat-log')
log.id='duelLog'
const form=add(chatBox,'form','')
const field=add(form,'input','')
field.id='duelText'
field.maxLength=180
field.setAttribute('aria-label','Tin nhắn')
add(form,'button','Gửi')
const chat=GameUI.chatControl({messages:'#duelLog',input:'#duelText',open:()=>chatBox.open=true,close:()=>chatBox.open=false})
tools.prepend(chat.trigger)
form.onsubmit=async e=>{
  e.preventDefault()
  if(await act('chat',{text:field.value})) field.value=''
}
function stop(){
  epoch++
  clearTimeout(retry)
  clearInterval(tick)
  if(ws){ws.onclose=null;ws.close();ws=null}
}
dialog.onclose=()=>{stop();room=null;field.value='';chatBox.open=false}
function storageKey(){return 'duel.'+window.me?.()?.id}
const kind=document.createElement('select')
kind.setAttribute('aria-label','Trò chơi')
for(const [id,g] of Object.entries(catalog)) kind.add(new Option(g.name,id))
const launch=add(document.createElement('div'),'section','','duel-launch')
launch.innerHTML='<div><b>Sảnh Đa Trò Chơi (24 trò online)</b><small>Board Game · Game bài · Tương tác nhóm · Vật lý · Chọn trò để tạo hoặc vào phòng ngay</small></div>'
$('#yard').after(launch)
button(launch,'Tạo / vào phòng',()=>openDuel('xiangqi'),false,'primary')
const detailDialog=add(document.body,'dialog','','game-detail-dialog')
detailDialog.id='gameDetailDialog'
detailDialog.setAttribute('aria-labelledby','gameDetailTitle')
const detailHead=add(detailDialog,'header','','ui-lobby')
const detailTitle=add(detailHead,'h2','')
detailTitle.id='gameDetailTitle'
const detailClose=button(detailHead,'×',()=>detailDialog.close(),false,'ui-icon')
detailClose.setAttribute('aria-label','Đóng')
const detailBody=add(detailDialog,'div','','game-detail-body')
const detailActions=add(detailDialog,'footer','','game-detail-actions')

function openGameDetail(id){
  const m=catalog[id]
  if(!m) return openDuel(id)
  detailTitle.textContent=m.name
  detailBody.replaceChildren()
  const artWrap=add(detailBody,'div','','game-detail-art')
  artWrap.innerHTML=gameArtworkSvg(id)
  const metaRow=add(detailBody,'div','','game-detail-meta')
  add(metaRow,'span',m.min===m.max?`${m.min} người chơi`:`${m.min}–${m.max} người chơi`,'gd-badge')
  add(metaRow,'span','Online · Phòng riêng & công khai','gd-badge')
  if(['caro','quan'].includes(id)) add(metaRow,'span','Hỗ trợ cùng thiết bị','gd-badge')
  add(detailBody,'p',m.help,'game-detail-help')
  detailActions.replaceChildren()
  button(detailActions,'Chơi Online · Tạo / vào phòng',()=>{detailDialog.close();openDuel(id)},false,'primary')
  if(['caro','quan'].includes(id)){
    button(detailActions,'Chơi cùng thiết bị',()=>{
      detailDialog.close()
      const idx=id==='quan'?0:1
      document.querySelectorAll('#yard button')[idx]?.click()
    },false,'secondary')
  }
  button(detailActions,'Đóng',()=>detailDialog.close(),false,'secondary')
  detailDialog.showModal()
}

const catLabels={board:'Board Game',card:'Game bài',party:'Tương tác nhóm',casual:'Dân gian',physics:'Mô phỏng vật lý'}
const hubGrid=add(launch,'div','','hub-catalog')
for(const [catKey,catTitle] of Object.entries(catLabels)){
  const entries=Object.entries(catalog).filter(([,m])=>(m.category||'board')===catKey)
  if(!entries.length) continue
  const grp=add(hubGrid,'div','','hub-cat')
  add(grp,'small',catTitle)
  const row=add(grp,'div','','hub-cat-row')
  for(const [id,m] of entries){
    const playersTag=m.min===m.max?`${m.min} người`:`${m.min}–${m.max} người`
    const b=button(row,'',()=>openGameDetail(id),false,'hub-game-btn')
    const art=add(b,'span','','hub-art-wrap')
    art.innerHTML=gameArtworkSvg(id)
    const info=add(b,'span','','hub-card-info')
    add(info,'b',m.name)
    add(info,'small',`${playersTag} · Online`)
  }
}
mountUnifiedLobby({openDuel})

export function openDuel(id){
  $('#yardGame').close()
  stop()
  room=null
  error.textContent=''
  title.textContent='Phòng hai người'
  chat.trigger.hidden=chatBox.hidden=true
  main.replaceChildren()
  kind.value=id
  main.append(kind)
  const sizes=add(main,'select','')
  sizes.setAttribute('aria-label','Cỡ bàn')
  for(const n of [10,12,15]) sizes.add(new Option(n+' × '+n,n))
  const visibility=add(main,'select','')
  visibility.setAttribute('aria-label','Quyền riêng tư')
  visibility.add(new Option('Riêng tư · mời bằng mã hoặc liên kết','private'))
  visibility.add(new Option('Công khai · hiện trên danh sách','public'))
  const help=add(main,'p','')
  kind.onchange=()=>{
    sizes.hidden=kind.value!=='caro'
    help.textContent=catalog[kind.value].help
    main.querySelectorAll('details').forEach(d=>d.open=false)
  }
  kind.onchange()
  add(main,'p','60 giây mỗi lượt. Mất kết nối vẫn tính giờ. Thắng ván từ 8 lượt và 60 giây được 5 xu ảo, tối đa 5 lần và một lần mỗi đối thủ trong 24 giờ. Không thưởng khi bỏ cuộc hoặc hết giờ.')
  const actions=add(main,'div','','duel-actions')
  button(actions,'Tạo phòng',()=>request('new',{kind:kind.value,size:Number(sizes.value),public:visibility.value==='public'}),false,'primary')
  const last=sessionStorage.getItem(storageKey())
  if(last) button(actions,'Trở lại '+last,()=>request(last))
  const join=add(main,'div','','duel-actions')
  const code=add(join,'input','')
  code.placeholder='Mã phòng 12 ký tự'
  code.setAttribute('aria-label','Mã phòng')
  code.maxLength=12
  button(join,'Vào phòng',()=>request(code.value.trim().toUpperCase(),{type:'join'}))
  button(main,'Đóng',()=>dialog.close())
  for(const page of ['open','ranking']){
    const section=add(main,'details','')
    add(section,'summary',page==='open'?'Phòng công khai':'Xếp hạng theo số ván thắng')
    const controls=add(section,'div','','duel-actions')
    const days=add(controls,'select','')
    days.setAttribute('aria-label','Thời gian xếp hạng')
    days.hidden=page==='open'
    for(const [label,n] of [['Toàn thời gian',0],['7 ngày',7],['30 ngày',30]])days.add(new Option(label,n))
    const list=add(section,'div','')
    let seq=0
    async function refresh(){
      const version=++seq
      list.textContent='Đang tải…'
      try{
        const res=await fetch('/api/duels/'+page+'?game='+kind.value+'&days='+days.value)
        if(!res.ok)throw Error()
        const data=await res.json()
        if(version!==seq)return
        list.textContent=data.length?'':page==='open'?'Chưa có phòng đang chờ.':'Chưa có trận kết thúc.'
        data.forEach((r,i)=>{
          if(page==='open'){
            const row=add(list,'div','','duel-actions')
            add(row,'b',r.username)
            button(row,'Vào '+r.code,()=>request(r.code,{type:'join'}))
          }else add(list,'p',(i+1)+'. '+r.username+' · '+r.wins+' thắng · '+r.draws+' hòa · '+r.games+' ván')
        })
      }catch{list.textContent='Không tải được dữ liệu.'}
    }
    button(controls,'Làm mới',refresh)
    days.onchange=refresh
    section.ontoggle=()=>{if(section.open)refresh()}
  }
  const history=add(main,'details','')
  add(history,'summary','20 ván gần nhất')
  const list=add(history,'div','')
  history.ontoggle=async()=>{
    if(!history.open)return
    try{
      const res=await fetch('/api/duels/history')
      if(!res.ok)throw Error()
      const games=await res.json()
      list.replaceChildren()
      if(!games.length) list.textContent='Chưa có ván nào.'
      for(const row of games){
        const label={win:'Thắng',loss:'Thua',draw:'Hòa'}[row.outcome]
        add(list,'p',catalog[row.game].name+' · '+row.username+' · '+label+' · '+row.points+' điểm · +'+row.gain+' xu')
      }
    }catch{list.textContent='Không tải được lịch sử.'}
  }
  if(!dialog.open) dialog.showModal()
}
window.addEventListener('join-duel',event=>{
  openDuel('domino')
  request(event.detail,{type:'join'})
})
window.openDuelAndCreate=async (id,opts={})=>{
  openDuel(id)
  return request('new',{kind:id,size:Number(opts.size||15),public:opts.public!==false})
}
function act(type,extra={}){
  const actionId=crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2,10)}`
  return request(room.code,{type,rev:room.rev,expectedVersion:room.stateVersion??room.rev,matchId:room.matchId||room.match||undefined,phaseId:room.phaseId||undefined,actionId,...extra})
}
async function request(code,body){
  if(locked) return false
  if(code!=='new'&&!/^[A-F0-9]{12}$/.test(code)){error.textContent='Mã phòng không hợp lệ';return false}
  const token=epoch
  locked=true
  error.textContent=''
  try{
    const res=await fetch('/api/duels/'+code,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
    const data=await res.json()
    if(token!==epoch) return false
    if(!res.ok) throw Error(data.error||'Không thể vào phòng')
    if(body?.type==='leave'){
      sessionStorage.removeItem(storageKey())
      dialog.close()
      return true
    }
    const first=!room
    update(data)
    if(first){sessionStorage.setItem(storageKey(),data.code);connect()}
    return true
  } catch(e){if(token===epoch) error.textContent=e.message;return false}
  finally {locked=false}
}
let backoffMs=1000
function connect(){
  const token=epoch
  ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/duels/'+room.code)
  ws.onopen=()=>{
    backoffMs=1000
    if(room?.code&&token===epoch){
      fetch('/api/duels/'+room.code).then(r=>r.ok?r.json():null).then(d=>{if(d&&token===epoch)update(d)}).catch(()=>{})
    }
  }
  ws.onmessage=e=>{
    if(token!==epoch)return
    error.textContent=''
    update(JSON.parse(e.data))
  }
  ws.onclose=e=>{
    if(epoch!==token)return
    if(e.code===1000){
      sessionStorage.removeItem(storageKey())
      dialog.close()
      return
    }
    error.textContent='Mất kết nối · Đang kết nối lại…'
    const delay=backoffMs
    backoffMs=Math.min(8000,backoffMs*2)
    retry=setTimeout(connect,delay)
  }
}
function update(s){
  if(room&&s.rev<=room.rev)return
  const onlyChat=room&&s.actionRev===room.actionRev
  room=s
  const {g,seat:p,players,ready}=s
  chatBox.hidden=chat.trigger.hidden=false
  log.replaceChildren()
  for(const m of s.chat) add(log,'p',players[m.p].name+' · '+m.text)
  log.scrollTop=log.scrollHeight
  if(onlyChat)return
  clearInterval(tick)
  main.replaceChildren()
  title.textContent=catalog[s.kind].name
  const bar=add(main,'div','','duel-actions')
  add(bar,'b',s.code)
  button(bar,'Chép mã',async()=>{
    try{await navigator.clipboard.writeText(s.code);error.textContent='Đã chép mã để gửi cho bạn.'}
    catch{error.textContent='Gửi mã '+s.code+' cho bạn để vào phòng.'}
  })
  if(!g)button(bar,'Chép liên kết',async()=>{
    const link=location.origin+'/?duel='+s.code
    try{await navigator.clipboard.writeText(link);error.textContent='Đã chép liên kết mời.'}
    catch{error.textContent=link}
  })
  button(bar,'Thu gọn',()=>dialog.close())
  const meta=catalog[s.kind]||{min:2,max:2}
  if(!g&&p===0&&players.length<meta.max){
    const friends=add(main,'div','','duel-actions')
    button(bar,'Mời bạn',async()=>{
      try{
        const res=await fetch('/api/friends')
        if(!res.ok)throw Error()
        const data=await res.json()
        friends.replaceChildren()
        if(!data.friends.length) friends.textContent='Chưa có bạn bè. Bạn có thể gửi mã phòng.'
        for(const user of data.friends)button(friends,user.displayName||user.username,async()=>{
          if(await act('invite',{target:user.id}))error.textContent='Đã gửi lời mời.'
        })
      }catch{error.textContent='Không tải được danh sách bạn bè.'}
    })
  }
  const playersBox=add(main,'div','','duel-players')
  const slots=Math.max(players.length,Math.min(meta.min||2,2))
  for(let i=0;i<slots;i++){
    const player=add(playersBox,'div','',g&&!g.result&&g.turn===i?'active':'')
    add(player,'b',(players[i]?.name||'Chờ người chơi')+(i===p?' (bạn)':''))
    const side=s.kind==='quan'?(i?'Trên':'Dưới'):s.kind==='caro'?(i===g?.first?'X':'O'):s.kind==='xiangqi'?(i===g?.first?'Đỏ':'Đen'):''
    add(player,'small',!g?(ready[i]?'Sẵn sàng':i?'Khách':'Chủ phòng'):(side?side+' · ':'')+(g.score?.[i]??0)+' điểm'+(g.result&&ready[i]?' · Sẵn sàng':''))
  }
  const playing=g&&!g.result
  if(g){
    const output=add(main,'output','')
    if(playing){
      const end=performance.now()+s.deadline-s.now
      const label=g.deploy?'Xếp tàu':meta.anyTurn?'Đang diễn ra':(g.turn===p?'Lượt bạn':'Lượt '+(players[g.turn]?.name||'đối thủ'))
      const refresh=()=>GameUI.status(output,label+' · '+Math.max(0,Math.ceil((end-performance.now())/1000))+' giây')
      refresh()
      tick=setInterval(refresh,1000)
    } else {
      const w=g.result.winner
      const result=w==null?'Hòa':Array.isArray(w)?w.map(i=>players[i]?.name||('#'+(i+1))).join(', ')+' thắng':(players[w]?.name||'Người chơi')+' thắng'
      GameUI.status(output,result+' · '+g.result.reason+(s.pending?' · Đang lưu…':(s.gain?.[p]?' · +'+s.gain[p]+' xu':'')),true)
      if(s.gain?.[p]) fetch('/api/me').then(r=>r.json()).then(d=>{if(d.user?.id===me().id)showCoinBalance(d.user.coins)}).catch(()=>{})
    }
    const stageClass=({caro:'g1',quan:'g0',domino:'domino',fleet:'fleet',xiangqi:'xiangqi'})[s.kind]||('hub-game hub-'+s.kind)
    const stage=add(main,'div','','stage '+stageClass)
    if(g.kind==='fleet') fleetBoard(stage,s,act)
    else if(g.kind==='xiangqi') xiangqiBoard(stage,g,p,a=>act('move',a))
    else if(['caro','quan','domino'].includes(g.kind)) board(stage,g,p,a=>act('move',a))
    else renderLazy(g.kind,stage,s,act)
  }
  const actions=add(main,'div','','duel-actions')
  if(playing){
    if(!g.deploy&&players.length===2) button(actions,s.draw===p?'Hủy đề nghị hòa':s.draw===1-p?'Đồng ý hòa':'Đề nghị hòa',()=>act('draw'))
    button(actions,players.length===1?'Dừng ván':'Đầu hàng',()=>{if(confirm(players.length===1?'Dừng ván hiện tại?':'Đầu hàng và nhận thua?'))act('resign')})
  } else {
    button(actions,ready[p]?'Hủy sẵn sàng':g?'Tái đấu':'Sẵn sàng',()=>act('ready'),!!s.pending,'primary')
    if(p===0) button(actions,'Bắt đầu',()=>act('start'),players.length<(meta.min||2)||!ready.every(Boolean))
    button(actions,'Rời phòng',()=>act('leave'))
  }
}

const invited=new URLSearchParams(location.search).get('duel')
if(/^[A-F0-9]{12}$/.test(invited)){
  const entry=button(launch,'Vào phòng '+invited,()=>{
    openDuel('domino')
    request(invited,{type:'join'})
  })
  launch.prepend(entry)
}

const suits=['♠','♥','♦','♣'];
const values=['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
let hand=[];
let preferredHandOrder=null,preferredHandRoomId=null,preferredHandRoundId=null;
function handCardKey(card){return `${card.value}|${card.suit}`}
function sortHandCards(cards){const suitOrder={'♠':0,'♣':1,'♦':2,'♥':3};return [...cards].sort((a,b)=>values.indexOf(a.value)-values.indexOf(b.value)||(suitOrder[a.suit]??9)-(suitOrder[b.suit]??9))}
function applyPreferredHandOrder(cards,room){
  if(!Array.isArray(cards))return cards;
  if(preferredHandRoomId!==room?.roomId||preferredHandRoundId!==(room?.roundId??null)){preferredHandOrder=null;preferredHandRoomId=room?.roomId||null;preferredHandRoundId=room?.roundId??null}
  if(!preferredHandOrder)return sortHandCards(cards);
  const positions=new Map(preferredHandOrder.map((key,index)=>[key,index]));
  return cards.map((card,index)=>({card,index,position:positions.get(handCardKey(card))??Number.MAX_SAFE_INTEGER}))
    .sort((a,b)=>a.position-b.position||a.index-b.index).map(item=>item.card);
}
let lastCombination=null;
const views=['rooms','chess','online','offline','taixiu','players','profile','leaderboard','missions','events','collection','admin','lobby'];let currentRoom=null;let roomSocket=null;let roomReconnectAttempts=0,roomReconnectTimer=null,roomHeartbeat=null,roomPongTimer=null,latestStateVersion=0,roomRestoreAttempts=0,roomRestoreTimer=null,roomRestoreInFlight=false,roomReconnectWarningShown=false;let chatToastTimer=null,lastChatMessageId=null,lastChatRoomId=null;
const modules = {chess:()=>import('/chess/client.js')};
let mountedGame, moduleRequest=0;
async function switchModule(name){
  if(name==='players'){
    window.refreshFriends?.().catch(()=>notify('Không tải được danh sách bạn bè.'))
    window.refreshInvitations?.()
  }
  const token=++moduleRequest;
  mountedGame?.();mountedGame=null;
  if(!currentUser||!Object.hasOwn(modules,name))return;
  try{
    const module=await modules[name]();
    if(token===moduleRequest)mountedGame=module.mount(document.getElementById(name+'View'),currentUser,showView)
  }catch(e){console.error(e);notify('Không mở được trò chơi. Hãy tải lại trang.')}
}
function showView(name,{updateUrl=true}={}){if(name!=='table'&&document.body.dataset.view==='table'){window.stopPractice?.()}if(name==='table'&&document.body.dataset.view!=='table')setChatCollapsed(true);if(!views.includes(name)&&name!=='table')name='rooms';const profileGroup=['profile','missions','events','collection'];document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.view===name||(profileGroup.includes(name)&&t.dataset.view==='profile')||name==='lobby'&&t.dataset.view==='rooms'||name==='table'&&t.dataset.view==='online'));views.forEach(v=>document.querySelector('#'+v+'View')?.classList.toggle('hidden',v!==name));document.querySelector('#tableView').classList.toggle('hidden',name!=='table');document.querySelector('.bottom-panel').classList.toggle('hidden',name!=='table');document.querySelectorAll('[data-mobile-view]').forEach(button=>button.classList.toggle('active',button.dataset.mobileView===(name==='lobby'?'rooms':name==='table'?'online':profileGroup.includes(name)?'profile':name)));document.body.dataset.view=name;if(updateUrl){const route=name==='lobby'&&currentRoom?.roomId?`room/${encodeURIComponent(currentRoom.roomId)}`:name==='table'&&currentRoom?.roomId?`game/${encodeURIComponent(currentRoom.roomId)}`:name==='table'?'practice':name;const hash='#/'+route;if(location.hash!==hash)history.pushState({view:name,roomId:currentRoom?.roomId||null},'',hash)}switchModule(name)}
function routeFromLocation(){const parts=decodeURIComponent(location.hash.replace(/^#\/?/,'')).split('/');let view=parts[0];if(view==='room')view='lobby';else if(view==='game'||view==='practice')view='table';if(!views.includes(view)&&view!=='table')view='rooms';if(view==='admin'&&!adminTab?.classList.contains('hidden'))window.refreshAdmin?.();const expected=view==='lobby'?'waiting':view==='table'?'playing':null;if(expected&&currentRoom&&currentRoom.roomId===parts[1]&&currentRoom.status===expected){showView(view,{updateUrl:false});return}if(expected&&currentRoom?.status===expected){showView(view,{updateUrl:false});return}if(view==='table'&&currentRoom?.roomId==='OFFLINE'){showView(view,{updateUrl:false});return}if(view==='admin'&&adminTab?.classList.contains('hidden'))view='rooms';showView(view,{updateUrl:false})}
// Delegate navigation so layout changes/re-rendered controls keep working.
document.addEventListener('click',event=>{const control=event.target.closest('.tab[data-view],[data-view-target],[data-mobile-view]');if(!control||control.disabled)return;const view=control.dataset.view||control.dataset.viewTarget||control.dataset.mobileView;if(!view)return;event.preventDefault();showView(view)});
window.addEventListener('popstate',routeFromLocation);window.addEventListener('hashchange',routeFromLocation);
function setupOnlineRoomLayouts(){const page=document.querySelector('#onlineView');if(!page||page.querySelector('#onlineRoomsLayout'))return;const existing=[...page.children],home=document.createElement('section'),rooms=document.createElement('div'),create=document.createElement('div'),actions=document.createElement('div'),title=document.createElement('div'),createTitle=document.createElement('div'),roomBack=document.createElement('button'),createBack=document.createElement('button'),openRooms=document.createElement('button'),openCreate=document.createElement('button'),config=existing.find(node=>node.querySelector('#gameSelect')),actionCards=existing.find(node=>node.querySelector('#createRoom')),filters=existing.find(node=>node.classList.contains('room-filters')),roomList=document.querySelector('#roomsList'),loadMore=document.querySelector('#loadMoreRooms'),createCard=document.querySelector('#createRoom'),joinCard=document.querySelector('#joinRoom');home.className='online-landing';home.id='onlineLanding';home.innerHTML='<h2>Chơi online</h2>';actions.className='online-entry-actions';for(const [button,id,label,description,icon] of [[openRooms,'openAvailableRooms','Vào phòng chơi có sẵn','Xem danh sách bàn đang chờ và chọn phòng để tham gia','♧'],[openCreate,'openCreateRoom','Tạo phòng mới','Chọn trò chơi, số ghế và thiết lập phòng riêng','＋']]){button.type='button';button.className='online-entry-primary';button.id=id;button.innerHTML=`<span class="online-entry-icon" aria-hidden="true">${icon}</span><span><b>${label}</b><small>${description}</small></span><span class="online-entry-arrow" aria-hidden="true">→</span>`;actions.append(button)}home.append(actions);rooms.className='online-rooms-layout hidden';rooms.id='onlineRoomsLayout';create.className='online-create-layout hidden';create.id='onlineCreateLayout';for(const [element,id,label] of [[title,'onlineRoomsHeading','Các phòng đang mở'],[createTitle,'onlineCreateHeading','Tạo phòng mới']]){element.className='online-rooms-heading';const back=element===title?roomBack:createBack;back.type='button';back.className='online-back-button';back.innerHTML='← <span>Quay lại Chơi online</span>';back.id=element===title?'onlineRoomsBack':'onlineCreateBack';const heading=document.createElement('div');heading.id=id;heading.className='online-layout-title';heading.innerHTML=`<p class="section-kicker">CHƠI ONLINE</p><h2>${label}</h2>`;element.append(back,heading)}rooms.append(title);if(actionCards){actionCards.className='online-list-actions';if(joinCard)actionCards.append(joinCard);rooms.append(actionCards)}if(filters)rooms.append(filters);if(roomList)rooms.append(roomList);if(loadMore)rooms.append(loadMore);create.append(createTitle);if(config){const kicker=config.querySelector('.section-kicker'),heading=config.querySelector('h2'),description=config.querySelector('.muted');if(kicker)kicker.textContent='CHƠI ONLINE · CẤU HÌNH PHÒNG';if(heading)heading.textContent='Thiết lập bàn chơi';if(description)description.textContent='Chọn luật chơi, số ghế và quyền riêng tư trước khi tạo phòng.';create.append(config)}if(createCard)create.append(createCard);page.replaceChildren(home,rooms,create);const showLayout=layout=>{home.classList.add('hidden');rooms.classList.toggle('hidden',layout!=='rooms');create.classList.toggle('hidden',layout!=='create');if(layout==='rooms')refreshRooms();page.scrollIntoView({block:'start',behavior:'smooth'})},showLanding=()=>{rooms.classList.add('hidden');create.classList.add('hidden');home.classList.remove('hidden')};openRooms.addEventListener('click',()=>showLayout('rooms'));openCreate.addEventListener('click',()=>showLayout('create'));roomBack.addEventListener('click',showLanding);createBack.addEventListener('click',showLanding);document.querySelector('button.tab[data-view="online"]')?.addEventListener('click',showLanding);document.querySelector('[data-mobile-view="online"]')?.addEventListener('click',showLanding)
  document.querySelectorAll('.game-tile[data-game] button').forEach(button => {
    button.addEventListener('click', () => {
      const tile = button.closest('.game-tile');
      const game = tile.dataset.game;
      const name = tile.querySelector('h3').textContent;
      const practice = button.dataset.viewTarget === 'offline';
      const select = document.querySelector(practice ? '#offlineGameSelect' : '#gameSelect');
      select.value = game;
      select.dispatchEvent(new Event('change'));
      if (practice) {
        document.querySelector('#offlineView h2').textContent = name;
      } else {
        showLanding();
        home.querySelector('h2').textContent = name;
        document.querySelector('#roomGameFilter').value = game;
        document.querySelector('#roomSearch').value = '';
      }
    });
  });
  document.querySelector('#offlineGameSelect').addEventListener('change', event => {
    document.querySelector('#offlineView h2').textContent = event.target.selectedOptions[0].textContent;
  });
  document.querySelector('.tab[data-view=online]').addEventListener('click', () => {
    home.querySelector('h2').textContent = 'Chơi online';
    document.querySelector('#roomGameFilter').value = 'all';
  });
}setupOnlineRoomLayouts();
const gameSelect=document.querySelector('#gameSelect'),playerSlots=document.querySelector('#playerSlots');function syncRoomPlayerSlots(){const five=playerSlots?.querySelector('option[value="5"]');if(!five)return;const sam=gameSelect.value==='sam';five.disabled=!sam;five.hidden=!sam;if(!sam&&playerSlots.value==='5')playerSlots.value='4'}gameSelect?.addEventListener('change',syncRoomPlayerSlots);syncRoomPlayerSlots();
async function apiRoom(path,body){const r=await fetch('/api/rooms'+path,{method:body?'POST':'GET',credentials:'same-origin',headers:{'content-type':'application/json'},body:body?JSON.stringify(body):undefined});const d=await r.json();if(!r.ok){const error=Error(d.error||'Không thể kết nối phòng');error.status=r.status;throw error}return d}
async function apiRoomAction(path,body){if(!currentRoom?.matchId)throw new Error('Không xác định được ván hiện tại. Hãy đồng bộ lại bàn.');const bytes=crypto.getRandomValues(new Uint8Array(16)),actionId=crypto.randomUUID?crypto.randomUUID():[...bytes].map(value=>value.toString(16).padStart(2,'0')).join(''),payload=JSON.stringify(body),url='/api/rooms'+path,headers={'content-type':'application/json','x-action-id':actionId,'x-match-id':currentRoom.matchId};let lastError;for(let attempt=0;attempt<3;attempt++){try{const response=await fetch(url,{method:'POST',credentials:'same-origin',headers,body:payload}),data=await response.json();if(!response.ok){const error=Error(data.error||'Không thể gửi thao tác.');error.status=response.status;throw error}return data}catch(error){lastError=error;if(error.status||attempt===2)throw error;await new Promise(resolve=>setTimeout(resolve,300*(attempt+1)))}}throw lastError}
let currentUser=null,currentOpeningCard=null,lobbySocket=null,lobbyReconnectTimer=null,lobbyHeartbeat=null,lobbyPongTimer=null,lobbyReconnectAttempts=0,lobbyRefreshTimer=null;function me(){return currentUser||{}}function showCoinBalance(value){const text=`${(Number(value)||0).toLocaleString('vi-VN')} xu \u1ea3o`;for(const id of ['#coinBalance','#tableCoinBalance']){const node=document.querySelector(id);if(node)node.textContent=text}}window.showCoinBalance=showCoinBalance;async function checkWelcomeGift(user){try{const response=await fetch('/api/welcome-gift',{credentials:'same-origin'});if(!response.ok)return;const data=await response.json();if(!data.available)return;document.querySelector('#welcomeGiftName').textContent=user?.username||'';document.querySelector('#welcomeGiftDialog').showModal()}catch{}}

function acceptState(d){if(d.room?.players){d.room.samDecision=d.samDecision??null;if(typeof d.room.stateVersion==='number'&&d.room.stateVersion<latestStateVersion)return;latestStateVersion=d.room.stateVersion||latestStateVersion;if(d.room.status==='closed'){currentRoom=null;disconnectRoomSocket();sessionStorage.removeItem('samRoomId');showView('rooms');refreshRooms();notify('Phòng đã đóng.');return}currentRoom=d.room;renderTableChat(d.room);currentOpeningCard=d.openingCard||null;if(d.room.status==='waiting'){renderLobby(d.room);showView('lobby')}else{if(d.hand)hand=applyPreferredHandOrder(d.hand,d.room);renderHand();renderServerTable(d.room);showView('table')}}}
function clearRoomSocketTimers(){clearTimeout(roomReconnectTimer);clearInterval(roomHeartbeat);clearTimeout(roomPongTimer);roomReconnectTimer=null;roomHeartbeat=null;roomPongTimer=null}
function disconnectRoomSocket(){clearRoomSocketTimers();clearTimeout(roomRestoreTimer);roomRestoreTimer=null;roomReconnectAttempts=0;const socket=roomSocket;roomSocket=null;if(socket)socket.close()}
function setChatCollapsed(collapsed){const panel=document.querySelector('#tableChat');if(!panel)return;panel.classList.toggle('is-collapsed',collapsed);document.querySelector('#chatCollapse')?.setAttribute('aria-expanded',String(!collapsed));document.querySelector('#chatRestore')?.setAttribute('aria-expanded',String(!collapsed));if(!collapsed){clearTimeout(chatToastTimer);document.querySelector('#chatToast')?.classList.add('hidden');document.querySelector('#chatUnread')?.classList.add('hidden')}}
document.querySelector('#chatCollapse')?.addEventListener('click',()=>setChatCollapsed(true));document.querySelector('#chatRestore')?.addEventListener('click',()=>setChatCollapsed(false));
function renderTableChat(room){const panel=document.querySelector('#tableChat'),list=document.querySelector('#chatMessages');if(!list)return;if(panel)panel.hidden=!room||room.roomId==='OFFLINE';const messages=room?.chatMessages||[];const latest=messages.at(-1);const sameRoom=lastChatRoomId===room?.roomId;if(!sameRoom){lastChatRoomId=room?.roomId||null;lastChatMessageId=latest?.id||null;clearTimeout(chatToastTimer);document.querySelector('#chatToast')?.classList.add('hidden')}else if(latest?.id&&latest.id!==lastChatMessageId){lastChatMessageId=latest.id;if(panel?.classList.contains('is-collapsed')&&String(latest.playerId)!==String(me().id)){const toast=document.querySelector('#chatToast'),badge=document.querySelector('#chatUnread');if(toast){const preview=latest.type==='reaction'?latest.emoji:latest.text;toast.textContent=`${latest.name||'Ng\u01b0\u1eddi ch\u01a1i'}: ${preview}`;toast.classList.remove('hidden');badge?.classList.remove('hidden');clearTimeout(chatToastTimer);chatToastTimer=window.setTimeout(()=>{toast.classList.add('hidden');badge?.classList.add('hidden')},4200)}}}const prior=list.scrollHeight-list.scrollTop-list.clientHeight<48;list.replaceChildren();for(const message of messages){const row=document.createElement('div');row.className=message.type==='reaction'?'chat-line chat-reaction':'chat-line';const who=document.createElement('b');who.textContent=message.name||'Ng\u01b0\u1eddi ch\u01a1i';row.append(who);const content=document.createElement('span');content.textContent=message.type==='reaction'?message.emoji:message.text;row.append(content);list.append(row)}if(prior)list.scrollTop=list.scrollHeight;}
function connectRoomSocket(room){const roomId=room.roomId;if(!roomId||roomId==='OFFLINE')return;if(roomSocket?.datasetRoomId!==roomId)latestStateVersion=0;sessionStorage.setItem('samRoomId',roomId);if(roomSocket&&roomSocket.readyState<=1&&roomSocket.datasetRoomId===roomId)return;clearRoomSocketTimers();if(roomSocket){const previous=roomSocket;roomSocket=null;previous.close()}const socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/rooms/'+encodeURIComponent(roomId)+'/socket');socket.datasetRoomId=roomId;roomSocket=socket;socket.onmessage=event=>{if(event.data==='pong'){clearTimeout(roomPongTimer);roomPongTimer=null;return}try{const data=JSON.parse(event.data);if(data.type==='room-removed'&&currentRoom?.roomId===roomId){currentRoom=null;disconnectRoomSocket();sessionStorage.removeItem('samRoomId');showView('rooms');notify(data.reason==='kicked'?'Ch\u1ee7 ph\u00f2ng \u0111\u00e3 m\u1eddi b\u1ea1n r\u1eddi ph\u00f2ng.':'B\u1ea1n \u0111\u00e3 r\u1eddi ph\u00f2ng.');refreshRooms();return}acceptState(data)}catch{notify('Received invalid room data.')}};socket.onopen=()=>{if(roomSocket!==socket)return;roomReconnectAttempts=0;roomReconnectWarningShown=false;clearTimeout(roomReconnectTimer);roomHeartbeat=setInterval(()=>{if(roomSocket!==socket||socket.readyState!==WebSocket.OPEN)return;socket.send('ping');clearTimeout(roomPongTimer);roomPongTimer=setTimeout(()=>socket.close(),10000)},25000);loadState().catch(error=>{notify(error.message);if(![401,403,404,410].includes(error.status))restoreRoom()})};socket.onclose=()=>{if(roomSocket!==socket)return;roomSocket=null;clearInterval(roomHeartbeat);roomHeartbeat=null;clearTimeout(roomPongTimer);roomPongTimer=null;if(currentRoom?.roomId!==roomId||roomId==='OFFLINE')return;if(!roomReconnectWarningShown){roomReconnectWarningShown=true;notify('Đang thử khôi phục kết nối phòng. Trạng thái ván được giữ trên máy chủ.')}const delay=Math.min(30000,1000*2**Math.min(roomReconnectAttempts,5));roomReconnectAttempts++;roomReconnectTimer=setTimeout(()=>{if(currentRoom?.roomId===roomId)connectRoomSocket(room)},delay*(0.75+Math.random()*0.5))}}
function updateReconnectCountdowns(){document.querySelectorAll('[data-reconnect-until]').forEach(element=>{const deadline=Number(element.dataset.reconnectUntil);if(!deadline)return;const serverNow=Number(element.dataset.reconnectServerNow)||Date.now(),receivedAt=Number(element.dataset.reconnectReceivedAt)||Date.now(),remaining=Math.max(0,Math.ceil((deadline-serverNow-(Date.now()-receivedAt))/1000));element.textContent=element.dataset.reconnectLabel==='lobby'?`M\u1ea5t k\u1ebft n\u1ed1i \u00b7 c\u00f2n ${remaining}s`:`M\u1ea5t k\u1ebft n\u1ed1i \u00b7 ${remaining}s`})}window.setInterval(updateReconnectCountdowns,1000);
function lobby(room){renderLobby(room);showView('lobby');connectRoomSocket(room)}
window.enterCardLobby=lobby;
window.joinCardRoomByCode=async code=>{const d=await apiRoom('/'+encodeURIComponent(code)+'/join',{});lobby(d.room)};
function renderLobby(room){
  currentRoom=room;
  document.querySelector('#closeRoom').classList.toggle('hidden',String(room.owner)!==String(me().id));
  document.querySelector('#lobbyCode').textContent=room.roomId+(room.stake?` · CƯỢC ${room.stake} XU ẢO/NGƯỜI`:' · KHÔNG CƯỢC');
  document.querySelector('#lobbyTitle').textContent=room.name;
  document.querySelector('#lobbyTitle').dataset.gameType=room.gameType||'sam';
  const list=document.querySelector('#lobbyPlayers');list.replaceChildren();
  for(const player of room.players){
    const row=document.createElement('div'),icon=document.createElement('span'),details=document.createElement('div'),name=document.createElement('b'),status=document.createElement('small');
    row.className='room-row';icon.className='room-icon';icon.textContent='\u2660';name.textContent=player.name;
    const isMe=String(player.id)===String(me().id);
    status.textContent=!player.connected?(player.reconnectUntil?`M\u1ea5t k\u1ebft n\u1ed1i \u00b7 c\u00f2n ${Math.max(0,Math.ceil((player.reconnectUntil-room.serverNow)/1000))} gi\u00e2y`:'\u0110ang m\u1ea5t k\u1ebft n\u1ed1i'):player.ready?'\u0110\u00e3 s\u1eb5n s\u00e0ng':isMe?'B\u1ea1n \u00b7 \u0110\u00e3 k\u1ebft n\u1ed1i \u00b7 Ch\u01b0a s\u1eb5n s\u00e0ng':'\u0110\u00e3 k\u1ebft n\u1ed1i \u00b7 Ch\u01b0a s\u1eb5n s\u00e0ng';
    status.dataset.ready=String(!!player.ready);status.dataset.reconnectUntil=player.reconnectUntil||'';status.dataset.reconnectServerNow=room.serverNow||Date.now();status.dataset.reconnectReceivedAt=Date.now();status.dataset.reconnectLabel='lobby';details.append(name,status);row.append(icon,details);
    if(String(room.owner)===String(me().id)&&!isMe){
      const actions=document.createElement('div');actions.className='room-row-actions';
      const transfer=document.createElement('button');transfer.className='join-btn';transfer.textContent='Chuy\u1ec3n ch\u1ee7';transfer.disabled=!player.connected;transfer.onclick=async()=>{try{const d=await apiRoom('/'+room.roomId+'/transfer-host',{playerId:player.id});acceptState(d)}catch(error){notify(error.message)}};actions.append(transfer);
      const kick=document.createElement('button');kick.className='join-btn';kick.textContent='Lo\u1ea1i';kick.onclick=async()=>{const ok=await confirmRoomAction(room,{title:'Lo\u1ea1i ng\u01b0\u1eddi ch\u01a1i?',message:'M\u1eddi '+player.name+' r\u1eddi kh\u1ecfi ph\u00f2ng ch\u1edd?',label:'Lo\u1ea1i'});if(!ok)return;try{const d=await apiRoom('/'+room.roomId+'/kick',{playerId:player.id});acceptState(d)}catch(error){notify(error.message)}};actions.append(kick);row.append(actions);
    }
    list.append(row);
  }
  const self=room.players.find(player=>String(player.id)===String(me().id));
  const ready=document.querySelector('#readyRoom');ready.textContent=self?.ready?'H\u1ee7y s\u1eb5n s\u00e0ng':'S\u1eb5n s\u00e0ng';ready.disabled=!self?.connected;
  ready.onclick=async()=>{ready.disabled=true;try{const d=await apiRoom('/'+room.roomId+'/'+(self?.ready?'unready':'ready'),{});acceptState(d)}catch(error){ready.disabled=false;notify(error.message)}};
  const start=document.querySelector('#startRoom');
  start.disabled=String(room.owner)!==String(me().id)||room.players.length<2||room.players.some(player=>player.connected===false||!player.ready);
}function renderServerTable(room){currentRoom=room;
document.querySelector('.table-toolbar [aria-label="Trò chuyện"]').hidden=room.roomId==='OFFLINE';
document.querySelector('#tableView').dataset.practice=String(room.roomId==='OFFLINE');
document.querySelector("#tableRoomName").textContent=room.roomId==='OFFLINE'?(room.gameType==='tienlen'?'Tiến Lên Miền Nam':'Sâm Bắc'):room?.name||"Bàn luyện tập";document.querySelector("#tableRoomCode").textContent=room?.roomId&&room.roomId!=="OFFLINE"?"MÃ "+room.roomId:"CHẾ ĐỘ LUYỆN TẬP";document.querySelector("#closeTableBtn").classList.toggle("hidden",!(room?.status==="finished"&&String(room.owner)===String(me().id)));const leaveAfterRound=document.querySelector('#leaveFinishedRoom');if(leaveAfterRound){const canLeave=room?.roomId!=='OFFLINE'&&['playing','sam-check','finished'].includes(room?.status);leaveAfterRound.classList.toggle('hidden',!canLeave);leaveAfterRound.textContent=['playing','sam-check'].includes(room?.status)?'B\u1ecf cu\u1ed9c / r\u1eddi b\u00e0n':'R\u1eddi ph\u00f2ng'};const pile=document.querySelector('#playedCards');pile.replaceChildren();room?.table?.cards?.forEach(c=>pile.appendChild(cardNode(c,true)));document.querySelector('#lastPlay').textContent=room?.table?`${room.table.name} vừa đánh`:'Chưa có quân bài nào được đánh';const turnPlayer=room?.players?.find(player=>String(player.id)===String(room?.turn));const mine=String(room?.turn)===String(me().id);const turnNote=document.querySelector('#turnNote');turnNote.setAttribute('aria-live','polite');const selfPlayer=room?.players?.find(player=>String(player.id)===String(me().id));turnNote.textContent=room?.status==='finished'?`Ván kết thúc · ${room.events?.findLast(e=>e.type==='winner')?.name||''} thắng`:room?.status==='sam-check'?'Chọn báo Sâm hoặc nhường lượt':selfPlayer?.connected===false&&!selfPlayer.forfeited?`M\u1ea5t k\u1ebft n\u1ed1i \u00b7 c\u00f2n ${Math.max(0,Math.ceil((selfPlayer.reconnectUntil-room.serverNow)/1000))} gi\u00e2y`:mine?'Đến lượt của bạn':`${turnPlayer?.name||'Người chơi'} đang đến lượt`;if(selfPlayer?.connected===false&&!selfPlayer.forfeited&&selfPlayer.reconnectUntil){turnNote.dataset.reconnectUntil=selfPlayer.reconnectUntil;turnNote.dataset.reconnectServerNow=room.serverNow||Date.now();turnNote.dataset.reconnectReceivedAt=Date.now();turnNote.dataset.reconnectLabel='table'}else{delete turnNote.dataset.reconnectUntil;delete turnNote.dataset.reconnectServerNow;delete turnNote.dataset.reconnectReceivedAt;delete turnNote.dataset.reconnectLabel}document.querySelector('#turnBadge').textContent=mine?'LƯỢT CỦA BẠN':turnPlayer?`LƯỢT: ${turnPlayer.name}`:'ĐANG CHỜ';document.querySelector('.player-zone')?.classList.toggle('is-active-turn',mine&&room?.status==='playing');document.querySelector('#playBtn').disabled=!mine||room?.status!=='playing'||!clientSelectionIsLegal();document.querySelector('#passBtn').disabled=!mine||!room?.table||room?.status!=='playing';const opponents=[...document.querySelectorAll('.opponent')],selfIndex=room?.players?.findIndex(player=>String(player.id)===String(me().id))??-1,slots=room?.players?.length===2?[2]:room?.players?.length===3?[0,1]:room?.players?.length===4?[0,2,1]:[0,2,1,3];document.querySelector('#tableView').dataset.playerCount=String(room?.players?.length||0);opponents.forEach(element=>{element.classList.add('hidden');element.classList.remove('is-active-turn');delete element.dataset.playerId});if(selfIndex>=0)for(let offset=1;offset<room.players.length;offset++){const target=opponents[slots[offset-1]],player=room.players[(selfIndex+offset)%room.players.length];if(!target)continue;target.classList.remove('hidden');target.dataset.playerId=String(player.id);target.querySelector('b').textContent=player.name;const cardCount=target.querySelector('small');cardCount.textContent=player.forfeited?'\u0110\u00e3 b\u1ecf cu\u1ed9c - t\u1ef1 x\u1eed l\u00fd l\u01b0\u1ee3t':!player.connected&&player.reconnectUntil?`M\u1ea5t k\u1ebft n\u1ed1i \u00b7 ${Math.max(0,Math.ceil((player.reconnectUntil-room.serverNow)/1000))}s`:`${player.count} l\u00e1`;cardCount.dataset.reconnectUntil=player.reconnectUntil||'';cardCount.dataset.reconnectServerNow=room.serverNow||Date.now();cardCount.dataset.reconnectReceivedAt=Date.now();cardCount.dataset.reconnectLabel='table';target.classList.toggle('is-active-turn',room?.status==='playing'&&String(player.id)===String(room?.turn))}}
async function loadState(){if(!currentRoom)return;const d=await apiRoom('/'+currentRoom.roomId+'/state');acceptState(d)}
async function restoreRoom(){if(roomRestoreInFlight)return;roomRestoreInFlight=true;try{let roomId=sessionStorage.getItem('samRoomId');if(!roomId){const lookup=await fetch('/api/my-room',{credentials:'same-origin'});if(!lookup.ok){if(lookup.status>=500)throw Object.assign(new Error('Không thể tra cứu phòng lúc này.'),{status:lookup.status});return}roomId=(await lookup.json()).roomId;if(roomId)sessionStorage.setItem('samRoomId',roomId)}if(!roomId||roomId==='OFFLINE')return;const state=await apiRoom('/'+encodeURIComponent(roomId)+'/state');if(!state.room.players.some(p=>String(p.id)===String(me().id))){sessionStorage.removeItem('samRoomId');return}roomRestoreAttempts=0;clearTimeout(roomRestoreTimer);roomRestoreTimer=null;currentRoom=state.room;if(state.room.status==='waiting')lobby(state.room);else{acceptState(state);connectRoomSocket(state.room)}}catch(error){if([403,404,410].includes(error.status)){sessionStorage.removeItem('samRoomId');return}if(error.status===401){notify('Phiên đăng nhập đã hết hạn. Đăng nhập lại để khôi phục phòng.');return}if(!roomRestoreTimer){const delay=Math.min(30000,1000*2**Math.min(roomRestoreAttempts,5));roomRestoreAttempts++;notify('Mất kết nối máy chủ. Đang thử khôi phục phòng…');roomRestoreTimer=setTimeout(()=>{roomRestoreTimer=null;restoreRoom()},delay)}}finally{roomRestoreInFlight=false}}
let roomSnapshot=[],roomCursor=null,roomHasMore=false,roomLoading=false,roomFetchVersion=0,roomListError='';
function normalizeRoomSearch(value){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('vi')}
function renderRoomList(){
  const list=document.querySelector('#roomsList'),query=normalizeRoomSearch(document.querySelector('#roomSearch').value.trim()),game=document.querySelector('#roomGameFilter').value,rooms=roomSnapshot.filter(room=>(game==='all'||room.gameType===game)&&(!query||normalizeRoomSearch(room.name).includes(query)||room.roomId.toLowerCase().includes(query)));list.replaceChildren();const status=document.querySelector('#roomResultsStatus');list.setAttribute("aria-busy", String(roomLoading));status.textContent=roomListError||(roomLoading?"Đang tải phòng…":"")||`${rooms.length} phòng khớp · ${roomSnapshot.length} phòng đã tải${roomHasMore?' · còn trang khác':''}`;const more=document.querySelector('#loadMoreRooms');more.classList.toggle('hidden',!roomHasMore);more.disabled=roomLoading;more.textContent=roomLoading?'Đang tải…':'Tải thêm phòng';if(!rooms.length){if(roomLoading||roomListError)return;const empty=document.createElement('p');empty.className='muted';empty.textContent=roomSnapshot.length?(roomHasMore?'Chưa thấy phòng phù hợp trong phần đã tải. Tải thêm để tìm tiếp.':'Không tìm thấy phòng phù hợp.'):'Chưa có phòng đang chờ. Tạo phòng mới để bắt đầu.';list.append(empty);
if(query || game !== 'all'){
  const clear = document.createElement('button');
  clear.className = 'secondary';
  clear.textContent = 'Xóa bộ lọc';
  clear.onclick = () => {
    document.querySelector('#roomSearch').value = '';
    document.querySelector('#roomGameFilter').value = 'all';
    renderRoomList();
    document.querySelector('#roomSearch').focus();
  };
  list.append(clear);
}
return}for(const room of rooms){const row=document.createElement('div'),icon=document.createElement('span'),details=document.createElement('div'),title=document.createElement('b'),meta=document.createElement('small'),button=document.createElement('button');row.className='room-row';icon.className='room-icon';icon.textContent='♠';title.textContent=room.name;meta.textContent=(room.gameType==='tienlen'?'Tiến Lên Miền Nam':'Sâm Bắc')+' · '+room.playerCount+' / '+room.maxPlayers+' người · Công khai · Mã '+room.roomId;button.className='join-btn';button.textContent='Tham gia';button.onclick=()=>joinRoom(room.roomId);details.append(title,meta);row.append(icon,details,button);list.append(row)}}
async function refreshRooms(){
  const version = ++roomFetchVersion;
  roomLoading = true;
  roomListError = '';
  renderRoomList();
  try {
    const data = await apiRoom('');
    if(version !== roomFetchVersion) return;
    roomSnapshot = data.rooms || [];
    roomCursor = data.nextCursor || null;
    roomHasMore = !!data.hasMore;
  } catch(error) {
    if(version === roomFetchVersion) roomListError = 'Chưa cập nhật được danh sách. Hãy thử làm mới.';
  } finally {
    if(version === roomFetchVersion) {
      roomLoading = false;
      renderRoomList();
    }
  }
}
async function loadMoreRooms(){if(roomLoading||!roomHasMore||!roomCursor)return;const version=roomFetchVersion,cursor=roomCursor;roomLoading=true;roomListError='';renderRoomList();try{const data=await apiRoom('?cursor='+encodeURIComponent(cursor));if(version!==roomFetchVersion)return;const known=new Set(roomSnapshot.map(room=>room.roomId));roomSnapshot.push(...(data.rooms||[]).filter(room=>!known.has(room.roomId)));roomCursor=data.nextCursor||null;roomHasMore=!!data.hasMore}catch(error){if(version===roomFetchVersion)roomListError=error.message}finally{if(version===roomFetchVersion){roomLoading=false;renderRoomList()}}}function disconnectLobbySocket(){clearTimeout(lobbyReconnectTimer);clearTimeout(lobbyPongTimer);clearInterval(lobbyHeartbeat);lobbyReconnectTimer=lobbyPongTimer=lobbyHeartbeat=null;lobbyReconnectAttempts=0;const socket=lobbySocket;lobbySocket=null;if(socket)socket.close()}
function connectLobbySocket(){if(!currentUser||lobbySocket&&lobbySocket.readyState<=1)return;clearTimeout(lobbyReconnectTimer);const socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/lobby/socket');lobbySocket=socket;socket.onmessage=event=>{if(event.data==='pong'){clearTimeout(lobbyPongTimer);lobbyPongTimer=null;return}try{if(JSON.parse(event.data).type==='rooms-changed'){clearTimeout(lobbyRefreshTimer);lobbyRefreshTimer=setTimeout(()=>refreshRooms(),120)}}catch{}};socket.onopen=()=>{if(lobbySocket!==socket)return;lobbyReconnectAttempts=0;clearTimeout(lobbyReconnectTimer);lobbyHeartbeat=setInterval(()=>{if(lobbySocket!==socket||socket.readyState!==WebSocket.OPEN)return;socket.send('ping');clearTimeout(lobbyPongTimer);lobbyPongTimer=setTimeout(()=>socket.close(),10000)},25000)};socket.onclose=()=>{if(lobbySocket!==socket)return;lobbySocket=null;clearInterval(lobbyHeartbeat);lobbyHeartbeat=null;clearTimeout(lobbyPongTimer);lobbyPongTimer=null;if(!currentUser)return;const delay=Math.min(30000,1000*2**Math.min(lobbyReconnectAttempts,5));lobbyReconnectAttempts++;lobbyReconnectTimer=setTimeout(connectLobbySocket,delay*(0.75+Math.random()*0.5))}}

document.querySelector('#roomSearch').addEventListener('input',renderRoomList);document.querySelector('#roomGameFilter').addEventListener('change',renderRoomList);document.querySelector('#refreshRoomList').addEventListener('click',refreshRooms);document.querySelector('#loadMoreRooms').addEventListener('click',loadMoreRooms);document.querySelectorAll('button.tab[data-view=online], #roomsView [data-view-target=online]').forEach(button=>button.addEventListener('click',refreshRooms));
async function joinRoom(code){try{const d=await apiRoom('/'+encodeURIComponent(code)+'/join',{});lobby(d.room)}catch(e){notify(e.message)}}
const stakeLabel=document.createElement('label');stakeLabel.textContent='M\u1ee9c c\u01b0\u1ee3c xu \u1ea3o';const stakeSelect=document.createElement('select');stakeSelect.id='roomStake';for(const [value,label] of [['0','Kh\u00f4ng c\u01b0\u1ee3c'],['10','10 xu'],['25','25 xu'],['50','50 xu']]){const option=document.createElement('option');option.value=value;option.textContent=label;stakeSelect.append(option)}stakeLabel.append(stakeSelect);const stakeHelp=document.createElement('small');stakeHelp.textContent='Xu ảo chỉ dùng trong game; không nạp, rút hoặc quy đổi thành tiền thật.';stakeLabel.append(stakeHelp);document.querySelector('.room-options')?.append(stakeLabel);
document.querySelector('#createRoom').onclick=async()=>{try{const d=await apiRoom('',{name:document.querySelector('#gameSelect').value==='tienlen'?'Bàn Tiến Lên Miền Nam':'Bàn Sâm Bắc',gameType:document.querySelector('#gameSelect').value,maxPlayers:Number(document.querySelector('#playerSlots').value),visibility:document.querySelector('#roomVisibility').value,stake:Number(document.querySelector('#roomStake')?.value||0)});lobby(d.room)}catch(e){notify(e.message)}};
const joinRoomDialog=document.querySelector('#joinRoomDialog'),joinRoomCode=document.querySelector('#joinRoomCode');document.querySelector('#joinRoom').onclick=()=>{document.querySelector('#joinRoomError').textContent='';joinRoomCode.value='';joinRoomDialog.showModal();joinRoomCode.focus()};document.querySelector('#joinRoomCancel').onclick=()=>joinRoomDialog.close();document.querySelector('#joinRoomForm').addEventListener('submit',event=>{event.preventDefault();const code=joinRoomCode.value.trim().toUpperCase();if(!/^[A-Z0-9]{6,12}$/.test(code)){document.querySelector('#joinRoomError').textContent='M\u00e3 kh\u00f4ng h\u1ee3p l\u1ec7.';return}joinRoomDialog.close();joinRoom(code)});
function confirmRoomAction(room,{title,message,label}){const dialog=document.querySelector('#leaveConfirmDialog');if(!dialog?.showModal)return Promise.resolve(window.confirm(message));dialog.returnValue='';document.querySelector('#leaveConfirmTitle').textContent=title;document.querySelector('#leaveConfirmText').textContent=message;document.querySelector('#leaveConfirmProceed').textContent=label;return new Promise(resolve=>{const finish=()=>{dialog.removeEventListener('close',finish);resolve(dialog.returnValue==='confirm')};dialog.addEventListener('close',finish);dialog.showModal()})}
function confirmLeaveRoom(room){const forfeiting=['playing','sam-check'].includes(room.status);return confirmRoomAction(room,{title:forfeiting?'B\u1ecf cu\u1ed9c v\u00e0 r\u1eddi b\u00e0n?':'R\u1eddi ph\u00f2ng?',message:forfeiting?'V\u1ecb tr\u00ed v\u00e0 b\u00e0i c\u1ee7a b\u1ea1n s\u1ebd \u0111\u01b0\u1ee3c gi\u1eef. C\u00e1c l\u01b0\u1ee3t ti\u1ebfp theo do m\u00e1y ch\u1ee7 t\u1ef1 x\u1eed l\u00fd theo lu\u1eadt; kh\u00f4ng th\u1ec3 quay l\u1ea1i v\u00e1n n\u00e0y.':'B\u1ea1n s\u1eafp r\u1eddi ph\u00f2ng '+room.name+'. B\u1ea1n c\u00f3 th\u1ec3 tham gia l\u1ea1i n\u1ebfu ph\u00f2ng v\u1eabn c\u00f2n.',label:forfeiting?'B\u1ecf cu\u1ed9c':'R\u1eddi ph\u00f2ng'})}
document.querySelector('#leaveRoom').onclick=async()=>{const room=currentRoom;if(!room||!(await confirmLeaveRoom(room)))return;const button=document.querySelector('#leaveRoom');button.disabled=true;try{await apiRoom('/'+encodeURIComponent(room.roomId)+'/leave',{});currentRoom=null;disconnectRoomSocket();sessionStorage.removeItem('samRoomId');showView('rooms');await refreshRooms()}catch(error){notify(error.message);button.disabled=false}};document.querySelector('#leaveFinishedRoom').onclick=()=>document.querySelector('#leaveRoom').click();
document.querySelector('#closeRoom').onclick=async()=>{const room=currentRoom;if(!room||String(room.owner)!==String(me().id))return;const ok=await confirmRoomAction(room,{title:'Đóng phòng?',message:'Đóng '+room.name+' và đưa tất cả người chơi về sảnh. Thao tác này không thể hoàn tác.',label:'Đóng phòng'});if(!ok)return;const button=document.querySelector('#closeRoom');button.disabled=true;try{await apiRoom('/'+encodeURIComponent(room.roomId)+'/close',{});currentRoom=null;disconnectRoomSocket();sessionStorage.removeItem('samRoomId');showView('rooms');await refreshRooms()}catch(error){notify(error.message);button.disabled=false}};
document.querySelector('#startRoom').onclick=async()=>{try{const d=await apiRoom('/'+currentRoom.roomId+'/start',{});acceptState(d)}catch(e){notify(e.message)}};
refreshRooms();window.setInterval(()=>{if(document.visibilityState==='visible'&&!document.querySelector('#onlineView').classList.contains('hidden'))refreshRooms()},30000);
routeFromLocation();
let registerMode=false;const authScreen=document.querySelector('#authScreen');
const form = document.querySelector('#authForm');
const passwordInput = form.querySelector('#password');
const reveal = form.querySelector('#showPassword');
const toggle = document.querySelector('#toggleAuth');
const submit = form.querySelector('.auth-submit');
const authError = document.querySelector('#authError');
function showPassword(visible) {
  passwordInput.type = visible ? 'text' : 'password';
  reveal.textContent = visible ? 'Ẩn' : 'Hiện';
  reveal.setAttribute('aria-label', reveal.textContent + ' mật khẩu');
}
showPassword(false);
reveal.onclick = () => showPassword(passwordInput.type === 'password');
function setAuth(mode) {
  registerMode = mode;
  authError.textContent = '';
  showPassword(false);
  passwordInput.autocomplete = mode ? 'new-password' : 'current-password';
  document.querySelector('#authTitle').textContent = mode ? 'Đăng ký' : 'Đăng nhập';
  document.querySelector('#authHint').textContent = mode ? 'Tên từ 3–20 ký tự · Mật khẩu từ 8–128 ký tự.' : 'Đăng nhập để vào sảnh hoặc luyện tập với máy.';
  submit.textContent = mode ? 'Tạo tài khoản' : 'Đăng nhập';
  toggle.textContent = mode ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký';
}
toggle.onclick = () => setAuth(!registerMode);
function enterApp(user) {
  currentUser = user;
  form.reset();
  showPassword(false);
  document.querySelector('.app').inert = false;
  authScreen.style.display = 'none';
  document.querySelector('#profileName').textContent = user.username;
  showCoinBalance(user.coins);
  checkWelcomeGift(user);
  connectLobbySocket();
  refreshRooms();
  if(location.hash.startsWith('#/chess'))routeFromLocation();else restoreRoom();
  window.checkAdmin?.();
  window.refreshProfile?.();
}
form.onsubmit = async event => {
  event.preventDefault();
  if (submit.disabled) return;
  submit.disabled = toggle.disabled = true;
  authError.textContent = '';
  const label = submit.textContent;
  submit.textContent = 'Đang kết nối…';
  try {
    const response = await fetch(registerMode ? '/api/register' : '/api/login', {
      method: 'POST', headers: {'content-type':'application/json'},
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({username: form.querySelector('#username').value.trim(),
        password: passwordInput.value, ageConfirmed: form.querySelector('#ageConfirmed').checked})
    });
    const data = await response.json();
    if (!response.ok || !data.user) {
      authError.textContent = data.error || 'Không thể xác thực tài khoản.';
      return;
    }
    enterApp(data.user);
  } catch {
    authError.textContent = 'Không thể kết nối. Kiểm tra mạng rồi thử lại.';
  } finally {
    submit.disabled = toggle.disabled = false;
    submit.textContent = label;
  }
};
document.querySelector('#logoutBtn').onclick=async()=>{const button=document.querySelector('#logoutBtn'),room=currentRoom;button.disabled=true;try{if(room){if(!(await confirmLeaveRoom(room))){button.disabled=false;return}try{await apiRoom('/'+encodeURIComponent(room.roomId)+'/leave',{})}catch(error){if(![403,404,410].includes(error.status))throw error}currentRoom=null;disconnectRoomSocket();sessionStorage.removeItem('samRoomId');showView('rooms');await refreshRooms()}const response=await fetch('/api/logout',{method:'POST',credentials:'same-origin'});if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data.error||'Logout failed. Please retry.')}currentUser=null;disconnectLobbySocket();button.disabled=false;history.replaceState(null,'',location.pathname+location.search);document.querySelector('#adminTab').classList.add('hidden');showView('rooms',{updateUrl:false});document.querySelector('.app').inert=true;setAuth(false);authScreen.style.display='grid'}catch(error){notify(error.message);button.disabled=false}};
async function boot() {
  submit.disabled = toggle.disabled = true;
  try {
    const response = await fetch('/api/me', {signal: AbortSignal.timeout(8000)});
    if (response.ok) enterApp((await response.json()).user);
    else if (response.status >= 500) throw Error();
  } catch {
    authError.textContent = 'Không thể kiểm tra phiên. Vui lòng đăng nhập lại.';
  } finally {
    submit.disabled = toggle.disabled = false;
  }
}
const giftDialog = document.querySelector('#welcomeGiftDialog');
const giftError = document.querySelector('#welcomeGiftError');
const giftLater = document.querySelector('#welcomeGiftLater');
giftLater.onclick = () => giftDialog.close();
giftDialog.addEventListener('close', () => { giftError.textContent = ''; });
document.querySelector('#welcomeGiftClaim').onclick = async event => {
  const button = event.currentTarget;
  if (button.disabled) return;
  const label = button.textContent;
  button.disabled = giftLater.disabled = true;
  button.textContent = 'Đang nhận…';
  giftError.textContent = '';
  try {
    const response = await fetch('/api/welcome-gift/claim', {
      method:'POST', credentials:'same-origin', signal:AbortSignal.timeout(15000)
    });
    const data = await response.json();
    if (!response.ok) {
      giftError.textContent = data.error || 'Không nhận được quà. Vui lòng thử lại.';
      return;
    }
    currentUser.coins = data.balance;
    showCoinBalance(data.balance);
    giftDialog.close();
    notify('Đã nhận 1 tỷ xu ảo chào mừng!');
  } catch {
    giftError.textContent = 'Chưa xác nhận được giao dịch. Tải lại trang để kiểm tra số dư.';
  } finally {
    button.disabled = giftLater.disabled = false;
    button.textContent = label;
  }
};
function notify(message){const box=document.querySelector('#toast');if(!box){console.warn(message);return}box.textContent=message;box.classList.add('show');clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>box.classList.remove('show'),2800)}
boot();
function cardNode(card,small=false){const suitCode=({'\u2663':'c','\u2666':'d','\u2665':'h','\u2660':'s'})[card.suit];const rankCode=({'A':'A','J':'J','Q':'Q','K':'K'})[card.value]||card.value;const node=document.createElement('div');node.className='card real-card '+(small?'table-card':'');node.setAttribute('aria-label',card.value+' '+card.suit);node.innerHTML=`<img src="/assets/cards/${suitCode}${rankCode}.svg" alt="${card.value} ${card.suit}" draggable="false">`;return node}
function renderHand(){const el=document.querySelector('#hand');el.innerHTML='';hand.forEach((card,index)=>{const node=cardNode(card);node.tagName==='DIV'&&node.classList.add('hand-card');node.dataset.index=index;node.onclick=()=>{node.classList.toggle('selected');document.querySelector('#playBtn').disabled=!clientSelectionIsLegal()||currentRoom?.turn!==String(me().id)||currentRoom?.status!=='playing'};el.appendChild(node)});document.querySelector('#playerCount').textContent=`${hand.length} lá`}
function classify(cards){return HoiQuanGameEngine.classify(cards,'sam')}
function beats(a,b){return HoiQuanGameEngine.beats(a,b,'sam')}
function classifyTienLen(cards){return HoiQuanGameEngine.classify(cards,'tienlen')}
function canClientBeat(next,previous){return HoiQuanGameEngine.beats(next,previous,'tienlen')}
function clientSelectionIsLegal(){const chosen=[...document.querySelectorAll('#hand .card.selected')].map(node=>hand[Number(node.dataset.index)]);if(!chosen.length)return false;if(currentRoom?.gameType==='tienlen'){const next=classifyTienLen(chosen);if(!next)return false;if(currentOpeningCard&&!chosen.some(card=>card.value===currentOpeningCard.value&&card.suit===currentOpeningCard.suit))return false;if(currentRoom.table){const previous=classifyTienLen(currentRoom.table.cards||[]);if(!previous||!canClientBeat(next,{...previous,cards:currentRoom.table.cards}))return false}return true}const next=classify(chosen);if(!next)return false;if(currentRoom?.table){const previous=classify(currentRoom.table.cards||[]);if(!previous||!beats(next,previous))return false}return true}
document.querySelector('#sortBtn').onclick=()=>{hand.sort((a,b)=>values.indexOf(a.value)-values.indexOf(b.value));preferredHandOrder=hand.map(handCardKey);preferredHandRoomId=currentRoom?.roomId||null;preferredHandRoundId=currentRoom?.roundId??null;renderHand()};
document.querySelector('#playBtn').onclick=async()=>{const button=document.querySelector('#playBtn'),cards=[...document.querySelectorAll('#hand .card.selected')].map(x=>hand[Number(x.dataset.index)]);button.disabled=true;try{const d=await apiRoomAction('/'+currentRoom.roomId+'/play',{cards});acceptState(d)}catch(e){notify(e.message)}finally{button.disabled=false;if(currentRoom)renderServerTable(currentRoom)}};
document.querySelector('#passBtn')?.addEventListener('click',async()=>{const button=document.querySelector('#passBtn');button.disabled=true;try{const d=await apiRoomAction('/'+currentRoom.roomId+'/pass',{});acceptState(d)}catch(e){notify(e.message)}finally{button.disabled=false;if(currentRoom)renderServerTable(currentRoom)}});

document.querySelector('#chatForm')?.addEventListener('submit',event=>{event.preventDefault();const input=document.querySelector('#chatInput'),text=input.value.trim();if(!text||!roomSocket||roomSocket.readyState!==WebSocket.OPEN)return;roomSocket.send(JSON.stringify({type:'chat',text}));input.value=''});document.querySelectorAll('[data-reaction]').forEach(button=>button.addEventListener('click',()=>{if(roomSocket?.readyState===WebSocket.OPEN)roomSocket.send(JSON.stringify({type:'reaction',emoji:button.dataset.reaction}))}));
document.querySelector("#leaveTableBtn").addEventListener("click",()=>{if(currentRoom?.roomId==="OFFLINE"){currentRoom=null;showView("offline");return}document.querySelector("#leaveRoom").click()});
document.querySelector("#closeTableBtn").addEventListener("click",async()=>{const room=currentRoom;if(!room||room.status!=="finished"||String(room.owner)!==String(me().id))return;const ok=await confirmRoomAction(room,{title:"Kết thúc phòng?",message:"Đóng phòng và đưa tất cả người chơi về danh sách phòng. Ván đã kết thúc nên kết quả vẫn được giữ.",label:"Kết thúc phòng"});if(!ok)return;const button=document.querySelector("#closeTableBtn");button.disabled=true;try{await apiRoom("/"+encodeURIComponent(room.roomId)+"/close",{});currentRoom=null;disconnectRoomSocket();sessionStorage.removeItem("samRoomId");showView("online");await refreshRooms()}catch(error){notify(error.message);button.disabled=false}});
async function requestTableFullscreen(){try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();if(screen.orientation?.lock)await screen.orientation.lock("landscape").catch(()=>{});}catch{notify("Trình duyệt chưa cho phép toàn màn hình. Bạn có thể xoay ngang để tiếp tục.")}}
document.querySelector("#fullscreenBtn").addEventListener("click",requestTableFullscreen);document.querySelector("#rotateFullscreenBtn").addEventListener("click",requestTableFullscreen);
const authSloganNode=document.querySelector('#authSlogan');
if(authSloganNode&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  const authSlogans=[
    'Nếu bạn muốn đi xa\nhãy tập nhìn xa.',
    'Đường dài bắt đầu\ntừ một nước đi.',
    'Bình tĩnh quan sát,\ntự tin ra bài.',
    'Mỗi ván mới,\nthêm một góc nhìn.',
    'Đi xa hơn\nkhi đi cùng bạn bè.',
    'Chiến thuật tốt\nbắt đầu từ kiên nhẫn.'
  ];
  let authSloganIndex=0;
  window.setInterval(()=>{
    if(document.visibilityState!=='visible'||authScreen.style.display==='none')return;
    authSloganNode.classList.add('is-changing');
    window.setTimeout(()=>{
      authSloganIndex=(authSloganIndex+1)%authSlogans.length;
      authSloganNode.textContent=authSlogans[authSloganIndex];
      authSloganNode.classList.remove('is-changing');
    },320);
  },6200);
}

// Shared controls own presentation only. Game modules retain all room and turn decisions.
window.GameUI = (() => {
  const $ = selector => document.querySelector(selector);
  const icons = {
    help:'M12 22a10 10 0 1 1 0-20 10 10 0 1 1 0 20M9 9a3 3 0 1 1 5 2.2Q12 12 12 14M12 17v.1',
    settings:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h4m4 0h10M7 4h4v4H7zM14 10h4v4h-4zM7 16h4v4H7z',
    back:'M20 12H4m7-7-7 7 7 7',
    chat:'M4 4h16v13H9l-5 4zM8 9h8m-8 4h5',
    search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6',
    expand:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6'
  };
  const icon = name => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[name]}"/></svg>`;
  let prefs = {sound:true,reduce:false}, audio;
  try { Object.assign(prefs,JSON.parse(localStorage.getItem('hq.ui'))); } catch {}
  function apply() {
    document.documentElement.classList.toggle('quiet-motion', prefs.reduce);
    try { localStorage.setItem('hq.ui',JSON.stringify(prefs)); } catch {}
  }
  apply();
  function clickTone() {
    if (!prefs.sound || !window.AudioContext) return;
    try {
      audio ??= new AudioContext();
      const o = audio.createOscillator(), g = audio.createGain(), now = audio.currentTime;
      o.frequency.value = 480;
      g.gain.setValueAtTime(.025,now);
      g.gain.exponentialRampToValueAtTime(.0001,now+.045);
      o.connect(g).connect(audio.destination);
      o.start(); o.stop(now+.05);
    } catch {}
  }
  document.addEventListener('click',e=>{
    if(e.isTrusted && e.target.closest('button') && !e.target.closest('#soundOption')) clickTone();
  });
  const panel = document.createElement('dialog');
  panel.id = 'uiPanel';
  panel.setAttribute('aria-labelledby','uiTitle');
  panel.innerHTML = '<h2 id="uiTitle"></h2><p></p><div><label id="soundOption">Âm thanh<input type="checkbox" name="sound"></label><label>Giảm chuyển động giao diện<input type="checkbox" name="reduce"></label><button class="board-options">Tùy chỉnh bàn cờ</button></div><form method="dialog"><button class="primary">Đóng</button></form>';
  document.body.append(panel);
  for(const input of panel.querySelectorAll('input')) {
    input.checked = prefs[input.name];
    input.onchange = () => {
      prefs[input.name] = input.checked;
      apply();
      if(input.name==='sound') clickTone();
    };
  }
  function show(title,help,board) {
    $('#uiTitle').textContent = title;
    panel.querySelector('p').textContent = help || '';
    panel.querySelector('p').hidden = !help;
    panel.querySelector('div').hidden = !!help;
    $('.board-options').hidden = !board;
    $('.board-options').onclick = () => { panel.close(); board?.(); };
    (document.fullscreenElement || document.body).append(panel);
    panel.showModal();
  }
  function control(name,label,fn) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ui-icon';
    b.title = label;
    b.setAttribute('aria-label',label);
    b.innerHTML = icon(name);
    b.onclick = fn;
    return b;
  }
  function toolbar(host,guide,board) {
    host.classList.add('ui-bar');
    const home = host.querySelector('[data-c="home"]');
    if (home) {
      home.classList.add('ui-icon');
      home.title='Về sảnh';
      home.setAttribute('aria-label',home.title);
      home.innerHTML=icon('back');
    }
    const actions = document.createElement('div');
    actions.className = 'ui-tools';
    actions.append(control('help','Hướng dẫn',()=>show('Hướng dẫn',guide())),
      control('settings','Cài đặt',()=>show('Cài đặt',null,board)));
    host.append(actions);
    return actions;
  }
  // Adapters keep the existing socket protocol, drafts and message limits.
  function chatControl({messages,input,open,close}) {
    const trigger = control('chat','Trò chuyện',()=>{
      open();
      $(input)?.focus();
    });
    trigger.setAttribute('aria-controls',messages.slice(1));
    function bind() {
      const log = $(messages), field = $(input);
      if (!field || !log || field.dataset.uiBound) return;
      field.dataset.uiBound='true';
      log.setAttribute('role','log');
      log.classList.add('ui-chat-log');
      field.form?.classList.add('ui-compose');
      field.placeholder='Nhắn trong phòng…';
      field.addEventListener('keydown',event=>{
        if (event.key !== 'Escape' || !close) return;
        close();
        trigger.focus();
      });
    }
    bind();
    return {trigger,bind};
  }
  function status(node,text,finished=false) {
    node.classList.toggle('ui-result',finished);
    node.setAttribute('role','status');
    if(text!==undefined) node.textContent=text;
  }
  function lobby(node, title) {
    const h = document.createElement('header');
    h.className = 'ui-lobby';
    h.innerHTML = '<strong></strong>';
    h.firstChild.textContent = title;
    node.prepend(h);
    return h;
  }
  const cardGuide = () => {
    const game = typeof currentRoom !== 'undefined' && currentRoom?.gameType || $('#lobbyTitle').dataset.gameType;
    return [...document.querySelectorAll('.club-guide details')][game==='tienlen'?1:0].textContent.trim() ||
      $('.club-guide').textContent.trim();
  };
  const diceGuide = () => $('.tx-details p').textContent;
  const cardTools = toolbar($('.table-toolbar-actions'),cardGuide);
  const chat = chatControl({
    messages:'#chatMessages',input:'#chatInput',
    open:()=>setChatCollapsed(false),close:()=>setChatCollapsed(true)
  });
  cardTools.prepend(chat.trigger);
  const unread=$('#chatUnread');
  chat.trigger.append(unread);
  const back = $('.table-back');
  back.innerHTML=icon('back');
  back.title='Rời bàn';
  back.setAttribute('aria-label',back.title);
  back.onclick = event => {
    event.preventDefault();
    $('#leaveTableBtn').click();
  };
  $('#fullscreenBtn').innerHTML = icon('expand');
  $('#fullscreenBtn').classList.add('ui-icon');
  $('#fullscreenBtn').title='Toàn màn hình';
  $('.tx-world-header').prepend($('#taixiuLeave'));
  $('#taixiuLeave').setAttribute('aria-label','Rời bàn');
  $('#taixiuLeave').title='Rời bàn';
  $('#taixiuLeave').innerHTML=icon('back');
  $('#taixiuLeave').classList.add('ui-icon');
  toolbar($('.tx-world-header'),diceGuide);
  toolbar(lobby($('#lobbyView'),'Phòng chờ'),cardGuide);
  const invites = document.createElement('section');
  invites.className = 'ui-invites';
  invites.innerHTML = '<button>Chép mã</button><button aria-expanded="false">Mời bạn</button><div hidden><input type="search" placeholder="Tên người chơi" aria-label="Tìm người để mời"><div class="room-list"></div></div>';
  $('#lobbyPlayers').before(invites);
  const [copy,invite] = invites.querySelectorAll('button');
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(currentRoom.roomId); notify('Đã chép mã phòng.'); }
    catch { notify('Mã phòng ' + currentRoom.roomId); }
  };
  const find = invites.querySelector('input');
  invite.onclick = () => {
    const area = find.parentElement;
    area.hidden = !area.hidden;
    invite.setAttribute('aria-expanded',String(!area.hidden));
    if(!area.hidden) find.focus();
  };
  find.oninput = event => $('#playerSearch').oninput(event,find.nextElementSibling);
  toolbar(lobby($('#taixiuLobby'),'Bàn chung'),diceGuide);
  toolbar(lobby($('#offlineView'),'Luyện tập'),()=>$('.club-guide').textContent.trim());
  toolbar(lobby($('#onlineView'),'Phòng chơi'),()=>$('.club-guide').textContent.trim());
  const y = $('#yardGame');
  const head = lobby(y,'');
  head.firstChild.replaceWith($('#yardTitle'));
  toolbar(head,()=>y.querySelector('p').textContent);
  const exit = y.querySelector('.exit');
  exit.innerHTML = icon('back');
  exit.setAttribute('aria-label','Về sảnh');
  exit.title = 'Về sảnh';
  exit.classList.add('ui-icon');
  head.prepend(exit);
  const timer = document.createElement('time');
  timer.className = 'ui-clock';
  timer.title = 'Thời gian chơi';
  y.querySelector('footer').prepend(timer);
  let interval;
  function clock(active) {
    clearInterval(interval);
    if (!active) return;
    const start = performance.now();
    function update(){
      const s = Math.floor((performance.now()-start)/1000);
      timer.textContent = [Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':');
    }
    update();
    interval=setInterval(update,1000);
  }
  y.addEventListener('close',()=>clock(false));
  const search = document.createElement('label');
  search.className = 'ui-search';
  search.innerHTML = icon('search')+'<input type="search" placeholder="Tìm trò chơi" aria-label="Tìm trò chơi"><span role="status"></span>';
  $('#roomsView').prepend(search);
  search.querySelector('input').oninput = e=>{
    const normalize = s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d').trim();
    const query = normalize(e.target.value);
    let count=0;
    for(const tile of document.querySelectorAll('#yard button,.game-tile')){
      tile.hidden=!normalize(tile.querySelector('b,h3,.game-name').textContent).includes(query);
      if(!tile.hidden) count++;
    }
    const launch=$('.duel-launch')
    if(launch){
      launch.hidden=!normalize(launch.textContent).includes(query)
      if(!launch.hidden && ['co tuong','xiangqi','domino','ban tau','elementia','uno','poker','bai bip','meo no','dao chinh','coup','scoundrel','noi tu','gian diep','ma soi','hoa thanh','ho so mat','co ca ngua','co ty phu','khai hoang','catan','lanh dia','loan trieu','bat tran','bi a','bowling'].some(name=>name.includes(query))) count++
    }
    $('.field').hidden=!$('#yard button:not([hidden])');
    $('.home-welcome').hidden=!$('.game-tile:not([hidden])');
    search.querySelector('span').textContent=query ? count+' trò' : '';
  };
  $('#toast').setAttribute('aria-live','polite');
  return {toolbar,control,chatControl,icon,status,clock,prefs};
})();

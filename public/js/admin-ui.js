const adminTab=document.querySelector('#adminTab');
function adminNode(tag,text,className){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node}

function ensureAdminAnnouncementPanel(){if(document.querySelector('#adminAnnouncementPanel'))return;const columns=document.querySelector('#adminView .admin-columns');if(!columns)return;const panel=adminNode('section',undefined,'admin-announcement-panel');panel.id='adminAnnouncementPanel';panel.innerHTML='<p class="section-kicker">THÔNG BÁO TOÀN HỘI QUÁN</p><h3>Gửi thông báo hàng loạt</h3><p class="muted">Thông báo sẽ xuất hiện trong mục Cộng đồng → Thông báo của tất cả tài khoản đang hoạt động.</p><form id="adminAnnouncementForm" class="admin-announcement-form"><label>Tiêu đề<input name="title" minlength="3" maxlength="100" required placeholder="Ví dụ: Lịch bảo trì"></label><label>Nội dung<textarea name="message" minlength="5" maxlength="1200" rows="4" required placeholder="Nhập nội dung gửi tới người chơi..."></textarea></label><button class="primary" type="submit">Gửi đến toàn bộ người chơi</button><span id="adminAnnouncementStatus" role="status" aria-live="polite"></span></form>';
  columns.prepend(panel);
  panel.querySelector('form').addEventListener('submit',async event=>{event.preventDefault();const form=event.currentTarget,title=form.querySelector('[name="title"]').value.trim(),message=form.querySelector('[name="message"]').value.trim(),status=panel.querySelector('#adminAnnouncementStatus'),button=form.querySelector('button[type="submit"]');if(title.length<3||message.length<5)return; if(!confirm('Gửi thông báo này đến tất cả tài khoản người chơi đang hoạt động?'))return;button.disabled=true;status.textContent='Đang gửi...';try{const result=await adminPost('/api/admin/announcements',{title,message});status.textContent=`Đã gửi đến ${result.recipients} tài khoản.`;form.reset();await loadAdminLogs()}catch(error){status.textContent=error.message}finally{button.disabled=false}});
}

async function loadAdminOverview(){
  const response=await fetch('/api/admin/overview',{credentials:'same-origin'});if(response.status===403||response.status===401)return false;
  const data=await response.json();if(!response.ok)throw new Error(data.error||'Không tải được trang quản trị.');
  adminTab.classList.remove('hidden');
  ensureAdminAnnouncementPanel();
  setupAdminWorkspace();
  const metrics=document.querySelector('#adminMetrics');metrics.replaceChildren();
  for(const [label,value] of [['Tài khoản',data.users],['Tài khoản mới · 7 ngày',data.newUsers],['Phòng hoạt động',data.activeRooms],['Ván hoàn thành',data.completedRounds],['Báo cáo chờ',data.pendingReports]]){const box=adminNode('div');box.append(adminNode('small',label),adminNode('b',String(value)));metrics.append(box)}
  return true;
}

async function loadAdminUsers(){
  const query=document.querySelector('#adminUserSearch').value.trim();
  const response=await fetch('/api/admin/users?q='+encodeURIComponent(query),{credentials:'same-origin'}),data=await response.json();
  if(!response.ok)throw new Error(data.error||'Không tải được tài khoản.');
  const list=document.querySelector('#adminUsers');list.replaceChildren();
  for(const user of data.users){
    const row=adminNode('article',undefined,'room-row admin-user-row'),details=adminNode('div',undefined,'admin-user-details'),heading=adminNode('div',undefined,'admin-user-heading'),name=adminNode('b',user.username),meta=adminNode('small',`ID ${user.id} · ${user.games} ván · ${user.xp} XP · ${user.coins} xu · ${user.stylePoints} điểm phong cách`),suspend=adminNode('button',user.suspended?'Mở khóa':'Khóa tài khoản','join-btn');
    heading.append(name,meta);details.append(heading);
    const tools=adminNode('details',undefined,'admin-user-tools'),summary=adminNode('summary','Quản lý tài khoản'),profile=adminNode('div',undefined,'admin-user-form'),displayLabel=adminNode('label','Tên hiển thị'),displayInput=adminNode('input');
    displayInput.value=user.displayName||user.username;displayInput.minLength=2;displayInput.maxLength=20;displayInput.autocomplete='off';displayLabel.append(displayInput);
    const reasonInput=adminNode('textarea');reasonInput.placeholder='Lý do bắt buộc (10–500 ký tự)';reasonInput.minLength=10;reasonInput.maxLength=500;reasonInput.rows=2;
    const saveName=adminNode('button','Lưu tên hiển thị','secondary');saveName.type='button';saveName.onclick=async()=>{const reason=reasonInput.value.trim();if(reason.length<10)return notify('Nhập lý do ít nhất 10 ký tự.');saveName.disabled=true;try{await adminPost(`/api/admin/users/${user.id}/display-name`,{displayName:displayInput.value,reason});notify('Đã cập nhật tên hiển thị.');await loadAdminUsers()}catch(error){notify(error.message)}finally{saveName.disabled=false}};
    profile.append(displayLabel,reasonInput,saveName);
    const adjustment=adminNode('div',undefined,'admin-user-form'),currencyLabel=adminNode('label','Loại số dư'),currency=adminNode('select');for(const [value,label] of [['coins','Xu tài khoản'],['style_points','Điểm phong cách']]){const option=adminNode('option',label);option.value=value;currency.append(option)}
    const amountLabel=adminNode('label','Số lượng (+ cộng, − trừ)'),amount=adminNode('input');amount.type='number';amount.step='1';amount.min='-1000000';amount.max='1000000';amount.required=true;amount.placeholder='Ví dụ: 500';amountLabel.append(amount);
    const adjustReason=adminNode('textarea');adjustReason.placeholder='Lý do điều chỉnh (10–500 ký tự)';adjustReason.minLength=10;adjustReason.maxLength=500;adjustReason.rows=2;
    const adjust=adminNode('button','Áp dụng điều chỉnh','primary');adjust.type='button';adjust.onclick=async()=>{const delta=Number(amount.value),reason=adjustReason.value.trim();if(!Number.isSafeInteger(delta)||delta===0)return notify('Nhập số nguyên khác 0.');if(reason.length<10)return notify('Nhập lý do ít nhất 10 ký tự.');adjust.disabled=true;try{const result=await adminPost(`/api/admin/users/${user.id}/adjust`,{currency:currency.value,delta,reason});notify(`Số dư mới: ${result.balance}.`);await Promise.all([loadAdminUsers(),loadAdminLogs()])}catch(error){notify(error.message)}finally{adjust.disabled=false}};
    adjustment.append(currencyLabel,currency,amountLabel,adjustReason,adjust);
    const reset=adminNode('div',undefined,'admin-user-form'),resetReason=adminNode('textarea');resetReason.placeholder='Lý do đặt lại mật khẩu (10–500 ký tự)';resetReason.minLength=10;resetReason.maxLength=500;resetReason.rows=2;const resetButton=adminNode('button','Tạo mật khẩu tạm và thu hồi phiên','secondary');resetButton.type='button';const temporary=adminNode('input');temporary.readOnly=true;temporary.autocomplete='off';temporary.classList.add('admin-temp-password','hidden');const copy=adminNode('button','Sao chép mật khẩu','secondary');copy.type='button';copy.classList.add('hidden');copy.onclick=async()=>{try{await navigator.clipboard.writeText(temporary.value);notify('Đã sao chép mật khẩu tạm.')}catch{temporary.select();document.execCommand('copy');notify('Đã sao chép mật khẩu tạm.')}};
    resetButton.onclick=async()=>{const reason=resetReason.value.trim();if(reason.length<10)return notify('Nhập lý do ít nhất 10 ký tự.');if(String(user.id)===String(currentUser?.id))return notify('Không dùng công cụ này để đặt lại mật khẩu admin đang đăng nhập.');const bytes=crypto.getRandomValues(new Uint8Array(24)),password=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');resetButton.disabled=true;try{const result=await adminPost(`/api/admin/users/${user.id}/password`,{password,reason});temporary.value=password;temporary.classList.remove('hidden');copy.classList.remove('hidden');resetButton.disabled=true;resetReason.disabled=true;notify(`Đặt lại xong; đã thu hồi ${result.sessionsRevoked} phiên đăng nhập. Hãy gửi mật khẩu tạm an toàn cho người chơi.`);await loadAdminLogs()}catch(error){notify(error.message);resetButton.disabled=false}};
    reset.append(resetReason,resetButton,temporary,copy);
    tools.append(summary,profile,adjustment,reset);details.append(tools);suspend.type='button';suspend.onclick=async()=>{suspend.disabled=true;try{await adminPost(`/api/admin/users/${user.id}/${user.suspended?'unsuspend':'suspend'}`,{});await Promise.all([loadAdminUsers(),loadAdminOverview(),loadAdminLogs()])}catch(error){notify(error.message)}finally{suspend.disabled=false}};
    row.append(details,suspend);list.append(row);
  }
  if(!data.users.length)list.append(adminNode('p','Không tìm thấy tài khoản.','muted'));
}
async function adminPost(path,body){const response=await fetch(path,{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),data=await response.json();if(!response.ok)throw new Error(data.error||'Thao tác quản trị thất bại.');return data}

function askAdminClose(room){const dialog=document.querySelector('#adminCloseDialog'),input=document.querySelector('#adminCloseReason');document.querySelector('#adminCloseDescription').textContent=`Ph\u00f2ng ${room.name} \u00b7 ${room.roomId}. Ng\u01b0\u1eddi ch\u01a1i s\u1ebd \u0111\u01b0\u1ee3c \u0111\u01b0a v\u1ec1 s\u1ea3nh.`;input.value='';dialog.returnValue='';return new Promise(resolve=>{dialog.addEventListener('close',()=>resolve(dialog.returnValue==='confirm'?input.value.trim():null),{once:true});dialog.showModal();input.focus()})}
async function loadAdminRooms(){const response=await fetch('/api/admin/rooms',{credentials:'same-origin'});const data=await response.json();if(!response.ok)throw new Error(data.error||'Kh\u00f4ng t\u1ea3i \u0111\u01b0\u1ee3c ph\u00f2ng.');const list=document.querySelector('#adminRooms');list.replaceChildren();const active=data.rooms.filter(room=>['waiting','playing','sam-check'].includes(room.status));if(!active.length)list.innerHTML='<p class="muted">Kh\u00f4ng c\u00f3 ph\u00f2ng \u0111ang ho\u1ea1t \u0111\u1ed9ng.</p>';for(const room of active){const row=adminNode('div',undefined,'room-row'),details=adminNode('div'),name=adminNode('b',room.name),sub=adminNode('small',`${room.roomId} \u00b7 ${room.gameType==='tienlen'?'Ti\u1ebfn L\u00ean':'S\u00e2m'} \u00b7 ${room.playerCount}/${room.maxPlayers}`),button=adminNode('button','\u0110\u00f3ng ph\u00f2ng','join-btn');details.append(name,sub);button.onclick=async()=>{const reason=await askAdminClose(room);if(!reason)return;button.disabled=true;try{const res=await fetch(`/api/admin/rooms/${room.roomId}/close`,{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({reason})}),result=await res.json();if(!res.ok){notify(result.error||'Kh\u00f4ng \u0111\u00f3ng \u0111\u01b0\u1ee3c ph\u00f2ng.');return}await Promise.all([loadAdminRooms(),loadAdminLogs()])}catch(error){notify(error.message||'Kh\u00f4ng \u0111\u00f3ng \u0111\u01b0\u1ee3c ph\u00f2ng.')}finally{button.disabled=false}};row.append(details,button);list.append(row)}}

async function loadAdminReports(){const response=await fetch('/api/admin/reports',{credentials:'same-origin'});const data=await response.json();if(!response.ok)throw new Error(data.error||'Không tải được báo cáo.');const list=document.querySelector('#adminReports');list.replaceChildren();const pending=data.reports.filter(report=>report.status==='pending');if(!pending.length)list.innerHTML='<p class="muted">Không có báo cáo đang chờ.</p>';for(const report of pending){const row=adminNode('div',undefined,'room-row report-row'),details=adminNode('div'),title=adminNode('b',`${report.reported} · ${report.reason}`),sub=adminNode('small',`Báo bởi ${report.reporter}${report.details?' · '+report.details:''}`),actions=adminNode('div',undefined,'community-actions');details.append(title,sub);for(const action of ['reviewing','resolved','dismissed']){const button=adminNode('button',action==='reviewing'?'Đang xem':action==='resolved'?'Đã xử lý':'Bỏ qua');button.onclick=async()=>{const r=await fetch(`/api/admin/reports/${report.id}/${action}`,{method:'POST',credentials:'same-origin'});if(!r.ok)return notify('Không cập nhật được báo cáo.');await Promise.all([loadAdminReports(),loadAdminOverview()])};actions.append(button)}row.append(details,actions);list.append(row)}}

async function loadAdminLogs(){const response=await fetch('/api/admin/logs',{credentials:'same-origin'});const data=await response.json();if(!response.ok)throw new Error(data.error||'Kh\u00f4ng t\u1ea3i \u0111\u01b0\u1ee3c nh\u1eadt k\u00fd.');const list=document.querySelector('#adminLogs');list.replaceChildren();if(!data.logs.length)list.innerHTML='<p class="muted">Ch\u01b0a c\u00f3 thao t\u00e1c qu\u1ea3n tr\u1ecb.</p>';for(const log of data.logs.slice(0,20)){let detail='';try{const parsed=JSON.parse(log.details||'{}');detail=[parsed.reason,parsed.outcome,parsed.title,parsed.recipientCount?`gửi tới ${parsed.recipientCount} tài khoản`:null].filter(Boolean).join(' \u00b7 ')}catch{}const row=adminNode('div',undefined,'room-row'),title=adminNode('b',`${log.admin} \u00b7 ${log.action}`),sub=adminNode('small',`${log.targetType} ${log.targetId} \u00b7 ${new Date(log.createdAt+'Z').toLocaleString('vi-VN')}${detail?' \u00b7 '+detail:''}`);row.append(title,sub);list.append(row)}}

async function refreshAdmin(){try{if(!await loadAdminOverview()){adminTab.classList.add('hidden');history.replaceState(null,'',location.pathname+location.search+'#/rooms');showView('rooms',{updateUrl:false});notify('Bạn không có quyền truy cập khu vực quản trị.');return false}await Promise.all([loadAdminUsers(),loadAdminRooms(),loadAdminReports(),loadAdminLogs()]);return true}catch(error){notify(error.message);return false}}
window.checkAdmin=async()=>{try{const res=await fetch("/api/admin/access"); if(res.ok&&(await res.json()).allowed)await loadAdminOverview()}catch{}};
window.refreshAdmin=refreshAdmin;
document.querySelector('[data-view="admin"]')?.addEventListener('click',refreshAdmin);
document.querySelector('#adminUserSearch')?.addEventListener('input',()=>{clearTimeout(window.adminSearchTimer);window.adminSearchTimer=setTimeout(()=>loadAdminUsers().catch(error=>notify(error.message)),250)});

function setupAdminWorkspace() {
  if (document.querySelector('#adminSections')) return;
  const view = document.querySelector('#adminView');
  const columns = view.querySelector('.admin-columns');
  const nav = adminNode('nav', undefined, 'admin-sections');
  nav.id = 'adminSections';
  nav.setAttribute('aria-label','Mục quản trị');
  columns.before(nav);
  const panels = [
    ['Tài khoản',document.querySelector('#adminUsers').parentElement],
    ['Tài Xỉu',document.querySelector('#taixiuAdminPanel')],
    ['Phòng bài',document.querySelector('#adminRooms').parentElement],
    ['Báo cáo',document.querySelector('#adminReports').parentElement],
    ['Thông báo',document.querySelector('#adminAnnouncementPanel')],
    ['Nhật ký',document.querySelector('#adminLogs').parentElement]
  ];
  function activate(index) {
    panels.forEach(([,panel],i)=>{
      panel.hidden = i !== index;
      nav.children[i].setAttribute('aria-pressed',String(i===index));
    });
    columns.hidden = index===1;
    if(index===1) document.querySelector('#taixiuAdminRefresh').click();
  }
  panels.forEach(([label],index)=>{
    const button=adminNode('button',label);
    button.type='button';
    button.onclick=()=>activate(index);
    nav.append(button);
  });
  activate(0);
  const refresh=adminNode('button','Làm mới','secondary');
  refresh.onclick=async()=>{
    refresh.disabled=true;
    try {await refreshAdmin()} finally {refresh.disabled=false}
  };
  nav.append(refresh);
}

const mobileAdmin = adminNode('button','Quản trị','secondary');
mobileAdmin.id='mobileAdmin';
mobileAdmin.onclick=()=>adminTab.click();
document.querySelector('.topbar').append(mobileAdmin);

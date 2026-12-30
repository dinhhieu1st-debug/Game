function escapeSocialText(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

async function refreshInvitations() {
  const list = document.querySelector('#invitationsList');
  if (!list) return;
  try {
    const response = await fetch('/api/invitations', { credentials: 'same-origin' });
    if (response.status === 401) return;
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Không tải được lời mời.');
    list.innerHTML = data.invitations.length ? data.invitations.map(invite => `
      <div class="invite-row">
        <div><b>${escapeSocialText(invite.fromName)}</b><small>Mời bạn vào phòng ${escapeSocialText(invite.roomId)}</small></div>
        <div class="invite-actions"><button class="accept" data-invite-action="accept" data-invite-id="${escapeSocialText(invite.id)}">Vào phòng</button><button data-invite-action="decline" data-invite-id="${escapeSocialText(invite.id)}">Từ chối</button></div>
      </div>`).join('') : '<p class="muted">Bạn chưa có lời mời đang chờ.</p>';
    list.querySelectorAll('[data-invite-action]').forEach(button => button.onclick = async () => {
      const action = button.dataset.inviteAction;
      try {
        const result = await fetch(`/api/invitations/${encodeURIComponent(button.dataset.inviteId)}/${action}`, { method: 'POST', credentials: 'same-origin' });
        const body = await result.json();
        if (!result.ok) throw new Error(body.error || 'Không xử lý được lời mời.');
        if (action === 'accept') lobby(body.room);
        else notify('Đã từ chối lời mời.');
        refreshInvitations();
      } catch (error) { notify(error.message); }
    });
  } catch (error) { list.innerHTML = `<p class="muted">${escapeSocialText(error.message)}</p>`; }
}

const playerSearch = document.querySelector('#playerSearch');
if (playerSearch) playerSearch.oninput = async (event, output = document.querySelector('#searchResults')) => {
  const query = event.target.value.trim();
  const active = () => event.target.value.trim() === query;
  if (query.length < 2) {
    output.innerHTML = '<p class="muted">Nhập ít nhất 2 ký tự để tìm.</p>';
    return;
  }
  try {
    const response = await fetch('/api/users?q=' + encodeURIComponent(query), { credentials: 'same-origin' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Không tìm được người chơi.');
    if (!active()) return;
    output.innerHTML = data.users.length ? data.users.map(user => `
      <div class="room-row"><span class="room-icon">●</span><div><b>${escapeSocialText(user.username)}</b><small>Người chơi Hội Quán Bốn Mùa</small></div><div class="community-actions"><button data-friend-user="${escapeSocialText(user.id)}">Kết bạn</button><button data-invite-user="${escapeSocialText(user.id)}">Mời vào phòng</button></div></div>`).join('') : '<p class="muted">Không tìm thấy người chơi.</p>';
    output.querySelectorAll('[data-invite-user]').forEach(button => button.onclick = async () => {
      if (!currentRoom || currentRoom.roomId === 'OFFLINE') return notify('Hãy tạo hoặc vào phòng chờ trước khi mời.');
      try {
        const response = await fetch('/api/invitations', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ targetUserId: Number(button.dataset.inviteUser), roomId: currentRoom.roomId }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Không gửi được lời mời.');
        notify('Đã gửi lời mời vào phòng.');
      } catch (error) { notify(error.message); }
    });
    output.querySelectorAll('[data-friend-user]').forEach(button => button.onclick = async () => {
      try {
        const response = await fetch('/api/friends/request', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: Number(button.dataset.friendUser) }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Không gửi được lời mời kết bạn.');
        button.disabled = true;
        button.textContent = 'Đã gửi';
        notify('Đã gửi lời mời kết bạn.');
      } catch (error) { notify(error.message); }
    });
  } catch (error) { output.innerHTML = `<p class="muted">${escapeSocialText(error.message)}</p>`; }
};


refreshInvitations();
window.setInterval(refreshInvitations, 10000);

async function refreshFriends() {
  const [friendResponse, noticeResponse] = await Promise.all([
    fetch('/api/friends', { credentials: 'same-origin' }),
    fetch('/api/notifications', { credentials: 'same-origin' }),
  ]);
  if (friendResponse.status === 401) return;
  const data = await friendResponse.json();
  const friendList = document.querySelector('#friendsList');
  friendList.replaceChildren();
  if (!data.friends.length) friendList.innerHTML = '<p class="muted">Bạn chưa có bạn bè. Tìm người chơi để gửi lời mời.</p>';
  for (const friend of data.friends) {
    const row = document.createElement('div');
    row.className = 'room-row';
    const icon = document.createElement('span'); icon.className = 'room-icon'; icon.textContent = '✦';
    const label = document.createElement('div');
    const name = document.createElement('b'); name.textContent = friend.displayName || friend.username;
    const level = document.createElement('small'); level.textContent = `${friend.username} · ${Math.floor(friend.xp / 100) + 1} cấp`;
    label.append(name, level);
    const actions = document.createElement('div'); actions.className = 'community-actions';
    const remove = document.createElement('button'); remove.textContent = 'Gỡ'; remove.onclick = () => mutateFriend(`/api/friends/${friend.id}`, 'DELETE');
    const block = document.createElement('button'); block.textContent = 'Chặn'; block.onclick = () => mutateFriend(`/api/blocks/${friend.id}`, 'POST');
    actions.append(remove, block); row.append(icon, label, actions); friendList.append(row);
  }
  const requests = document.querySelector('#friendRequestsList'); requests.replaceChildren();
  if (!data.incoming.length) requests.innerHTML = '<p class="muted">Không có lời mời kết bạn đang chờ.</p>';
  for (const request of data.incoming) {
    const row = document.createElement('div'); row.className = 'room-row';
    const details = document.createElement('div'); const name = document.createElement('b'); name.textContent = request.username; details.append(name);
    const actions = document.createElement('div'); actions.className = 'community-actions';
    for (const action of ['accept','decline']) { const button = document.createElement('button'); button.textContent = action === 'accept' ? 'Chấp nhận' : 'Từ chối'; button.onclick = async () => { await mutateFriend(`/api/friends/requests/${request.id}/${action}`, 'POST'); }; actions.append(button); }
    row.append(details, actions); requests.append(row);
  }
  if (noticeResponse.ok) {
    const noticeData = await noticeResponse.json(), list = document.querySelector('#notificationsList'); list.replaceChildren();
    const card = list.closest('.community-card'), heading = card?.querySelector('h3');
    if (heading) {
      let badge = heading.querySelector('.notification-count');
      if (!badge) { badge = document.createElement('span'); badge.className = 'notification-count'; badge.setAttribute('aria-label', 'Thông báo chưa đọc'); heading.append(badge); }
      badge.textContent = noticeData.unread ? String(noticeData.unread) : '';
      let markAll = card.querySelector('#markAllNotificationsRead');
      if (!markAll) { markAll = document.createElement('button'); markAll.id = 'markAllNotificationsRead'; markAll.className = 'join-btn mark-all-notifications'; markAll.type = 'button'; markAll.textContent = 'Đánh dấu tất cả đã đọc'; heading.after(markAll); }
      markAll.disabled = !noticeData.unread;
      markAll.onclick = async () => { markAll.disabled = true; try { const response = await fetch('/api/notifications/read-all', { method: 'POST', credentials: 'same-origin' }); if (!response.ok) throw new Error('Không thể cập nhật thông báo.'); await refreshFriends(); } catch (error) { markAll.disabled = false; notify(error.message); } };
    }
    if (!noticeData.notifications.length) list.innerHTML = '<p class="muted">Chưa có thông báo.</p>';
    for (const note of noticeData.notifications.slice(0,8)) {
      const row = document.createElement('div'); row.className = 'room-row notification-row';
      const text = document.createElement('div'); const open = document.createElement('button');open.type='button';open.className='notification-open';
      open.textContent = note.kind === 'friend-request' ? `${note.payload.fromName} muốn kết bạn` : note.kind === 'friend-accepted' ? `${note.payload.username} đã chấp nhận lời mời` : note.kind === 'room-invitation' ? `${note.payload.fromName} mời bạn vào phòng ${note.payload.roomId}` : note.kind==='announcement'?(note.payload.title||'Thông báo Hội Quán'):'Thông báo Hội Quán';
      if(note.kind==='duel-invite') open.textContent=note.payload.fromName+' mời chơi '+note.payload.game
      if (!note.isRead) open.classList.add('unread-notice');
      const detail=document.createElement('small');detail.className='notification-detail hidden';detail.textContent=note.kind==='announcement'?(note.payload.message||'') : note.kind==='friend-request'?'Mở Cộng đồng → Lời mời kết bạn để phản hồi.':note.kind==='friend-accepted'?'Hai bạn hiện đã là bạn bè.':note.kind==='room-invitation'?`Mã phòng: ${note.payload.roomId}`:'Bạn có thông báo mới từ Hội Quán.';
      open.setAttribute('aria-expanded','false');open.setAttribute('aria-controls',`notification-detail-${note.id}`);detail.id=`notification-detail-${note.id}`;
      open.onclick=()=>{const expanded=open.getAttribute('aria-expanded')!=='true';open.setAttribute('aria-expanded',String(expanded));detail.classList.toggle('hidden',!expanded)};
      if(note.kind==='duel-invite'){
        detail.textContent='Mã '+note.payload.code+' · '
        const join=document.createElement('button')
        join.textContent='Vào phòng'
        join.onclick=()=>window.dispatchEvent(new CustomEvent('join-duel',{detail:note.payload.code}))
        detail.append(join)
      }
      text.append(open,detail);
      const mark = document.createElement('button'); mark.className = 'join-btn'; mark.textContent = note.isRead ? 'Đã đọc' : 'Đánh dấu đã đọc';
      mark.disabled = !!note.isRead; mark.onclick = async () => { mark.disabled=true;try{const response=await fetch(`/api/notifications/${note.id}/read`, { method: 'POST', credentials: 'same-origin' });if(!response.ok)throw new Error('Không cập nhật được thông báo.');mark.textContent='Đã đọc';open.classList.remove('unread-notice');const badge=card?.querySelector('.notification-count');if(badge){const count=Math.max(0,Number(badge.textContent)-1);badge.textContent=count?String(count):''}const all=card?.querySelector('#markAllNotificationsRead');if(all)all.disabled=Number(badge?.textContent||0)===0}catch(error){mark.disabled=false;notify(error.message)} };
      row.append(text, mark); list.append(row);
    }
  }
}

async function mutateFriend(path, method) {
  const response = await fetch(path, { method, credentials: 'same-origin' });
  const data = await response.json();
  if (!response.ok) return notify(data.error || 'Không cập nhật được danh sách bạn bè.');
  await refreshFriends();
}

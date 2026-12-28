function currentSeason() {
  const month = new Date().getUTCMonth() + 1;
  if (month >= 3 && month <= 5) return 'Mùa Xuân';
  if (month >= 6 && month <= 8) return 'Mùa Hạ';
  if (month >= 9 && month <= 11) return 'Mùa Thu';
  return 'Mùa Đông';
}

async function refreshMissions() {
  const response = await fetch('/api/missions', { credentials: 'same-origin' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Không tải được nhiệm vụ.');
  renderMissions(data.missions, document.querySelector('#missionsList'));
  document.querySelector('#seasonTitle').textContent = currentSeason();
  renderMissions(data.missions.filter(mission => mission.scope === 'weekly'), document.querySelector('#seasonChallenge'));
}

function renderMissions(missions, target) {
  target.replaceChildren();
  if (!missions.length) { target.innerHTML = '<p class="muted">Chưa có nhiệm vụ.</p>'; return; }
  for (const mission of missions) {
    const card = document.createElement('article'); card.className = 'mission-card';
    const kicker = document.createElement('small'); kicker.textContent = mission.scope === 'daily' ? 'NHIỆM VỤ HÔM NAY' : 'THỬ THÁCH 7 NGÀY';
    const title = document.createElement('h3'); title.textContent = mission.title;
    const description = document.createElement('p'); description.textContent = mission.description;
    const progress = document.createElement('div'); progress.className = 'mission-progress';
    const bar = document.createElement('span'); bar.style.width = `${Math.min(100, mission.progress / mission.target * 100)}%`; progress.append(bar);
    const status = document.createElement('small'); status.textContent = `${mission.progress} / ${mission.target} · +${mission.xp} XP · +${mission.points} điểm phong cách`;
    const button = document.createElement('button'); button.className = mission.complete && !mission.claimed ? 'primary large' : 'join-btn';
    button.textContent = mission.claimed ? 'Đã nhận' : mission.complete ? 'Nhận phần thưởng' : 'Đang thực hiện';
    button.disabled = !mission.complete || mission.claimed;
    if (mission.complete && !mission.claimed) button.onclick = async () => {
      try { const res = await fetch(`/api/missions/${mission.key}/claim`, { method:'POST', credentials:'same-origin' }); const result=await res.json(); if(!res.ok)throw new Error(result.error||'Không nhận được phần thưởng.'); notify('Đã nhận kinh nghiệm và điểm phong cách.'); await Promise.all([refreshMissions(),window.refreshProfile?.()]); }
      catch(error){notify(error.message)}
    };
    card.append(kicker,title,description,progress,status,button); target.append(card);
  }
}

async function refreshCollection() {
  const [storeResponse, inventoryResponse] = await Promise.all([
    fetch('/api/store', { credentials:'same-origin' }),
    fetch('/api/inventory', { credentials:'same-origin' }),
  ]);
  const store=await storeResponse.json(),inventory=await inventoryResponse.json();
  if(!storeResponse.ok)throw new Error(store.error||'Không tải được cửa hàng.');
  if(!inventoryResponse.ok)throw new Error(inventory.error||'Không tải được bộ sưu tập.');
  document.querySelector('#styleBalance').textContent=store.stylePoints;
  const list=document.querySelector('#storeList');list.replaceChildren();
  for(const item of store.items){
    const card=document.createElement('article');card.className='store-item';
    const preview=document.createElement('div');preview.className='store-preview '+item.kind.replaceAll('-','_');preview.textContent=item.kind==='theme'?'✦':item.kind==='card-back'?'▧':'❖';
    const name=document.createElement('h3');name.textContent=item.name;
    const description=document.createElement('p');description.textContent=item.description;
    const cost=document.createElement('small');cost.textContent=`${item.cost} điểm phong cách`;
    const action=document.createElement('button');action.className='join-btn';action.textContent=item.owned?'Đã sở hữu':'Đổi vật phẩm';action.disabled=!!item.owned;
    if(!item.owned)action.onclick=async()=>{try{const res=await fetch(`/api/store/${item.id}/buy`,{method:'POST',credentials:'same-origin'});const result=await res.json();if(!res.ok)throw new Error(result.error||'Chưa đổi được vật phẩm.');notify('Đã thêm vật phẩm vào bộ sưu tập.');await Promise.all([refreshCollection(),window.refreshProfile?.()])}catch(error){notify(error.message)}};
    card.append(preview,name,description,cost,action);list.append(card);
  }
  const owned=document.querySelector('#inventoryList');owned.replaceChildren();
  if(!inventory.items.length)owned.innerHTML='<p class="muted">Chưa có vật phẩm. Có thể đổi bằng điểm phong cách kiếm trong game.</p>';
  for(const item of inventory.items){
    const row=document.createElement('div');row.className='room-row';const name=document.createElement('div');
    const title=document.createElement('b');title.textContent=item.name;const kind=document.createElement('small');kind.textContent=item.kind==='theme'?'Chủ đề bàn':item.kind==='card-back'?'Mặt lưng bài':'Danh hiệu';name.append(title,kind);
    const selected=item.kind==='theme'?inventory.profile.theme_id===item.id:item.kind==='card-back'?inventory.profile.card_back_id===item.id:inventory.profile.title_id===item.id;
    const button=document.createElement('button');button.className='join-btn';button.textContent=selected?'Đang dùng':'Trang bị';button.disabled=selected;button.onclick=async()=>{try{const res=await fetch(`/api/inventory/${item.id}/equip`,{method:'POST',credentials:'same-origin'});const d=await res.json();if(!res.ok)throw new Error(d.error||'Không trang bị được.');await Promise.all([refreshCollection(),window.refreshProfile?.()])}catch(error){notify(error.message)}};
    row.append(name,button);owned.append(row);
  }
}

document.querySelector('[data-view="missions"]')?.addEventListener('click',()=>refreshMissions().catch(error=>notify(error.message)));
document.querySelector('[data-view="events"]')?.addEventListener('click',()=>refreshMissions().catch(error=>notify(error.message)));
document.querySelector('[data-view="collection"]')?.addEventListener('click',()=>refreshCollection().catch(error=>notify(error.message)));

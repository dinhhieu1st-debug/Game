const suits=['♠','♥','♦','♣'];
const values=['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
let hand=[];
const views=['rooms','online','offline','players'];
function showView(name){document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.view===name));views.forEach(v=>document.querySelector('#'+v+'View')?.classList.toggle('hidden',v!==name));document.querySelector('.table').style.display=name==='table'?'block':'none'}
document.querySelectorAll('.tab').forEach(tab=>tab.onclick=()=>showView(tab.dataset.view));
document.querySelectorAll('[data-view-target]').forEach(btn=>btn.onclick=()=>showView(btn.dataset.viewTarget));
document.querySelector('#createRoom').onclick=()=>alert('Tạo phòng online sẽ được kết nối với hệ thống phòng ở bước multiplayer.');
document.querySelector('#joinRoom').onclick=()=>{const code=prompt('Nhập mã phòng 6 ký tự');if(code)alert('Đã nhận mã phòng '+code.toUpperCase())};
document.querySelectorAll('.join-btn').forEach(btn=>btn.onclick=()=>alert('Phòng mẫu đã sẵn sàng. Multiplayer đang được kết nối.'));
document.querySelector('#playerSearch').oninput=async e=>{const q=e.target.value.trim();const out=document.querySelector('#searchResults');if(q.length<2){out.innerHTML='<p class="muted">Nhập ít nhất 2 ký tự để tìm.</p>';return}const res=await fetch('/api/users?q='+encodeURIComponent(q));const data=await res.json();out.innerHTML=data.users.length?data.users.map(u=>`<div class="room-row"><span class="room-icon">●</span><div><b>${u.username}</b><small>${u.coins} xu · Đang sẵn sàng</small></div><button class="join-btn">Mời</button></div>`).join(''):'<p class="muted">Không tìm thấy người chơi.</p>'};
showView('rooms');
let registerMode=false;const authScreen=document.querySelector('#authScreen');
function setAuth(mode){registerMode=mode;document.querySelector('#authTitle').textContent=mode?'Đăng ký':'Đăng nhập';document.querySelector('#authForm button').textContent=mode?'Tạo tài khoản':'Đăng nhập';document.querySelector('#toggleAuth').textContent=mode?'Đã có tài khoản? Đăng nhập':'Chưa có tài khoản? Đăng ký'}
document.querySelector('#toggleAuth').onclick=()=>setAuth(!registerMode);
document.querySelector('#authForm').onsubmit=async e=>{e.preventDefault();const username=document.querySelector('#username').value.trim(),password=document.querySelector('#password').value;const res=await fetch('/api/'+(registerMode?'register':'login'),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,password})});const data=await res.json();if(!res.ok){document.querySelector('#authError').textContent=data.error;return}sessionStorage.setItem('samUser',JSON.stringify(data.user));document.querySelector('#profileName').textContent=data.user.username;authScreen.style.display='none'};
document.querySelector('#logoutBtn').onclick=()=>{sessionStorage.removeItem('samUser');authScreen.style.display='block'};
const savedUser=sessionStorage.getItem('samUser');if(savedUser){document.querySelector('#profileName').textContent=JSON.parse(savedUser).username;authScreen.style.display='none'}
function renderHand(){const el=document.querySelector('#hand');el.innerHTML='';hand.forEach((card,index)=>{const node=document.createElement('button');node.className='card '+(['♥','♦'].includes(card.suit)?'red':'');node.textContent=card.value+card.suit;node.dataset.index=index;node.onclick=()=>node.classList.toggle('selected');el.appendChild(node)});document.querySelector('#playerCount').textContent=`${hand.length} lá`}
function newHand(){hand=Array.from({length:10},(_,i)=>({value:values[(i*3+2)%values.length],suit:suits[i%4]}));renderHand()}
document.querySelector('#sortBtn').onclick=()=>{hand.sort((a,b)=>values.indexOf(a.value)-values.indexOf(b.value));renderHand()};
document.querySelector('#playBtn').onclick=()=>{const selected=[...document.querySelectorAll('.card.selected')].map(x=>Number(x.dataset.index));if(!selected.length){alert('Hãy chọn ít nhất một quân bài.');return}const cards=selected.map(i=>hand[i]);document.querySelector('#lastPlay').textContent=`Bạn vừa đánh: ${cards.map(c=>c.value+c.suit).join(' ')}`;hand=hand.filter((_,i)=>!selected.includes(i));renderHand();document.querySelector('#turnNote').textContent=hand.length?'Đang chờ đối thủ...':'Bạn đã hết bài!';document.querySelector('#playBtn').disabled=!hand.length};
document.querySelector('#newGameBtn').onclick=()=>{newHand();document.querySelector('#lastPlay').textContent='Chưa có quân bài nào được đánh';document.querySelector('#turnNote').textContent='Đến lượt của bạn';document.querySelector('#playBtn').disabled=false};
newHand();

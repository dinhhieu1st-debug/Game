const suits=['♠','♥','♦','♣'];
const values=['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
let hand=[];
function renderHand(){const el=document.querySelector('#hand');el.innerHTML='';hand.forEach((card,index)=>{const node=document.createElement('button');node.className='card '+(['♥','♦'].includes(card.suit)?'red':'');node.textContent=card.value+card.suit;node.dataset.index=index;node.onclick=()=>node.classList.toggle('selected');el.appendChild(node)});document.querySelector('#playerCount').textContent=`${hand.length} lá`}
function newHand(){hand=Array.from({length:10},(_,i)=>({value:values[(i*3+2)%values.length],suit:suits[i%4]}));renderHand()}
document.querySelector('#sortBtn').onclick=()=>{hand.sort((a,b)=>values.indexOf(a.value)-values.indexOf(b.value));renderHand()};
document.querySelector('#playBtn').onclick=()=>{const selected=[...document.querySelectorAll('.card.selected')].map(x=>Number(x.dataset.index));if(!selected.length){alert('Hãy chọn ít nhất một quân bài.');return}const cards=selected.map(i=>hand[i]);document.querySelector('#lastPlay').textContent=`Bạn vừa đánh: ${cards.map(c=>c.value+c.suit).join(' ')}`;hand=hand.filter((_,i)=>!selected.includes(i));renderHand();document.querySelector('#turnNote').textContent=hand.length?'Đang chờ đối thủ...':'Bạn đã hết bài!';document.querySelector('#playBtn').disabled=!hand.length};
document.querySelector('#newGameBtn').onclick=()=>{newHand();document.querySelector('#lastPlay').textContent='Chưa có quân bài nào được đánh';document.querySelector('#turnNote').textContent='Đến lượt của bạn';document.querySelector('#playBtn').disabled=false};
newHand();

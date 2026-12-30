import {localBoard,openDuel} from './duels.js'
import {catalog} from './duel-rules.js'
(() => {
  const games = [
    ['Ô ăn quan','Hai người','Rải sỏi dưới gốc bàng',()=>localBoard('quan',stage,say)],
    ['Cờ ca rô','Hai người','Năm dấu trên trang vở',()=>localBoard('caro',stage,say)],
    ['Oẳn tù tì','Đấu máy','Ai được thả diều trước?',hands],
    ['Nhảy dây','Một người','Mười nhịp giờ ra chơi',jump],
    ['Lật hình','Một người','Tìm đôi trong hộp đồ chơi',pairs]
  ];
  const yard = document.querySelector('#yard');
  const dialog = document.querySelector('#yardGame');
  const stage = dialog.querySelector('.stage');
  const say = (text,finished=false) => {
    GameUI.status(dialog.querySelector('output'),text,finished);
    if(finished) GameUI.clock(false);
  };
  const rules = text => dialog.querySelector('p').textContent = text;
  const button = (label, click, parent = stage) => {
    const el = document.createElement('button');
    el.textContent = label;
    el.onclick = click;
    parent.append(el);
    return el;
  };
  const online=button('Chơi online',()=>{},dialog.querySelector('footer'))
  let cleanup = () => {};
  games.forEach(([title, mode, story, play], i) => {
    const tile = button('', start, yard);
    tile.innerHTML = `<i aria-hidden="true">${['⠿','×○','✌','〰','◆'][i]}</i><span><b>${title}</b><small>${mode}</small></span>`;
    function start() {
      cleanup();
      stage.replaceChildren();
      stage.className = 'stage g' + i;
      dialog.querySelector('h2').textContent = title;
      dialog.querySelector('small').textContent = story;
      dialog.querySelector('.again').onclick = start;
      if (!dialog.open) dialog.showModal();
      GameUI.clock(true);
      online.hidden=i>1
      if(i<2){
        const key=i===0?'quan':'caro'
        rules(catalog[key].help)
        online.onclick=()=>openDuel(key)
      }
      play();
    }
  });
  dialog.querySelector('.exit').onclick = () => dialog.close();
  dialog.onclose = () => cleanup();
  window.addEventListener('hashchange', () => dialog.close());

  function hands() {
    rules('Búa thắng kéo, kéo thắng bao, bao thắng búa. Ai đạt 3 điểm trước sẽ được thả diều.');
    const choices = ['Búa','Kéo','Bao'];
    let a = 0, b = 0;
    say('Bạn 0 – 0 Máy');
    choices.forEach((name,i) => button(['✊ ','✌️ ','🖐️ '][i]+name, () => {
      if (Math.max(a,b) === 3) return;
      const j = Math.floor(Math.random()*3);
      if ((i+1)%3 === j) a++;
      else if (i !== j) b++;
      say(`${name} · ${a} – ${b} · Máy ra ${choices[j]} ${a===3?'· Bạn thắng!':b===3?'· Máy thắng!':''}`,a===3 || b===3);
    }));
  }

  function pairs() {
    rules('Lật hai ô mỗi lượt. Tìm đủ 6 đôi trong 12 lượt.');
    const deck = [...'🪁⚽🧸🥁🎯🪀🪁⚽🧸🥁🎯🪀'];
    for (let i=11;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]] = [deck[j],deck[i]];
    }
    let first, timer, turns = 0, found = 0;
    say('0 / 6 đôi · Còn 12 lượt');
    cleanup = () => clearTimeout(timer);
    deck.forEach(icon => {
      const card = button('?', () => {
        if (timer || turns===12 || card.textContent!=='?') return;
        card.textContent = icon;
        if (!first) { first = card; return; }
        const prev = first;
        first = null;
        turns++;
        if (prev.textContent === icon) {
          found++;
          card.className = prev.className = 'win';
        } else timer = setTimeout(() => {
          prev.textContent = card.textContent = '?';
          timer = null;
        },750);
        say(found===6 ? 'Đủ 6 đôi sau '+turns+' lượt!' : turns===12 ? 'Hết lượt · '+found+' đôi' : found+' / 6 đôi · Còn '+(12-turns)+' lượt',found===6 || turns===12);
      });
    });
  }

  function jump() {
    rules('Bấm Nhảy khi vạch trắng vào vùng vàng. Mỗi lượt qua dây chỉ nhảy một lần. Trượt 3 lần là dừng.');
    stage.innerHTML = '<div class="rope"><i></i></div>';
    const marker = stage.querySelector('i');
    let frame, start, hit, score=0, misses=0, position;
    cleanup = () => cancelAnimationFrame(frame);
    say('Sẵn sàng?');
    function update() {
      say(score===10 ? 'Đủ 10 nhịp!' : misses===3 ? 'Vướng dây · '+score+' nhịp' : score+' / 10 nhịp · Trượt '+misses+' / 3',score===10 || misses===3);
      if (score===10 || misses===3) { cleanup(); action.disabled=true; }
    }
    function tick(now) {
      position = Math.max(0,(now-start)/(1700-score*65));
      if (position>=1) {
        if (!hit) misses++;
        start=now;
        position=0;
        hit=false;
        action.disabled=false;
        update();
      }
      marker.style.left=position*100+'%';
      if (misses<3 && score<10) frame=requestAnimationFrame(tick);
    }
    const action = button('Bắt đầu', () => {
      if (start===undefined) {
        start=performance.now();
        action.textContent='Nhảy';
        update();
        return tick(start);
      }
      hit=true;
      action.disabled=true;
      if (position>=.4 && position<=.6) score++;
      else misses++;
      update();
    });
  }

})();

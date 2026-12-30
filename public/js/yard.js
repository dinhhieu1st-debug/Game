import {localBoard,openDuel} from './duels.js'
import {catalog} from './duel-rules.js'
import {openRulesModal} from './rules-modal.js'
import {RPS_CHOICES,createRpsMatch,playRpsTurn,createJumpState,stepJumpState,triggerJump,createMemoryState,flipMemoryCard,resolveMemoryMismatch,PAIR_ICONS} from './yard-rules.js'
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
  const yardIds = ['quan','caro','oantuti','nhayday','lathinh'];
  const online=button('Chơi online',()=>{},dialog.querySelector('footer'))
  const rulesBtn=button('Luật chơi',()=>{},dialog.querySelector('footer'))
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
      rulesBtn.onclick = () => openRulesModal(yardIds[i], 'quick');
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
    const state = createRpsMatch();
    say('Bạn 0 – 0 Máy');
    RPS_CHOICES.forEach((name,i) => button(['✊ ','✌️ ','🖐️ '][i]+name, () => {
      if (state.winner !== null) return;
      const j = Math.floor(Math.random()*3);
      playRpsTurn(state, i, j);
      say(`${name} · ${state.a} – ${state.b} · Máy ra ${RPS_CHOICES[j]} ${state.winner===0?'· Bạn thắng!':state.winner===1?'· Máy thắng!':''}`,state.winner !== null);
    }));
  }

  function pairs() {
    rules('Lật hai ô mỗi lượt. Tìm đủ 6 đôi trong 12 lượt.');
    const deck = [...PAIR_ICONS, ...PAIR_ICONS];
    for (let i=deck.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]] = [deck[j],deck[i]];
    }
    const state = createMemoryState(deck);
    let timer = null, runId = 0;
    say('0 / 6 đôi · Còn 12 lượt');
    cleanup = () => { runId++; clearTimeout(timer); timer = null; };
    const buttons = [];
    deck.forEach((icon, index) => {
      const card = button('?', () => {
        const res = flipMemoryCard(state, index);
        if (!res.accepted) return;
        card.textContent = icon;
        if (res.match) {
          buttons.forEach((b, k) => { if (state.matched[k]) b.className = 'win'; });
        } else if (res.pending) {
          const myRun = runId;
          const [i1, i2] = state.open;
          timer = setTimeout(() => {
            if (myRun !== runId) return;
            buttons[i1].textContent = buttons[i2].textContent = '?';
            resolveMemoryMismatch(state);
            timer = null;
          }, 750);
        }
        if (res.match !== undefined) {
          say(state.won ? 'Đủ 6 đôi sau '+state.turns+' lượt!' : state.done ? 'Hết lượt · '+state.found+' đôi' : state.found+' / 6 đôi · Còn '+(state.maxTurns-state.turns)+' lượt', state.done);
        }
      });
      buttons.push(card);
    });
  }

  function jump() {
    rules('Bấm Nhảy hoặc phím Space khi vạch trắng vào vùng vàng. Mỗi lượt qua dây chỉ nhảy một lần. Trượt 3 lần là dừng.');
    stage.innerHTML = '<div class="rope"><i></i></div>';
    const marker = stage.querySelector('i');
    const state = createJumpState();
    let frame = null, lastNow = null, started = false, lastTriggerAt = 0;
    function onKey(e) {
      if (e.code === 'Space' && dialog.open) {
        e.preventDefault();
        doJump();
      }
    }
    window.addEventListener('keydown', onKey);
    cleanup = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKey);
    };
    say('Sẵn sàng?');
    function update() {
      say(state.score===state.maxScore ? 'Đủ 10 nhịp!' : state.misses===state.maxMisses ? 'Vướng dây · '+state.score+' nhịp' : state.score+' / 10 nhịp · Trượt '+state.misses+' / 3', state.done);
      if (state.done) { cancelAnimationFrame(frame); action.disabled=true; }
    }
    function tick(now) {
      const dt = lastNow == null ? 0 : Math.min(100, now - lastNow);
      lastNow = now;
      const prevCycle = state.hitThisCycle;
      stepJumpState(state, dt);
      if (prevCycle && !state.hitThisCycle && !state.done) action.disabled = false;
      marker.style.left = state.position * 100 + '%';
      update();
      if (!state.done) frame = requestAnimationFrame(tick);
    }
    function doJump() {
      const now = performance.now();
      if (now - lastTriggerAt < 80) return; // Prevent double touch+click
      lastTriggerAt = now;
      if (!started) {
        started = true;
        lastNow = now;
        action.textContent = 'Nhảy';
        update();
        frame = requestAnimationFrame(tick);
        return;
      }
      const res = triggerJump(state);
      if (res.accepted) {
        action.disabled = true;
        update();
      }
    }
    const action = button('Bắt đầu', doJump);
  }

})();

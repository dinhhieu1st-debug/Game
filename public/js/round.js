const baseRenderServerTable = renderServerTable;
let lastAnimatedPlayKey = null;

function animateLatestPlay(room) {
  const event = room?.events?.at(-1);
  if (event?.type !== 'play') return;
  const key = `${room.roomId}:${room.stateVersion || 0}:${event.playerId || event.name}:${event.count}`;
  if (key === lastAnimatedPlayKey) return;
  lastAnimatedPlayKey = key;
  const players = room.players || [];
  const selfIndex = players.findIndex(player => String(player.id) === String(me().id));
  const actorIndex = players.findIndex(player => event.playerId != null ? String(player.id) === String(event.playerId) : player.name === event.name);
  if (selfIndex < 0 || actorIndex < 0) return;
  const offset = (actorIndex - selfIndex + players.length) % players.length;
  const seatOrder = players.length === 2 ? [2] : players.length === 3 ? [0, 1] : players.length === 4 ? [0, 2, 1] : [0, 2, 1, 3];
  const seat = offset === 0 ? -1 : seatOrder[offset - 1];
  const origins = [{ x: -145, y: -35, r: -8 }, { x: 145, y: -35, r: 8 }, { x: 0, y: -135, r: 0 }, { x: 150, y: 30, r: 8 }];
  const origin = seat < 0 ? { x: 0, y: 145, r: 0 } : origins[seat];
  document.querySelectorAll('#playedCards .real-card').forEach((card, index) => {
    card.style.setProperty('--drop-x', `${origin.x}px`);
    card.style.setProperty('--drop-y', `${origin.y}px`);
    card.style.setProperty('--drop-rotate', `${origin.r}deg`);
    card.style.setProperty('--card-index', index);
    card.classList.add('card-drop-in');
  });
}

function renderRoundSummary(room) {
  const panel = document.querySelector('#roundSummary');
  if (!panel) return;
  GameUI.status(panel,undefined,room?.status==='finished');
  panel.replaceChildren();
  if (room?.status !== 'finished') {
    panel.classList.add('hidden');
    return;
  }
  panel.classList.remove('hidden');
  const winnerEvent = room.events?.findLast(event => event.type === 'winner');
  const winner = room.players.find(player => String(player.id) === String(room.roundWinner)) || room.players.find(player => player.name === winnerEvent?.name);
  const title = document.createElement('h2');
  title.textContent = winner ? `${winner.name} thắng ván này` : 'Ván đã kết thúc';
  panel.append(title);
  const stake = Number(room.stake || 0);
  const coinDelta = stake && room.stakeReserved && room.stakeSettled ? (String(room.roundWinner) === String(me().id) ? stake * (room.players.length - 1) : -stake) : 0;
  const subtitle = document.createElement('p');
  subtitle.textContent = stake && room.stakeReserved ? room.stakeSettled ? `Xu ảo: ${coinDelta > 0 ? '+' : ''}${coinDelta} xu · cược ${stake} xu/người · không quy đổi` : `Đang xác nhận kết quả cược ${stake} xu/người…` : 'Kết quả điểm luyện tập · không quy đổi';
  panel.append(subtitle);
  const isOffline = room.roomId === 'OFFLINE';
  const isOwner = !isOffline && String(room.owner) === String(me().id);
  const actions = document.createElement('div');
  actions.className = 'round-summary-actions';
  const playAgain = document.createElement('button');
  playAgain.type = 'button';
  playAgain.className = 'primary';
  playAgain.textContent = isOffline ? 'Chơi lại' : isOwner ? 'Tái đấu' : 'Chờ chủ phòng mở ván';
  playAgain.disabled = !isOffline && !isOwner;
  playAgain.title = !isOffline && !isOwner ? 'Chỉ chủ phòng mới có thể bắt đầu ván tiếp theo.' : '';
  playAgain.addEventListener('click', () => {
    if (isOffline) startPractice();
    else document.querySelector('#newGameBtn')?.click();
  });
  const finishRoom = document.createElement('button');
  finishRoom.type = 'button';
  finishRoom.className = 'secondary';
  finishRoom.textContent = isOffline ? 'Kết thúc luyện tập' : isOwner ? 'Kết thúc phòng & rời' : 'Rời phòng';
  finishRoom.addEventListener('click', () => {
    if (isOffline) document.querySelector('#leaveTableBtn')?.click();
    else if (isOwner) document.querySelector('#closeTableBtn')?.click();
    else document.querySelector('#leaveFinishedRoom')?.click();
  });
  actions.append(playAgain, finishRoom);
  if (!isOffline && !isOwner) {
    const hint = document.createElement('small');
    hint.className = 'round-summary-hint';
    hint.textContent = 'Chủ phòng sẽ quyết định khi nào bắt đầu ván tiếp theo.';
    actions.append(hint);
  }
  panel.append(actions);
  if (stake && room.stakeReserved && room.stakeSettled && panel.dataset.balanceRound !== room.roundId) {
    panel.dataset.balanceRound = room.roundId;
    fetch('/api/me', { credentials: 'same-origin' }).then(response => response.ok ? response.json() : null).then(data => {
      if (!data?.user || panel.dataset.balanceRound !== room.roundId) return;
      window.showCoinBalance?.(data.user.coins);
      const balance = document.createElement('p');
      balance.className = 'round-wallet';
      balance.textContent = `Số dư sau ván: ${data.user.coins} xu ảo`;
      panel.insertBefore(balance, panel.children[1] || null);
    }).catch(() => {});
  }
  const results = room.results || [];
  for (const player of room.players) {
    const result = results.find(item => String(item.id) === String(player.id));
    const row = document.createElement('div');
    row.className = 'round-result' + (String(player.id) === String(room.roundWinner) ? ' winner' : '');
    const name = document.createElement('b');
    name.textContent = player.name;
    const score = document.createElement('span');
    score.className = 'score' + ((result?.delta || 0) < 0 ? ' negative' : '');
    score.textContent = `${(result?.delta || 0) > 0 ? '+' : ''}${result?.delta || 0} điểm · Tổng ${player.practicePoints || 0}`;
    row.append(name, score);
    if(String(player.id)===String(room.roundWinner)&&stake&&room.stakeReserved&&room.stakeSettled){const reward=document.createElement('span');reward.className='score';reward.textContent=`Th\u01b0\u1edfng qu\u1ef9 c\u01b0\u1ee3c +${stake*room.players.length} xu`;row.append(reward)}
    const reasons = document.createElement('small');
    reasons.textContent = result?.reasons?.join(' · ') || (String(player.id) === String(room.roundWinner) ? 'Về nhất' : `Còn ${player.count} lá`);
    row.append(reasons);
    if (Array.isArray(player.remaining) && player.remaining.length) {
      const cards = document.createElement('div');
      cards.className = 'revealed-hand';
      cards.setAttribute('aria-label', `Bài còn lại của ${player.name}`);
      for (const card of player.remaining) cards.append(cardNode(card, true));
      row.append(cards);
    }
    panel.append(row);
  }
}

const samControls = document.createElement('div');
samControls.className = 'sam-controls hidden';
samControls.setAttribute('role', 'group');
samControls.setAttribute('aria-label', 'Lựa chọn báo Sâm');
samControls.innerHTML = '<div class="sam-controls-copy"><b>Bạn có muốn báo Sâm?</b><small>Chọn trước khi ván bắt đầu. Nếu không có ai báo, người đi đầu sẽ mở ván.</small></div><div class="sam-controls-actions"><button type="button" class="primary" id="samCall">Báo Sâm</button><button type="button" class="secondary" id="samDecline">Không Sâm</button></div><div class="sam-controls-status"><span id="samProgress"></span><span id="samCountdown" aria-live="off"></span></div>';
const centerPlay = document.querySelector('.center-play');
if (centerPlay) centerPlay.insertBefore(samControls, document.querySelector('#lastPlay'));

async function chooseSam(choice) {
  if (!currentRoom || currentRoom.roomId === 'OFFLINE') return notify('Báo Sâm chỉ có trong phòng online.');
  const buttons = [document.querySelector('#samCall'), document.querySelector('#samDecline')];
  buttons.forEach(button => { button.disabled = true; });
  try {
    const result = await apiRoomAction('/' + currentRoom.roomId + '/sam-decision', { choice });
    acceptState(result);
  } catch (error) { notify(error.message); }
  finally { buttons.forEach(button => { button.disabled = false; }); if (currentRoom) renderServerTable(currentRoom); }
}
document.querySelector('#samCall').onclick = () => chooseSam('call');
document.querySelector('#samDecline').onclick = () => chooseSam('pass');

let samClock = null;
let turnClock = null;
function updateTurnClock(deadline, active, serverNow) {
  clearInterval(turnClock);
  const clock = document.querySelector('#turnClock');
  if (!clock) return;
  clock.classList.toggle('hidden', !active || !deadline);
  clock.classList.remove('urgent');
  if (!active || !deadline) return;
  const value = document.querySelector('#turnClockValue');
  const clockOffset = Number.isFinite(serverNow) ? serverNow - Date.now() : 0;
  const tick = () => {
    const clientNow = Date.now() + clockOffset;
    const remaining = Math.max(0, Math.ceil((deadline - clientNow) / 1000));
    value.textContent = String(remaining);
    clock.classList.toggle('urgent', remaining <= 3);
  };
  tick();
  turnClock = window.setInterval(tick, 100);
}
function updateSamClock(deadline) {
  clearInterval(samClock);
  const label = document.querySelector('#samCountdown');
  if (!deadline) { label.textContent = ''; return; }
  const tick = () => { label.textContent = `${Math.max(0, Math.ceil((deadline - Date.now()) / 1000))} giây`; };
  tick();
  samClock = window.setInterval(tick, 250);
}

renderServerTable = function (room) {
  baseRenderServerTable(room);
  animateLatestPlay(room);
  renderRoundSummary(room);
  updateTurnClock(room?.turnDeadline, room?.status === 'playing', room?.serverNow);
  const open = room?.status === 'sam-check';
  samControls.classList.toggle('hidden', !open);
  document.querySelector('#samCall').disabled = !open || room.samDecision !== null;
  document.querySelector('#samDecline').disabled = !open || room.samDecision !== null;
  document.querySelector('#samCall').textContent = room?.samDecision === true ? 'Đã báo Sâm' : 'Báo Sâm';
  document.querySelector('#samDecline').textContent = room?.samDecision === false ? 'Đã chọn không Sâm' : 'Không Sâm';
  const samProgress = document.querySelector('#samProgress');
  if (samProgress) samProgress.textContent = open ? `Đã chọn ${room.samVoteCount || 0}/${room.samPlayerCount || room.players.length} người` : '';
  updateSamClock(open ? room.samDeadline : null);
  if (open) document.querySelector('#turnNote').textContent = room.samDecision === null ? 'Ván Sâm sắp bắt đầu' : 'Đã ghi nhận lựa chọn của bạn';
  else if (room?.samCaller) {
    const caller = room.players.find(player => String(player.id) === String(room.samCaller));
    document.querySelector('#turnNote').textContent = `Báo Sâm: ${caller?.name || ''} · đánh được hết bài mà không bị chặn để thắng.`;
  }
};

document.querySelector('#newGameBtn').onclick = async () => {
  if (localPractice) return startPractice();
  if (!currentRoom) return notify('Hãy vào phòng trước khi bắt đầu ván mới.');
  if (currentRoom.status !== 'finished') return notify('Hãy chờ ván hiện tại kết thúc.');
  if (String(currentRoom.owner) !== String(me().id)) return notify('Chỉ chủ phòng mới có thể bắt đầu ván tiếp theo.');
  try {
    const result = await apiRoom('/' + currentRoom.roomId + '/next-round', {});
    acceptState(result);
  } catch (error) { notify(error.message); }
};

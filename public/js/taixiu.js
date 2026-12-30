const txFaces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
let txRoomId = null;
let txSnapshot = null;
let txSocket = null;
let txReconnectTimer = null;
let txReconnectAttempts = 0;
let txSequence = 0;
let txSide = null;
let txCountdown = null;
let txServerOffset = 0;
let txLeaving = false;
let txBowlPointer = null;
let txBowlPending = false;

const txFormat = value => Number(value || 0).toLocaleString('vi-VN');
const txOutcomeName = value => value === 'TAI' ? 'TÀI' : value === 'XIU' ? 'XỈU' : value === 'TRIPLE' ? 'BỘ BA' : value || '—';
const txPhaseNames = { WAITING:'Chuẩn bị', BETTING:'Chọn cửa', LOCKED:'Đã khóa', ROLLING:'Đang lắc', RESULT:'Chạm hoặc kéo để mở', SETTLING:'Trả kết quả', FINISHED:'Kết thúc', PAUSED:'Tạm dừng', CLOSED:'Đã đóng' };
const txApi = async (path, options = {}) => {
  const response = await fetch(path, { credentials: 'same-origin', ...options,
    ...(options.body ? { headers: { 'content-type': 'application/json', ...options.headers } } : {}) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Không thể kết nối máy chủ.');
  return data;
};

function txShowLobby() {
  document.querySelector('#taixiuLobby').classList.remove('hidden');
  document.querySelector('#taixiuGame').classList.add('hidden');
}

function txStatus(message, error = false) {
  const node = document.querySelector('#taixiuFeedback');
  node.textContent = message || '';
  node.classList.toggle('is-error', error);
}

function txResetBowlDrag() {
  const bowl = document.querySelector('#taixiuBowl');
  bowl.classList.remove('is-dragging');
  bowl.style.removeProperty('--bowl-dx');
  bowl.style.removeProperty('--bowl-dy');
  txBowlPointer = null;
}

async function txOpenBowl() {
  if (txBowlPending || !txRoomId || txSnapshot?.round?.phase !== 'RESULT') return;
  txBowlPending = true;
  const bowl = document.querySelector('#taixiuBowl'); bowl.disabled = true;
  try {
    const result = await txApi(`/api/tai-xiu/rooms/${txRoomId}/open-bowl`, { method: 'POST', body: '{}' });
    txAcceptSnapshot(result.snapshot);
  } catch (error) { txResetBowlDrag(); bowl.classList.remove('is-opening'); txStatus(error.message, true); bowl.disabled = false; }
  finally { txBowlPending = false; }
}

function txConnectSocket() {
  if (!txRoomId || txLeaving) return;
  clearTimeout(txReconnectTimer);
  if (txSocket && txSocket.readyState <= WebSocket.OPEN) { try { txSocket.close(); } catch {} }
  const socket = new WebSocket(`${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/api/tai-xiu/rooms/${txRoomId}/socket`);
  txSocket = socket;
  socket.onopen = () => { if (socket !== txSocket) return; txReconnectAttempts = 0; socket.send('sync'); };
  socket.onmessage = event => {
    if (event.data === 'pong') return;
    try {
      const message = JSON.parse(event.data);
      if (message.type === 'room:removed') { txRoomId = null; txSocket = null; txShowLobby(); return; }
      if (typeof message.sequence === 'number' && txSequence && message.sequence > txSequence + 1) socket.send('sync');
      if (typeof message.sequence === 'number' && message.sequence < txSequence) return;
      if (message.payload) txAcceptSnapshot(message.payload);
    } catch { txStatus('Không đọc được trạng thái phòng. Đang đồng bộ lại…', true); socket.send('sync'); }
  };
  socket.onclose = () => {
    if (socket !== txSocket || txLeaving || !txRoomId) return;
    const delay = Math.min(15000, 700 * (2 ** Math.min(txReconnectAttempts++, 4)));
    txReconnectTimer = setTimeout(txConnectSocket, delay);
  };
  socket.onerror = () => socket.close();
}

function txAcceptSnapshot(snapshot) {
  txSnapshot = snapshot; txSequence = Math.max(txSequence, Number(snapshot.sequence || 0));
  txServerOffset = Number(snapshot.serverTime || Date.now()) - Date.now();
  document.querySelector('#taixiuLobby').classList.add('hidden');
  document.querySelector('#taixiuGame').classList.remove('hidden');
  const { room, round } = snapshot;
  const demoNotice = document.querySelector('#demoNotice');
  demoNotice.hidden = !round?.demo;
  demoNotice.textContent = round?.demo ? 'Trình diễn ' + txOutcomeName(round.demo) + ' · Quản trị chọn kết quả · Không nhận cược' : '';
  document.querySelectorAll('[data-tx-side],[data-tx-amount],#taixiuAmount').forEach(el=>el.disabled=!!round?.demo);
  document.querySelector('#taixiuRoomCode').textContent = room.roomId.slice(0, 8).toUpperCase();
  document.querySelector('#taixiuLobbyStatus').textContent = '';
  document.querySelector('#taixiuBalance').textContent = `${txFormat(snapshot.coins)} xu`;
  window.showCoinBalance?.(snapshot.coins);
  document.querySelector('#taixiuPlayerCount').textContent = String(room.playerCount);
  txRenderMembers(snapshot.members || []);
  txRenderBets(snapshot);
  txRenderHistory(snapshot.history || []);
  const roundId = document.querySelector('#taixiuRoundId');
  if (round) {
    document.querySelector('#taixiuRoundNumber').textContent = String(round.roundNumber).padStart(4, '0');
    roundId.textContent = round.roundId.slice(0, 8).toUpperCase();
    document.querySelector('#taixiuSeedHash').textContent = round.seedHash;
    document.querySelector('#taixiuPhase').textContent = txPhaseNames[round.phase] || round.phase;
    document.querySelector('#taixiuBetWindow').textContent = round.phase === 'BETTING' ? 'Nhận cược' : 'Đã khóa';
    document.querySelector('#taixiuBetWindow').classList.toggle('is-open', round.phase === 'BETTING');
    const bowl = document.querySelector('#taixiuBowl');
    bowl.hidden = !(['ROLLING', 'RESULT'].includes(round.phase) && !round.bowlOpen || round.phase === 'SETTLING' && round.bowlOpen);
    bowl.disabled = round.phase !== 'RESULT' || !!round.bowlOpen || txBowlPending;
    bowl.querySelector('b').textContent = round.phase === 'ROLLING' ? 'ĐANG LẮC…' : 'KÉO NẮP ĐỂ MỞ';
    bowl.classList.toggle('is-shaking', round.phase === 'ROLLING');
    bowl.classList.toggle('is-opening', !!round.bowlOpen && round.phase === 'SETTLING');
    if (!round.bowlOpen && round.phase !== 'RESULT') txResetBowlDrag();
    const dice = document.querySelector('#taixiuDice');
    const result = document.querySelector('#taixiuResult');
    const visible = (round.bowlOpen || round.phase === 'FINISHED') && round.dice?.length === 3;
    document.querySelector('#taixiuGame').dataset.phase = round.phase;
    GameUI.status(result,undefined,visible);
    dice.replaceChildren();
    if (visible) {
      const dots = [[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
      for (const value of round.dice) {
        const die = document.createElement('span');
        die.setAttribute('role','img');
        die.setAttribute('aria-label',value + ' điểm');
        die.dataset.face = value;
        for (const position of dots[value]) {
          const pip = document.createElement('i');
          pip.style.gridArea = (1 + Math.floor((position-1)/3)) + ' / ' + (1 + (position-1)%3);
          die.append(pip);
        }
        dice.append(die);
      }
    }
    result.textContent = visible ? (round.outcome === 'TRIPLE' ? 'Bộ ba' : txOutcomeName(round.outcome)) + ' · ' + round.total : '';
    document.querySelector('#taixiuTotal').textContent = '';
    bowl.hidden = visible;
    bowl.disabled = round.phase !== 'RESULT' || txBowlPending;
    document.querySelector('#taixiuVerify').disabled = round.phase !== 'FINISHED' || !round.revealedSeed;
  } else {
    document.querySelector('#taixiuRoundNumber').textContent = '—'; roundId.textContent = 'Chưa bắt đầu';
    document.querySelector('#taixiuSeedHash').textContent = 'Cam kết phiên đang đồng bộ từ máy chủ.';
    document.querySelector('#taixiuPhase').textContent = txPhaseNames[room.status] || room.status;
    document.querySelector('#taixiuBetWindow').textContent = 'Chưa mở';
    document.querySelector('#taixiuResult').textContent = 'CHỜ MÁY CHỦ MỞ PHIÊN';
    document.querySelector('#taixiuBowl').hidden = true;
    document.querySelector('#taixiuTotal').textContent = 'Tổng: —';
    document.querySelector('#taixiuVerify').disabled = true;
  }
  document.querySelector('#taixiuLeave').disabled = false;
  txUpdateCountdown(); clearInterval(txCountdown); txCountdown = setInterval(txUpdateCountdown, 200);
  txUpdateBetControls();
}

function txRenderMembers(members) {
  const list = document.querySelector('#taixiuMembers'); list.replaceChildren();
  members.forEach(member => {
    const row = document.createElement('div'); row.className = 'taixiu-member';
    const avatar = document.createElement('span'); avatar.textContent = String(member.nickname || '?').slice(0, 1).toUpperCase();
    const name = document.createElement('b'); name.textContent = member.nickname;
    const state = document.createElement('small'); state.textContent = member.connectionStatus === 'ONLINE' ? 'Đang kết nối' : 'Mất kết nối';
    row.append(avatar, name, state); list.append(row);
  });
}

function txRenderBets(snapshot) {
  const list = document.querySelector('#taixiuMyBets'); list.replaceChildren();
  if (!snapshot.myBets?.length) { const empty = document.createElement('small'); empty.textContent = 'Chưa có'; list.append(empty); }
  (snapshot.myBets || []).forEach(bet => {
    const row = document.createElement('div'); row.className = 'taixiu-my-bet';
    const side = document.createElement('b'); side.textContent = bet.betType;
    const amount = document.createElement('span'); amount.textContent = `${txFormat(bet.amount)} xu`;
    const status = document.createElement('small'); status.textContent = bet.status;
    row.append(side, amount, status); list.append(row);
  });
  const totals = Object.fromEntries((snapshot.totals || []).map(item => [item.betType, item.amount]));
  document.querySelector('#taixiuTotalTai').textContent = txFormat(totals.TAI || 0);
  document.querySelector('#taixiuTotalXiu').textContent = txFormat(totals.XIU || 0);
}

function txRenderHistory(rounds) {
  const list = document.querySelector('#taixiuHistory'); list.replaceChildren();
  const history = document.querySelector('.tx-history-detail');
  history.replaceChildren();
  if (!rounds.length) { const empty = document.createElement('small'); empty.textContent = 'Chưa có phiên hoàn tất.'; list.append(empty); return; }
  rounds.forEach(round => {
    const item = document.createElement('div'); item.className = 'taixiu-history-item';
    const number = document.createElement('b'); number.textContent = `#${String(round.roundNumber).padStart(4, '0')}`;
    const dice = document.createElement('span'); dice.className = 'taixiu-history-dice'; dice.textContent = [round.die1, round.die2, round.die3].map(value => txFaces[value - 1]).join(' ');
    const outcome = document.createElement('strong'); outcome.textContent = `${txOutcomeName(round.outcome)} · ${round.total ?? '—'}`;
    item.dataset.outcome = round.outcome; item.title = [number.textContent,dice.textContent,outcome.textContent].join(" · "); item.setAttribute("aria-label",item.title); item.textContent = round.total; list.append(item);
    const entry = document.createElement('div');
    entry.textContent = item.title;
    history.append(entry);
  });
}

function txUpdateCountdown() {
  if (!txSnapshot) return;
  const round = txSnapshot.round;
  const clock = document.querySelector('#taixiuClock');
  if (!round) { clock.textContent = '—'; return; }
  const remaining = Math.max(0, Math.ceil((round.phaseEndsAt - (Date.now() + txServerOffset)) / 1000));
  clock.textContent = round.phase === 'RESULT' ? '' : String(remaining).padStart(2, '0');
  clock.classList.toggle('is-urgent', remaining <= 5 && round.phase === 'BETTING');
  txSnapshot.round.remainingTime = Math.max(0, round.phaseEndsAt - (Date.now() + txServerOffset));
  txUpdateBetControls();
}

function txUpdateBetControls() {
  const open = !txSnapshot?.round?.demo && txSnapshot?.round?.phase === 'BETTING' && txSnapshot.round.phaseEndsAt > Date.now() + txServerOffset;
  document.querySelectorAll('[data-tx-side]').forEach(button => button.classList.toggle('is-selected', button.dataset.txSide === txSide));
  const amount = Number(document.querySelector('#taixiuAmount').value);
  document.querySelectorAll('[data-tx-amount]').forEach(chip => {
    chip.classList.toggle('is-selected', Number(chip.dataset.txAmount) === amount);
  });
  const valid = Number.isSafeInteger(amount) && amount >= (txSnapshot?.room?.minBet || 1000) && amount <= (txSnapshot?.room?.maxBet || 1000000);
  document.querySelector('#taixiuSlipTotal').textContent = `${txFormat(valid ? amount : 0)} xu`;
  document.querySelector('#taixiuSlipSummary').textContent = txSide ? `Cửa ${txSide === 'TAI' ? 'TÀI' : 'XỈU'} · ${txFormat(amount)} xu` : 'Chọn Tài hoặc Xỉu';
  document.querySelector('#taixiuPlaceBets').disabled = !open || !txSide || !valid;
  document.querySelector('#taixiuPlaceBets').textContent = open ? 'Xác nhận' : 'Đã khóa';
  document.querySelector('#taixiuBetWindow').textContent = open ? `Còn ${Math.max(0, Math.ceil((txSnapshot.round.phaseEndsAt - Date.now() - txServerOffset) / 1000))} giây` : 'Đã khóa';
}

async function txRefresh() {
  try {
    if (!txRoomId) return;
    const snapshot = await txApi(`/api/tai-xiu/rooms/${txRoomId}/snapshot`);
    txAcceptSnapshot(snapshot);
  } catch (error) { txStatus(error.message, true); }
}

async function txEnterGlobal() {
  if (txRoomId) { await txRefresh(); return; }
  const button = document.querySelector('#taixiuEnter');
  if (button) button.disabled = true;
  try {
    const data = await txApi('/api/tai-xiu/rooms', { method: 'POST', body: '{}' });
    txRoomId = data.room.roomId; txLeaving = false; txAcceptSnapshot(data.snapshot); txConnectSocket();
  } catch (error) { document.querySelector('#taixiuLobbyStatus').textContent = error.message; window.notify?.(error.message); }
  finally { if (button) button.disabled = false; }
}
document.querySelector('#taixiuEnter').addEventListener('click', txEnterGlobal);
document.querySelector('#taixiuLeave').addEventListener('click', async () => {
  if (!txRoomId) return;
  const hasAccepted = txSnapshot?.myBets?.some(bet => bet.status === 'ACCEPTED');
  if (!window.confirm(hasAccepted ? 'Bạn có cược đã được máy chủ xác nhận. Rời phòng không hủy cược; phiên vẫn thanh toán sau khi kết thúc. Rời phòng?' : 'Rời phòng Tài Xỉu này?')) return;
  const roomId = txRoomId; txLeaving = true; clearTimeout(txReconnectTimer);
  try { await txApi(`/api/tai-xiu/rooms/${roomId}/leave`, { method: 'POST', body: '{}' }); }
  catch (error) { txLeaving = false; window.notify?.(error.message); return; }
  txSocket?.close(); txSocket = null; txRoomId = null; txSnapshot = null; txLeaving = false; clearInterval(txCountdown); txShowLobby();
});
document.querySelectorAll('[data-tx-side]').forEach(button => button.addEventListener('click', () => { txSide = button.dataset.txSide; txUpdateBetControls(); }));
  document.querySelectorAll('[data-tx-amount]').forEach(button => button.addEventListener('click', () => { document.querySelector('#taixiuAmount').value = button.dataset.txAmount; document.querySelectorAll('[data-tx-amount]').forEach(chip => chip.classList.toggle('is-selected', chip === button)); txUpdateBetControls(); }));
document.querySelector('#taixiuAmount').addEventListener('input', txUpdateBetControls);
document.querySelector('#taixiuPlaceBets').addEventListener('click', async () => {
  const amount = Number(document.querySelector('#taixiuAmount').value);
  if (!txSide || !Number.isSafeInteger(amount)) return;
  const button = document.querySelector('#taixiuPlaceBets'); button.disabled = true;
  try {
    const data = await txApi(`/api/tai-xiu/rooms/${txRoomId}/bet`, { method: 'POST', body: JSON.stringify({ requestId: crypto.randomUUID(), bets: [{ betType: txSide, amount }] }) });
    txAcceptSnapshot(data.snapshot); txStatus(data.replayed ? 'Đã khôi phục xác nhận cược trước đó.' : 'Đã xác nhận.');
  } catch (error) { txStatus(error.message, true); txUpdateBetControls(); }
});
const txBowl = document.querySelector('#taixiuBowl');
txBowl.addEventListener('pointerdown', event => {
  if (txBowl.disabled || txSnapshot?.round?.phase !== 'RESULT') return;
  txBowlPointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0 };
  txBowl.classList.add('is-dragging'); txBowl.setPointerCapture(event.pointerId); event.preventDefault();
});
txBowl.addEventListener('pointermove', event => {
  if (!txBowlPointer || txBowlPointer.id !== event.pointerId) return;
  txBowlPointer.dx = event.clientX - txBowlPointer.x;
  txBowlPointer.dy = event.clientY - txBowlPointer.y;
  txBowl.style.setProperty('--bowl-dx', `${txBowlPointer.dx}px`);
  txBowl.style.setProperty('--bowl-dy', `${txBowlPointer.dy}px`);
});
txBowl.addEventListener('pointerup', event => {
  if (!txBowlPointer || txBowlPointer.id !== event.pointerId) return;
  const distance = Math.hypot(txBowlPointer.dx, txBowlPointer.dy);
  if (distance >= 52) { txBowlPointer = null; txBowl.classList.add('is-opening'); txOpenBowl(); }
  else txResetBowlDrag();
});
txBowl.addEventListener('pointercancel', txResetBowlDrag);
txBowl.addEventListener('click', event => { if (!txBowlPending && !txBowl.disabled) txOpenBowl(); });

async function txVerifyRound() {
  const roundId = txSnapshot?.round?.roundId;
  if (!roundId) return;
  const data = await txApi(`/api/tai-xiu/rounds/${roundId}/fairness`);
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data.serverSeed)))].map(byte => byte.toString(16).padStart(2, '0')).join('');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(data.serverSeed), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const recreated = [];
  for (let counter = 0; recreated.length < 3; counter++) {
    const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${roundId}:${counter}`)));
    for (const byte of bytes) { if (byte >= 252) continue; recreated.push(byte % 6 + 1); if (recreated.length === 3) break; }
  }
  const validCommitment = hash === data.seedHash && recreated.every((die, index) => die === data.dice[index]);
  document.querySelector('#taixiuFeedback').textContent = validCommitment ? `Hash và kết quả đều hợp lệ · seed ${data.serverSeed.slice(0, 12)}… · xúc xắc ${recreated.join('-')}` : 'Không khớp cam kết hoặc kết quả SHA-256/HMAC. Hãy báo quản trị viên.';
  document.querySelector('#taixiuFeedback').classList.toggle('is-error', !validCommitment);
}
document.querySelector('#taixiuVerify').addEventListener('click', () => txVerifyRound().catch(error => txStatus(error.message, true)));

async function updateDemo(save=false) {
  const select = document.querySelector('#demoChoice');
  const output = document.querySelector('#demoResult');
  const button = document.querySelector('#demoControl button');
  button.disabled = true;
  try {
    const data = await txApi('/api/tai-xiu/admin/demo',save ? {method:'POST',body:JSON.stringify({next:select.value || null})} : {});
    select.value = data.next || '';
    output.textContent = (save ? 'Đã lưu · ' : '') + 'Tiếp theo: ' + select.selectedOptions[0].textContent;
  } catch (error) {output.textContent = error.message}
  finally {button.disabled=false}
}
document.querySelector('#demoControl').onsubmit = event => {event.preventDefault();updateDemo(true)};
async function txLoadAdmin() {
  updateDemo();
  const roomsNode = document.querySelector('#taixiuAdminRooms');
  try {
    const data = await txApi('/api/tai-xiu/admin/rooms');
    const metrics = document.querySelector('#taixiuAdminMetrics'); metrics.replaceChildren();
    for (const [label, value] of [['Phòng đang mở', data.metrics.activeRooms], ['Người đang online', data.metrics.onlinePlayers], ['Tổng phiên', data.metrics.rounds], ['Tổng cược', data.metrics.bets]]) {
      const card = document.createElement('div'); const title = document.createElement('small'); title.textContent = label; const count = document.createElement('b'); count.textContent = txFormat(value); card.append(title, count); metrics.append(card);
    }
    roomsNode.replaceChildren();
    data.rooms.forEach(room => {
      const row = document.createElement('article'); row.className = 'taixiu-room-card';
      const title = document.createElement('span'); title.className = 'taixiu-room-details';
      const name = document.createElement('b'); name.textContent = room.roomName;
      const meta = document.createElement('small'); meta.textContent = `${room.roomId} · ${room.status} · ${room.playerCount}/${room.maxPlayers}`;
      title.append(name, meta);
      const pause = document.createElement('button'); pause.className = 'secondary'; pause.textContent = room.status === 'PAUSED' ? 'Tiếp tục' : 'Tạm dừng';
      pause.addEventListener('click', () => txAdminChange(room, room.status === 'PAUSED' ? 'ACTIVE' : 'PAUSED'));
      const configure = document.createElement('button'); configure.className = 'secondary'; configure.textContent = 'Cấu hình'; configure.addEventListener('click', () => txAdminConfigure(room));
      row.append(title, configure, pause);
      if (room.currentRoundPhase === 'RESULT') {
        const openBowl = document.createElement('button'); openBowl.className = 'primary'; openBowl.textContent = 'Mở bát';
        openBowl.addEventListener('click', () => txAdminOpenBowl(room)); row.append(openBowl);
      }
      roomsNode.append(row);
    });
    txRenderAdminRows('#taixiuAdminRoundHistory', data.rounds, row => `#${row.roundNumber} · ${row.status} · ${row.outcome || 'chưa có kết quả'} · ${row.total ?? '—'} điểm`);
    txRenderAdminRows('#taixiuAdminBetHistory', data.bets, row => `${row.userId} · ${row.betType} ${txFormat(row.amount)} · ${row.status} · ${row.roundId.slice(0, 8)}`);
    txRenderAdminRows('#taixiuAdminWalletHistory', data.transactions, row => `${row.userId} · ${row.transactionType} ${row.amount > 0 ? '+' : ''}${txFormat(row.amount)} · ${txFormat(row.balanceBefore)} → ${txFormat(row.balanceAfter)}`);
    txRenderAdminRows('#taixiuAdminAudit', data.audit, row => `${row.action} · ${row.entityId.slice(0, 8)} · ${row.newValue}`);
  } catch (error) { roomsNode.replaceChildren(); const message = document.createElement('p'); message.className = 'muted'; message.textContent = error.message; roomsNode.append(message); }
}

function txRenderAdminRows(selector, rows, label) {
  const container = document.querySelector(selector); container.replaceChildren();
  if (!rows.length) { const empty = document.createElement('small'); empty.textContent = 'Chưa có dữ liệu.'; container.append(empty); return; }
  rows.slice(0, 20).forEach(row => { const item = document.createElement('div'); item.className = 'taixiu-admin-row'; item.textContent = label(row); container.append(item); });
}

async function txAdminChange(room, status) {
  const reason = window.prompt('Ghi lý do quản trị (ít nhất 10 ký tự):');
  if (reason === null || reason.trim().length < 10) return;
  try {
    await txApi(`/api/tai-xiu/admin/rooms/${room.roomId}`, { method: 'POST', body: JSON.stringify({ status, reason: reason.trim() }) });
    await txLoadAdmin();
  } catch (error) { window.notify?.(error.message); }
}
async function txAdminConfigure(room) {
  const minBet = Number(window.prompt('Cược tối thiểu (1000–1000000):', String(room.minBet ?? 1000)));
  if (!Number.isFinite(minBet)) return;
  const maxBet = Number(window.prompt('Cược tối đa (tối đa 1000000):', String(room.maxBet ?? 1000000)));
  if (!Number.isFinite(maxBet)) return;
  const maxPlayers = Number(window.prompt('Giới hạn người trong bàn chung (1–1.000.000):', String(room.maxPlayers)));
  if (!Number.isFinite(maxPlayers)) return;
  const reason = window.prompt('Lý do thay đổi cấu hình (ít nhất 10 ký tự):');
  if (reason === null || reason.trim().length < 10) return;
  try {
    await txApi(`/api/tai-xiu/admin/rooms/${room.roomId}`, { method: 'PATCH', body: JSON.stringify({ minBet, maxBet, maxPlayers, totalBetLimit: Math.max(room.totalBetLimit || 100000000, maxBet), bettingDuration: room.bettingDuration || 20000, resultDuration: room.resultDuration || 5000, reason: reason.trim() }) });
    await txLoadAdmin();
  } catch (error) { window.notify?.(error.message); }
}
async function txAdminOpenBowl(room) {
  const reason = window.prompt('Lý do admin mở bát (tối thiểu 10 ký tự):');
  if (reason === null || reason.trim().length < 10) return;
  try {
    await txApi(`/api/tai-xiu/admin/rooms/${room.roomId}/open-bowl`, { method: 'POST', body: JSON.stringify({ reason: reason.trim() }) });
    await txLoadAdmin();
  } catch (error) { window.notify?.(error.message); }
}
document.querySelector('#taixiuAdminRefresh').addEventListener('click', txLoadAdmin);
document.querySelector('button.tab[data-view="admin"]')?.addEventListener('click', txLoadAdmin);

window.setInterval(() => {
  if (document.visibilityState === 'visible' && txRoomId && (!txSocket || txSocket.readyState !== WebSocket.OPEN)) txRefresh();
}, 5000);

const txViewObserver = new MutationObserver(() => { if (document.body.dataset.view === 'taixiu' && !txRoomId) txEnterGlobal(); });
txViewObserver.observe(document.body, { attributes: true, attributeFilter: ['data-view'] });
if (document.body.dataset.view === 'taixiu') txEnterGlobal();

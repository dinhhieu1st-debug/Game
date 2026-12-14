const txFaces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
let txRoomId = null;
let txSnapshot = null;
let txSocket = null;
let txReconnectTimer = null;
let txReconnectAttempts = 0;
let txSequence = 0;
let txSide = null;
let txSlip = { TAI: 0, XIU: 0 };
let txCountdown = null;
let txServerOffset = 0;
let txLeaving = false;

const txFormat = value => Number(value || 0).toLocaleString('vi-VN');
const txPhaseNames = { WAITING: 'Chuẩn bị phiên', BETTING: 'ĐANG MỞ CƯỢC', LOCKED: 'ĐANG KHÓA CƯỢC', ROLLING: 'ĐANG TUNG XÚC XẮC', SETTLING: 'ĐANG THANH TOÁN', FINISHED: 'PHIÊN ĐÃ KẾT THÚC', PAUSED: 'PHÒNG TẠM DỪNG', CLOSED: 'PHÒNG ĐÃ ĐÓNG' };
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

function txRenderRooms(rooms, joined) {
  const list = document.querySelector('#taixiuRoomList');
  list.replaceChildren();
  const active = new Map((joined || []).map(room => [room.roomId, room]));
  if (!rooms.length) {
    const empty = document.createElement('div');
    empty.className = 'taixiu-empty';
    empty.innerHTML = '<b>Chưa có phòng đang mở</b><span>Tạo phòng mới rồi mời bạn bè cùng vào bàn.</span>';
    list.append(empty);
    return;
  }
  for (const room of rooms) {
    const row = document.createElement('article');
    row.className = 'taixiu-room-card';
    const icon = document.createElement('span'); icon.className = 'taixiu-room-icon'; icon.textContent = '⚄';
    const details = document.createElement('span'); details.className = 'taixiu-room-details';
    const name = document.createElement('b'); name.textContent = room.roomName;
    const meta = document.createElement('small');
    meta.textContent = `${room.playerCount}/${room.maxPlayers} người · ${room.phase ? txPhaseNames[room.phase] || room.phase : txPhaseNames[room.status] || room.status} · cược ${txFormat(room.minBet)}–${txFormat(room.maxBet)} xu`;
    details.append(name, meta);
    const button = document.createElement('button'); button.type = 'button'; button.className = 'primary';
    button.textContent = active.has(room.roomId) ? 'Vào lại' : room.status === 'PAUSED' ? 'Tạm dừng' : 'Tham gia';
    button.disabled = room.status === 'PAUSED' && !active.has(room.roomId);
    button.addEventListener('click', () => txEnterRoom(room.roomId, !active.has(room.roomId)));
    row.append(icon, details, button); list.append(row);
  }
}

async function txLoadRooms() {
  const list = document.querySelector('#taixiuRoomList');
  try {
    const [available, joined] = await Promise.all([
      txApi('/api/tai-xiu/rooms'), txApi('/api/tai-xiu/rooms/joined'),
    ]);
    txRenderRooms(available.rooms || [], joined.rooms || []);
  } catch (error) {
    list.replaceChildren(); const message = document.createElement('p'); message.className = 'muted'; message.textContent = error.message; list.append(message);
  }
}

async function txEnterRoom(roomId, join) {
  try {
    if (join) await txApi(`/api/tai-xiu/rooms/${roomId}/join`, { method: 'POST', body: '{}' });
    txRoomId = roomId; txLeaving = false; txSequence = 0;
    const snapshot = await txApi(`/api/tai-xiu/rooms/${roomId}/snapshot`);
    txAcceptSnapshot(snapshot);
    txConnectSocket();
  } catch (error) { txStatus(error.message, true); window.notify?.(error.message); }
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
      if (message.type === 'room:removed') { txRoomId = null; txSocket = null; txShowLobby(); txLoadRooms(); return; }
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
  document.querySelector('#taixiuRoomCode').textContent = room.roomId.slice(0, 8).toUpperCase();
  document.querySelector('#taixiuRoomName').textContent = room.roomName;
  document.querySelector('#taixiuBalance').textContent = `${txFormat(snapshot.coins)} xu`;
  window.showCoinBalance?.(snapshot.coins);
  document.querySelector('#taixiuStart').classList.toggle('hidden', String(room.ownerId) !== String(me()?.id) || room.status !== 'WAITING');
  document.querySelector('#taixiuStart').disabled = (snapshot.members?.length || 0) < 2;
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
    const dice = document.querySelector('#taixiuDice');
    if (round.dice?.length === 3 && round.phase !== 'ROLLING') {
      dice.replaceChildren(...round.dice.map(value => { const die = document.createElement('span'); die.textContent = txFaces[value - 1]; return die; }));
      document.querySelector('#taixiuTotal').textContent = `Tổng: ${round.total}`;
      const result = document.querySelector('#taixiuResult');
      const outcome = round.outcome === 'TRIPLE' ? 'BỘ BA · TÀI/XỈU ĐỀU THUA' : round.outcome;
      result.textContent = outcome;
      result.classList.toggle('is-win', false); result.classList.toggle('is-loss', round.outcome === 'TRIPLE');
      dice.classList.toggle('is-rolling', round.phase === 'ROLLING');
    } else if (round.phase === 'ROLLING') {
      dice.classList.add('is-rolling');
      document.querySelector('#taixiuResult').textContent = 'Xúc xắc đang lăn…';
      document.querySelector('#taixiuTotal').textContent = 'Tổng: —';
    } else {
      document.querySelector('#taixiuResult').textContent = 'Chờ kết quả chính thức từ máy chủ';
      dice.classList.remove('is-rolling');
    }
    document.querySelector('#taixiuVerify').disabled = round.phase !== 'FINISHED' || !round.revealedSeed;
  } else {
    document.querySelector('#taixiuRoundNumber').textContent = '—'; roundId.textContent = 'Chưa bắt đầu';
    document.querySelector('#taixiuSeedHash').textContent = 'Commitment xuất hiện khi chủ phòng bắt đầu phiên.';
    document.querySelector('#taixiuPhase').textContent = txPhaseNames[room.status] || room.status;
    document.querySelector('#taixiuBetWindow').textContent = 'Chưa mở';
    document.querySelector('#taixiuResult').textContent = 'Chờ chủ phòng bắt đầu';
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
  if (!snapshot.myBets?.length) { const empty = document.createElement('small'); empty.textContent = 'Chưa có cược được xác nhận.'; list.append(empty); }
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
  if (!rounds.length) { const empty = document.createElement('small'); empty.textContent = 'Chưa có phiên hoàn tất.'; list.append(empty); return; }
  rounds.forEach(round => {
    const item = document.createElement('div'); item.className = 'taixiu-history-item';
    const number = document.createElement('b'); number.textContent = `#${String(round.roundNumber).padStart(4, '0')}`;
    const dice = document.createElement('span'); dice.className = 'taixiu-history-dice'; dice.textContent = [round.die1, round.die2, round.die3].map(value => txFaces[value - 1]).join(' ');
    const outcome = document.createElement('strong'); outcome.textContent = `${round.outcome || '—'} · ${round.total ?? '—'}`;
    item.append(number, dice, outcome); list.append(item);
  });
}

function txUpdateCountdown() {
  if (!txSnapshot) return;
  const round = txSnapshot.round;
  const clock = document.querySelector('#taixiuClock');
  if (!round) { clock.textContent = '—'; return; }
  const remaining = Math.max(0, Math.ceil((round.phaseEndsAt - (Date.now() + txServerOffset)) / 1000));
  clock.textContent = String(remaining).padStart(2, '0');
  clock.classList.toggle('is-urgent', remaining <= 5 && round.phase === 'BETTING');
  txSnapshot.round.remainingTime = Math.max(0, round.phaseEndsAt - (Date.now() + txServerOffset));
  txUpdateBetControls();
}

function txUpdateBetControls() {
  const open = txSnapshot?.round?.phase === 'BETTING' && txSnapshot.round.phaseEndsAt > Date.now() + txServerOffset;
  document.querySelectorAll('[data-tx-side]').forEach(button => button.classList.toggle('is-selected', button.dataset.txSide === txSide));
  const amount = Number(document.querySelector('#taixiuAmount').value);
  document.querySelector('#taixiuAddBet').disabled = !open || !txSide || !Number.isSafeInteger(amount) || amount < txSnapshot.room.minBet || amount > txSnapshot.room.maxBet;
  const total = txSlip.TAI + txSlip.XIU;
  document.querySelector('#taixiuSlipTotal').textContent = `${txFormat(total)} xu`;
  const summary = Object.entries(txSlip).filter(([, value]) => value > 0).map(([side, value]) => `${side} ${txFormat(value)}`).join(' · ');
  document.querySelector('#taixiuSlipSummary').textContent = summary || 'Chưa chọn cửa cược.';
  document.querySelector('#taixiuPlaceBets').disabled = !open || total < txSnapshot.room.minBet;
  document.querySelector('#taixiuPlaceBets').textContent = open ? `Xác nhận cược · ${txFormat(total)} xu` : 'Phiên đã khóa cược';
  document.querySelector('#taixiuBetWindow').textContent = open ? `Còn ${Math.max(0, Math.ceil((txSnapshot.round.phaseEndsAt - Date.now() - txServerOffset) / 1000))} giây` : 'Đã khóa';
}

async function txRefresh() {
  try {
    if (!txRoomId) return;
    const snapshot = await txApi(`/api/tai-xiu/rooms/${txRoomId}/snapshot`);
    txAcceptSnapshot(snapshot);
  } catch (error) { txStatus(error.message, true); }
}

document.querySelector('#taixiuRefresh').addEventListener('click', txLoadRooms);
document.querySelector('button.tab[data-view="taixiu"]')?.addEventListener('click', txLoadRooms);
document.querySelector('[data-mobile-view="taixiu"]')?.addEventListener('click', txLoadRooms);
document.querySelector('#taixiuCreateOpen').addEventListener('click', () => document.querySelector('#taixiuCreateDialog').showModal());
document.querySelector('#taixiuCreateCancel').addEventListener('click', () => document.querySelector('#taixiuCreateDialog').close());
document.querySelector('#taixiuCreateForm').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('[type="submit"]'); button.disabled = true;
  try {
    const data = await txApi('/api/tai-xiu/rooms', { method: 'POST', body: JSON.stringify({ roomName: document.querySelector('#taixiuRoomNameInput').value, maxPlayers: Number(document.querySelector('#taixiuMaxPlayers').value) }) });
    document.querySelector('#taixiuCreateDialog').close();
    txRoomId = data.room.roomId; txAcceptSnapshot(data.snapshot); txConnectSocket();
  } catch (error) { window.notify?.(error.message); }
  finally { button.disabled = false; }
});
document.querySelector('#taixiuBack').addEventListener('click', () => { if (txSocket) txSocket.close(); txSocket = null; txRoomId = null; clearInterval(txCountdown); txShowLobby(); txLoadRooms(); });
document.querySelector('#taixiuStart').addEventListener('click', async () => {
  try { const data = await txApi(`/api/tai-xiu/rooms/${txRoomId}/start`, { method: 'POST', body: '{}' }); txAcceptSnapshot(data); }
  catch (error) { window.notify?.(error.message); }
});
document.querySelector('#taixiuLeave').addEventListener('click', async () => {
  if (!txRoomId) return;
  const hasAccepted = txSnapshot?.myBets?.some(bet => bet.status === 'ACCEPTED');
  if (!window.confirm(hasAccepted ? 'Bạn có cược đã được máy chủ xác nhận. Rời phòng không hủy cược; phiên vẫn thanh toán sau khi kết thúc. Rời phòng?' : 'Rời phòng Tài Xỉu này?')) return;
  const roomId = txRoomId; txLeaving = true; clearTimeout(txReconnectTimer);
  try { await txApi(`/api/tai-xiu/rooms/${roomId}/leave`, { method: 'POST', body: '{}' }); }
  catch (error) { txLeaving = false; window.notify?.(error.message); return; }
  txSocket?.close(); txSocket = null; txRoomId = null; txSnapshot = null; txLeaving = false; clearInterval(txCountdown); txShowLobby(); txLoadRooms();
});
document.querySelectorAll('[data-tx-side]').forEach(button => button.addEventListener('click', () => { txSide = button.dataset.txSide; txUpdateBetControls(); }));
document.querySelectorAll('[data-tx-amount]').forEach(button => button.addEventListener('click', () => { document.querySelector('#taixiuAmount').value = button.dataset.txAmount; txUpdateBetControls(); }));
document.querySelector('#taixiuAmount').addEventListener('input', txUpdateBetControls);
document.querySelector('#taixiuAddBet').addEventListener('click', () => {
  if (!txSide) return;
  txSlip[txSide] += Number(document.querySelector('#taixiuAmount').value);
  txUpdateBetControls();
});
document.querySelector('#taixiuPlaceBets').addEventListener('click', async () => {
  const bets = Object.entries(txSlip).filter(([, amount]) => amount > 0).map(([betType, amount]) => ({ betType, amount }));
  if (!bets.length) return;
  const button = document.querySelector('#taixiuPlaceBets'); button.disabled = true;
  try {
    const data = await txApi(`/api/tai-xiu/rooms/${txRoomId}/bet`, { method: 'POST', body: JSON.stringify({ requestId: crypto.randomUUID(), bets }) });
    txSlip = { TAI: 0, XIU: 0 }; txAcceptSnapshot(data.snapshot); txStatus(data.replayed ? 'Đã khôi phục xác nhận cược trước đó.' : 'Máy chủ đã xác nhận phiếu cược.');
  } catch (error) { txStatus(error.message, true); txUpdateBetControls(); }
});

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

async function txLoadAdmin() {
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
      const close = document.createElement('button'); close.className = 'danger'; close.textContent = 'Đóng phòng'; close.disabled = room.status === 'CLOSED';
      close.addEventListener('click', () => txAdminChange(room, 'CLOSED'));
      row.append(title, configure, pause, close); roomsNode.append(row);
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
  const maxPlayers = Number(window.prompt('Số người tối đa: 10, 25, 50 hoặc 100', String(room.maxPlayers)));
  if (!Number.isFinite(maxPlayers)) return;
  const reason = window.prompt('Lý do thay đổi cấu hình (ít nhất 10 ký tự):');
  if (reason === null || reason.trim().length < 10) return;
  try {
    await txApi(`/api/tai-xiu/admin/rooms/${room.roomId}`, { method: 'PATCH', body: JSON.stringify({ minBet, maxBet, maxPlayers, totalBetLimit: Math.max(room.totalBetLimit || 100000000, maxBet), bettingDuration: room.bettingDuration || 20000, resultDuration: room.resultDuration || 5000, reason: reason.trim() }) });
    await txLoadAdmin();
  } catch (error) { window.notify?.(error.message); }
}
document.querySelector('#taixiuAdminRefresh').addEventListener('click', txLoadAdmin);
document.querySelector('button.tab[data-view="admin"]')?.addEventListener('click', txLoadAdmin);

window.setInterval(() => {
  if (document.visibilityState === 'visible' && txRoomId && (!txSocket || txSocket.readyState !== WebSocket.OPEN)) txRefresh();
}, 5000);

txLoadRooms();

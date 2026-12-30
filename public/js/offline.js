// Local practice match. The browser owns this state; it never changes account balances.
let localPractice = null;
const offlineTotals = {};

function offlineRoomView() {
  const players = localPractice.players.map(player => ({
    id: player.id,
    name: player.name,
    count: player.hand.length,
    connected: true,
    ...(localPractice.status === 'finished' ? { remaining: player.hand } : {}),
    practicePoints: offlineTotals[player.id] || 0
  }));
  return {
    roomId: 'OFFLINE',
    name: 'Luyện tập với máy',
    gameType: localPractice.gameType,
    status: localPractice.status,
    stateVersion: localPractice.stateVersion,
    turnDeadline: localPractice.status === 'playing' ? localPractice.turnDeadline : null,
    serverNow: Date.now(),
    openingCard: localPractice.mustOpen && localPractice.turn === 0 ? localPractice.openingCard : null,
    roundWinner: localPractice.winnerId || null,
    results: localPractice.results || null,
    players,
    turn: localPractice.players[localPractice.turn]?.id,
    table: localPractice.table && {
      playerId: localPractice.table.playerId,
      name: localPractice.table.name,
      cards: localPractice.table.cards
    },
    events: localPractice.events
  };
}

function renderPractice() {
  hand = sortHandCards(localPractice.players[0].hand);
  localPractice.players[0].hand = hand;
  currentOpeningCard = localPractice.mustOpen && localPractice.turn === 0 ? localPractice.openingCard : null;
  renderHand();
  renderServerTable(offlineRoomView());
  schedulePracticeTimeout();
}

let practiceTurnTimeout = null;
let practiceBotTimer = null;

function stopPractice() {
  clearTimeout(practiceTurnTimeout);
  clearTimeout(practiceBotTimer);
  practiceTurnTimeout = null;
  practiceBotTimer = null;
  localPractice = null;
}
window.stopPractice = stopPractice;

function schedulePracticeTimeout() {
  clearTimeout(practiceTurnTimeout);
  if (!localPractice || localPractice.status !== 'playing' || localPractice.turn !== 0) return;
  const deadline = localPractice.turnDeadline;
  practiceTurnTimeout = window.setTimeout(() => {
    if (!localPractice || localPractice.status !== 'playing' || localPractice.turn !== 0 || localPractice.turnDeadline !== deadline) return;
    if (localPractice.table) return advancePracticePass(0);
    const player = localPractice.players[0];
    const nextPlayer = localPractice.players[1 % localPractice.players.length];
    const ordered = [...player.hand].sort((a, b) => values.indexOf(a.value) - values.indexOf(b.value));
    const forceHigh = localPractice.gameType === 'sam' && nextPlayer?.hand?.length === 1;
    const card = localPractice.mustOpen ? localPractice.openingCard : (forceHigh ? ordered.at(-1) : ordered[0]);
    if (card) {
      try { playPractice(0, [card]); } catch (error) { notify(error.message); }
    }
  }, Math.max(0, deadline - Date.now()));
}

function settleOfflineRound(winnerIndex, opts = {}) {
  const results = HoiQuanGameEngine.settle(localPractice.gameType, localPractice.players, winnerIndex, opts);
  for (const result of results) offlineTotals[result.id] = (offlineTotals[result.id] || 0) + result.delta;
  localPractice.winnerId = localPractice.players[winnerIndex].id;
  localPractice.results = results;
}

function findOpeningSeat(players) {
  const suitOrder = { '♠': 0, '♣': 1, '♦': 2, '♥': 3 };
  let opener = null;
  players.forEach((player, index) => player.hand.forEach(card => {
    const rank = values.indexOf(card.value);
    const suit = suitOrder[card.suit] ?? 9;
    if (!opener || rank < opener.rank || (rank === opener.rank && suit < opener.suit)) opener = { index, rank, suit };
  }));
  return opener?.index ?? 0;
}

const practiceGameSelect = document.querySelector('#offlineGameSelect');
const practicePlayerCount = document.querySelector('#practicePlayerCount');
function syncPracticeOptions() {
  const fivePlayers = practicePlayerCount?.querySelector('option[value="5"]');
  if (!fivePlayers) return;
  const sam = practiceGameSelect.value === 'sam';
  fivePlayers.disabled = !sam;
  fivePlayers.hidden = !sam;
  if (!sam && practicePlayerCount.value === '5') practicePlayerCount.value = '4';
}
practiceGameSelect?.addEventListener('change', syncPracticeOptions);
syncPracticeOptions();

function startPractice() {
  const deck = values.flatMap(value => suits.map(suit => ({ value, suit })));
  const range = 0x1_0000_0000;
  for (let i = deck.length - 1; i > 0; i--) {
    const bound = i + 1;
    const limit = Math.floor(range / bound) * bound;
    const sample = new Uint32Array(1);
    do { crypto.getRandomValues(sample); } while (sample[0] >= limit);
    const j = sample[0] % bound;
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const gameType = practiceGameSelect?.value || 'sam';
  const playerCount = Number(practicePlayerCount?.value || 4);
  const cardsPerPlayer = gameType === 'tienlen' ? 13 : 10;
  const playerLimit = gameType === 'sam' ? 5 : 4;
  if (![2, 3, 4, 5].includes(playerCount) || playerCount > playerLimit) {
    return notify(gameType === 'sam' ? 'Chọn từ 2 đến 5 người cho Sâm Bắc.' : 'Tiến Lên Miền Nam chỉ hỗ trợ từ 2 đến 4 người.');
  }
  stopPractice();
  const players = [{ id: String(me().id), name: me().username || 'Bạn', hand: deck.splice(0, cardsPerPlayer) }];
  for (let i = 1; i < playerCount; i++) players.push({ id: 'practice-bot-' + i, name: 'Máy ' + i, hand: deck.splice(0, cardsPerPlayer) });
  const openingIndex = findOpeningSeat(players);
  const openingCard = [...players[openingIndex].hand].sort((a, b) => values.indexOf(a.value) - values.indexOf(b.value) || ({ '♠': 0, '♣': 1, '♦': 2, '♥': 3 }[a.suit] - { '♠': 0, '♣': 1, '♦': 2, '♥': 3 }[b.suit]))[0];
  localPractice = {
    players,
    gameType,
    openingCard,
    mustOpen: gameType === 'tienlen',
    turn: openingIndex,
    table: null,
    passes: 0,
    status: 'playing',
    stateVersion: 0,
    turnDeadline: Date.now() + 10_000,
    events: []
  };
  const instantWinner = players.findIndex(p => HoiQuanGameEngine.instantWin?.(p.hand, gameType));
  if (instantWinner >= 0) {
    const kind = HoiQuanGameEngine.instantWin(players[instantWinner].hand, gameType);
    localPractice.status = 'finished';
    localPractice.turnDeadline = null;
    localPractice.winner = players[instantWinner].name;
    localPractice.events.push({ type: 'instant', kind }, { type: 'winner', name: players[instantWinner].name });
    settleOfflineRound(instantWinner, { instant: kind });
  }
  currentRoom = { roomId: 'OFFLINE', gameType };
  disconnectRoomSocket();
  showView('table');
  renderPractice();
  runPracticeBot();
}

function practiceClassify(cards) {
  return HoiQuanGameEngine.classify(cards, localPractice?.gameType || 'sam');
}

function practiceCanBeat(next, previous) {
  return HoiQuanGameEngine.beats(next, previous, localPractice?.gameType || 'sam');
}

function advancePracticePass(playerIndex) {
  if (!localPractice || localPractice.status !== 'playing') return;
  if (!localPractice.table) return notify('Lượt đang mở, bạn cần đánh bài.');
  localPractice.passes++;
  localPractice.events.push({ type: 'pass', name: localPractice.players[playerIndex].name });
  if (localPractice.passes >= localPractice.players.length - 1) {
    localPractice.turn = localPractice.table.playerIndex;
    localPractice.table = null;
    localPractice.passes = 0;
  } else {
    localPractice.turn = (playerIndex + 1) % localPractice.players.length;
  }
  localPractice.stateVersion++;
  localPractice.turnDeadline = Date.now() + 10_000;
  renderPractice();
  runPracticeBot();
}

function playPractice(playerIndex, selected) {
  const player = localPractice.players[playerIndex];
  if (playerIndex !== localPractice.turn) throw new Error('Chưa đến lượt người chơi này.');
  if (!selected.length) throw new Error('Hãy chọn các lá bài muốn đánh.');
  const combo = practiceClassify(selected);
  if (!combo) throw new Error('Các lá đã chọn không tạo thành bộ hợp lệ.');
  if (localPractice.mustOpen && playerIndex === localPractice.turn && !selected.some(card => card.value === localPractice.openingCard.value && card.suit === localPractice.openingCard.suit)) throw new Error('Nước mở đầu cần có lá bài thấp nhất của ván.');
  if (localPractice.table && !practiceCanBeat(combo, localPractice.table.combo)) throw new Error('Bộ bài chưa chặn được bài trên bàn.');
  if (localPractice.gameType !== 'tienlen') {
    if (selected.length === player.hand.length && selected.some(card => card.value === '2')) throw new Error('Không thể kết thúc ván bằng lá 2 theo luật Sâm Bắc.');
    if (combo.type === 'single' && HoiQuanGameEngine.checkBaoMot) {
      const check = HoiQuanGameEngine.checkBaoMot(player.id, localPractice.players, selected);
      if (!check.valid) throw new Error(check.reason || 'Người kế tiếp còn 1 lá: khi đánh lẻ phải đánh lá lớn nhất.');
    }
  }

  const selectedIds = new Set(selected.map(card => `${card.value}|${card.suit}`));
  player.hand = player.hand.filter(card => !selectedIds.has(`${card.value}|${card.suit}`));
  localPractice.table = { playerIndex, playerId: player.id, name: player.name, cards: selected, combo };
  localPractice.passes = 0;
  localPractice.mustOpen = false;
  localPractice.events.push({ type: 'play', name: player.name, count: player.hand.length });
  localPractice.stateVersion++;
  if (player.hand.length === 1) localPractice.events.push({ type: 'one', name: player.name });
  if (player.hand.length === 0) {
    localPractice.status = 'finished';
    localPractice.turnDeadline = null;
    localPractice.winner = player.name;
    settleOfflineRound(playerIndex);
    localPractice.events.push({ type: 'winner', name: player.name });
  } else {
    localPractice.turn = (playerIndex + 1) % localPractice.players.length;
    localPractice.turnDeadline = Date.now() + 10_000;
  }
  renderPractice();
  runPracticeBot();
}

function choosePracticeBotPlay(playerIndex) {
  const player = localPractice.players[playerIndex];
  const nextIndex = (playerIndex + 1) % localPractice.players.length;
  const opponentCounts = localPractice.players.filter((_, i) => i !== playerIndex).map(p => p.hand.length);
  const nextOpponentHasOne = localPractice.players[nextIndex]?.hand?.length === 1;
  let selected = HoiQuanGameEngine.chooseBot(player.hand, localPractice.gameType, localPractice.table, { opponentCounts, nextOpponentHasOne });
  if (!selected) return null;
  if (localPractice.gameType !== 'tienlen' && selected.length === player.hand.length && selected.some(card => card.value === '2')) return null;
  if (localPractice.mustOpen && !selected.some(card => card.value === localPractice.openingCard.value && card.suit === localPractice.openingCard.suit)) {
    selected = player.hand.find(card => card.value === localPractice.openingCard.value && card.suit === localPractice.openingCard.suit) ? [localPractice.openingCard] : null;
  }
  return selected;
}

function runPracticeBot() {
  clearTimeout(practiceBotTimer);
  practiceBotTimer = null;
  if (!localPractice || localPractice.status !== 'playing' || localPractice.turn === 0) return;
  document.querySelector('#turnNote').textContent = `${localPractice.players[localPractice.turn].name} đang suy nghĩ…`;
  practiceBotTimer = window.setTimeout(() => {
    practiceBotTimer = null;
    if (!localPractice || localPractice.status !== 'playing' || localPractice.turn === 0) return;
    const playerIndex = localPractice.turn;
    const selected = choosePracticeBotPlay(playerIndex);
    if (selected) playPractice(playerIndex, selected);
    else advancePracticePass(playerIndex);
  }, 1100 + Math.floor(Math.random() * 800));
}

const offlineStartButton = document.querySelector('#offlineStart');
if (offlineStartButton) offlineStartButton.onclick = startPractice;
const offlineTabButton = document.querySelector('[data-view="offline"]');
if (offlineTabButton) offlineTabButton.onclick = () => showView('offline');
const offlineLauncher = document.querySelector('#offlineStart');
if (offlineLauncher) offlineLauncher.removeAttribute('data-view-target');

document.querySelector('#playBtn').onclick = async () => {
  const selected = [...document.querySelectorAll('#hand .card.selected')].map(card => hand[Number(card.dataset.index)]);
  if (localPractice) {
    if (localPractice.turn !== 0) return notify('Đang chờ lượt của đối thủ.');
    try { playPractice(0, selected); } catch (error) { notify(error.message); }
    return;
  }
  if (!currentRoom) return notify('Hãy tham gia phòng hoặc bắt đầu chế độ luyện tập.');
  try {
    const result = await apiRoom('/' + currentRoom.roomId + '/play', { cards: selected });
    currentOpeningCard = result.openingCard || null;
    hand = result.hand;
    renderHand();
    renderServerTable(result.room);
  } catch (error) { notify(error.message); }
};

const previousPassButton = document.querySelector('#passBtn');
if (previousPassButton) {
  const passButton = previousPassButton.cloneNode(true);
  previousPassButton.replaceWith(passButton);
  passButton.onclick = async () => {
    if (localPractice) {
      if (localPractice.turn !== 0) return notify('Đang chờ lượt của đối thủ.');
      return advancePracticePass(0);
    }
    if (!currentRoom) return notify('Hãy tham gia một phòng trước.');
    try {
      const result = await apiRoom('/' + currentRoom.roomId + '/pass', {});
      currentOpeningCard = result.openingCard || null;
      hand = result.hand;
      renderHand();
      renderServerTable(result.room);
    } catch (error) { notify(error.message); }
  };
}

document.querySelector('#newGameBtn').onclick = () => {
  if (localPractice) return startPractice();
  notify('Ván mới sẽ bắt đầu khi chủ phòng mở lượt tiếp theo.');
};

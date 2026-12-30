// Unified Room Directory, CreateRoomDialog & JoinRoomDialog (V2.1.2)
// Works across Card GameRoom, 24 Duel/Hub rooms, and Chess 3D without duplicating backend connections.
import { GAME_BY_ID, normalizeVietnamese } from '../game-catalog.js';
import { gameCoverNode } from '../game-artwork.js';
import { ONLINE_ROOM_GAMES, listAllOpenRooms, createUnifiedRoom, joinUnifiedRoom } from './room-adapters.js';

export function mountUnifiedRooms() {
  const onlineView = document.querySelector('#onlineView');
  if (!onlineView || document.querySelector('#unifiedRoomsHub')) return;

  // 1. Unified Room Directory mounted at top of #onlineView
  const hub = document.createElement('section');
  hub.id = 'unifiedRoomsHub';
  hub.className = 'ur-hub';
  hub.innerHTML = `
    <header class="ur-head">
      <div>
        <p class="section-kicker">PHÒNG CHƠI TRỰC TUYẾN</p>
        <h2>Phòng đang mở</h2>
      </div>
      <div class="ur-head-actions">
        <button type="button" class="secondary" id="urJoinCodeBtn">Vào bằng mã</button>
        <button type="button" class="primary" id="urCreateBtn">＋ Tạo phòng</button>
      </div>
    </header>
    <div class="ur-filters">
      <label class="ur-field">
        <span class="sr-only">Tìm mã hoặc tên phòng</span>
        <input id="urSearch" type="search" maxlength="40" autocomplete="off" placeholder="Tìm tên phòng hoặc mã phòng…">
      </label>
      <label class="ur-field">
        <span class="sr-only">Lọc theo trò chơi</span>
        <select id="urGameFilter" aria-label="Lọc phòng theo trò chơi">
          <option value="all">Tất cả trò chơi online</option>
        </select>
      </label>
      <button type="button" class="secondary" id="urRefreshBtn">Làm mới</button>
    </div>
    <p id="urStatus" class="ur-status" role="status" aria-live="polite"></p>
    <div id="urList" class="ur-grid"></div>
    <div id="urEmpty" class="ur-empty hidden">
      <p>Chưa có phòng phù hợp đang chờ.</p>
      <div class="ur-empty-actions">
        <button type="button" class="primary" id="urEmptyCreate">Tạo phòng mới</button>
        <button type="button" class="secondary hidden" id="urEmptyClear">Xóa bộ lọc</button>
      </div>
    </div>
  `;

  // Keep legacy #onlineLanding / #onlineRoomsLayout hidden visually when unified hub is active
  onlineView.classList.add('has-unified-rooms');
  onlineView.prepend(hub);

  const gameFilterEl = hub.querySelector('#urGameFilter');
  for (const g of ONLINE_ROOM_GAMES) {
    gameFilterEl.add(new Option(g.displayName, g.id));
  }

  let cachedRooms = [];
  let loading = false;
  let fetchSeq = 0;

  function renderDirectory() {
    const listEl = hub.querySelector('#urList');
    const emptyEl = hub.querySelector('#urEmpty');
    const statusEl = hub.querySelector('#urStatus');
    const clearBtn = hub.querySelector('#urEmptyClear');
    const q = normalizeVietnamese(hub.querySelector('#urSearch').value);
    const gf = gameFilterEl.value;

    const filtered = cachedRooms.filter(r => {
      if (gf !== 'all' && r.gameId !== gf) return false;
      if (q) {
        const hay = normalizeVietnamese(`${r.roomName} ${r.gameName} ${r.roomCode} ${r.hostName}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    listEl.replaceChildren();
    statusEl.textContent = loading
      ? 'Đang tải danh sách phòng…'
      : `${filtered.length} phòng đang mở`;

    const hasFilters = !!q || gf !== 'all';
    clearBtn.classList.toggle('hidden', !hasFilters);
    emptyEl.classList.toggle('hidden', loading || filtered.length > 0);

    for (const r of filtered) {
      const card = document.createElement('article');
      card.className = 'ur-card';
      card.dataset.roomCode = r.roomCode;
      card.dataset.gameId = r.gameId;

      const thumb = document.createElement('div');
      thumb.className = 'ur-card-thumb';
      thumb.append(gameCoverNode(r.gameId, r.gameName));

      const info = document.createElement('div');
      info.className = 'ur-card-info';
      const title = document.createElement('h3');
      title.textContent = r.roomName;
      const meta = document.createElement('p');
      meta.className = 'ur-card-meta';
      meta.textContent = `${r.gameName} · Mã ${r.roomCode}`;

      const badges = document.createElement('div');
      badges.className = 'ur-card-badges';
      const slots = document.createElement('span');
      slots.className = 'ur-badge';
      slots.textContent = `${r.playerCount}/${r.maxPlayers} người`;
      const state = document.createElement('span');
      state.className = 'ur-badge is-waiting';
      state.textContent = r.status === 'waiting' ? 'Đang chờ' : 'Đang chơi';
      badges.append(slots, state);
      info.append(title, meta, badges);

      const joinBtn = document.createElement('button');
      joinBtn.type = 'button';
      joinBtn.className = 'primary ur-join-btn';
      joinBtn.textContent = 'Tham gia';
      joinBtn.disabled = r.playerCount >= r.maxPlayers || r.status !== 'waiting';
      joinBtn.onclick = async () => {
        joinBtn.disabled = true;
        try {
          await joinUnifiedRoom(r.roomCode, r.backend);
        } catch (err) {
          window.notify?.(err.message || 'Không thể tham gia phòng.');
          joinBtn.disabled = false;
        }
      };

      card.append(thumb, info, joinBtn);
      listEl.append(card);
    }
  }

  async function refreshDirectory() {
    const seq = ++fetchSeq;
    loading = true;
    renderDirectory();
    const { rooms } = await listAllOpenRooms(gameFilterEl.value);
    if (seq !== fetchSeq) return;
    cachedRooms = rooms;
    loading = false;
    renderDirectory();
  }

  hub.querySelector('#urSearch').addEventListener('input', renderDirectory);
  gameFilterEl.addEventListener('change', refreshDirectory);
  hub.querySelector('#urRefreshBtn').addEventListener('click', refreshDirectory);
  hub.querySelector('#urEmptyClear').addEventListener('click', () => {
    hub.querySelector('#urSearch').value = '';
    gameFilterEl.value = 'all';
    refreshDirectory();
  });

  // 2. Unified CreateRoomDialog
  const createDlg = document.createElement('dialog');
  createDlg.id = 'unifiedCreateRoomDialog';
  createDlg.className = 'ur-dialog';
  createDlg.setAttribute('aria-labelledby', 'urCreateTitle');
  createDlg.innerHTML = `
    <header class="ur-dlg-head">
      <h2 id="urCreateTitle">Tạo phòng mới</h2>
      <button type="button" class="ui-icon ur-dlg-close" aria-label="Đóng">×</button>
    </header>
    <form id="urCreateForm" class="ur-dlg-body">
      <div class="ur-dlg-cover" id="urCreateCover"></div>
      <label class="ur-dlg-label">Trò chơi
        <select id="urCreateGame"></select>
      </label>
      <label class="ur-dlg-label" id="urCreateNameWrap">Tên phòng
        <input id="urCreateName" type="text" maxlength="40" placeholder="Ví dụ: Bàn giao lưu tối nay">
      </label>
      <div class="ur-dlg-row">
        <label class="ur-dlg-label" id="urCreateSlotsWrap">Số người
          <select id="urCreateSlots"></select>
        </label>
        <label class="ur-dlg-label">Quyền riêng tư
          <select id="urCreatePrivacy">
            <option value="public">Công khai</option>
            <option value="private">Riêng tư · mời bằng mã</option>
          </select>
        </label>
      </div>
      <label class="ur-dlg-label hidden" id="urCreateBoardWrap">Cỡ bàn Cờ Ca Rô
        <select id="urCreateBoardSize">
          <option value="15">15 × 15 (Chuẩn)</option>
          <option value="12">12 × 12</option>
          <option value="10">10 × 10</option>
        </select>
      </label>
      <label class="ur-dlg-label hidden" id="urCreateStakeWrap">Mức xu ảo giải trí
        <select id="urCreateStake">
          <option value="0">Không cược xu</option>
          <option value="10">10 xu ảo</option>
          <option value="25">25 xu ảo</option>
          <option value="50">50 xu ảo</option>
        </select>
      </label>
      <p id="urCreateError" class="ur-dlg-error" role="alert"></p>
      <footer class="ur-dlg-foot">
        <button type="button" class="secondary ur-dlg-cancel">Hủy</button>
        <button type="submit" class="primary" id="urCreateSubmit">Tạo phòng</button>
      </footer>
    </form>
  `;
  document.body.append(createDlg);

  const createGameSel = createDlg.querySelector('#urCreateGame');
  for (const g of ONLINE_ROOM_GAMES) {
    createGameSel.add(new Option(g.displayName, g.id));
  }

  function syncCreateFormForGame(gid) {
    const g = GAME_BY_ID[gid] || ONLINE_ROOM_GAMES[0];
    if (!g) return;
    const cover = createDlg.querySelector('#urCreateCover');
    cover.replaceChildren(gameCoverNode(g.id, g.displayName, { hd: false, eager: true }));
    const nameInput = createDlg.querySelector('#urCreateName');
    nameInput.placeholder = `Bàn ${g.displayName}`;
    createDlg.querySelector('#urCreateNameWrap').classList.toggle('hidden', g.engineType !== 'card');
    createDlg.querySelector('#urCreateStakeWrap').classList.toggle('hidden', g.engineType !== 'card');
    createDlg.querySelector('#urCreateBoardWrap').classList.toggle('hidden', g.id !== 'caro');

    const slotsSel = createDlg.querySelector('#urCreateSlots');
    slotsSel.replaceChildren();
    if (g.engineType === 'card') {
      for (let n = g.minPlayers; n <= g.maxPlayers; n++) {
        slotsSel.add(new Option(`${n} người`, String(n)));
      }
      slotsSel.value = String(Math.min(4, g.maxPlayers));
      createDlg.querySelector('#urCreateSlotsWrap').classList.remove('hidden');
    } else {
      const label = g.minPlayers === g.maxPlayers ? `${g.minPlayers} người` : `${g.minPlayers}–${g.maxPlayers} người`;
      slotsSel.add(new Option(label, String(g.maxPlayers)));
      createDlg.querySelector('#urCreateSlotsWrap').classList.remove('hidden');
    }
    createDlg.querySelector('#urCreateError').textContent = '';
  }

  createGameSel.addEventListener('change', () => syncCreateFormForGame(createGameSel.value));
  createDlg.querySelector('.ur-dlg-close').onclick = () => createDlg.close();
  createDlg.querySelector('.ur-dlg-cancel').onclick = () => createDlg.close();

  let creating = false;
  createDlg.querySelector('#urCreateForm').addEventListener('submit', async e => {
    e.preventDefault();
    if (creating) return;
    creating = true;
    const btn = createDlg.querySelector('#urCreateSubmit');
    const errEl = createDlg.querySelector('#urCreateError');
    const prevText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Đang tạo phòng…';
    errEl.textContent = '';
    try {
      await createUnifiedRoom({
        gameId: createGameSel.value,
        roomName: createDlg.querySelector('#urCreateName').value,
        maxPlayers: createDlg.querySelector('#urCreateSlots').value,
        visibility: createDlg.querySelector('#urCreatePrivacy').value,
        stake: createDlg.querySelector('#urCreateStake').value,
        boardSize: createDlg.querySelector('#urCreateBoardSize').value
      });
      createDlg.close();
    } catch (err) {
      errEl.textContent = err.message || 'Không thể tạo phòng.';
    } finally {
      creating = false;
      btn.disabled = false;
      btn.textContent = prevText;
    }
  });

  function openCreateDialog(preselectedGameId) {
    const valid = ONLINE_ROOM_GAMES.some(g => g.id === preselectedGameId)
      ? preselectedGameId
      : (gameFilterEl.value !== 'all' ? gameFilterEl.value : ONLINE_ROOM_GAMES[0].id);
    createGameSel.value = valid;
    createDlg.querySelector('#urCreateName').value = '';
    syncCreateFormForGame(valid);
    createDlg.showModal();
  }

  // 3. Unified JoinRoomDialog (supports both Card 6-char & Duel 12-hex codes)
  const joinDlg = document.createElement('dialog');
  joinDlg.id = 'unifiedJoinRoomDialog';
  joinDlg.className = 'ur-dialog';
  joinDlg.setAttribute('aria-labelledby', 'urJoinTitle');
  joinDlg.innerHTML = `
    <header class="ur-dlg-head">
      <h2 id="urJoinTitle">Vào phòng bằng mã</h2>
      <button type="button" class="ui-icon ur-dlg-close" aria-label="Đóng">×</button>
    </header>
    <form id="urJoinForm" class="ur-dlg-body">
      <p class="ur-dlg-hint">Nhập mã phòng do chủ phòng chia sẻ (hỗ trợ cả phòng bài 6 ký tự và phòng đối kháng 12 ký tự).</p>
      <div class="ur-code-input-row">
        <input id="urJoinCodeInput" type="text" maxlength="14" autocomplete="off" autocapitalize="characters" placeholder="VD: ABC123 hoặc 12 ký tự mã phòng" required>
        <button type="button" class="secondary" id="urPasteCodeBtn">Dán mã</button>
      </div>
      <p id="urJoinError" class="ur-dlg-error" role="alert"></p>
      <footer class="ur-dlg-foot">
        <button type="button" class="secondary ur-dlg-cancel">Hủy</button>
        <button type="submit" class="primary" id="urJoinSubmit">Vào phòng</button>
      </footer>
    </form>
  `;
  document.body.append(joinDlg);

  const joinInput = joinDlg.querySelector('#urJoinCodeInput');
  const joinErr = joinDlg.querySelector('#urJoinError');
  joinDlg.querySelector('.ur-dlg-close').onclick = () => joinDlg.close();
  joinDlg.querySelector('.ur-dlg-cancel').onclick = () => joinDlg.close();
  joinDlg.querySelector('#urPasteCodeBtn').onclick = async () => {
    try {
      const txt = (await navigator.clipboard.readText()).trim();
      if (txt) joinInput.value = txt.toUpperCase();
    } catch {
      joinErr.textContent = 'Trình duyệt không cho phép dán tự động; vui lòng dán thủ công.';
    }
  };
  joinDlg.querySelector('#urJoinForm').addEventListener('submit', async e => {
    e.preventDefault();
    joinErr.textContent = '';
    const btn = joinDlg.querySelector('#urJoinSubmit');
    btn.disabled = true;
    try {
      await joinUnifiedRoom(joinInput.value);
      joinDlg.close();
    } catch (err) {
      joinErr.textContent = err.message || 'Không thể vào phòng.';
    } finally {
      btn.disabled = false;
    }
  });

  function openJoinDialog() {
    joinInput.value = '';
    joinErr.textContent = '';
    joinDlg.showModal();
    joinInput.focus();
  }

  hub.querySelector('#urCreateBtn').onclick = () => openCreateDialog();
  hub.querySelector('#urEmptyCreate').onclick = () => openCreateDialog();
  hub.querySelector('#urJoinCodeBtn').onclick = () => openJoinDialog();

  // Expose unified triggers for Game Detail & Lobby
  window.openUnifiedCreateRoom = openCreateDialog;
  window.openUnifiedJoinRoom = openJoinDialog;
  window.refreshUnifiedRooms = refreshDirectory;

  // Auto-refresh when switching to online view
  document.querySelectorAll('.tab[data-view="online"], [data-mobile-view="online"]').forEach(el => {
    el.addEventListener('click', () => refreshDirectory());
  });
}

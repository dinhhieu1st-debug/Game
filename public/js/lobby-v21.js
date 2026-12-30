// Unified Lobby V2.1 — 31 games, 7 categories, favorites, recent plays, advanced filters & Game Detail.
import { CATEGORIES, GAME_CATALOG, GAME_BY_ID, normalizeVietnamese } from './game-catalog.js';
import { gameCoverNode } from './game-artwork.js';
import { catalog as duelCatalog } from './duel-rules.js';
import { mountUnifiedRooms } from './rooms/unified-rooms.js';
import { openRulesModal } from './rules-modal.js';

const FAV_KEY = 'hq.favorites.v1';
const RECENT_KEY = 'hq.recent.v1';

function readList(key) {
  try {
    const arr = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(arr) ? arr.filter(id => Object.hasOwn(GAME_BY_ID, id)) : [];
  } catch { return []; }
}
function writeList(key, list) {
  try { localStorage.setItem(key, JSON.stringify(list)); } catch {}
}

export function mountUnifiedLobby({ openDuel }) {
  mountUnifiedRooms();
  const roomsView = document.querySelector('#roomsView');
  if (!roomsView || document.querySelector('#v21Lobby')) return;

  let favorites = new Set(readList(FAV_KEY));
  let recent = readList(RECENT_KEY);
  let activeCategory = 'all';
  let activeMode = 'all'; // all | online | bot | local | solo | duo | group | fav
  let searchQuery = '';
  let lastTriggerEl = null;

  function recordRecent(id) {
    if (!Object.hasOwn(GAME_BY_ID, id)) return;
    recent = [id, ...recent.filter(x => x !== id)].slice(0, 6);
    writeList(RECENT_KEY, recent);
    renderRecent();
  }

  function toggleFavorite(id) {
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    writeList(FAV_KEY, [...favorites]);
    renderGrid();
    renderRecent();
  }

  // Wrapper section placed at top of #roomsView
  const root = document.createElement('section');
  root.id = 'v21Lobby';
  root.className = 'v21-lobby';
  roomsView.prepend(root);

  // 1. Recent section (hidden if no real history)
  const recentWrap = document.createElement('div');
  recentWrap.id = 'v21Recent';
  recentWrap.className = 'v21-recent hidden';
  root.append(recentWrap);

  // 2. Category + Filter Toolbar
  const toolbar = document.createElement('div');
  toolbar.className = 'v21-toolbar';

  const catRow = document.createElement('div');
  catRow.className = 'v21-cats';
  catRow.setAttribute('role', 'tablist');
  catRow.setAttribute('aria-label', 'Danh mục trò chơi');
  for (const cat of CATEGORIES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'v21-cat-chip' + (cat.id === 'all' ? ' active' : '');
    b.dataset.cat = cat.id;
    b.textContent = cat.label;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(cat.id === 'all'));
    b.onclick = () => {
      activeCategory = cat.id;
      syncCategoryButtons();
      renderGrid();
    };
    catRow.append(b);
  }

  const filterToggle = document.createElement('button');
  filterToggle.type = 'button';
  filterToggle.className = 'v21-filter-btn';
  filterToggle.id = 'v21FilterToggle';
  filterToggle.setAttribute('aria-expanded', 'false');
  filterToggle.textContent = 'Bộ lọc';

  toolbar.append(catRow, filterToggle);
  root.append(toolbar);

  // 3. Advanced Filter Drawer
  const filterPanel = document.createElement('div');
  filterPanel.id = 'v21FilterPanel';
  filterPanel.className = 'v21-filter-panel hidden';
  const modeOptions = [
    ['all', 'Tất cả chế độ'],
    ['online', 'Chơi online'],
    ['bot', 'Đấu máy'],
    ['local', 'Cùng thiết bị'],
    ['solo', '1 người'],
    ['duo', '2 người'],
    ['group', 'Nhóm 3+'],
    ['fav', 'Yêu thích']
  ];
  for (const [val, label] of modeOptions) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'v21-mode-chip' + (val === 'all' ? ' active' : '');
    chip.dataset.mode = val;
    chip.textContent = label;
    chip.onclick = () => {
      activeMode = val;
      syncModeButtons();
      renderGrid();
    };
    filterPanel.append(chip);
  }
  const clearFilters = document.createElement('button');
  clearFilters.type = 'button';
  clearFilters.className = 'v21-clear-btn';
  clearFilters.textContent = 'Xóa bộ lọc';
  clearFilters.onclick = () => resetAllFilters();
  filterPanel.append(clearFilters);
  root.append(filterPanel);

  filterToggle.onclick = () => {
    const open = filterPanel.classList.toggle('hidden') === false;
    filterToggle.setAttribute('aria-expanded', String(open));
  };

  // Result count header
  const metaHeader = document.createElement('div');
  metaHeader.className = 'v21-grid-head';
  const gridTitle = document.createElement('h2');
  gridTitle.textContent = 'Thư viện trò chơi';
  const gridCount = document.createElement('span');
  gridCount.id = 'v21GridCount';
  gridCount.className = 'v21-count';
  metaHeader.append(gridTitle, gridCount);
  root.append(metaHeader);

  // 4. Unified 31-Game Grid
  const grid = document.createElement('div');
  grid.id = 'v21GameGrid';
  grid.className = 'v21-grid';
  root.append(grid);

  // Empty state
  const empty = document.createElement('div');
  empty.id = 'v21Empty';
  empty.className = 'v21-empty hidden';
  empty.innerHTML = '<p>Không tìm thấy trò chơi phù hợp với bộ lọc hiện tại.</p>';
  const emptyReset = document.createElement('button');
  emptyReset.type = 'button';
  emptyReset.className = 'primary';
  emptyReset.textContent = 'Hiển thị tất cả 31 trò chơi';
  emptyReset.onclick = () => resetAllFilters();
  empty.append(emptyReset);
  root.append(empty);

  // 5. Unified Game Detail Dialog for all 31 games
  let detailDialog = document.querySelector('#gameDetailDialog');
  if (!detailDialog) {
    detailDialog = document.createElement('dialog');
    detailDialog.id = 'gameDetailDialog';
    detailDialog.className = 'game-detail-dialog';
    detailDialog.setAttribute('aria-labelledby', 'gameDetailTitle');
    detailDialog.innerHTML = '<header class="ui-lobby"><h2 id="gameDetailTitle"></h2><button type="button" class="ui-icon" aria-label="Đóng">×</button></header><div class="game-detail-body"></div><footer class="game-detail-actions"></footer>';
    document.body.append(detailDialog);
    detailDialog.querySelector('.ui-icon').onclick = () => detailDialog.close();
  }
  detailDialog.addEventListener('close', () => {
    lastTriggerEl?.focus?.();
  });

  function launchCardGame(gameId, mode) {
    recordRecent(gameId);
    const select = document.querySelector(mode === 'offline' ? '#offlineGameSelect' : '#gameSelect');
    if (select) {
      select.value = gameId;
      select.dispatchEvent(new Event('change'));
    }
    if (mode === 'offline') {
      const h2 = document.querySelector('#offlineView h2');
      if (h2) h2.textContent = GAME_BY_ID[gameId].displayName;
      document.querySelector('.tab[data-view="offline"]')?.click();
    } else {
      const filter = document.querySelector('#roomGameFilter');
      if (filter) filter.value = gameId;
      document.querySelector('.tab[data-view="online"]')?.click();
    }
  }

  function openGameDetail(game, triggerEl) {
    lastTriggerEl = triggerEl || document.activeElement;
    const titleEl = detailDialog.querySelector('#gameDetailTitle');
    const bodyEl = detailDialog.querySelector('.game-detail-body');
    const actionsEl = detailDialog.querySelector('.game-detail-actions');
    titleEl.textContent = game.displayName;
    bodyEl.replaceChildren();
    actionsEl.replaceChildren();

    const artWrap = document.createElement('div');
    artWrap.className = 'game-detail-art';
    artWrap.append(gameCoverNode(game.id, game.displayName, { hd: true, eager: true }));
    bodyEl.append(artWrap);

    const meta = document.createElement('div');
    meta.className = 'game-detail-meta';
    const catName = CATEGORIES.find(c => c.id === game.category)?.label || '';
    const pText = game.minPlayers === game.maxPlayers
      ? `${game.minPlayers} người`
      : (game.maxPlayers >= 50 ? 'Bàn chung' : `${game.minPlayers}–${game.maxPlayers} người`);
    for (const txt of [
      catName,
      pText,
      game.supportsOnline ? 'Online' : null,
      game.supportsBot ? 'Đấu máy' : null,
      game.supportsLocal ? 'Cùng thiết bị' : null,
      game.ageRestriction ? `Giới hạn ${game.ageRestriction}` : null
    ].filter(Boolean)) {
      const badge = document.createElement('span');
      badge.className = 'gd-badge';
      badge.textContent = txt;
      meta.append(badge);
    }
    bodyEl.append(meta);

    const desc = document.createElement('p');
    desc.className = 'game-detail-help';
    desc.textContent = (game.engineType === 'duel' && duelCatalog[game.id]?.help) ? duelCatalog[game.id].help : game.description;
    bodyEl.append(desc);

    const rulesBtn = document.createElement('button');
    rulesBtn.type = 'button';
    rulesBtn.className = 'secondary rules-trigger-btn';
    rulesBtn.textContent = 'Luật chơi';
    rulesBtn.onclick = () => openRulesModal(game.id, 'quick');
    actionsEl.append(rulesBtn);

    const mkBtn = (label, cls, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.textContent = label;
      b.onclick = () => { detailDialog.close(); fn(); };
      actionsEl.append(b);
    };

    if (game.engineType === 'chess') {
      mkBtn('Vào sảnh Cờ Vua 3D', 'primary', () => {
        recordRecent('chess');
        document.querySelector('.tab[data-view="chess"]')?.click();
      });
    } else if (game.engineType === 'card') {
      mkBtn('Tạo phòng Online', 'primary', () => {
        recordRecent(game.id);
        window.openUnifiedCreateRoom ? window.openUnifiedCreateRoom(game.id) : launchCardGame(game.id, 'online');
      });
      mkBtn('Tìm phòng', 'secondary', () => {
        recordRecent(game.id);
        const urSel = document.querySelector('#urGameFilter');
        if (urSel) urSel.value = game.id;
        document.querySelector('.tab[data-view="online"]')?.click();
      });
      mkBtn('Đấu với máy', 'secondary', () => launchCardGame(game.id, 'offline'));
    } else if (game.engineType === 'taixiu') {
      mkBtn('Vào bàn Tài Xỉu (18+)', 'primary', () => {
        recordRecent('taixiu');
        document.querySelector('.tab[data-view="taixiu"]')?.click();
      });
    } else if (game.engineType === 'duel') {
      mkBtn('Tạo phòng Online', 'primary', () => {
        recordRecent(game.id);
        window.openUnifiedCreateRoom ? window.openUnifiedCreateRoom(game.id) : openDuel(game.id);
      });
      mkBtn('Vào sảnh phòng', 'secondary', () => {
        recordRecent(game.id);
        openDuel(game.id);
      });
      if (game.supportsLocal && typeof game.yardIndex === 'number') {
        mkBtn('Chơi cùng thiết bị', 'secondary', () => {
          recordRecent(game.id);
          document.querySelectorAll('#yard button')[game.yardIndex]?.click();
        });
      }
    } else if (game.engineType === 'yard' && typeof game.yardIndex === 'number') {
      mkBtn('Chơi ngay', 'primary', () => {
        recordRecent(game.id);
        document.querySelectorAll('#yard button')[game.yardIndex]?.click();
      });
    }

    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = 'secondary';
    favBtn.textContent = favorites.has(game.id) ? '♥ Đã yêu thích' : '♡ Yêu thích';
    favBtn.onclick = () => {
      toggleFavorite(game.id);
      favBtn.textContent = favorites.has(game.id) ? '♥ Đã yêu thích' : '♡ Yêu thích';
    };
    actionsEl.append(favBtn);

    detailDialog.showModal();
  }

  function makeCard(game) {
    const card = document.createElement('article');
    card.className = 'v21-card';
    card.dataset.gameId = game.id;
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `${game.displayName}, mở chi tiết trò chơi`);

    const media = document.createElement('div');
    media.className = 'v21-card-media';
    media.append(gameCoverNode(game.id, '', { hd: false }));

    const fav = document.createElement('button');
    fav.type = 'button';
    fav.className = 'v21-fav-btn' + (favorites.has(game.id) ? ' is-fav' : '');
    fav.setAttribute('aria-label', favorites.has(game.id) ? `Bỏ yêu thích ${game.displayName}` : `Yêu thích ${game.displayName}`);
    fav.setAttribute('aria-pressed', String(favorites.has(game.id)));
    fav.textContent = favorites.has(game.id) ? '♥' : '♡';
    fav.onclick = e => {
      e.stopPropagation();
      toggleFavorite(game.id);
    };
    media.append(fav);

    if (game.ageRestriction) {
      const age = document.createElement('span');
      age.className = 'v21-age-badge';
      age.textContent = game.ageRestriction;
      media.append(age);
    }

    const body = document.createElement('div');
    body.className = 'v21-card-body';
    const title = document.createElement('h3');
    title.className = 'v21-card-title';
    title.textContent = game.displayName;

    const pText = game.minPlayers === game.maxPlayers
      ? `${game.minPlayers} người`
      : (game.maxPlayers >= 50 ? 'Bàn chung' : `${game.minPlayers}–${game.maxPlayers} người`);
    const modeLabel = game.supportsOnline
      ? (game.supportsBot ? 'Online · Máy' : game.supportsLocal ? 'Online · 2P' : 'Online')
      : (game.supportsBot ? 'Đấu máy' : 'Cùng thiết bị');
    const sub = document.createElement('p');
    sub.className = 'v21-card-meta';
    sub.textContent = `${pText} · ${modeLabel}`;

    body.append(title, sub);
    card.append(media, body);

    const open = () => openGameDetail(game, card);
    card.onclick = open;
    card.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    };
    return card;
  }

  function matches(game) {
    if (activeCategory !== 'all' && game.category !== activeCategory) return false;
    if (activeMode === 'online' && !game.supportsOnline) return false;
    if (activeMode === 'bot' && !game.supportsBot) return false;
    if (activeMode === 'local' && !game.supportsLocal) return false;
    if (activeMode === 'solo' && game.minPlayers > 1) return false;
    if (activeMode === 'duo' && !(game.minPlayers <= 2 && game.maxPlayers >= 2)) return false;
    if (activeMode === 'group' && game.maxPlayers < 3) return false;
    if (activeMode === 'fav' && !favorites.has(game.id)) return false;
    if (searchQuery) {
      const hay = normalizeVietnamese(`${game.displayName} ${game.shortName} ${game.description} ${(game.tags || []).join(' ')}`);
      if (!hay.includes(searchQuery)) return false;
    }
    return true;
  }

  function renderRecent() {
    if (!recent.length) {
      recentWrap.classList.add('hidden');
      return;
    }
    recentWrap.classList.remove('hidden');
    recentWrap.replaceChildren();
    const h = document.createElement('h3');
    h.className = 'v21-subhead';
    h.textContent = 'Chơi gần đây';
    const row = document.createElement('div');
    row.className = 'v21-recent-row';
    for (const id of recent) {
      const g = GAME_BY_ID[id];
      if (!g) continue;
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'v21-recent-pill';
      const thumb = gameCoverNode(g.id, '', { hd: false });
      thumb.className = 'v21-recent-thumb';
      const lbl = document.createElement('span');
      lbl.textContent = g.displayName;
      pill.append(thumb, lbl);
      pill.onclick = () => openGameDetail(g, pill);
      row.append(pill);
    }
    recentWrap.append(h, row);
  }

  function renderGrid() {
    const items = GAME_CATALOG.filter(matches);
    grid.replaceChildren(...items.map(makeCard));
    gridCount.textContent = `${items.length} / ${GAME_CATALOG.length} trò chơi`;
    empty.classList.toggle('hidden', items.length > 0);
    grid.classList.toggle('hidden', items.length === 0);
    const catLabel = CATEGORIES.find(c => c.id === activeCategory)?.label || 'Tất cả';
    gridTitle.textContent = activeMode === 'fav'
      ? 'Trò chơi yêu thích'
      : activeCategory === 'all' ? 'Thư viện trò chơi' : catLabel;
  }

  function syncCategoryButtons() {
    catRow.querySelectorAll('.v21-cat-chip').forEach(b => {
      const on = b.dataset.cat === activeCategory;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
  }

  function syncModeButtons() {
    filterPanel.querySelectorAll('.v21-mode-chip').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === activeMode);
    });
  }

  function resetAllFilters() {
    activeCategory = 'all';
    activeMode = 'all';
    searchQuery = '';
    const input = document.querySelector('.ui-search input');
    if (input) {
      input.value = '';
      input.dispatchEvent(new Event('input'));
    }
    syncCategoryButtons();
    syncModeButtons();
    renderGrid();
  }

  // Hook into both Desktop Header Search (#headerSearchInput) and Mobile .ui-search input
  const searchInput = document.querySelector('.ui-search input');
  const headerSearch = document.querySelector('#headerSearchInput');
  const headerClear = document.querySelector('#headerSearchClear');
  const syncSearch = (raw, source) => {
    if (searchInput && source !== searchInput) searchInput.value = raw;
    if (headerSearch && source !== headerSearch) headerSearch.value = raw;
    if (headerClear) headerClear.hidden = !raw;
    searchQuery = normalizeVietnamese(raw);
    renderGrid();
  };
  if (searchInput) {
    searchInput.addEventListener('input', () => syncSearch(searchInput.value, searchInput));
  }
  if (headerSearch) {
    headerSearch.addEventListener('input', () => {
      if (document.body.dataset.view !== 'rooms') {
        document.querySelector('.tab[data-view="rooms"]')?.click();
      }
      syncSearch(headerSearch.value, headerSearch);
    });
  }
  if (headerClear) {
    headerClear.onclick = () => { syncSearch('', null); headerSearch?.focus(); };
  }

  // Account dropdown menu toggle on Header
  const acctBtn = document.querySelector('#accountMenuToggle');
  const acctMenu = document.querySelector('#accountMenu');
  if (acctBtn && acctMenu) {
    acctBtn.onclick = e => {
      e.stopPropagation();
      const open = acctMenu.hidden;
      acctMenu.hidden = !open;
      acctBtn.setAttribute('aria-expanded', String(open));
    };
    document.addEventListener('click', e => {
      if (!acctMenu.hidden && !acctMenu.contains(e.target) && e.target !== acctBtn) {
        acctMenu.hidden = true;
        acctBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }
  document.querySelector('#sidebarSettingsBtn')?.addEventListener('click', () => {
    document.querySelector('#headerSettingsBtn')?.click();
  });
  document.querySelector('#headerNotifBtn')?.addEventListener('click', () => {
    document.querySelector('.tab[data-view="players"]')?.click();
  });

  // Hook sidebar Favorites shortcut if present
  document.querySelector('#sidebarFavBtn')?.addEventListener('click', () => {
    document.querySelector('.tab[data-view="rooms"]')?.click();
    activeCategory = 'all';
    activeMode = activeMode === 'fav' ? 'all' : 'fav';
    syncCategoryButtons();
    syncModeButtons();
    renderGrid();
  });

  // Hide legacy duplicate .ui-category-bar and .hub-catalog (keep compact .duel-launch quick-room bar for fast access & test compatibility)
  document.querySelector('.ui-category-bar')?.setAttribute('hidden', '');
  document.querySelector('.duel-launch .hub-catalog')?.setAttribute('hidden', '');

  renderRecent();
  renderGrid();

  // Expose helper for QA/testing scripts
  window.HoiQuanLobbyV21 = {
    catalog: GAME_CATALOG,
    openGameDetail: id => GAME_BY_ID[id] && openGameDetail(GAME_BY_ID[id]),
    openDuel,
    resetAllFilters
  };
}

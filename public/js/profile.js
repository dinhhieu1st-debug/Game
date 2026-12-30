const achievementNames = {
  'first-game': 'Ván đầu tiên',
  'ten-games': 'Người chơi chăm chỉ',
  'first-win': 'Chiến thắng đầu tiên',
};

function ensureProfileLayouts() {
  const profile = document.querySelector('#profileView');
  if (!profile || profile.querySelector('#profileNavigation')) return;
  const original = [...profile.children];
  const historySection = profile.querySelector('#historyList')?.closest('.profile-columns section');
  const navigation = document.createElement('nav');
  navigation.className = 'profile-navigation';
  navigation.id = 'profileNavigation';
  navigation.setAttribute('aria-label', 'Các mục hồ sơ');
  navigation.setAttribute('role', 'tablist');
  const overview = document.createElement('div');
  overview.className = 'profile-layout';
  overview.id = 'profileOverview';
  overview.setAttribute('role', 'tabpanel');
  overview.setAttribute('aria-labelledby', 'profileTab-overview');
  const history = document.createElement('section');
  history.className = 'profile-layout hidden';
  history.id = 'profileHistory';
  history.setAttribute('role', 'tabpanel');
  history.setAttribute('aria-labelledby', 'profileTab-history');
  history.innerHTML = '<p class="section-kicker">HỒ SƠ · LỊCH SỬ</p><h2>Lịch sử trận đấu</h2><p class="muted">Các ván online đã hoàn thành gần đây.</p>';
  const security = document.createElement('section');
  security.className = 'profile-layout hidden';
  security.id = 'profileSecurity';
  security.setAttribute('role', 'tabpanel');
  security.setAttribute('aria-labelledby', 'profileTab-security');
  security.innerHTML = '<p class="section-kicker">TÀI KHOẢN NGƯỜI CHƠI</p><h2>Tài khoản &amp; bảo mật</h2><p class="muted">Quản lý mật khẩu và các phiên đăng nhập của bạn.</p>';
  for (const [id, label, target] of [['overview', 'Tổng quan', 'profileOverview'], ['history', 'Lịch sử trận', 'profileHistory'], ['security', 'Tài khoản & bảo mật', 'profileSecurity']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = `profileTab-${id}`;
    button.className = 'profile-navigation-item';
    button.dataset.profileLayout = id;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', target);
    button.setAttribute('aria-selected', String(id === 'overview'));
    button.textContent = label;
    navigation.append(button);
  }
  historySection?.remove();
  if (historySection?.querySelector('h3')) historySection.querySelector('h3').textContent = 'Các trận gần đây';
  for (const child of original) overview.append(child);
  if (historySection) history.append(historySection);
  else history.insertAdjacentHTML('beforeend', '<section><h3>Các trận gần đây</h3><div id="historyList" class="room-list"><p class="muted">Chưa có trận online hoàn thành.</p></div></section>');
  profile.replaceChildren(navigation, overview, history, security);
  navigation.addEventListener('click', event => {
    const button = event.target.closest('[data-profile-layout]');
    if (!button) return;
    const selected = button.dataset.profileLayout;
    for (const item of navigation.querySelectorAll('[data-profile-layout]')) item.setAttribute('aria-selected', String(item === button));
    for (const layout of profile.querySelectorAll('.profile-layout')) layout.classList.toggle('hidden', layout.id !== `profile${selected[0].toUpperCase()}${selected.slice(1)}`);
  });
}
ensureProfileLayouts();

function ensurePasswordSettings() {
  const profile = document.querySelector('#profileView');
  if (!profile || document.querySelector('#passwordChangeForm')) return;
  const section = document.createElement('section');
  section.className = 'account-security';
  section.innerHTML = '<p class="section-kicker">BẢO MẬT TÀI KHOẢN</p><h3>Đổi mật khẩu</h3><p class="muted">Đổi mật khẩu sẽ đăng xuất tài khoản khỏi các thiết bị khác.</p><form id="passwordChangeForm"><label for="currentPassword">Mật khẩu hiện tại</label><input id="currentPassword" type="password" autocomplete="current-password" minlength="8" maxlength="128" required><label for="newPassword">Mật khẩu mới</label><input id="newPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required><label for="confirmNewPassword">Nhập lại mật khẩu mới</label><input id="confirmNewPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required><button class="secondary" type="submit">Cập nhật mật khẩu</button><span id="passwordChangeMessage" role="status" aria-live="polite"></span></form><hr><h3>Phiên đăng nhập</h3><p class="muted">Xem các phiên còn hiệu lực và đăng xuất các phiên khác. Thời điểm chỉ cho biết lúc đăng nhập, không xác định chính xác thiết bị.</p><div id="accountSessions" class="room-list" aria-live="polite"><p class="muted">Đang tải phiên đăng nhập…</p></div><button id="revokeOtherSessions" class="secondary" type="button">Đăng xuất các phiên khác</button><span id="sessionsMessage" role="status" aria-live="polite"></span>';
  document.querySelector('#profileSecurity')?.append(section);
}
ensurePasswordSettings();

async function loadProfile() {
  const response = await fetch('/api/profile', { credentials: 'same-origin' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Không tải được hồ sơ.');
  const profile = data.profile;
  document.querySelector('#profileName').textContent = profile.displayName;
  document.querySelector('#profileHeading').textContent = profile.displayName;
  document.body.dataset.theme = profile.themeId;
  document.body.dataset.cardBack = profile.cardBackId;
  document.querySelector('#profileTitle').textContent = profile.titleId ? profile.titleId.replace('title-','') : 'Thành viên Hội Quán';
  document.querySelector('#displayName').value = profile.displayName;
  document.querySelector('#profileLevel').textContent = profile.level;
  document.querySelector('#profileLevelName').textContent = profile.levelName;
  document.querySelector('#profileXp').textContent = `${profile.xp} XP`;
  document.querySelector('#profileGames').textContent = profile.gamesPlayed;
  document.querySelector('#profileWinRate').textContent = `${profile.winRate}%`;
  document.querySelector('#profilePoints').textContent = profile.stylePoints;
  document.querySelector('#profileStreak').textContent = profile.bestStreak;
  await refreshAccountSessions();
  const historyResponse = await fetch('/api/history', { credentials: 'same-origin' });
  const historyData = await historyResponse.json();
  if (!historyResponse.ok) throw new Error(historyData.error || 'Không tải được lịch sử trận.');
  const history = document.querySelector('#historyList');
  history.replaceChildren();
  if (!historyData.history.length) history.innerHTML = '<p class="muted">Chưa có trận online hoàn thành.</p>';
  for (const item of historyData.history) {
    const row = document.createElement('div');
    row.className = 'room-row';
    const marker = document.createElement('span');
    marker.className = 'room-icon';
    marker.textContent = item.won ? '✦' : '♠';
    const details = document.createElement('div');
    const title = document.createElement('b');
    title.textContent = `${item.gameType === 'tienlen' ? 'Tiến Lên Miền Nam' : 'Sâm Bắc'} · ${item.won ? 'Chiến thắng' : 'Đã hoàn thành'}`;
    const date = document.createElement('small');
    date.textContent = `${new Date(item.completedAt + 'Z').toLocaleString('vi-VN')} · còn ${item.cardsLeft} lá`;
    if(item.outcome){
      const duelNames={
        xiangqi:'Cờ Tướng',caro:'Cờ ca rô',quan:'Ô ăn quan',domino:'Domino',fleet:'Bắn Tàu',
        elementia:'Elementia',poker:'Poker',baibip:'Bài Bịp',meono:'Mèo Nổ',daochinh:'Đảo Chính',scoundrel:'Scoundrel',
        noitu:'Nối Từ',giandiep:'Gián Điệp',masoi:'Ma Sói',hoathanh:'Họa Thánh',hosomat:'Hồ Sơ Mật',
        cangua:'Cờ Cá Ngựa',typhu:'Cờ Tỷ Phú',khaihoang:'Khai Hoang',lanhdia:'Lãnh Địa',loantrieu:'Loạn Triều',battran:'Bát Trận',
        bia:'Bi-a lỗ',bowling:'Bowling'
      }
      const result={win:'Chiến thắng',draw:'Hòa',loss:'Thua'}
      title.textContent=duelNames[item.gameType]+' · '+result[item.outcome]
      date.textContent=new Date(item.completedAt+'Z').toLocaleString('vi-VN')+' · '+item.pointsDelta+' điểm · +'+item.gain+' xu'
      marker.textContent=item.won?'✦':'◆'
    }
    details.append(title, date);
    const code = document.createElement('span');
    code.className = 'history-code';
    code.textContent = item.roomId;
    row.append(marker, details, code);
    history.append(row);
  }
  const publicResponse = await fetch(`/api/profile/${profile.id}`, { credentials: 'same-origin' });
  const publicData = await publicResponse.json();
  if (publicResponse.ok) {
    const achievements = document.querySelector('#achievementsList');
    achievements.replaceChildren();
    const earned = publicData.achievements || [];
    if (!earned.length) achievements.innerHTML = '<p class="muted">Hoàn thành ván online để mở khóa huy hiệu.</p>';
    for (const item of earned) {
      const row = document.createElement('div');
      row.className = 'room-row';
      const icon = document.createElement('span');
      icon.className = 'room-icon';
      icon.textContent = '✦';
      const label = document.createElement('b');
      label.textContent = achievementNames[item.key] || item.key;
      row.append(icon, label);
      achievements.append(row);
    }
  }
}
window.refreshProfile = () => loadProfile().catch(error => notify(error.message));

async function refreshAccountSessions() {
  const list = document.querySelector('#accountSessions');
  if (!list) return;
  const response = await fetch('/api/account/sessions', { credentials: 'same-origin' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Không tải được phiên đăng nhập.');
  const revokeButton = document.querySelector('#revokeOtherSessions');
  if (revokeButton) revokeButton.disabled = data.sessions.length < 2;
  list.replaceChildren();
  if (!data.sessions.length) {
    const empty = document.createElement('p'); empty.className = 'muted'; empty.textContent = 'Không có phiên đang hoạt động.'; list.append(empty); return;
  }
  for (const session of data.sessions) {
    const row = document.createElement('div'); row.className = 'room-row';
    const icon = document.createElement('span'); icon.className = 'room-icon'; icon.textContent = session.current ? '✓' : '•';
    const details = document.createElement('div');
    const title = document.createElement('b'); title.textContent = session.current ? 'Phiên hiện tại' : 'Phiên đăng nhập khác';
    const date = document.createElement('small'); date.textContent = `Đăng nhập ${new Date(session.createdAt.endsWith('Z') ? session.createdAt : `${session.createdAt}Z`).toLocaleString('vi-VN')} · hết hạn ${new Date(session.expiresAt).toLocaleDateString('vi-VN')}`;
    details.append(title, date); row.append(icon, details); list.append(row);
  }
}

document.querySelector('#revokeOtherSessions')?.addEventListener('click', async event => {
  const button = event.currentTarget;
  const message = document.querySelector('#sessionsMessage');
  if (!confirm('Đăng xuất tài khoản khỏi tất cả phiên khác? Phiên hiện tại vẫn được giữ.')) return;
  button.disabled = true; message.textContent = '';
  try {
    const response = await fetch('/api/account/sessions/revoke-others', { method: 'POST', credentials: 'same-origin' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Không thể đăng xuất các phiên khác.');
    message.textContent = `Đã đăng xuất ${data.revokedCount} phiên khác.`;
    await refreshAccountSessions();
  } catch (error) { message.textContent = error.message; button.disabled = false; }
});

document.querySelector('#profileForm')?.addEventListener('submit', async event => {
  event.preventDefault();
  const message = document.querySelector('#profileMessage');
  try {
    const response = await fetch('/api/profile', { method: 'PATCH', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ displayName: document.querySelector('#displayName').value.trim() }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Không lưu được hồ sơ.');
    message.textContent = 'Đã lưu hồ sơ.';
    await loadProfile();
  } catch (error) { message.textContent = error.message; }
});

document.querySelector('#passwordChangeForm')?.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const message = document.querySelector('#passwordChangeMessage');
  const button = form.querySelector('button[type="submit"]');
  const newPassword = document.querySelector('#newPassword').value;
  if (newPassword !== document.querySelector('#confirmNewPassword').value) { message.textContent = 'Mật khẩu nhập lại chưa khớp.'; return; }
  button.disabled = true;
  message.textContent = '';
  try {
    const response = await fetch('/api/account/password', { method: 'PUT', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ currentPassword: document.querySelector('#currentPassword').value, newPassword }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Không đổi được mật khẩu.');
    form.reset();
    message.textContent = 'Đã đổi mật khẩu. Các thiết bị khác đã đăng xuất.';
  } catch (error) { message.textContent = error.message; }
  finally { button.disabled = false; }
});

async function refreshLeaderboard() {
  const metric = document.querySelector('#leaderMetric').value;
  const period = document.querySelector('#leaderPeriod').value;
  const response = await fetch(`/api/leaderboard?metric=${metric}&period=${period}`, { credentials: 'same-origin' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Không tải được bảng xếp hạng.');
  const list = document.querySelector('#leaderboardList');
  list.replaceChildren();
  if (!data.players.length) list.innerHTML = '<p class="muted">Chưa có dữ liệu xếp hạng trong khoảng thời gian này.</p>';
  for (const player of data.players) {
    const row = document.createElement('div');
    row.className = 'room-row leaderboard-row' + (String(player.id) === String(me().id) ? ' leaderboard-self' : '');
    const rank = document.createElement('span');
    rank.className = 'room-icon';
    rank.textContent = String(player.rank).padStart(2, '0');
    const identity = document.createElement('div');
    const name = document.createElement('b');
    name.textContent = player.username;
    const level = document.createElement('small');
    level.textContent = `${player.levelName} · cấp ${player.level}`;
    identity.append(name, level);
    const score = document.createElement('b');
    score.className = 'leader-score';
    score.textContent = metric === 'xp' ? `${player.xp} XP` : metric === 'wins' ? `${player.wins} thắng` : `${player.games} trận`;
    row.append(rank, identity, score);
    list.append(row);
  }
}
document.querySelectorAll('#leaderMetric,#leaderPeriod').forEach(input => input.addEventListener('change', () => refreshLeaderboard().catch(error => notify(error.message))));
document.querySelector('[data-view="profile"]')?.addEventListener('click', () => loadProfile().catch(error => notify(error.message)));
document.querySelector('[data-view="leaderboard"]')?.addEventListener('click', () => refreshLeaderboard().catch(error => notify(error.message)));

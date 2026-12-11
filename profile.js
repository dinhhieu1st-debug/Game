const achievementNames = {
  'first-game': 'Ván đầu tiên',
  'ten-games': 'Người chơi chăm chỉ',
  'first-win': 'Chiến thắng đầu tiên',
};

function ensurePasswordSettings() {
  const profile = document.querySelector('#profileView');
  if (!profile || document.querySelector('#passwordChangeForm')) return;
  const section = document.createElement('section');
  section.className = 'account-security';
  section.innerHTML = '<p class="section-kicker">BẢO MẬT TÀI KHOẢN</p><h3>Đổi mật khẩu</h3><p class="muted">Đổi mật khẩu sẽ đăng xuất tài khoản khỏi các thiết bị khác.</p><form id="passwordChangeForm"><label for="currentPassword">Mật khẩu hiện tại</label><input id="currentPassword" type="password" autocomplete="current-password" minlength="8" maxlength="128" required><label for="newPassword">Mật khẩu mới</label><input id="newPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required><label for="confirmNewPassword">Nhập lại mật khẩu mới</label><input id="confirmNewPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required><button class="secondary" type="submit">Cập nhật mật khẩu</button><span id="passwordChangeMessage" role="status" aria-live="polite"></span></form>';
  document.querySelector('#profileForm')?.after(section);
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

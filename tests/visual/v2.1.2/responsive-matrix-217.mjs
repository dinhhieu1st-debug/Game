// V2.1.2 Strict 217-Combination Focused Matrix (31 games x 7 priority viewports) + Lobby & Room Screenshots + QA Gallery
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { GAME_CATALOG } from '../../../public/js/game-catalog.js';
import { getBaseUrl, waitForServer } from '../../helpers/config.mjs';
const BASE_URL = getBaseUrl();
import { inspectPageMetrics, evaluateCombination, validateMatrixCompleteness } from './helpers/detectors.mjs';

const VIEWPORTS = [
  [360, 640], [390, 844], [430, 932], [844, 390],
  [1366, 768], [1440, 900], [1920, 1080]
];
const CAPTURE_VPS = new Set(['1440x900', '390x844', '844x390']);

const ART_ROOT = path.join(process.cwd(), 'artifacts', 'qa', 'v2.1.2');
const LOBBY_DIR = path.join(ART_ROOT, 'lobby');
const ROOMS_DIR = path.join(ART_ROOT, 'rooms');
const GAMES_DIR = path.join(ART_ROOT, 'games');
const REPORTS_DIR = path.join(ART_ROOT, 'reports');
for (const d of [LOBBY_DIR, ROOMS_DIR, GAMES_DIR, REPORTS_DIR]) fs.mkdirSync(d, { recursive: true });

await waitForServer();

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl']
});

async function createAuthedContext(tag) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  const user = `m212_${tag}_${Date.now().toString(36).slice(-4)}`;
  const reg = await page.evaluate(async u => {
    const r = await fetch('/api/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: u, password: 'Password123!', ageConfirmed: true })
    });
    return { ok: r.ok, status: r.status };
  }, user);
  if (!reg.ok) throw new Error(`Register failed for ${user}: ${reg.status}`);
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(() => { const g = document.querySelector('#welcomeGiftDialog'); if (g?.open) g.close(); });
  await page.waitForSelector('#v21GameGrid .v21-card', { timeout: 15000 });
  return { ctx, page, pageErrors };
}

// 6 accounts to respect ROOM_CREATE_LIMITER (5/60s/user) across 24 Duel games
const accounts = [];
for (let i = 0; i < 6; i++) accounts.push(await createAuthedContext(`u${i}`));
let duelIdx = 0;

// 1. Capture all 7 Lobby viewports + check all 31 covers loaded
const primary = accounts[0];
const lobbyChecks = [];
for (const [w, h] of VIEWPORTS) {
  await primary.page.setViewportSize({ width: w, height: h });
  await primary.page.waitForTimeout(220);
  // Ensure all images in viewport loaded
  await primary.page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('#v21GameGrid img')];
    for (const img of imgs) img.loading = 'eager';
    await Promise.all(imgs.map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; })));
  });
  const m = await inspectPageMetrics(primary.page, '#v21Lobby');
  const ev = evaluateCombination(m, primary.pageErrors);
  const vpTag = `${w}x${h}`;
  await primary.page.screenshot({ path: path.join(LOBBY_DIR, `lobby-${vpTag}.png`) });
  lobbyChecks.push({ viewport: vpTag, status: ev.status, docOverflow: m.docOverflow, boxOverflow: m.boxOverflow, brokenImages: m.brokenImageCount });
}

// Capture functional states: Sidebar collapsed, Unified Rooms, CreateRoomDialog, JoinRoomDialog, Game Detail
await primary.page.setViewportSize({ width: 1440, height: 900 });
await primary.page.waitForTimeout(180);
await primary.page.click('#sidebarToggle');
await primary.page.waitForTimeout(180);
await primary.page.screenshot({ path: path.join(LOBBY_DIR, 'lobby-sidebar-collapsed.png') });
await primary.page.click('#sidebarToggle');
await primary.page.waitForTimeout(150);

// Game Detail screenshot
await primary.page.locator('#v21GameGrid .v21-card[data-game-id="chess"]').click();
await primary.page.waitForSelector('#gameDetailDialog[open]');
await primary.page.waitForTimeout(150);
await primary.page.screenshot({ path: path.join(ROOMS_DIR, 'game-detail-desktop.png') });
await primary.page.evaluate(() => document.querySelector('#gameDetailDialog')?.close());

// Unified Room Directory + CreateRoomDialog + JoinRoomDialog screenshots
await primary.page.click('.tab[data-view="online"]');
await primary.page.waitForSelector('#unifiedRoomsHub');
await primary.page.waitForTimeout(300);
await primary.page.screenshot({ path: path.join(ROOMS_DIR, 'unified-rooms-desktop.png') });
await primary.page.click('#urCreateBtn');
await primary.page.waitForSelector('#unifiedCreateRoomDialog[open]');
await primary.page.waitForTimeout(200);
await primary.page.screenshot({ path: path.join(ROOMS_DIR, 'create-room-desktop.png') });
await primary.page.evaluate(() => document.querySelector('#unifiedCreateRoomDialog')?.close());
await primary.page.click('#urJoinCodeBtn');
await primary.page.waitForSelector('#unifiedJoinRoomDialog[open]');
await primary.page.waitForTimeout(150);
await primary.page.screenshot({ path: path.join(ROOMS_DIR, 'join-room-desktop.png') });
await primary.page.evaluate(() => document.querySelector('#unifiedJoinRoomDialog')?.close());
await primary.page.click('.tab[data-view="rooms"]');
await primary.page.waitForTimeout(150);

// 20-cycle stability check (Lobby <-> Game Detail)
const cycleStart = Date.now();
for (let i = 0; i < 20; i++) {
  await primary.page.locator('#v21GameGrid .v21-card').nth(i % 10).click();
  await primary.page.waitForSelector('#gameDetailDialog[open]');
  await primary.page.evaluate(() => document.querySelector('#gameDetailDialog')?.close());
}
const cycleMs = Date.now() - cycleStart;

// 2. Run 31 games x 7 viewports = 217 strict combinations
const matrix = [];
let passCount = 0;
let failCount = 0;

for (const game of GAME_CATALOG) {
  const acc = game.engineType === 'duel' ? accounts[(duelIdx++) % accounts.length] : primary;
  const { page, pageErrors } = acc;
  pageErrors.length = 0;

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => {
    const d = document.querySelector('#duel'); if (d?.open) d.close();
    const y = document.querySelector('#yardGame'); if (y?.open) y.close();
    const gd = document.querySelector('#gameDetailDialog'); if (gd?.open) gd.close();
  });

  let selector = '#roomsView';
  if (game.engineType === 'chess') {
    await page.click('.tab[data-view="rooms"]');
    await page.locator('#v21GameGrid .v21-card[data-game-id="chess"]').click();
    await page.waitForSelector('#gameDetailDialog[open]');
    await page.locator('#gameDetailDialog button.primary').click();
    await page.waitForSelector('#chessView .cx-head', { timeout: 10000 });
    selector = '#chessView';
  } else if (game.engineType === 'card') {
    await page.click('.tab[data-view="rooms"]');
    await page.locator(`#v21GameGrid .v21-card[data-game-id="${game.id}"]`).click();
    await page.waitForSelector('#gameDetailDialog[open]');
    await page.locator('#gameDetailDialog button', { hasText: 'Đấu với máy' }).click();
    await page.waitForSelector('#offlineView:not(.hidden)', { timeout: 10000 });
    await page.click('#offlineStart');
    await page.waitForSelector('#tableView:not(.hidden)', { timeout: 10000 });
    selector = '#tableView';
  } else if (game.engineType === 'taixiu') {
    await page.click('.tab[data-view="rooms"]');
    await page.locator('#v21GameGrid .v21-card[data-game-id="taixiu"]').click();
    await page.waitForSelector('#gameDetailDialog[open]');
    await page.locator('#gameDetailDialog button.primary').click();
    await page.waitForSelector('#taixiuView:not(.hidden)', { timeout: 10000 });
    selector = '#taixiuView';
  } else if (game.engineType === 'yard') {
    await page.click('.tab[data-view="rooms"]');
    await page.locator(`#v21GameGrid .v21-card[data-game-id="${game.id}"]`).click();
    await page.waitForSelector('#gameDetailDialog[open]');
    await page.locator('#gameDetailDialog button.primary').click();
    await page.waitForSelector('#yardGame[open]', { timeout: 10000 });
    selector = '#yardGame';
  } else if (game.engineType === 'duel') {
    await page.click('.tab[data-view="rooms"]');
    await page.evaluate(async gid => {
      await window.openDuelAndCreate(gid, { size: 15, public: true });
    }, game.id);
    await page.waitForSelector('#duel[open]', { timeout: 12000 });
    await page.waitForTimeout(250);
    selector = '#duel';
  }

  const gameShotDir = path.join(GAMES_DIR, game.id);
  fs.mkdirSync(gameShotDir, { recursive: true });

  for (const [w, h] of VIEWPORTS) {
    const vpTag = `${w}x${h}`;
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(160);
    const metrics = await inspectPageMetrics(page, selector);
    const ev = evaluateCombination(metrics, pageErrors);
    if (ev.status === 'PASS') passCount++;
    else failCount++;

    let shotRel = null;
    if (CAPTURE_VPS.has(vpTag)) {
      const name = vpTag === '1440x900' ? 'desktop.png' : vpTag === '390x844' ? 'mobile-portrait.png' : 'mobile-landscape.png';
      await page.screenshot({ path: path.join(gameShotDir, name) });
      shotRel = `games/${game.id}/${name}`;
    }

    matrix.push({
      gameId: game.id,
      displayName: game.displayName,
      category: game.category,
      viewport: vpTag,
      status: ev.status,
      reason: ev.reason,
      docOverflow: metrics.docOverflow,
      boxOverflow: metrics.boxOverflow,
      brokenImages: metrics.brokenImageCount,
      inspectedButtons: metrics.inspectedButtonCount,
      screenshot: shotRel
    });
  }

  // Cleanup after game using real user back controls
  if (game.engineType === 'chess') {
    await page.click('#chessView [data-c="home"]');
    await page.waitForSelector('#roomsView:not(.hidden)', { timeout: 8000 });
  } else if (game.engineType === 'card') {
    await page.evaluate(() => { window.stopPractice?.(); location.hash = '#/rooms'; });
    await page.waitForSelector('#roomsView:not(.hidden)', { timeout: 8000 });
  } else if (game.engineType === 'duel') {
    await page.evaluate(() => { const d = document.querySelector('#duel'); if (d?.open) d.close(); });
  } else if (game.engineType === 'yard') {
    await page.evaluate(() => { const y = document.querySelector('#yardGame'); if (y?.open) y.close(); });
  } else {
    await page.click('.tab[data-view="rooms"]');
  }
}

const completeness = validateMatrixCompleteness(matrix, GAME_CATALOG, VIEWPORTS);
const summary = {
  generatedAt: new Date().toISOString(),
  gamesCount: GAME_CATALOG.length,
  viewportsCount: VIEWPORTS.length,
  total: matrix.length,
  pass: passCount,
  fail: failCount,
  completeness,
  cycle20Ms: cycleMs,
  lobbyChecks,
  results: matrix
};

fs.writeFileSync(path.join(REPORTS_DIR, 'matrix-217.json'), JSON.stringify(summary, null, 2));

// Build interactive QA Gallery at artifacts/qa/v2.1.2/index.html
const galleryHtml = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>QA Gallery V2.1.2 · Hội Quán Bốn Mùa</title>
<style>
body{margin:0;background:#0B1017;color:#F1F5F9;font:14px/1.5 system-ui,sans-serif;padding:20px}
h1,h2{margin:0 0 12px}
.stats{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:20px}
.stat{background:#17212D;border:1px solid #2B3B4F;border-radius:12px;padding:10px 14px}
.stat b{font-size:20px;color:#34D399;display:block}
.stat.fail b{color:#EF4444}
.filters{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 20px}
.filters button{background:#1C2938;color:#F1F5F9;border:1px solid #2B3B4F;padding:8px 12px;border-radius:10px;cursor:pointer}
.filters button.active{background:#34D399;color:#062118;border-color:transparent;font-weight:700}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}
.card{background:#17212D;border:1px solid #2B3B4F;border-radius:14px;overflow:hidden;padding:10px}
.card img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:8px;display:block;cursor:pointer}
.meta{margin-top:8px;font-size:12px;color:#A8B4C6}
.badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700}
.badge.PASS{background:rgba(52,211,153,.16);color:#34D399}
.badge.FAIL{background:rgba(239,68,68,.16);color:#EF4444}
</style></head><body>
<h1>QA Gallery V2.1.2 — Hội Quán Bốn Mùa</h1>
<div class="stats">
  <div class="stat"><b>${summary.gamesCount}</b>Trò chơi</div>
  <div class="stat"><b>${summary.total}</b>Tổ hợp (31×7)</div>
  <div class="stat"><b>${summary.pass}</b>PASS</div>
  <div class="stat ${summary.fail ? 'fail' : ''}"><b>${summary.fail}</b>FAIL</div>
  <div class="stat"><b>${cycleMs}ms</b>20 chu kỳ Sảnh↔Chi tiết</div>
</div>
<h2>1. 31 Cover Artwork Contact Sheet</h2>
<p><img src="artwork/contact-sheet-31.png" alt="31 Covers" style="max-width:100%;border-radius:12px;border:1px solid #2B3B4F"></p>
<h2>2. Sảnh & Phòng chơi thống nhất</h2>
<div class="grid">
  ${['lobby/lobby-1440x900.png','lobby/lobby-1366x768.png','lobby/lobby-390x844.png','lobby/lobby-844x390.png','rooms/unified-rooms-desktop.png','rooms/create-room-desktop.png','rooms/join-room-desktop.png','rooms/game-detail-desktop.png'].map(s => `<div class="card"><img src="${s}" loading="lazy"><div class="meta">${s}</div></div>`).join('')}
</div>
<h2>3. 31 Game × 3 Viewport đại diện (93 ảnh)</h2>
<div class="filters"><button class="active" onclick="filterCards('all',this)">Tất cả</button><button onclick="filterCards('FAIL',this)">Chỉ xem FAIL</button></div>
<div class="grid" id="cards">
  ${matrix.filter(r => r.screenshot).map(r => `<div class="card" data-status="${r.status}"><img src="${r.screenshot}" loading="lazy"><div class="meta"><b>${r.displayName}</b> · ${r.viewport} <span class="badge ${r.status}">${r.status}</span><br>doc=${r.docOverflow}px · box=${r.boxOverflow}px · btns=${r.inspectedButtons}</div></div>`).join('')}
</div>
<script>
function filterCards(mode, btn){
  document.querySelectorAll('.filters button').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('#cards .card').forEach(c=>{c.style.display=(mode==='all'||c.dataset.status===mode)?'':'none'});
}
</script></body></html>`;
fs.writeFileSync(path.join(ART_ROOT, 'index.html'), galleryHtml);

await browser.close();
console.log(`MATRIX_217: ${passCount}/${matrix.length} PASS, ${failCount} FAIL, unique=${completeness.uniqueCombinations}, dup=${completeness.duplicateCombinations}, missing=${completeness.missingCombinations}, cycle20=${cycleMs}ms`);
if (failCount > 0 || !completeness.valid) {
  console.log('FAILURES:', matrix.filter(r => r.status !== 'PASS').slice(0, 15));
  process.exit(1);
}

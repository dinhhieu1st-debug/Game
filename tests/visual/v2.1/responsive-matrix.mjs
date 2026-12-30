import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getBaseUrl, waitForServer } from '../../helpers/config.mjs';
import { GAME_CATALOG } from '../../../public/js/game-catalog.js';
import { catalog as duelCatalog } from '../../../public/js/duel-rules.js';

const baseUrl = getBaseUrl();
await waitForServer(baseUrl);

const VIEWPORTS = [
  [320, 568], [360, 640], [375, 667], [390, 844], [393, 852],
  [412, 915], [430, 932], [844, 390], [768, 1024], [1024, 768],
  [1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]
];

const ART_ROOT = 'artifacts/qa/v2.1';
fs.mkdirSync(`${ART_ROOT}/after`, { recursive: true });
fs.mkdirSync(`${ART_ROOT}/reports`, { recursive: true });
fs.mkdirSync(`${ART_ROOT}/games`, { recursive: true });

async function registerUser(tag) {
  const headers = { origin: baseUrl, 'content-type': 'application/json' };
  const username = `rm_${tag}_${Date.now().toString().slice(-5)}`;
  const res = await fetch(`${baseUrl}/api/register`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ username, password: crypto.randomUUID(), ageConfirmed: true })
  });
  const txt = await res.text();
  assert.equal(res.status, 201, txt);
  const cookie = res.headers.get('set-cookie').split(';')[0];
  await fetch(`${baseUrl}/api/welcome-gift/claim`, { method: 'POST', headers: { ...headers, cookie } });
  const { user } = JSON.parse(txt);
  return {
    id: user.id,
    username: user.username,
    cookie,
    async api(p, body) {
      const r = await fetch(`${baseUrl}${p}`, {
        method: body !== undefined ? 'POST' : 'GET',
        headers: { ...headers, cookie },
        body: body !== undefined ? JSON.stringify(body) : undefined
      });
      const data = await r.json().catch(() => ({}));
      return { status: r.status, ok: r.ok, data };
    }
  };
}

// Tạo 5 tài khoản phụ (u1..u5) qua fetch; u0 sẽ tạo trực tiếp bằng context.request của Playwright để tự động nhận session cookie
const accounts = [];

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const matrix = [];
const pageErrors = [];
let duelCreateSeq = 0;

try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce'
  });
  // Đăng ký accounts[0] trực tiếp bằng context.request
  const u0Name = `rm_u0_${Date.now().toString().slice(-5)}`;
  const u0Res = await context.request.post(`${baseUrl}/api/register`, {
    headers: { Origin: baseUrl },
    data: { username: u0Name, password: crypto.randomUUID(), ageConfirmed: true }
  });
  assert.equal(u0Res.status(), 201, await u0Res.text());
  const u0Cookie = u0Res.headers()['set-cookie'].split(';')[0];
  await context.request.post(`${baseUrl}/api/welcome-gift/claim`, { headers: { Origin: baseUrl } });
  const u0Data = await u0Res.json();
  const headers = { origin: baseUrl, 'content-type': 'application/json' };
  accounts.push({
    id: u0Data.user.id,
    username: u0Data.user.username,
    cookie: u0Cookie,
    async api(p, body) {
      const r = await fetch(`${baseUrl}${p}`, {
        method: body !== undefined ? 'POST' : 'GET',
        headers: { ...headers, cookie: u0Cookie },
        body: body !== undefined ? JSON.stringify(body) : undefined
      });
      const data = await r.json().catch(() => ({}));
      return { status: r.status, ok: r.ok, data };
    }
  });
  for (let i = 1; i < 6; i++) accounts.push(await registerUser(`u${i}`));

  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto(baseUrl);
  await page.waitForSelector('main:not([inert])');
  await page.waitForSelector('#v21GameGrid .v21-card');
  await page.waitForTimeout(150);

  // Chụp các màn hình chức năng V2.1 (After)
  await page.screenshot({ path: `${ART_ROOT}/after/lobby-desktop-1440.png` });
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForTimeout(60);
  await page.screenshot({ path: `${ART_ROOT}/after/lobby-tablet-768.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(60);
  await page.screenshot({ path: `${ART_ROOT}/after/lobby-mobile-portrait-390.png` });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(60);
  await page.screenshot({ path: `${ART_ROOT}/after/lobby-mobile-landscape-844.png` });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(60);

  // Kiểm thử tương tác Sảnh V2.1: Yêu thích, Bộ lọc nâng cao, Tìm kiếm có dấu/không dấu, Game Detail
  await page.locator('.v21-card[data-game-id="xiangqi"] .v21-fav-btn').click();
  await page.click('#v21FilterToggle');
  await page.waitForTimeout(50);
  await page.screenshot({ path: `${ART_ROOT}/after/lobby-advanced-filters.png` });
  await page.click('#v21FilterToggle');
  await page.locator('.v21-card[data-game-id="xiangqi"]').click();
  await page.waitForSelector('#gameDetailDialog[open]');
  await page.screenshot({ path: `${ART_ROOT}/after/game-detail-dialog.png` });
  await page.click('#gameDetailDialog .ui-icon');

  // Helper tạo phòng DuelRoom đang chơi thật (accounts[0] luôn có mặt trong phòng)
  async function createStartedDuel(kind) {
    const meta = duelCatalog[kind];
    const need = meta.min;
    // Luân phiên chủ phòng đều giữa 6 tài khoản (tối đa 4 phòng/tài khoản, tôn trọng ROOM_CREATE_LIMITER 5/60s)
    const hostIdx = need === 1 ? 0 : ((duelCreateSeq++ % 5) + 1);
    const host = accounts[hostIdx];
    const others = accounts.filter((_, i) => i !== hostIdx);
    // Đảm bảo accounts[0] luôn là thành viên trong phòng
    const members = hostIdx === 0
      ? [host, ...others.slice(0, need - 1)]
      : [host, accounts[0], ...others.filter(u => u.id !== accounts[0].id).slice(0, Math.max(0, need - 2))];

    const created = await host.api('/api/duels/new', { kind, size: 10, public: false });
    assert.equal(created.status, 200, `${kind} create: ${JSON.stringify(created.data)}`);
    const code = created.data.code;
    let rev = created.data.rev;
    for (let i = 1; i < members.length; i++) {
      const j = await members[i].api(`/api/duels/${code}`, { type: 'join' });
      assert.equal(j.status, 200, `${kind} join: ${JSON.stringify(j.data)}`);
      rev = j.data.rev;
    }
    for (const m of members) {
      const r = await m.api(`/api/duels/${code}`, { type: 'ready', rev });
      assert.equal(r.status, 200, `${kind} ready`);
      rev = r.data.rev;
    }
    const st = await host.api(`/api/duels/${code}`, { type: 'start', rev });
    assert.equal(st.status, 200, `${kind} start: ${JSON.stringify(st.data)}`);
    return code;
  }

  // Duyệt qua toàn bộ 31 game trong GAME_CATALOG
  for (const game of GAME_CATALOG) {
    const gameDir = `${ART_ROOT}/games/${game.id}`;
    fs.mkdirSync(gameDir, { recursive: true });
    let containerSel = '#roomsView';

    // Mở đúng bàn chơi thật theo từng engine
    await page.setViewportSize({ width: 1440, height: 900 });
    if (game.engineType === 'chess') {
      await page.click('.tab[data-view="chess"]');
      await page.click('[data-c="tab:local"]');
      await page.click('[data-c="launch"]');
      await page.waitForSelector('#cxBoard canvas');
      await page.waitForTimeout(200);
      containerSel = '#chessView';
    } else if (game.engineType === 'card') {
      await page.click('.tab[data-view="offline"]');
      await page.selectOption('#offlineGameSelect', game.id);
      await page.click('#offlineStart');
      await page.waitForSelector('#tableView:not(.hidden)');
      await page.waitForTimeout(150);
      containerSel = '#tableView';
    } else if (game.engineType === 'taixiu') {
      await page.click('.tab[data-view="taixiu"]');
      await page.waitForSelector('#taixiuGame:not(.hidden)');
      await page.waitForTimeout(150);
      containerSel = '#taixiuGame';
    } else if (game.engineType === 'yard') {
      await page.click('.tab[data-view="rooms"]');
      await page.locator('#yard button').nth(game.yardIndex).click();
      await page.waitForSelector('#yardGame[open]');
      await page.waitForTimeout(100);
      containerSel = '#yardGame';
    } else if (game.engineType === 'duel') {
      await page.click('.tab[data-view="rooms"]');
      const code = await createStartedDuel(game.id);
      await page.evaluate(c => window.dispatchEvent(new CustomEvent('join-duel', { detail: c })), code);
      await page.waitForSelector('#duel[open] .stage');
      // Đợi lazy UI module load xong (không còn chữ "Đang tải giao diện")
      await page.waitForFunction(() => {
        const s = document.querySelector('#duel .stage');
        return s && !s.textContent.includes('Đang tải giao diện') && (s.children.length > 0 || s.textContent.trim().length > 0);
      }, { timeout: 10000 });
      await page.waitForTimeout(120);
      containerSel = '#duel';
    }

    // Kiểm tra đủ 15 viewport cho bàn chơi đang mở
    let gamePass = 0;
    for (const [w, h] of VIEWPORTS) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(35);
      const metrics = await page.evaluate(sel => {
        const el = document.querySelector(sel);
        const docOverflow = Math.round(document.documentElement.scrollWidth - window.innerWidth);
        const boxOverflow = el ? Math.round(el.scrollWidth - el.clientWidth) : 0;
        const broken = [...document.querySelectorAll('img')].filter(i => i.complete && i.naturalWidth === 0).length;
        const visible = !!el && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
        return { docOverflow, boxOverflow, broken, visible };
      }, containerSel);

      let shotPath = null;
      if (w === 1440 && h === 900) {
        shotPath = `games/${game.id}/desktop.png`;
        await page.screenshot({ path: `${ART_ROOT}/${shotPath}` });
      } else if (w === 390 && h === 844) {
        shotPath = `games/${game.id}/mobile-portrait.png`;
        await page.screenshot({ path: `${ART_ROOT}/${shotPath}` });
      } else if (w === 844 && h === 390) {
        shotPath = `games/${game.id}/mobile-landscape.png`;
        await page.screenshot({ path: `${ART_ROOT}/${shotPath}` });
      }

      const ok = metrics.visible && metrics.docOverflow <= 2 && metrics.broken === 0;
      if (ok) gamePass++;
      matrix.push({
        gameId: game.id,
        displayName: game.displayName,
        category: game.category,
        viewport: `${w}x${h}`,
        browser: 'chromium',
        rendered: metrics.visible,
        docOverflow: metrics.docOverflow,
        boxOverflow: metrics.boxOverflow,
        brokenImages: metrics.broken,
        screenshot: shotPath,
        status: ok ? 'PASS' : 'FAIL',
        reason: ok ? '' : `visible=${metrics.visible} docOverflow=${metrics.docOverflow} broken=${metrics.broken}`
      });
    }

    // Đóng bàn chơi sạch sẽ trước khi sang game tiếp theo
    await page.setViewportSize({ width: 1440, height: 900 });
    if (game.engineType === 'chess') {
      await page.click('.cx-head [data-c="home"]').catch(() => page.click('.tab[data-view="rooms"]'));
    } else if (game.engineType === 'card') {
      await page.click('#leaveTableBtn');
    } else if (game.engineType === 'taixiu') {
      page.once('dialog', d => d.accept());
      await page.click('#taixiuLeave');
    } else if (game.engineType === 'yard') {
      await page.click('#yardGame .exit');
    } else if (game.engineType === 'duel') {
      await page.evaluate(() => document.querySelector('#duel')?.close());
    }

    console.log(`[${game.id}] ${game.displayName}: ${gamePass}/15 viewports PASS`);
  }

  // Lưu JSON máy đọc được
  const passCount = matrix.filter(r => r.status === 'PASS').length;
  const failCount = matrix.filter(r => r.status === 'FAIL').length;
  const summary = {
    generatedAt: new Date().toISOString(),
    totalGames: GAME_CATALOG.length,
    totalViewports: VIEWPORTS.length,
    totalCombinations: matrix.length,
    pass: passCount,
    fail: failCount,
    blocked: 0,
    pageErrors,
    results: matrix
  };
  fs.writeFileSync(`${ART_ROOT}/reports/responsive-matrix.json`, JSON.stringify(summary, null, 2));

  // Sinh trang tổng hợp QA tương tác artifacts/qa/v2.1/index.html
  const cardsHtml = GAME_CATALOG.map(g => {
    const rows = matrix.filter(r => r.gameId === g.id);
    const p = rows.filter(r => r.status === 'PASS').length;
    return `<section class="card" data-name="${g.displayName.toLowerCase()}" data-cat="${g.category}">
      <header><h3>${g.displayName}</h3><span class="badge ${p===15?'ok':'err'}">${p}/15 PASS</span></header>
      <div class="shots">
        <figure><figcaption>Desktop 1440×900</figcaption><a href="games/${g.id}/desktop.png" target="_blank"><img loading="lazy" src="games/${g.id}/desktop.png" alt="${g.displayName} desktop"></a></figure>
        <figure><figcaption>Mobile dọc 390×844</figcaption><a href="games/${g.id}/mobile-portrait.png" target="_blank"><img loading="lazy" src="games/${g.id}/mobile-portrait.png" alt="${g.displayName} mobile portrait"></a></figure>
        <figure><figcaption>Mobile ngang 844×390</figcaption><a href="games/${g.id}/mobile-landscape.png" target="_blank"><img loading="lazy" src="games/${g.id}/mobile-landscape.png" alt="${g.displayName} mobile landscape"></a></figure>
      </div>
    </section>`;
  }).join('\n');

  fs.writeFileSync(`${ART_ROOT}/index.html`, `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>QA Visual Gallery V2.1 — Hội Quán Bốn Mùa (31 Games × 15 Viewports)</title>
<style>
body{margin:0;padding:20px;background:#0B1017;color:#F1F5F9;font:14px/1.5 system-ui,sans-serif}
h1{margin:0 0 6px} .meta{color:#A1AEC0;margin-bottom:16px}
.bar{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:18px}
input{padding:9px 12px;border-radius:10px;border:1px solid #293748;background:#192330;color:#F1F5F9;min-width:240px}
.grid{display:grid;gap:16px}
.card{background:#192330;border:1px solid #293748;border-radius:14px;padding:14px}
.card header{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
.card h3{margin:0} .badge{padding:3px 10px;border-radius:999px;font-weight:700;font-size:12px}
.badge.ok{background:#064e3b;color:#34d399} .badge.err{background:#7f1d1d;color:#fca5a5}
.shots{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px}
figure{margin:0;background:#0B1017;border:1px solid #293748;border-radius:10px;padding:8px}
figcaption{font-size:12px;color:#A1AEC0;margin-bottom:6px}
img{width:100%;height:auto;border-radius:6px;display:block}
</style></head><body>
<h1>QA Visual Gallery V2.1 — Hội Quán Bốn Mùa</h1>
<p class="meta">Tổng tổ hợp: ${matrix.length} (31 games × 15 viewports) · PASS: ${passCount} · FAIL: ${failCount} · Page Errors: ${pageErrors.length}</p>
<div class="bar"><input id="q" placeholder="Lọc theo tên trò chơi..."></div>
<div class="grid" id="g">${cardsHtml}</div>
<script>document.getElementById('q').oninput=e=>{const v=e.target.value.toLowerCase();document.querySelectorAll('.card').forEach(c=>c.hidden=!c.dataset.name.includes(v))}</script>
</body></html>`);

  console.log(`MATRIX DONE: ${passCount}/${matrix.length} PASS, ${failCount} FAIL, ${pageErrors.length} pageErrors.`);
  assert.equal(matrix.length, 465, 'Phải đủ 465 tổ hợp (31×15)');
  assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
  assert.equal(failCount, 0, `Có ${failCount} tổ hợp FAIL`);
} finally {
  await browser.close();
}

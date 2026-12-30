// Strict V2.1.1 Responsive Matrix (31 games x 15 viewports = 465 combinations)
// Uses strict detectors (boxOverflow <= 2, docOverflow <= 2, occlusion, canvas, broken images, uniqueness).
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getBaseUrl, waitForServer } from '../../helpers/config.mjs';
import { GAME_CATALOG } from '../../../public/js/game-catalog.js';
import { catalog as duelCatalog } from '../../../public/js/duel-rules.js';
import { inspectPageMetrics, evaluateCombination, validateMatrixCompleteness } from './helpers/detectors.mjs';

const baseUrl = getBaseUrl();
await waitForServer(baseUrl);

const VIEWPORTS = [
  [320, 568], [360, 640], [375, 667], [390, 844], [393, 852],
  [412, 915], [430, 932], [844, 390], [768, 1024], [1024, 768],
  [1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]
];

// Load V2.1 baseline overflow map for direct before/after comparison
const baselineOverflowMap = new Map();
try {
  const v21 = JSON.parse(fs.readFileSync('artifacts/qa/v2.1/reports/responsive-matrix.json', 'utf8'));
  for (const r of v21.results || []) {
    if (r.boxOverflow > 2 || r.docOverflow > 2) {
      baselineOverflowMap.set(`${r.gameId}@${r.viewport}`, r.boxOverflow);
    }
  }
} catch {}

const ART_ROOT = 'artifacts/qa/v2.1.1';
fs.mkdirSync(`${ART_ROOT}/after`, { recursive: true });
fs.mkdirSync(`${ART_ROOT}/reports`, { recursive: true });
fs.mkdirSync(`${ART_ROOT}/games`, { recursive: true });

async function registerUser(tag) {
  const headers = { origin: baseUrl, 'content-type': 'application/json' };
  const username = `v211_${tag}_${Date.now().toString().slice(-5)}`;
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

const accounts = [];
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const matrix = [];
const allPageErrors = [];
let duelCreateSeq = 0;

try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce'
  });
  const u0Name = `v211_u0_${Date.now().toString().slice(-5)}`;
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
  let gamePageErrors = [];
  page.on('pageerror', e => {
    allPageErrors.push(e.message);
    gamePageErrors.push(e.message);
  });

  await page.goto(baseUrl);
  await page.waitForSelector('main:not([inert])');
  await page.waitForSelector('#v21GameGrid .v21-card');
  await page.waitForTimeout(120);

  // Capture V2.1.1 Lobby screenshots
  for (const [w, h, name] of [
    [1440, 900, 'lobby-desktop-1440.png'],
    [768, 1024, 'lobby-tablet-768.png'],
    [390, 844, 'lobby-mobile-portrait-390.png'],
    [844, 390, 'lobby-mobile-landscape-844.png'],
    [320, 568, 'lobby-mobile-320.png']
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(50);
    await page.screenshot({ path: `${ART_ROOT}/after/${name}` });
  }
  await page.setViewportSize({ width: 1440, height: 900 });

  async function createStartedDuel(kind) {
    const meta = duelCatalog[kind];
    const need = meta.min;
    const hostIdx = need === 1 ? 0 : ((duelCreateSeq++ % 5) + 1);
    const host = accounts[hostIdx];
    const others = accounts.filter((_, i) => i !== hostIdx);
    const members = hostIdx === 0
      ? [host, ...others.slice(0, need - 1)]
      : [host, accounts[0], ...others.filter(u => u.id !== accounts[0].id).slice(0, Math.max(0, need - 2))];

    const created = await host.api('/api/duels/new', { kind, size: 10, public: false });
    assert.equal(created.status, 200, `${kind} create: ${JSON.stringify(created.data)}`);
    const code = created.data.code;
    let rev = created.data.rev;
    for (let i = 1; i < members.length; i++) {
      const j = await members[i].api(`/api/duels/${code}`, { type: 'join' });
      assert.equal(j.status, 200, `${kind} join`);
      rev = j.data.rev;
    }
    for (const m of members) {
      const r = await m.api(`/api/duels/${code}`, { type: 'ready', rev });
      assert.equal(r.status, 200, `${kind} ready`);
      rev = r.data.rev;
    }
    const st = await host.api(`/api/duels/${code}`, { type: 'start', rev });
    assert.equal(st.status, 200, `${kind} start`);
    return code;
  }

  for (const game of GAME_CATALOG) {
    gamePageErrors = [];
    const gameDir = `${ART_ROOT}/games/${game.id}`;
    fs.mkdirSync(gameDir, { recursive: true });
    let containerSel = '#roomsView';
    let executionMode = 'REAL_LOCAL_SESSION';

    await page.setViewportSize({ width: 1440, height: 900 });
    if (game.engineType === 'chess') {
      await page.click('.tab[data-view="chess"]');
      await page.click('[data-c="tab:local"]');
      await page.click('[data-c="launch"]');
      await page.waitForSelector('#cxBoard canvas');
      await page.waitForTimeout(180);
      containerSel = '#chessView';
      executionMode = 'REAL_LOCAL_SESSION';
    } else if (game.engineType === 'card') {
      await page.click('.tab[data-view="offline"]');
      await page.selectOption('#offlineGameSelect', game.id);
      await page.click('#offlineStart');
      await page.waitForSelector('#tableView:not(.hidden)');
      await page.waitForTimeout(120);
      containerSel = '#tableView';
      executionMode = 'OFFLINE_PRACTICE';
    } else if (game.engineType === 'taixiu') {
      await page.click('.tab[data-view="taixiu"]');
      await page.waitForSelector('#taixiuGame:not(.hidden)');
      await page.waitForTimeout(120);
      containerSel = '#taixiuGame';
      executionMode = 'REAL_MULTIPLAYER';
    } else if (game.engineType === 'yard') {
      await page.click('.tab[data-view="rooms"]');
      await page.locator('#yard button').nth(game.yardIndex).click();
      await page.waitForSelector('#yardGame[open]');
      await page.waitForTimeout(80);
      containerSel = '#yardGame';
      executionMode = 'REAL_LOCAL_SESSION';
    } else if (game.engineType === 'duel') {
      await page.click('.tab[data-view="rooms"]');
      const code = await createStartedDuel(game.id);
      await page.evaluate(c => window.dispatchEvent(new CustomEvent('join-duel', { detail: c })), code);
      await page.waitForSelector('#duel[open] .stage');
      await page.waitForFunction(() => {
        const s = document.querySelector('#duel .stage');
        return s && !s.textContent.includes('Đang tải giao diện') && (s.children.length > 0 || s.textContent.trim().length > 0);
      }, { timeout: 10000 });
      await page.waitForTimeout(100);
      containerSel = '#duel';
      executionMode = 'REAL_MULTIPLAYER';
    }

    let gamePass = 0;
    let maxBox = 0;
    for (const [w, h] of VIEWPORTS) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(35);
      const metrics = await inspectPageMetrics(page, containerSel);
      const evaluated = evaluateCombination(metrics, gamePageErrors);
      if (metrics.boxOverflow > maxBox) maxBox = metrics.boxOverflow;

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

      const key = `${game.id}@${w}x${h}`;
      const wasBaselineOverflow = baselineOverflowMap.has(key);
      if (evaluated.status === 'PASS') gamePass++;
      matrix.push({
        gameId: game.id,
        displayName: game.displayName,
        category: game.category,
        viewport: `${w}x${h}`,
        browser: 'chromium',
        executionMode,
        baselineBoxOverflow: wasBaselineOverflow ? baselineOverflowMap.get(key) : 0,
        wasBaselineOverflow,
        docOverflow: metrics.docOverflow,
        boxOverflow: metrics.boxOverflow,
        brokenImageCount: metrics.brokenImageCount,
        invalidCanvases: metrics.invalidCanvases,
        hiddenControls: metrics.hiddenControls,
        occludedControls: metrics.occludedControls,
        overflowingChildren: metrics.overflowingChildren,
        checks: evaluated.checks,
        screenshot: shotPath,
        status: evaluated.status,
        reason: evaluated.reason
      });
    }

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

    console.log(`[${game.id}] ${game.displayName}: ${gamePass}/15 STRICT PASS (maxBoxOverflow=${maxBox}px)`);
  }

  const completeness = validateMatrixCompleteness(matrix, GAME_CATALOG, VIEWPORTS);
  const passCount = matrix.filter(r => r.status === 'PASS').length;
  const failCount = matrix.filter(r => r.status === 'FAIL').length;
  const baseline67 = matrix.filter(r => r.wasBaselineOverflow);
  const baselineFixed = baseline67.filter(r => r.status === 'PASS' && r.boxOverflow <= 2).length;

  const summary = {
    generatedAt: new Date().toISOString(),
    completeness,
    pass: passCount,
    fail: failCount,
    blocked: 0,
    baseline67Total: baseline67.length,
    baseline67Fixed: baselineFixed,
    pageErrors: allPageErrors,
    results: matrix
  };
  fs.writeFileSync(`${ART_ROOT}/reports/responsive-matrix.json`, JSON.stringify(summary, null, 2));

  // Generate upgraded V2.1.1 Interactive QA Gallery (with 67-baseline filter & before/after metrics)
  const cardsHtml = GAME_CATALOG.map(g => {
    const rows = matrix.filter(r => r.gameId === g.id);
    const p = rows.filter(r => r.status === 'PASS').length;
    const hadBase = rows.some(r => r.wasBaselineOverflow);
    const maxBefore = Math.max(0, ...rows.map(r => r.baselineBoxOverflow));
    const maxAfter = Math.max(0, ...rows.map(r => r.boxOverflow || 0));
    return `<section class="card" data-name="${g.displayName.toLowerCase()}" data-fail="${p < 15 ? 1 : 0}" data-base="${hadBase ? 1 : 0}">
      <header>
        <div><h3>${g.displayName}</h3><small>${hadBase ? `Baseline V2.1 overflow max +${maxBefore}px → V2.1.1 max +${maxAfter}px` : `Max boxOverflow: ${maxAfter}px`}</small></div>
        <span class="badge ${p===15?'ok':'err'}">${p}/15 STRICT PASS</span>
      </header>
      <div class="shots">
        <figure><figcaption>Desktop 1440×900</figcaption><a href="games/${g.id}/desktop.png" target="_blank"><img loading="lazy" src="games/${g.id}/desktop.png" alt="${g.displayName} desktop"></a></figure>
        <figure><figcaption>Mobile dọc 390×844</figcaption><a href="games/${g.id}/mobile-portrait.png" target="_blank"><img loading="lazy" src="games/${g.id}/mobile-portrait.png" alt="${g.displayName} mobile portrait"></a></figure>
        <figure><figcaption>Mobile ngang 844×390</figcaption><a href="games/${g.id}/mobile-landscape.png" target="_blank"><img loading="lazy" src="games/${g.id}/mobile-landscape.png" alt="${g.displayName} mobile landscape"></a></figure>
      </div>
    </section>`;
  }).join('\n');

  fs.writeFileSync(`${ART_ROOT}/index.html`, `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>QA Strict Visual Gallery V2.1.1 — Hội Quán Bốn Mùa</title>
<style>
body{margin:0;padding:20px;background:#0B1017;color:#F1F5F9;font:14px/1.5 system-ui,sans-serif}
h1{margin:0 0 6px} .meta{color:#A1AEC0;margin-bottom:16px}
.bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px}
input,button{padding:9px 12px;border-radius:10px;border:1px solid #293748;background:#192330;color:#F1F5F9;cursor:pointer}
button.active{border-color:#34D399;color:#34D399}
.grid{display:grid;gap:16px}
.card{background:#192330;border:1px solid #293748;border-radius:14px;padding:14px}
.card header{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:10px}
.card h3{margin:0} .card small{color:#A1AEC0}
.badge{padding:3px 10px;border-radius:999px;font-weight:700;font-size:12px;white-space:nowrap}
.badge.ok{background:#064e3b;color:#34d399} .badge.err{background:#7f1d1d;color:#fca5a5}
.shots{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px}
figure{margin:0;background:#0B1017;border:1px solid #293748;border-radius:10px;padding:8px}
figcaption{font-size:12px;color:#A1AEC0;margin-bottom:6px}
img{width:100%;height:auto;border-radius:6px;display:block}
</style></head><body>
<h1>QA Strict Visual Gallery V2.1.1 — Hội Quán Bốn Mùa</h1>
<p class="meta">Tổ hợp duy nhất: ${completeness.uniqueCombinations}/${completeness.expected} · STRICT PASS: ${passCount} · FAIL: ${failCount} · Đã sửa ${baselineFixed}/${baseline67.length} ca vượt khung V2.1 · Page Errors: ${allPageErrors.length}</p>
<div class="bar">
  <input id="q" placeholder="Lọc theo tên trò chơi...">
  <button id="fAll" class="active">Tất cả (31)</button>
  <button id="fBase">7 game có 67 ca overflow V2.1</button>
  <button id="fFail">Chỉ xem FAIL (${failCount})</button>
</div>
<div class="grid" id="g">${cardsHtml}</div>
<script>
let mode='all';
function apply(){
  const v=document.getElementById('q').value.toLowerCase();
  document.querySelectorAll('.card').forEach(c=>{
    const mName=c.dataset.name.includes(v);
    const mMode=mode==='all'||(mode==='base'&&c.dataset.base==='1')||(mode==='fail'&&c.dataset.fail==='1');
    c.hidden=!(mName&&mMode);
  });
}
document.getElementById('q').oninput=apply;
for(const [id,m] of [['fAll','all'],['fBase','base'],['fFail','fail']]){
  document.getElementById(id).onclick=()=>{mode=m;document.querySelectorAll('.bar button').forEach(b=>b.classList.toggle('active',b.id===id));apply()};
}
</script></body></html>`);

  console.log(`STRICT MATRIX V2.1.1: ${passCount}/${completeness.expected} PASS, ${failCount} FAIL, unique=${completeness.uniqueCombinations}, dup=${completeness.duplicateCombinations}, missing=${completeness.missingCombinations}, baseline67Fixed=${baselineFixed}/${baseline67.length}`);
  if (failCount > 0) {
    console.log('FAILURES:', matrix.filter(r => r.status === 'FAIL').slice(0, 15).map(r => `${r.gameId}@${r.viewport}: ${r.reason} children=${JSON.stringify(r.overflowingChildren)}`));
  }
  assert.equal(completeness.valid, true, 'Ma trận không đủ 465 tổ hợp duy nhất');
  assert.equal(allPageErrors.length, 0, `Page errors: ${allPageErrors.join('; ')}`);
  assert.equal(failCount, 0, `Còn ${failCount} tổ hợp STRICT FAIL`);
} finally {
  await browser.close();
}

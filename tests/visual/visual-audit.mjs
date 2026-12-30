import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getBaseUrl, waitForServer } from '../helpers/config.mjs';

const url = getBaseUrl();
await waitForServer(url);

const outDir = 'artifacts/qa/v2/screenshots';
fs.mkdirSync(outDir, { recursive: true });

const viewports = [
  [320, 568], [360, 640], [375, 667], [390, 844], [393, 852],
  [412, 915], [430, 932], [844, 390], [768, 1024], [1024, 768],
  [1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]
];

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const errors = [];
const failedRequests = [];
const overflowIssues = [];
const brokenImages = [];

try {
  // 1. Auth screen
  const authPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  authPage.on('pageerror', e => errors.push('auth: ' + e.message));
  authPage.on('response', r => { if (r.status() >= 400 && r.status() !== 401) failedRequests.push(`auth ${r.status()} ${r.url()}`); });
  await authPage.goto(url);
  await authPage.waitForSelector('#authScreen');
  await authPage.screenshot({ path: `${outDir}/01-auth-desktop.png` });
  await authPage.setViewportSize({ width: 390, height: 844 });
  await authPage.waitForTimeout(80);
  await authPage.screenshot({ path: `${outDir}/02-auth-mobile.png` });
  await authPage.close();

  // 2. Authenticated V2 Tour
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(25000);
  page.on('pageerror', e => errors.push('app: ' + e.message));
  page.on('response', r => { if (r.status() >= 400) failedRequests.push(`app ${r.status()} ${r.url()}`); });

  const req = page.context().request;
  const reg = await req.post(url + '/api/register', {
    headers: { Origin: url },
    data: { username: 'v2qa' + Date.now().toString().slice(-6), password: crypto.randomUUID(), ageConfirmed: true }
  });
  assert.equal(reg.status(), 201, await reg.text());
  await req.post(url + '/api/welcome-gift/claim', { headers: { Origin: url } });

  await page.goto(url);
  await page.waitForSelector('#roomsView .hub-art');
  await page.waitForTimeout(150);

  // Verify all 24 Hub GameCards have SVG artwork
  const artCount = await page.locator('#roomsView .hub-art').count();
  assert.ok(artCount >= 24, `Cần >= 24 GameCard artwork, hiện có ${artCount}`);

  // Check broken images
  const broken = await page.evaluate(() =>
    [...document.querySelectorAll('img')].filter(i => i.complete && i.naturalWidth === 0).map(i => i.src)
  );
  if (broken.length) brokenImages.push(...broken);

  // Verify 15 viewports on V2 Lobby
  for (const [w, h] of viewports) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(50);
    const diff = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (diff > 2) overflowIssues.push({ view: 'rooms', w, h, diff });
    if (w === 1440 && h === 900) await page.screenshot({ path: `${outDir}/03-lobby-desktop-1440.png` });
    if (w === 390 && h === 844) await page.screenshot({ path: `${outDir}/04-lobby-mobile-portrait.png` });
    if (w === 844 && h === 390) await page.screenshot({ path: `${outDir}/05-lobby-mobile-landscape.png` });
  }

  // Test Game Detail Dialog on Desktop & Mobile
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('.hub-game-btn').first().click();
  await page.waitForSelector('#gameDetailDialog[open]');
  await page.screenshot({ path: `${outDir}/06-game-detail-desktop.png` });
  await page.click('#gameDetailDialog .ui-icon');

  // Test Sidebar collapse
  await page.click('#sidebarToggle');
  await page.waitForTimeout(80);
  await page.screenshot({ path: `${outDir}/07-lobby-sidebar-collapsed.png` });
  await page.click('#sidebarToggle');

  // Test Category filter
  await page.click('.ui-cat-chip[data-cat="card"]');
  await page.waitForTimeout(80);
  await page.screenshot({ path: `${outDir}/08-lobby-filter-cards.png` });
  await page.click('.ui-cat-chip[data-cat="all"]');

  // Functional screens
  for (const [view, file] of [
    ['online', '09-rooms-online.png'],
    ['leaderboard', '10-leaderboard.png'],
    ['players', '11-community.png'],
    ['profile', '12-profile.png']
  ]) {
    await page.click(`.tab[data-view="${view}"]`);
    await page.waitForTimeout(150);
    const diff = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (diff > 2) overflowIssues.push({ view, w: 1440, h: 900, diff });
    await page.screenshot({ path: `${outDir}/${file}` });
  }

  // Sam Bac desktop + mobile + 20 cycles memory/leak smoke test
  await page.click('.tab[data-view="offline"]');
  await page.selectOption('#offlineGameSelect', 'sam');
  await page.click('#offlineStart');
  await page.waitForSelector('#tableView:not(.hidden)');
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${outDir}/13-table-sam-desktop.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(120);
  const samMobDiff = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (samMobDiff > 2) overflowIssues.push({ view: 'sam-mobile', w: 390, h: 844, diff: samMobDiff });
  await page.screenshot({ path: `${outDir}/14-table-sam-mobile.png` });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('#leaveTableBtn');

  // 20 cycles Sảnh/Luyện tập <-> Bàn chơi (kiểm tra ổn định, không crash/leak timer)
  for (let cycle = 0; cycle < 20; cycle++) {
    await page.click('.tab[data-view="offline"]');
    await page.click('#offlineStart');
    await page.waitForSelector('#tableView:not(.hidden)');
    await page.click('#leaveTableBtn');
    await page.waitForSelector('#tableView', { state: 'hidden' });
  }

  // Tai Xiu
  await page.click('.tab[data-view="taixiu"]');
  await page.waitForSelector('#taixiuGame');
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${outDir}/15-taixiu-desktop.png` });
  page.once('dialog', d => d.accept());
  await page.click('#taixiuLeave');
  await page.waitForSelector('#taixiuLobby');

  // 3D Chess
  await page.click('.tab[data-view="chess"]');
  await page.click('[data-c="tab:local"]');
  await page.click('[data-c="launch"]');
  await page.waitForSelector('#cxBoard canvas');
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${outDir}/16-chess-3d-desktop.png` });

  console.log('ARTWORK_CARDS:', artCount);
  console.log('CYCLES_COMPLETED: 20');
  console.log('ERRORS:', errors);
  console.log('FAILED_REQUESTS:', failedRequests);
  console.log('BROKEN_IMAGES:', brokenImages);
  console.log('OVERFLOW_ISSUES:', overflowIssues);
  assert.deepEqual(errors, []);
  assert.deepEqual(failedRequests, []);
  assert.deepEqual(brokenImages, []);
  assert.deepEqual(overflowIssues, []);
  console.log('V2 VISUAL & STABILITY AUDIT PASS: 16 screenshots, 15 viewports, 24 GameCard artworks, 20 transition cycles.');
} finally {
  await browser.close();
}

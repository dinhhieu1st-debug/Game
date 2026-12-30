import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const url = 'http://127.0.0.1:8792';
const outDir = 'artifacts/screenshots';
fs.mkdirSync(outDir, { recursive: true });

const viewports = [
  [320, 568], [360, 640], [375, 667], [390, 844], [393, 852],
  [412, 915], [430, 932], [844, 390], [768, 1024], [1024, 768],
  [1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]
];

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const errors = [];
const overflowIssues = [];

try {
  // 1. Auth screen screenshot
  const authPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  authPage.on('pageerror', e => errors.push('auth: ' + e.message));
  await authPage.goto(url);
  await authPage.waitForSelector('#authScreen');
  await authPage.screenshot({ path: `${outDir}/01-auth-desktop.png` });
  await authPage.setViewportSize({ width: 390, height: 844 });
  await authPage.waitForTimeout(80);
  await authPage.screenshot({ path: `${outDir}/02-auth-mobile.png` });
  await authPage.close();

  // 2. Authenticated user tour across views & viewports
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(25000);
  page.on('pageerror', e => errors.push('app: ' + e.message));
  const req = page.context().request;
  const reg = await req.post(url + '/api/register', {
    headers: { Origin: url },
    data: { username: 'audit' + Date.now().toString().slice(-6), password: crypto.randomUUID(), ageConfirmed: true }
  });
  assert.equal(reg.status(), 201, await reg.text());
  await req.post(url + '/api/welcome-gift/claim', { headers: { Origin: url } });

  await page.goto(url);
  await page.waitForSelector('#roomsView');
  await page.waitForTimeout(150);

  // Check all 15 viewports on Home Lobby
  for (const [w, h] of viewports) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(50);
    const diff = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (diff > 2) overflowIssues.push({ view: 'rooms', w, h, diff });
    if (w === 1440 && h === 900) await page.screenshot({ path: `${outDir}/03-lobby-desktop-1440.png` });
    if (w === 390 && h === 844) await page.screenshot({ path: `${outDir}/04-lobby-mobile-portrait.png` });
    if (w === 844 && h === 390) await page.screenshot({ path: `${outDir}/05-lobby-mobile-landscape.png` });
  }

  // Test Sidebar collapse on Desktop
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('#sidebarToggle');
  await page.waitForTimeout(100);
  await page.screenshot({ path: `${outDir}/06-lobby-sidebar-collapsed.png` });
  await page.click('#sidebarToggle');

  // Test Category filter
  await page.click('.ui-cat-chip[data-cat="card"]');
  await page.waitForTimeout(80);
  await page.screenshot({ path: `${outDir}/07-lobby-filter-cards.png` });
  await page.click('.ui-cat-chip[data-cat="all"]');

  // Online Rooms, Leaderboard, Community, Profile
  for (const [view, file] of [
    ['online', '08-rooms-online.png'],
    ['leaderboard', '09-leaderboard.png'],
    ['players', '10-community.png'],
    ['profile', '11-profile.png']
  ]) {
    await page.click(`.tab[data-view="${view}"]`);
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${outDir}/${file}` });
  }

  // Practice Sam Bac & Tien Len tables
  await page.click('.tab[data-view="offline"]');
  await page.selectOption('#offlineGameSelect', 'sam');
  await page.click('#offlineStart');
  await page.waitForSelector('#tableView:not(.hidden)');
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${outDir}/12-table-sam-desktop.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(120);
  await page.screenshot({ path: `${outDir}/13-table-sam-mobile.png` });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('#leaveTableBtn');

  // Tai Xiu table
  await page.click('.tab[data-view="taixiu"]');
  await page.waitForSelector('#taixiuGame');
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${outDir}/14-taixiu-desktop.png` });
  page.once('dialog', d => d.accept());
  await page.click('#taixiuLeave');
  await page.waitForSelector('#taixiuLobby');

  // 3D Chess
  await page.click('.tab[data-view="chess"]');
  await page.click('[data-c="tab:local"]');
  await page.click('[data-c="launch"]');
  await page.waitForSelector('#cxBoard canvas');
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${outDir}/15-chess-3d-desktop.png` });

  console.log('ERRORS:', errors);
  console.log('OVERFLOW_ISSUES:', overflowIssues);
  assert.deepEqual(errors, []);
  assert.deepEqual(overflowIssues, []);
  console.log('VISUAL AUDIT PASS: 15 screenshots captured, 15 viewports verified.');
} finally {
  await browser.close();
}

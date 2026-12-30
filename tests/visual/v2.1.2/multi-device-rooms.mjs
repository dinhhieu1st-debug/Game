// Multi-Device Online Room E2E (V2.1.2)
// Player A: Laptop 1440x900 | Player B: Mobile 390x844 -> rotated 844x390
// Verifies BOTH Card Room (sam) AND Duel/Hub Room (xiangqi, bia) via the Unified Room UI!
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { getBaseUrl, waitForServer } from '../../helpers/config.mjs';
const BASE_URL = getBaseUrl();
import { inspectPageMetrics, evaluateCombination } from './helpers/detectors.mjs';

const ROOMS_DIR = path.join(process.cwd(), 'artifacts', 'qa', 'v2.1.2', 'rooms');
fs.mkdirSync(ROOMS_DIR, { recursive: true });

await waitForServer();
const browser = await chromium.launch();

async function loginContext(viewport, tag) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  const u = `md_${tag}_${Date.now().toString(36).slice(-4)}`;
  const ok = await page.evaluate(async username => {
    const r = await fetch('/api/register', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username, password: 'Password123!', ageConfirmed: true })
    });
    return r.ok;
  }, u);
  assert.equal(ok, true, `Register failed for ${u}`);
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(() => { const g = document.querySelector('#welcomeGiftDialog'); if (g?.open) g.close(); });
  await page.waitForSelector('#v21GameGrid .v21-card', { timeout: 15000 });
  return { ctx, page, errors, username: u };
}

const playerA = await loginContext({ width: 1440, height: 900 }, 'laptopA');
const playerB = await loginContext({ width: 390, height: 844 }, 'mobileB');

// =========================================================================
// FLOW 1: Card Game (Sâm Bắc) via Unified CreateRoomDialog -> Unified Room Directory -> Ready -> Start -> Table -> Leave
// =========================================================================
await playerA.page.locator('#v21GameGrid .v21-card[data-game-id="sam"]').click();
await playerA.page.waitForSelector('#gameDetailDialog[open]');
await playerA.page.locator('#gameDetailDialog button', { hasText: 'Tạo phòng Online' }).click();
await playerA.page.waitForSelector('#unifiedCreateRoomDialog[open]');
await playerA.page.fill('#urCreateName', 'Bàn Sâm MultiDevice');
await playerA.page.click('#urCreateSubmit');
await playerA.page.waitForSelector('#lobbyView:not(.hidden)', { timeout: 12000 });
const samCode = (await playerA.page.locator('#lobbyCode').textContent()).trim().split(' ')[0];
assert.ok(samCode.length >= 6, `Invalid samCode: ${samCode}`);
await playerA.page.screenshot({ path: path.join(ROOMS_DIR, 'waiting-card-laptop.png') });

// Player B on Mobile joins via Unified Room Directory or Code
await playerB.page.locator('[data-mobile-view="online"]').click();
await playerB.page.waitForSelector('#unifiedRoomsHub');
await playerB.page.click('#urJoinCodeBtn');
await playerB.page.waitForSelector('#unifiedJoinRoomDialog[open]');
await playerB.page.fill('#urJoinCodeInput', samCode);
await playerB.page.click('#urJoinSubmit');
await playerB.page.waitForSelector('#lobbyView:not(.hidden)', { timeout: 12000 });
await playerB.page.screenshot({ path: path.join(ROOMS_DIR, 'waiting-card-mobile.png') });

// Both click Ready -> A clicks Start
await playerB.page.click('#readyRoom');
await playerA.page.click('#readyRoom');
await playerA.page.waitForFunction(() => !document.querySelector('#startRoom')?.disabled, { timeout: 10000 });
await playerA.page.click('#startRoom');
await playerA.page.waitForSelector('#tableView:not(.hidden)', { timeout: 12000 });
await playerB.page.waitForSelector('#tableView:not(.hidden)', { timeout: 12000 });
console.log(`PASS FLOW 1 (Card Sâm Bắc): room=${samCode} Laptop A + Mobile B created -> joined -> ready -> started!`);

// Clean leave for Card Room
for (const p of [playerA.page, playerB.page]) {
  await p.evaluate(async code => {
    await fetch('/api/rooms/' + encodeURIComponent(code) + '/leave', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: '{}' });
    sessionStorage.removeItem('samRoomId');
  }, samCode);
  await p.reload({ waitUntil: 'networkidle' });
  await p.evaluate(() => { const g = document.querySelector('#welcomeGiftDialog'); if (g?.open) g.close(); });
  await p.waitForSelector('#v21GameGrid .v21-card', { timeout: 12000 });
}

// =========================================================================
// FLOW 2: Duel/Hub Game (Cờ Tướng & Bi-a lỗ) via Unified CreateRoomDialog -> Unified JoinRoomDialog -> Ready -> Start -> Rotate Landscape
// =========================================================================
for (const gid of ['xiangqi', 'bia']) {
  await playerA.page.locator(`#v21GameGrid .v21-card[data-game-id="${gid}"]`).click();
  await playerA.page.waitForSelector('#gameDetailDialog[open]');
  await playerA.page.locator('#gameDetailDialog button', { hasText: 'Tạo phòng Online' }).click();
  await playerA.page.waitForSelector('#unifiedCreateRoomDialog[open]');
  await playerA.page.click('#urCreateSubmit');
  await playerA.page.waitForSelector('#duel[open]', { timeout: 12000 });
  const duelCode = (await playerA.page.locator('#duel .duel-actions b').first().textContent()).trim();
  assert.match(duelCode, /^[A-F0-9]{12}$/, `Invalid duelCode for ${gid}: ${duelCode}`);

  // Player B on Mobile joins via Unified JoinRoomDialog (auto-detects 12-hex Duel code!)
  await playerB.page.setViewportSize({ width: 390, height: 844 });
  await playerB.page.locator('[data-mobile-view="online"]').click();
  await playerB.page.waitForSelector('#unifiedRoomsHub');
  await playerB.page.click('#urJoinCodeBtn');
  await playerB.page.waitForSelector('#unifiedJoinRoomDialog[open]');
  await playerB.page.fill('#urJoinCodeInput', duelCode);
  await playerB.page.click('#urJoinSubmit');
  await playerB.page.waitForSelector('#duel[open]', { timeout: 12000 });

  // Both click Ready -> A clicks Start
  await playerB.page.locator('#duel button', { hasText: 'Sẵn sàng' }).click();
  await playerA.page.locator('#duel button', { hasText: 'Sẵn sàng' }).click();
  await playerA.page.waitForFunction(() => {
    const b = [...document.querySelectorAll('#duel button')].find(x => x.textContent.trim() === 'Bắt đầu');
    return b && !b.disabled;
  }, { timeout: 10000 });
  await playerA.page.locator('#duel button', { hasText: 'Bắt đầu' }).click();
  await playerA.page.waitForSelector('#duel .stage', { timeout: 10000 });
  await playerB.page.waitForSelector('#duel .stage', { timeout: 10000 });

  // Rotate Player B to Mobile Landscape (844x390) and verify 0 overflow!
  await playerB.page.setViewportSize({ width: 844, height: 390 });
  await playerB.page.waitForTimeout(200);
  const m = await inspectPageMetrics(playerB.page, '#duel');
  const ev = evaluateCombination(m, playerB.errors);
  assert.equal(ev.status, 'PASS', `Landscape check failed for ${gid}: ${ev.reason}`);
  if (gid === 'bia') {
    await playerB.page.screenshot({ path: path.join(ROOMS_DIR, 'duel-bia-mobile-landscape.png') });
  }
  console.log(`PASS FLOW 2 (${gid}): room=${duelCode} Laptop A + Mobile B created -> joined -> ready -> started -> rotated 844x390 (boxOverflow=${m.boxOverflow}px)!`);

  // Close dialogs cleanly
  for (const p of [playerA.page, playerB.page]) {
    await p.evaluate(() => { const d = document.querySelector('#duel'); if (d?.open) d.close(); });
  }
}

assert.equal(playerA.errors.length, 0, `Player A page errors: ${playerA.errors}`);
assert.equal(playerB.errors.length, 0, `Player B page errors: ${playerB.errors}`);
await browser.close();
console.log('MULTI-DEVICE ROOM E2E: ALL FLOWS PASSED (0 page errors).');

// Negative validation tests for V2.1.2 strict detectors — all 15 fault fixtures MUST be detected as FAIL.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { inspectPageMetrics, evaluateCombination, validateMatrixCompleteness } from './helpers/detectors.mjs';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const results = [];

async function runFixture(num, name, html, expectedCheck, opts = {}) {
  const pageErrors = [];
  const onErr = e => pageErrors.push(e.message);
  page.on('pageerror', onErr);
  await page.setContent(html, { waitUntil: 'load' });
  await page.waitForTimeout(80);
  const metrics = await inspectPageMetrics(page, opts.selector || '#box', { expectedGameId: opts.expectedGameId });
  const evalRes = evaluateCombination(metrics, pageErrors);
  page.off('pageerror', onErr);
  assert.equal(evalRes.status, 'FAIL', `Fixture #${num} (${name}) MUST FAIL`);
  assert.equal(evalRes.checks[expectedCheck], 'FAIL', `Fixture #${num} (${name}) expected ${expectedCheck}=FAIL, got ${JSON.stringify(evalRes.checks)}`);
  results.push({ num, name, expectedCheck, caught: true });
  console.log(`PASS #${String(num).padStart(2, '0')} caught ${name} -> ${expectedCheck}=FAIL`);
}

// 01. Document horizontal overflow
await runFixture(1, 'Document overflow (+120px)',
  '<div id="box" style="width:510px;height:120px"><button>OK</button></div>',
  'documentOverflowValid');

// 02. Container horizontal overflow
await runFixture(2, 'Container overflow (+160px)',
  '<div id="box" style="width:360px;overflow-x:auto"><div style="width:520px;height:50px">wide</div></div>',
  'containerOverflowValid');

// 03. Button occluded by overlay
await runFixture(3, 'Button occluded by overlay',
  '<div id="box" style="position:relative;width:360px;height:160px"><button style="position:absolute;left:20px;top:20px;width:120px;height:44px">Play</button><div style="position:absolute;inset:0;background:rgba(0,0,0,0.6)"></div></div>',
  'controlsAccessible');

// 04. Button below non-scrollable clipped viewport container
await runFixture(4, 'Button clipped below non-scrollable container',
  '<div id="box" style="width:360px;height:100px;overflow:hidden;position:relative"><button style="position:absolute;top:160px;left:10px;height:40px">Unreachable</button></div>',
  'controlsAccessible');

// 05. Button pushed outside right edge of viewport
await runFixture(5, 'Button outside viewport horizontally',
  '<div id="box" style="position:relative;width:360px;height:120px"><button style="position:absolute;left:420px;top:10px;width:80px;height:40px">Off</button></div>',
  'controlsAccessible');

// 06. Button #10 (beyond old 8-button slice cap) occluded by overlay
await runFixture(6, 'Button #10 occluded (proves no 8-button cap)',
  `<div id="box" style="position:relative;width:360px;height:300px">
    ${Array.from({ length: 9 }, (_, i) => `<button style="margin:2px;width:60px;height:30px">B${i + 1}</button>`).join('')}
    <button style="position:absolute;left:20px;top:180px;width:100px;height:40px">B10</button>
    <div style="position:absolute;left:15px;top:175px;width:120px;height:50px;background:red"></div>
  </div>`,
  'controlsAccessible');

// 07. Empty 0x0 canvas
await runFixture(7, 'Empty 0x0 canvas',
  '<div id="box" style="width:360px;height:200px"><canvas width="0" height="0" style="width:300px;height:150px"></canvas></div>',
  'canvasValid');

// 08. Broken image
await runFixture(8, 'Broken image (naturalWidth=0)',
  '<div id="box" style="width:360px;height:200px"><img src="http://127.0.0.1:1/broken.webp" width="120" height="80"></div>',
  'brokenImagesValid');

// 09. Button text clipped without fallback
await runFixture(9, 'Critical button text clipped',
  '<div id="box" style="width:360px;height:120px"><button style="width:48px;overflow:hidden;white-space:nowrap">Bắt đầu ván đấu ngay bây giờ</button></div>',
  'textClippingValid');

// 10. Wrong Game ID loaded
await runFixture(10, 'Wrong Game ID loaded',
  '<div id="box" data-game-id="caro" style="width:360px;height:120px"><button>OK</button></div>',
  'correctGameLoaded',
  { expectedGameId: 'xiangqi' });

// 11. Broken artwork image inside GameCard
await runFixture(11, 'Broken artwork in GameCard',
  '<div id="box" style="width:360px;height:200px"><img class="v21-card-img" src="http://127.0.0.1:1/missing-cover.webp" style="width:200px;height:125px"></div>',
  'brokenImagesValid');

// 12. Non-actionable button (pointer-events: none)
await runFixture(12, 'Button with pointer-events: none',
  '<div id="box" style="width:360px;height:120px"><button style="pointer-events:none;width:120px;height:40px">Dead</button></div>',
  'controlsAccessible');

// 13. Mobile bottom navigation covering action button
await runFixture(13, 'Bottom nav covering action button',
  '<div id="box" style="width:360px;height:844px;position:relative"><button style="position:fixed;bottom:10px;left:20px;width:120px;height:40px;z-index:1">Play</button></div><nav class="mobile-nav" style="position:fixed;bottom:0;left:0;right:0;height:64px;background:#111;z-index:40"></nav>',
  'controlsAccessible');

// 14 & 15. Matrix completeness: missing viewport + duplicate combination
const missCheck = validateMatrixCompleteness(
  [{ gameId: 'chess', viewport: '390x844' }],
  [{ id: 'chess' }, { id: 'sam' }],
  [[390, 844], [1440, 900]]
);
assert.equal(missCheck.valid, false);
assert.equal(missCheck.missingCombinations, 3);
console.log('PASS #14 caught Missing viewports in matrix -> valid=false');

const dupCheck = validateMatrixCompleteness(
  [
    { gameId: 'chess', viewport: '390x844' },
    { gameId: 'chess', viewport: '390x844' }
  ],
  [{ id: 'chess' }],
  [[390, 844]]
);
assert.equal(dupCheck.valid, false);
assert.equal(dupCheck.duplicateCombinations, 1);
console.log('PASS #15 caught Duplicate combination in matrix -> valid=false');

await browser.close();
console.log('ALL 15/15 NEGATIVE DETECTOR FIXTURES PASSED (caught every injected fault accurately).');

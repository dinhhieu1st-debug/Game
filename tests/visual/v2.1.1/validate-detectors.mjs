// Negative tests proving the V2.1.1 detectors genuinely catch broken layouts, occlusion, bad canvas, broken images, missing/duplicate matrix entries.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { inspectPageMetrics, evaluateCombination, validateMatrixCompleteness } from './helpers/detectors.mjs';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });

  // Fixture 1: Container 100px wider than viewport (boxOverflow + docOverflow)
  await page.setContent(`<div id="box" style="width:300px;overflow:auto"><div style="width:460px;height:40px">Wide</div></div>`);
  let m = await inspectPageMetrics(page, '#box');
  let ev = evaluateCombination(m);
  assert.equal(ev.status, 'FAIL', 'Phải bắt được container overflow');
  assert.equal(ev.checks.containerOverflowValid, 'FAIL');

  // Fixture 2: Button positioned outside viewport
  await page.setContent(`<div id="box" style="width:320px"><button style="position:fixed;left:400px;top:10px">Offscreen</button></div>`);
  m = await inspectPageMetrics(page, '#box');
  ev = evaluateCombination(m);
  assert.equal(ev.status, 'FAIL', 'Phải bắt được nút ngoài màn hình');
  assert.equal(ev.checks.controlsAccessible, 'FAIL');

  // Fixture 3: Button occluded by an overlay
  await page.setContent(`<div id="box" style="width:320px;position:relative"><button style="width:120px;height:44px">Play</button><div style="position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:10"></div></div>`);
  m = await inspectPageMetrics(page, '#box');
  ev = evaluateCombination(m);
  assert.equal(ev.status, 'FAIL', 'Phải bắt được nút bị overlay che');
  assert.equal(ev.checks.controlsAccessible, 'FAIL');

  // Fixture 4: Invalid 0x0 canvas
  await page.setContent(`<div id="box" style="width:320px"><canvas width="0" height="0" style="width:0;height:0"></canvas></div>`);
  m = await inspectPageMetrics(page, '#box');
  ev = evaluateCombination(m);
  assert.equal(ev.status, 'FAIL', 'Phải bắt được canvas kích thước 0x0');
  assert.equal(ev.checks.canvasValid, 'FAIL');

  // Fixture 5: Missing container (game not rendered)
  await page.setContent(`<div id="other">Empty</div>`);
  m = await inspectPageMetrics(page, '#box');
  ev = evaluateCombination(m);
  assert.equal(ev.status, 'FAIL', 'Phải bắt được game chưa render');
  assert.equal(ev.checks.rootVisible, 'FAIL');

  // Fixture 6: Broken image
  await page.setContent(`<div id="box" style="width:320px"><img src="data:image/png;base64,invalid" width="40" height="40"></div>`);
  await page.waitForTimeout(80);
  m = await inspectPageMetrics(page, '#box');
  ev = evaluateCombination(m);
  assert.equal(ev.status, 'FAIL', 'Phải bắt được ảnh lỗi');
  assert.equal(ev.checks.brokenImagesValid, 'FAIL');

  // Fixture 7: JS Page Error
  ev = evaluateCombination({ rootVisible: true, docOverflow: 0, boxOverflow: 0, brokenImageCount: 0, canvasCount: 0, invalidCanvases: 0, hiddenControls: [], occludedControls: [] }, ['ReferenceError: x is not defined']);
  assert.equal(ev.status, 'FAIL', 'Phải bắt được JS pageError');
  assert.equal(ev.checks.pageErrorsValid, 'FAIL');

  // Fixture 8: Missing viewport & duplicate matrix combination
  const comp = validateMatrixCompleteness(
    [{ gameId: 'chess', viewport: '320x568' }, { gameId: 'chess', viewport: '320x568' }],
    [{ id: 'chess' }],
    [[320, 568], [1440, 900]]
  );
  assert.equal(comp.valid, false, 'Phải bắt được thiếu viewport và trùng tổ hợp');
  assert.equal(comp.duplicateCombinations, 1);
  assert.equal(comp.missingCombinations, 1);

  console.log('DETECTOR NEGATIVE VALIDATION PASS: 8/8 fault fixtures caught accurately.');
} finally {
  await browser.close();
}

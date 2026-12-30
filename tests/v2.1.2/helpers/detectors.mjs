// Upgraded Strict UI/Responsive Detectors for V2.1.2
// - No 8-button cap: inspects ALL visible enabled buttons in container
// - Verifies offscreen scrollability, parent clipping, pointer-events, bottom-nav overlap & text clipping

export async function inspectPageMetrics(page, containerSelector, { expectedGameId = null } = {}) {
  return page.evaluate(({ sel, expectedGameId }) => {
    const el = document.querySelector(sel);
    const docOverflow = Math.round(document.documentElement.scrollWidth - window.innerWidth);
    const boxOverflow = el ? Math.round(el.scrollWidth - el.clientWidth) : null;
    const rect = el ? el.getBoundingClientRect() : null;
    const rootVisible = !!el && !!rect && rect.width > 0 && rect.height > 0 &&
      getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';

    // Optional gameId verification when container declares data-game-id
    const actualGameId = el?.dataset?.gameId || null;
    const gameIdMismatch = !!(expectedGameId && actualGameId && actualGameId !== expectedGameId);

    // Broken images anywhere visible
    const brokenImages = [...document.querySelectorAll('img')]
      .filter(img => {
        const r = img.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && img.complete && img.naturalWidth === 0;
      })
      .map(img => img.src);

    // Canvas validation inside container
    const canvases = el ? [...el.querySelectorAll('canvas')] : [];
    const invalidCanvases = canvases.filter(c => {
      const cr = c.getBoundingClientRect();
      return c.width <= 0 || c.height <= 0 || cr.width <= 0 || cr.height <= 0 || cr.right > window.innerWidth + 2;
    }).length;

    // Mobile bottom nav rect (if visible)
    const mNav = document.querySelector('.mobile-nav');
    const mNavStyle = mNav ? getComputedStyle(mNav) : null;
    const mNavRect = (mNav && mNavStyle && mNavStyle.display !== 'none' && mNavStyle.visibility !== 'hidden')
      ? mNav.getBoundingClientRect()
      : null;

    // Check ALL visible enabled buttons (no slice(0, 8) cap!)
    const hiddenControls = [];
    const occludedControls = [];
    const unclickableControls = [];
    const clippedTextControls = [];
    const navOverlappedControls = [];
    let inspectedButtonCount = 0;

    if (el) {
      const btns = [...el.querySelectorAll('button:not([disabled]):not([hidden])')].filter(b => {
        const cs = getComputedStyle(b);
        const br = b.getBoundingClientRect();
        return cs.display !== 'none' && cs.visibility !== 'hidden' && br.width > 0 && br.height > 0;
      });
      inspectedButtonCount = btns.length;

      for (const b of btns) {
        const label = (b.textContent || '').trim().slice(0, 28) || b.getAttribute('aria-label') || 'button';
        const cs = getComputedStyle(b);
        if (cs.pointerEvents === 'none') {
          unclickableControls.push(label);
          continue;
        }
        const br = b.getBoundingClientRect();
        // Horizontal clip outside viewport
        if (br.left < -2 || br.right > window.innerWidth + 2) {
          hiddenControls.push(label);
          continue;
        }
        // Check clipped by an overflow:hidden ancestor that cannot scroll
        let clippedByParent = false;
        let cur = b.parentElement;
        while (cur && cur !== document.body && cur !== document.documentElement) {
          const pcs = getComputedStyle(cur);
          if (pcs.overflowY === 'hidden' || pcs.overflowY === 'clip') {
            const pr = cur.getBoundingClientRect();
            if (br.bottom > pr.bottom + 3 || br.top < pr.top - 3) {
              clippedByParent = true;
              break;
            }
          }
          cur = cur.parentElement;
        }
        if (clippedByParent) {
          hiddenControls.push(label + ' (parent-clip)');
          continue;
        }
        // Critical text clipping on button label
        if ((cs.overflowX === 'hidden' || cs.overflow === 'hidden') && b.scrollWidth > b.clientWidth + 6 && !b.title && !b.getAttribute('aria-label')) {
          clippedTextControls.push(label);
        }
        // Check occlusion if currently in vertical viewport
        if (br.top >= 0 && br.bottom <= window.innerHeight) {
          const cx = br.left + br.width / 2;
          const cy = br.top + br.height / 2;
          if (mNavRect && mNavRect.height > 0 && cy >= mNavRect.top && cy <= mNavRect.bottom && !mNav.contains(b)) {
            const topEl = document.elementFromPoint(cx, cy);
            if (topEl && mNav.contains(topEl)) {
              navOverlappedControls.push(label);
              continue;
            }
          }
          const topEl = document.elementFromPoint(cx, cy);
          if (topEl && topEl !== b && !b.contains(topEl) && !topEl.contains(b)) {
            occludedControls.push(label);
          }
        }
      }
    }

    return {
      rootVisible,
      gameIdMismatch,
      docOverflow,
      boxOverflow,
      brokenImageCount: brokenImages.length,
      brokenImages,
      canvasCount: canvases.length,
      invalidCanvases,
      inspectedButtonCount,
      hiddenControls,
      occludedControls,
      unclickableControls,
      clippedTextControls,
      navOverlappedControls
    };
  }, { sel: containerSelector, expectedGameId });
}

export function evaluateCombination(metrics, pageErrors = []) {
  const checks = {
    correctGameLoaded: metrics.gameIdMismatch ? 'FAIL' : 'PASS',
    rootVisible: metrics.rootVisible ? 'PASS' : 'FAIL',
    documentOverflowValid: metrics.docOverflow !== null && metrics.docOverflow <= 2 ? 'PASS' : 'FAIL',
    containerOverflowValid: metrics.boxOverflow !== null && metrics.boxOverflow <= 2 ? 'PASS' : 'FAIL',
    brokenImagesValid: metrics.brokenImageCount === 0 ? 'PASS' : 'FAIL',
    canvasValid: metrics.canvasCount === 0 ? 'NOT_APPLICABLE' : (metrics.invalidCanvases === 0 ? 'PASS' : 'FAIL'),
    controlsAccessible: (
      metrics.hiddenControls.length === 0 &&
      metrics.occludedControls.length === 0 &&
      metrics.unclickableControls.length === 0 &&
      metrics.navOverlappedControls.length === 0
    ) ? 'PASS' : 'FAIL',
    textClippingValid: metrics.clippedTextControls.length === 0 ? 'PASS' : 'FAIL',
    pageErrorsValid: pageErrors.length === 0 ? 'PASS' : 'FAIL'
  };
  const failedChecks = Object.entries(checks).filter(([, v]) => v === 'FAIL').map(([k]) => k);
  return {
    checks,
    status: failedChecks.length === 0 ? 'PASS' : 'FAIL',
    reason: failedChecks.length === 0 ? '' : `FAIL(${failedChecks.join(', ')}) doc=${metrics.docOverflow} box=${metrics.boxOverflow}`
  };
}

export function validateMatrixCompleteness(results, expectedGames, expectedViewports) {
  const expectedKeys = new Set();
  for (const g of expectedGames) {
    for (const [w, h] of expectedViewports) expectedKeys.add(`${g.id}@${w}x${h}`);
  }
  const seen = new Set();
  const duplicates = [];
  for (const r of results) {
    const k = `${r.gameId}@${r.viewport}`;
    if (seen.has(k)) duplicates.push(k);
    seen.add(k);
  }
  const missing = [...expectedKeys].filter(k => !seen.has(k));
  return {
    expected: expectedKeys.size,
    executed: results.length,
    uniqueCombinations: seen.size,
    duplicateCombinations: duplicates.length,
    missingCombinations: missing.length,
    valid: duplicates.length === 0 && missing.length === 0 && seen.size === expectedKeys.size
  };
}

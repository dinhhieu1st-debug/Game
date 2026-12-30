// Strict UI/Responsive Detectors for V2.1.1 — never ignores boxOverflow, occlusion, broken images, or invalid canvas.

export async function inspectPageMetrics(page, containerSelector) {
  return page.evaluate(sel => {
    const el = document.querySelector(sel);
    const docOverflow = Math.round(document.documentElement.scrollWidth - window.innerWidth);
    const boxOverflow = el ? Math.round(el.scrollWidth - el.clientWidth) : null;
    const rect = el ? el.getBoundingClientRect() : null;
    const rootVisible = !!el && !!rect && rect.width > 0 && rect.height > 0 &&
      getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';

    // Broken images anywhere visible
    const brokenImages = [...document.querySelectorAll('img')]
      .filter(img => img.offsetParent !== null && img.complete && img.naturalWidth === 0)
      .map(img => img.src);

    // Canvas validation inside container
    const canvases = el ? [...el.querySelectorAll('canvas')] : [];
    const invalidCanvases = canvases.filter(c => {
      const cr = c.getBoundingClientRect();
      return c.width <= 0 || c.height <= 0 || cr.width <= 0 || cr.height <= 0 || cr.right > window.innerWidth + 2;
    }).length;

    // Detect child elements extending past container right edge
    const overflowingChildren = [];
    if (el && rect) {
      const elRight = Math.min(rect.right, window.innerWidth);
      for (const child of el.querySelectorAll('*')) {
        const cs = getComputedStyle(child);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const cr = child.getBoundingClientRect();
        if (cr.width > 0 && cr.right > elRight + 4) {
          overflowingChildren.push({
            tag: child.tagName.toLowerCase(),
            cls: String(child.className || '').slice(0, 40),
            overPx: Math.round(cr.right - elRight)
          });
          if (overflowingChildren.length >= 5) break;
        }
      }
    }

    // Check primary/action buttons inside container for viewport clipping & occlusion
    const hiddenControls = [];
    const occludedControls = [];
    if (el) {
      const btns = [...el.querySelectorAll('button:not([disabled]):not([hidden])')].filter(b => {
        const cs = getComputedStyle(b);
        const br = b.getBoundingClientRect();
        return cs.display !== 'none' && cs.visibility !== 'hidden' && br.width > 0 && br.height > 0;
      });
      for (const b of btns.slice(0, 8)) {
        const br = b.getBoundingClientRect();
        if (br.left < -2 || br.right > window.innerWidth + 2) {
          hiddenControls.push(b.textContent.trim().slice(0, 24) || b.getAttribute('aria-label') || 'button');
          continue;
        }
        // Only check occlusion if button is currently inside vertical viewport
        if (br.top >= 0 && br.bottom <= window.innerHeight) {
          const cx = br.left + br.width / 2;
          const cy = br.top + br.height / 2;
          const topEl = document.elementFromPoint(cx, cy);
          if (topEl && topEl !== b && !b.contains(topEl) && !topEl.contains(b)) {
            occludedControls.push(b.textContent.trim().slice(0, 24) || b.getAttribute('aria-label') || 'button');
          }
        }
      }
    }

    return {
      rootVisible,
      docOverflow,
      boxOverflow,
      brokenImageCount: brokenImages.length,
      brokenImages,
      canvasCount: canvases.length,
      invalidCanvases,
      overflowingChildren,
      hiddenControls,
      occludedControls
    };
  }, containerSelector);
}

export function evaluateCombination(metrics, pageErrors = []) {
  const checks = {
    rootVisible: metrics.rootVisible ? 'PASS' : 'FAIL',
    documentOverflowValid: metrics.docOverflow !== null && metrics.docOverflow <= 2 ? 'PASS' : 'FAIL',
    containerOverflowValid: metrics.boxOverflow !== null && metrics.boxOverflow <= 2 ? 'PASS' : 'FAIL',
    brokenImagesValid: metrics.brokenImageCount === 0 ? 'PASS' : 'FAIL',
    canvasValid: metrics.canvasCount === 0 ? 'NOT_APPLICABLE' : (metrics.invalidCanvases === 0 ? 'PASS' : 'FAIL'),
    controlsAccessible: metrics.hiddenControls.length === 0 && metrics.occludedControls.length === 0 ? 'PASS' : 'FAIL',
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

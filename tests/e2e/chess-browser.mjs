import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { getBaseUrl, waitForServer } from '../helpers/config.mjs'
fs.mkdirSync('artifacts/qa/chess', { recursive: true })
const url = getBaseUrl()
await waitForServer(url)
const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const errors = []
const online3d = process.argv.includes('--webgl')
async function player(tag, flat = false) {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  page.setDefaultTimeout(22000)
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.log(tag, msg.text().slice(0, 170))
  })
  page.on('response', async (r) => {
    if (r.status() >= 400)
      console.log(tag, r.status(), r.url(), (await r.text().catch(() => '')).slice(0, 120))
  })
  const res = await context.request.post(url + '/api/register', {
    headers: { Origin: url },
    data: { username: 'chess' + tag + Date.now(), password: crypto.randomUUID(), ageConfirmed: true },
  })
  assert.equal(res.status(), 201, await res.text())
  await context.request.post(url + '/api/welcome-gift/claim', { headers: { Origin: url } })
  if (online3d)
    await context.addInitScript(() =>
      localStorage.setItem('chess.options', JSON.stringify({ quality: 'low' })),
    )
  if (flat)
    await context.addInitScript(() => localStorage.setItem('chess.options', JSON.stringify({ flat: true })))
  await page.goto(url)
  await page.click('.chess-tile')
  await page.waitForSelector('#cxLobby')
  return page
}
const click = (p, c) => p.click('[data-c="' + c + '"]')
async function square(p, s, black = false) {
  const b = await p.locator('#cxBoard canvas').boundingBox()
  const sign = black ? -1 : 1
  if (online3d) {
    const u = sign * Math.min(b.width / 9.14, b.height / 8.526)
    await p.mouse.click(
      b.x + b.width / 2 + (s.charCodeAt(0) - 100.5) * u,
      b.y + b.height / 2 + (4.5 - Number(s[1])) * u * 0.866,
    )
    return
  }
  await p.mouse.click(
    b.x + b.width * (0.5 + (sign * (s.charCodeAt(0) - 100.5)) / 9.18),
    b.y + b.height * (0.5 + (sign * (4.5 - Number(s[1]))) / 9.18),
  )
}
try {
  const a = await player('a', process.argv.includes('--online') && !online3d)
  if (process.argv.includes('--board')) {
    await a.screenshot({ path: 'artifacts/qa/chess/lobby.png' })
    await click(a, 'tab:local')
    await click(a, 'launch')
    await a.waitForSelector('#cxBoard canvas')
    const canvas = a.locator('#cxBoard canvas')
    const point = async (s) => {
      const b = await canvas.boundingBox()
      const k = Math.min(b.width / 9.14, b.height / 8.526)
      return [
        b.x + b.width / 2 + (s.charCodeAt(0) - 100.5) * k,
        b.y + b.height / 2 + (4.5 - Number(s[1])) * k * 0.866,
      ]
    }
    await a.mouse.click(...(await point('e2')))
    await a.screenshot({ path: 'artifacts/qa/chess/selected.png' })
    await a.mouse.click(...(await point('e4')))
    await a.waitForSelector('#cxMoves button')
    await a.mouse.move(...(await point('d7')))
    await a.mouse.down()
    await a.mouse.move(...(await point('d5')), { steps: 4 })
    await a.mouse.up()
    await a.waitForFunction(() => document.querySelectorAll('#cxMoves button').length === 2)
    await a.mouse.click(...(await point('e4')))
    await a.mouse.click(...(await point('d5')))
    await a.waitForFunction(() => document.querySelectorAll('#cxMoves button').length === 3)
    await a.screenshot({ path: 'artifacts/qa/chess/capture.png' })
    await a.click('.cx-head [aria-label="Cài đặt"]')
    await a.click('#uiPanel .board-options')
    await a.selectOption('#camera', 'top')
    await a.selectOption('#theme', 'Emerald Luxury')
    await click(a, 'save')
    await a.screenshot({ path: 'artifacts/qa/chess/top.png' })
    for (const [width, height] of [
      [1920, 1080],
      [768, 1024],
      [320, 710],
      [360, 800],
      [844, 390],
      [390, 844],
    ]) {
      await a.setViewportSize({ width, height })
      const overflow = await a.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      console.log(width, overflow)
      assert.equal(overflow, 0)
    }
    a.on('dialog', (dlg) => dlg.accept())
    await click(a, 'resign')
    await click(a, 'analyse')
    await a.waitForSelector('#analysis meter', { timeout: 30000 })
    console.log(await a.locator('#analysis').innerText())
    await click(a, 'chart')
    await a.waitForFunction(() => document.querySelectorAll('#cxChart button').length === 4)
    await click(a, 'back')
    await a.evaluate(() => {
      const key = Object.keys(localStorage).find((k) => k.startsWith('chess.local.'))
      const prior = JSON.parse(localStorage.getItem(key))[0]
      const fen = '7k/P7/8/8/8/8/8/4K3 w - - 0 1'
      prior.status = 'playing'
      Object.assign(prior.g, {
        fen,
        initial: fen,
        moves: [],
        turn: 'w',
        result: null,
        start: Date.now(),
        since: Date.now(),
      })
      localStorage.setItem(key.replace('.local.', '.active.'), JSON.stringify(prior))
    })
    await click(a, 'tab:local')
    await click(a, 'resume')
    await a.waitForSelector('#cxBoard canvas')
    const bb = await canvas.boundingBox()
    for (const rank of [7, 8])
      await a.mouse.click(
        bb.x + bb.width / 2 - (3.5 * bb.width) / 9.16,
        bb.y + bb.height / 2 + ((4.5 - rank) * bb.width) / 9.16,
      )
    await a.waitForSelector('#cxDialog[open]')
    await a.screenshot({ path: 'artifacts/qa/chess/promotion.png' })
    await a.click('#cxDialog button[value=q]')
    await a.waitForFunction(() => document.querySelector('#cxMoves').textContent.includes('=Q+'))
    await a.screenshot({ path: 'artifacts/qa/chess/check.png' })
    await click(a, 'home')
    await a.waitForSelector('#roomsView')
    await a.screenshot({ path: 'artifacts/qa/chess/home.png' })
    console.log('Chart, promotion, check and exit OK')
  } else if (!process.argv.includes('--online')) {
    await click(a, 'tab:ai')
    await a.selectOption('#cxColor', 'b')
    await click(a, 'launch')
    await a.waitForSelector('#cxBoard canvas')
    await a.waitForSelector('#cxMoves button', { timeout: 26000 })
    assert.equal(await a.locator('#cxMessage').textContent(), '')
    console.log(await a.locator('#cxMoves').innerText())
    await click(a, 'flip')
    await a.screenshot({ path: 'artifacts/qa/chess/desktop.png' })
    console.log(
      'webgl',
      await a.evaluate(() => !!document.querySelector('#cxBoard canvas').getContext('webgl2')),
    )
    await a.setViewportSize({ width: 390, height: 844 })
    await a.screenshot({ path: 'artifacts/qa/chess/mobile.png' })
    console.log(
      await a.evaluate(() =>
        [...document.querySelectorAll('body *')]
          .filter((x) => x.offsetHeight > 950)
          .map((x) => [x.tagName, x.id, x.className, x.offsetHeight])
          .slice(0, 6),
      ),
    )
  } else {
    const b = await player('b', !online3d)
    await click(a, 'tab:create')
    await a.check('#cxRated')
    await click(a, 'launch')
    await a.waitForSelector('[data-c=ready]')
    const id = a.url().split('/').pop()
    await click(b, 'refresh')
    await click(b, 'join:' + id)
    await click(b, 'ready')
    await a.waitForFunction(
      () =>
        document.querySelector('#cxBody').innerText.includes('Sẵn sàng') &&
        document.querySelectorAll('.cx-row span:last-child')[1]?.textContent === 'Sẵn sàng',
    )
    await click(a, 'ready')
    await click(a, 'start')
    await b.waitForSelector('#cxBoard canvas')
    if (online3d)
      for (const p of [a, b])
        assert.ok(await p.evaluate(() => !!document.querySelector('#cxBoard canvas').getContext('webgl2')))
    await a.waitForTimeout(1650)
    await click(a, 'panel:chat')
    await click(b, 'panel:chat')
    await a.fill('#cxText', 'Chào bạn')
    await a.press('#cxText', 'Enter')
    await b.waitForFunction(() => document.querySelector('#cxChat').innerText.includes('Chào bạn'))
    await click(a, 'panel:moves')
    await click(b, 'panel:moves')
    for (const [i, m] of ['f2f3', 'e7e5', 'g2g4', 'd8h4'].entries()) {
      const p = i % 2 ? b : a
      if (i === 2) await b.context().setOffline(true)
      await square(p, m.slice(0, 2), !!(i % 2))
      await square(p, m.slice(2), !!(i % 2))
      if (i === 2) {
        await a.waitForFunction(() => document.querySelectorAll('#cxMoves button').length === 3)
        await b.context().setOffline(false)
        await b.reload()
        await b.waitForSelector('#cxBoard canvas')
      }
      for (const q of [a, b])
        await q.waitForFunction((n) => document.querySelectorAll('#cxMoves button').length === n, i + 1)
      if (i === 1) {
        await a.reload()
        await a.waitForSelector('#cxMoves button')
        assert.equal(await a.locator('#cxMoves button').count(), 2)
        assert.match(await a.locator('#clockw').textContent(), /\d+:\d+/)
      }
    }
    console.log(await a.locator('#cxStatus').innerText())
    await a.screenshot({ path: 'artifacts/qa/chess/mate.png' })
    assert.match(await a.locator('#cxStatus').innerText(), /Đen thắng/)
    const data = await (await a.request.get(url + '/api/chess/history')).json()
    assert.equal(data[0].delta, -16)
    await click(a, 'offer:again')
    await click(b, 'yes')
    await a.waitForSelector('[data-c=ready]')
    assert.equal((await (await a.request.get(url + '/api/chess/' + id)).json()).seat, 'b')
    console.log('online OK')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

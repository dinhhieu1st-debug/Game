import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const url = process.env.HUB_PORT==='8793'?'http://127.0.0.1:8793':'http://127.0.0.1:8792'
const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']})
const widths = [320,360,390,768,1024,1440,1920]
const dir = '.wrangler/ui-images'
fs.mkdirSync(dir,{recursive:true})
const issues=[]
try {
  const p = await browser.newPage({reducedMotion:'reduce'})
  p.setDefaultTimeout(25000)
  p.on('pageerror',e=>issues.push(e.message))
  const request = p.context().request
  const r = await request.post(url+'/api/register',{headers:{Origin:url},data:{username:'ui'+Date.now(),password:crypto.randomUUID(),ageConfirmed:true}})
  assert.equal(r.status(),201,await r.text())
  await request.post(url+'/api/welcome-gift/claim',{headers:{Origin:url}})
  async function review(id,selector) {
    await p.waitForSelector(selector)
    for(const width of widths){
      await p.setViewportSize({width,height:width<760?812:920})
      await p.waitForTimeout(id==='chess'?250:65)
      const overflow = await p.locator(selector).evaluate(el=>[document.documentElement.scrollWidth-innerWidth,el.scrollWidth-el.clientWidth])
      if(Math.max(...overflow)>2) issues.push([id,width,overflow,await p.evaluate(()=>[...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>innerWidth+2).slice(0,5).map(el=>el.id||el.className))])
      if([360,1440].includes(width)) await p.screenshot({path:dir+'/'+id+width+'.jpg',quality:80})
    }
    console.log(id)
  }
  await p.goto(url)
  if(!process.argv.includes('--tables')) {
  await review('home','#roomsView')
  await p.fill('.ui-search input','co ca ro')
  assert.equal(await p.locator('#yard button:visible').count(),1)
  await p.fill('.ui-search input','')
  for(let i=0;i<5;i++){
    await p.locator('#yard button').nth(i).click()
    await review('yard'+i,'#yardGame')
    await p.click('#yardGame [aria-label="Hướng dẫn"]')
    await p.click('#uiPanel .primary')
    await p.click('#yardGame .exit')
  }
  }
  await p.setViewportSize({width:1440,height:920})
  for(const game of ['sam','tienlen']){
    if(game==='sam') await p.click('.tab[data-view=offline]')
    await p.selectOption('#offlineGameSelect',game)
    await p.click('#offlineStart')

    await review(game,'#tableView')
    await p.click('#leaveTableBtn')
  }
  await p.click('.tab[data-view=taixiu]')

  await review('dice','#taixiuGame')
  p.once('dialog',dialog=>dialog.accept())
  await p.click('#taixiuLeave')
  await p.waitForSelector('#taixiuLobby')
  await p.click('.tab[data-view=chess]')
  await p.click('[data-c="tab:local"]')
  await p.click('[data-c="launch"]')
  await p.waitForSelector('#cxBoard canvas')
  assert.equal(await p.locator('.cx-head [data-c=home] svg').count(),1)
  await review('chess','#chessView')
  await p.click('.cx-head [aria-label="Cài đặt"]')
  await p.click('.board-options')
  await p.waitForSelector('#cxDialog[open]')
  assert.deepEqual(issues,[])
} finally {
  console.log(issues)
  await browser.close()
}

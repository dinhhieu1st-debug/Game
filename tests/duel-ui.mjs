import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import fs from 'node:fs'
import {getBaseUrl, waitForServer} from './helpers/config.mjs'
const url=getBaseUrl()
await waitForServer(url)
const browser=await chromium.launch()
const errors=[]
fs.mkdirSync('.wrangler/duel-images',{recursive:true})
async function player(width){
  const p=await browser.newPage({viewport:{width,height:860},reducedMotion:'reduce'})
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(6000)
  const request=p.context().request
  const r=await request.post(url+'/api/register',{headers:{Origin:url},data:{username:'u'+Date.now(),password:crypto.randomUUID(),ageConfirmed:true}})
  assert.equal(r.status(),201,await r.text())
  await request.post(url+'/api/welcome-gift/claim',{headers:{Origin:url}})
  await p.goto(url)
  await p.waitForSelector('main:not([inert])')
  return p
}
const click=(p,name)=>p.locator('#duel').getByRole('button',{name,exact:true}).click()
try{
  const a=await player(1366),b=await player(360)
  const api=async(p,path,body)=>{
    const req=p.context().request
    const response=await req.fetch(url+'/api/'+path,{method:body?'POST':'GET',headers:{Origin:url},data:body})
    assert(response.ok(),await response.text())
    return response.json()
  }
  await api(a,'friends/request',{userId:(await api(b,'me')).user.id})
  const pending=(await api(b,'friends')).incoming[0]
  await api(b,'friends/requests/'+pending.id+'/accept',{})
  for(const kind of ['caro','quan','domino','fleet']){
    for(const p of [a,b]) await p.click('.duel-launch button')
    await a.selectOption('#duel select:first-of-type',kind)
    await click(a,'Tạo phòng')
    const code=await a.locator('#duel .duel-actions b').innerText()
    if(kind==='caro'){
      await click(a,'Mời bạn')
      await a.click('#duel .duel-actions:nth-of-type(2) button')
      await a.waitForSelector('#duel .duel-error:has-text("Đã gửi")')
      await click(b,'Đóng')
      await b.click('[data-mobile-view=players]')
      await b.waitForSelector('#notificationsList button:has-text("mời chơi")')
      await b.click('#notificationsList button:has-text("mời chơi")')
      await b.click('#notificationsList button:has-text("Vào phòng")')
      await b.waitForSelector('#duel .duel-players')
    } else {
      await b.fill('#duel input[aria-label="Mã phòng"]',code)
      await click(b,'Vào phòng')
    }
    await a.waitForSelector('#duel .duel-players div:nth-child(2) b:not(:has-text("Chờ"))')
    await click(a,'Sẵn sàng')
    await b.waitForSelector('#duel .duel-players small:has-text("Sẵn sàng")')
    await click(b,'Sẵn sàng')
    await click(a,'Bắt đầu')
    await b.waitForSelector('#duel .stage')
    if(kind==='fleet'){
      await click(a,'Chốt đội hình')
      await a.waitForSelector('#duel .fleet p')
      await b.waitForFunction(()=>document.querySelector('#duel .duel-players')?.textContent.includes('điểm'))
      await click(b,'Chốt đội hình')
      await a.click('#duel .sea button')
      await click(a,'Khai hỏa')
    }
    if(kind==='caro') await a.click('#duel .g1 button:first-child')
    if(kind==='quan'){
      await a.click('#duel .g0 div button:enabled')
      await click(a,'← Trái')
    }
    if(kind==='domino'){
      await a.click('#duel .bones button:enabled')
      await click(a,'Phải →')
    }
    await b.waitForSelector('#duel output:has-text("Lượt bạn")')
    await b.goto(url+'/')
    await b.reload()
    await b.click('.duel-launch button')
    await click(b,'Trở lại '+code)
    await b.waitForSelector('#duel output:has-text("Lượt bạn")')
    for(const width of [320,360,390,768,1024,1440,1920]){
      await b.setViewportSize({width,height:820})
      assert(await b.locator('#duel').evaluate(d=>d.scrollWidth<=d.clientWidth+1),kind+width)
      if([360,1440].includes(width))await b.screenshot({path:'.wrangler/duel-images/'+kind+width+'.jpg'})
    }
    await click(a,'Đề nghị hòa')
    await click(b,'Đồng ý hòa')
    await b.waitForSelector('#duel .ui-result')
    await a.waitForSelector('#duel .ui-result')
    await click(a,'Rời phòng')
    await b.waitForSelector('#duel',{state:'hidden'})
    console.log(kind,'OK')
  }
  assert.deepEqual(errors,[])
}finally{
  console.log(errors)
  await browser.close()
}

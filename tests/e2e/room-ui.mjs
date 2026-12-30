import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const url=process.env.HUB_PORT==='8793'?'http://127.0.0.1:8793':'http://127.0.0.1:8792'
const browser=await chromium.launch()
const errors=[]
async function player(width,name) {
  const p=await browser.newPage({viewport:{width,height:850}})
  p.setDefaultTimeout(8000)
  p.on('pageerror',e=>errors.push(e.message))
  const request=p.context().request
  const response=await request.post(url+'/api/register',{headers:{Origin:url},data:{username:name,password:crypto.randomUUID(),ageConfirmed:true}})
  assert.equal(response.status(),201,await response.text())
  await request.post(url+'/api/welcome-gift/claim',{headers:{Origin:url}})
  await p.goto(url)
  await p.waitForSelector('main:not([inert])')
  return p
}
try {
  const guest='g'+Date.now()
  const a=await player(1280,'h'+Date.now()), b=await player(360,guest)
  await a.click('.tab[data-view=online]')
  await a.click('#openCreateRoom')
  await a.selectOption('#playerSlots','2')
  await a.selectOption('#gameSelect','tienlen')
  await a.click('#createRoom')
  await a.click('.ui-invites [aria-expanded]')
  await a.fill('.ui-invites input',guest)
  await a.click('.ui-invites [data-invite-user]')
  await a.waitForSelector('#toast:has-text("Đã gửi")')
  await b.click('[data-mobile-view=players]')
  await b.evaluate(()=>refreshInvitations())
  await b.click('[data-invite-action=accept]')
  await b.click('#readyRoom')
  await a.click('#readyRoom')
  await a.click('#startRoom')
  await b.click('.table-toolbar [aria-label="Trò chuyện"]')
  await b.fill('#chatInput','Xin chào')
  await b.press('#chatInput','Enter')
  await a.click('.table-toolbar [aria-label="Trò chuyện"]')
  await a.waitForSelector('#chatMessages:has-text("Xin chào")')
  assert.deepEqual(errors,[])
  console.log('Invite, ready, start, chat OK')
} finally {
  console.log(errors)
  await browser.close()
}

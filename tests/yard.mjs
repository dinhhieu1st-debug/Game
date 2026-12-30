import { chromium } from 'playwright';
import assert from 'node:assert/strict';


const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(2500);
  await page.route('http://local/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith('/js/') && !['/js/yard.js','/js/game-ui.js','/js/duels.js','/js/fleet.js','/js/duel-rules.js'].includes(path)) return route.fulfill({body:''});
    return route.fulfill({path:'public'+path});
  });
  await page.goto('http://local/index.html');
  await page.evaluate(()=>{
    document.querySelector('#authScreen').remove();
    document.querySelector('main').inert=false;
    document.body.dataset.view='rooms';
  });
  for(const width of [375,1440]){
    await page.setViewportSize({width,height:812});
    const tiles = page.locator('#yard button');
    assert.equal(await tiles.count(),5);
    assert.ok(await page.locator('#yard').evaluate(el=>el.getBoundingClientRect().right<=innerWidth+1));
    for(let i=0;i<5;i++){
      await tiles.nth(i).click();
      const cells = page.locator('.stage button');
      const status = page.locator('#yardGame output');
      assert.ok(await page.locator('#yardGame').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      if(i===0){
        await cells.nth(7).click();
        await cells.nth(12).click();
        assert.match(await status.innerText(),/Lượt trên/);
      }
      if(i===1){
        for(const n of [0,10,1,11,2,12,3,13,4]) await cells.nth(n).click();
        assert.match(await status.innerText(),/X thắng/);
      }
      if(i===2){
        await page.evaluate(()=>Math.random=()=>0.4);
        for(let n=0;n<3;n++) await cells.first().click();
        assert.match(await status.innerText(),/Bạn thắng/);
      }
      if(i===3){
        await cells.first().click();
        await cells.first().click();
        assert.match(await status.innerText(),/Trượt 1/);
      }
      if(i===4){
        await cells.first().click();
        assert.notEqual(await cells.first().innerText(),'?');
      }
      await page.click('#yardGame .again');
      await page.click('#yardGame .exit');
    }
    console.log(width,'OK');
  }
} finally { await browser.close(); }

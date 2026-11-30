import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {mapView} from '../src/rpg-world-local-map.js'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
await mkdir('valebrume-test-results',{recursive:true})
try{
 for(const [width,height] of [[1200,900],[390,844],[320,568]]){
  const mobile=width<500,page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const tap=loc=>mobile?loc.tap():loc.click()
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?equipment-test')
  await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed)
  const stage=page.locator('.ga-world-stage'),toggle=page.locator('[data-vb-local-toggle]'),panel=page.locator('[data-vb-local-map]'),map=page.locator('[data-vb-local-canvas]')
  await stage.scrollIntoViewIfNeeded()
  const state=()=>page.evaluate(()=>{const s=worldTest.state(),p=s.player;return [p.drawX,p.drawY,p.face,p.attackStarted,s.route.length]})
  const before=await state(),rect=await page.locator('[data-world-canvas]').boundingBox()
  await tap(toggle);await panel.waitFor({state:'visible'})
  assert.equal(await toggle.getAttribute('aria-expanded'),'true')
  assert.match(await panel.locator('[data-vb-local-explored]').textContent(),/% exploré/)
  await tap(panel.locator('[data-vb-local-center]'))
  const v=mapView(545,113,480,240,(480/34)/Math.min(480/545,240/113),{x:before[0]+.5,y:before[1]+.5})
  const box=await map.boundingBox(),x=box.x+(v.ox+(before[0]+.5-v.x)*v.scale)*box.width/480,y=box.y+(v.oy+(before[1]+.5-v.y)*v.scale)*box.height/240
  if(mobile)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)
  await page.waitForFunction(()=>!document.querySelector('[data-vb-local-clear]').disabled)
  const saved=()=>page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('ga-valebrume-map-v1:')).map(k=>JSON.parse(localStorage.getItem(k))).find(o=>o.town?.pin))
  const pin=(await saved()).town.pin
  assert.ok(Math.abs(pin.x-before[0])<=1&&Math.abs(pin.y-before[1])<=1)
  await page.keyboard.press('a');assert.deepEqual(await state(),before)
  assert.deepEqual(await page.locator('[data-world-canvas]').boundingBox(),rect)
  await stage.screenshot({path:'valebrume-test-results/local-map-'+width+'.png'})
  await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'})
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?retain')
  await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed)
  await tap(toggle);await panel.waitFor({state:'visible'})
  assert.deepEqual((await saved()).town.pin,pin)
  await tap(panel.locator('[data-vb-local-clear]'));assert.ok(await panel.locator('[data-vb-local-clear]').isDisabled())
  await tap(panel.locator('[data-vb-local-close]'));await panel.waitFor({state:'hidden'})
  await tap(page.locator('[data-vb-world-shortcut]'));await page.locator('[data-vb-panel]').waitFor({state:'visible'})
  assert.ok(await page.locator('[data-world-node]').count()>0)
  assert.deepEqual(errors,[]);await page.close();console.log('LOCAL MAP PASS',width)
 }
}finally{await browser.close()}

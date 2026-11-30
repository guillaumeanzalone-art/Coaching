import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
await mkdir('valebrume-test-results',{recursive:true})
try{
 for(const [width,height] of [[1200,900],[390,844],[320,568]]){
  const mobile=width<500,page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const tap=loc=>mobile?loc.tap():loc.click()
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?equipment-test&guild-test')
  await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed)
  const stage=page.locator('.ga-world-stage'),panel=page.locator('[data-vb-guild-panel]')
  await stage.scrollIntoViewIfNeeded()
  const before=await page.evaluate(()=>{const p=worldTest.state().player;return [p.drawX,p.drawY,p.xp,p.coins,p.attackStarted]})
  await tap(page.locator('[data-vb-menu-toggle]'));await tap(page.locator('[data-vb-guild-open]'))
  await panel.locator('[data-vb-guild-alias]').fill('Héros test')
  await tap(panel.locator('[data-vb-guild-join="aube"]'))
  await panel.locator('[data-vb-guild-strike]').waitFor()
  await tap(panel.locator('[data-vb-guild-strike]'))
  await page.waitForFunction(()=>document.querySelector('.vb-guild-hp')?.getAttribute('aria-valuenow')==='2280')
  assert.match(await panel.textContent(),/Héros test \(toi\)/)
  assert.ok(await panel.locator('[data-vb-guild-strike]').isDisabled())
  await stage.screenshot({path:'valebrume-test-results/guild-'+width+'.png'})
  await tap(panel.locator('[data-vb-guild-close]'));await panel.waitFor({state:'hidden'})
  assert.deepEqual(await page.evaluate(()=>{const p=worldTest.state().player;return [p.drawX,p.drawY,p.xp,p.coins,p.attackStarted]}),before)
  assert.deepEqual(errors,[]);await page.close();console.log('GUILD PASS',width)
 }
}finally{await browser.close()}

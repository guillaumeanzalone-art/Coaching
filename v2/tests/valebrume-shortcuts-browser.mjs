import {openWorldTab} from './valebrume-menu-helpers.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
await mkdir('valebrume-test-results',{recursive:true})
try{
 for(const [width,height] of [[1200,900],[390,844],[320,568]]){
  const mobile=width<500,page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile}),errors=[]
  page.on('pageerror',e=>errors.push(e.message));const tap=async l=>mobile?l.tap():l.click()
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?shortcut-test')
  await page.waitForFunction(()=>worldTest.state()?.attackReady)
  await page.locator('.ga-world-stage').scrollIntoViewIfNeeded()
  const bar=page.locator('[data-world-shortcuts]'),slot=(k,i)=>bar.locator('[data-shortcut-kind="'+k+'"][data-shortcut-index="'+i+'"]'),picker=bar.locator('[data-shortcut-picker]'),stage=page.locator('.ga-world-stage'),rect=await stage.boundingBox(),aim=page.locator('[data-world-aim]')
  const state=()=>page.evaluate(()=>{const s=worldTest.state(),p=s.player;return {x:p.drawX,y:p.drawY,hp:p.hp,sp:p.sp,started:p.attackStarted,route:s.route.length,potions:p.potions+p.valebrume.bag.filter(e=>e.id==='potion').reduce((s,e)=>s+e.quantity,0),shortcuts:p.valebrume.shortcuts}})
  const initial=await state()
  assert.equal(await bar.locator('[data-shortcut-kind]').count(),6)
  const [b,a,d]=await Promise.all([bar.boundingBox(),aim.boundingBox(),page.locator('[data-world-move-stick]').boundingBox()]);const intersects=(x,y)=>x.x<y.x+y.width&&x.x+x.width>y.x&&x.y<y.y+y.height&&x.y+x.height>y.y
  assert.ok(!intersects(b,a),'A overlap');if(d)assert.ok(!intersects(b,d),'movement overlap')
  await tap(slot('skills',0));assert.equal(await picker.locator('[data-shortcut-choice]').count(),3);assert.equal(await picker.locator('[data-shortcut-choice="a_range"]').count(),0)
  await tap(picker.locator('[data-shortcut-choice="starter"]'));await tap(slot('potions',0));await tap(picker.locator('[data-shortcut-choice="potion"]'))
  assert.equal(await slot('potions',0).locator('[data-shortcut-count]').textContent(),'3');assert.equal((await state()).started,initial.started)
  await tap(slot('skills',1));await tap(picker.locator('[data-shortcut-choice="a_snare"]'))
  await tap(slot('skills',0));await page.waitForFunction(()=>worldTest.state().player.attackStarted>0)
  const cast=await state();assert.equal(cast.sp,initial.sp-12);assert.ok(await slot('skills',0).locator('[data-shortcut-cooldown]').isVisible());assert.equal(cast.x,initial.x);assert.equal(cast.y,initial.y)
  await tap(slot('skills',0));assert.equal((await state()).started,cast.started)
  await tap(slot('potions',0));await page.waitForFunction(()=>worldTest.state().player.hp>=75)
  assert.equal((await state()).potions,2);assert.equal(await slot('potions',0).locator('[data-shortcut-count]').textContent(),'2')
  await openWorldTab(page,'inventory',tap);assert.match(await page.locator('[data-vb-item="item:potion"]').getAttribute('aria-label'),/2/);assert.deepEqual(await stage.boundingBox(),rect);await tap(page.locator('[data-vb-close]'))
  await tap(bar.locator('[data-shortcut-edit]'));await tap(slot('skills',1));assert.ok(await picker.locator('[data-shortcut-remove]').isVisible());await tap(picker.locator('[data-shortcut-remove]'));assert.equal(await slot('skills',1).getAttribute('data-empty'),'true');await tap(bar.locator('[data-shortcut-edit]'))
  await page.waitForFunction(()=>worldTest.state().attackReady)
  if(mobile)await tap(aim);else{await page.locator('[data-world-canvas]').focus();await page.keyboard.press('a')}
  await page.waitForFunction(t=>worldTest.state().player.attackStarted>t,cast.started)
  const before=await state();assert.equal(before.x,initial.x);assert.equal(before.y,initial.y);assert.deepEqual(await stage.boundingBox(),rect)
  await stage.screenshot({path:'valebrume-test-results/shortcuts-'+width+'.png'})
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?retain');await page.waitForFunction(()=>worldTest.state()?.player.valebrume.shortcuts?.skills[0]==='starter')
  assert.deepEqual((await state()).shortcuts,before.shortcuts);assert.equal((await state()).potions,before.potions);assert.deepEqual(errors,[])
  console.log('SHORTCUT HUD PASS',width,JSON.stringify(before));await page.close()
 }
}finally{await browser.close()}

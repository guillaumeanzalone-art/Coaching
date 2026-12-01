import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {openWorldTab} from './valebrume-menu-helpers.mjs'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
await mkdir('valebrume-test-results',{recursive:true})
try{
 for(const [width,height] of [[1200,900],[390,844],[320,568]]){
  const mobile=width<500,page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  const tap=loc=>mobile?loc.tap():loc.click()
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?equipment-test')
  await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed)
  const stage=page.locator('.ga-world-stage'),canvas=page.locator('[data-world-canvas]'),nav=page.locator('[data-vb-nav]'),toggle=page.locator('[data-vb-menu-toggle]'),panel=page.locator('[data-vb-panel]')
  await stage.scrollIntoViewIfNeeded()
  await page.waitForTimeout(3300)
  const rect=await canvas.boundingBox()
  const state=()=>page.evaluate(()=>{const {player:p,route}=worldTest.state();return {x:p.drawX,y:p.drawY,face:p.face,attack:p.attackStarted,route:route.length}})
  const before=await state()
  assert.equal(await nav.isVisible(),false)
  await tap(toggle);await nav.waitFor({state:'visible'})
  assert.equal(await toggle.getAttribute('aria-expanded'),'true')
  assert.equal(await nav.locator('button').count(),9)
  await page.waitForTimeout(200)
  assert.deepEqual(await canvas.boundingBox(),rect)
  assert.deepEqual(await state(),before)
  const geometry=await page.evaluate(()=>{
   const n=document.querySelector('[data-vb-nav]').getBoundingClientRect(),s=document.querySelector('.ga-world-stage').getBoundingClientRect()
   const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
   const controls=['[data-world-move-stick]','[data-world-aim]','[data-world-shortcuts]'].map(sel=>document.querySelector(sel).getBoundingClientRect())
   return {inside:n.left>=s.left&&n.right<=s.right&&n.top>=s.top&&n.bottom<=s.bottom,controls:controls.every(r=>!overlap(n,r)),hit:[...document.querySelectorAll('[data-vb-nav] button')].every(b=>{const r=b.getBoundingClientRect(),el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return b.contains(el)})}
  })
  assert.deepEqual(geometry,{inside:true,controls:true,hit:true})
  await stage.screenshot({path:'valebrume-test-results/menu-open-'+width+'.png'})
  await page.keyboard.press('Escape');assert.equal(await nav.isVisible(),false)
  for(const tab of ['inventory','skills','quests','bestiary','world','forge','farm','companions']){
   await openWorldTab(page,tab,tap);await panel.waitFor({state:'visible'})
   assert.equal(await nav.isVisible(),false)
   assert.equal(await nav.locator('[data-vb-tab="'+tab+'"]').getAttribute('aria-selected'),'true')
   assert.deepEqual(await canvas.boundingBox(),rect)
   await tap(panel.locator('[data-vb-close]'));await panel.waitFor({state:'hidden'})
   assert.deepEqual(await state(),before)
  }
  await tap(page.locator('[data-vb-world-shortcut]'));await panel.waitFor({state:'visible'});assert.ok(await panel.locator('[data-world-node]').count()>0)
  await tap(panel.locator('[data-vb-close]'))
  await tap(toggle);await nav.waitFor({state:'visible'});await tap(toggle);assert.equal(await nav.isVisible(),false)
  await stage.screenshot({path:'valebrume-test-results/menu-closed-'+width+'.png'})
  assert.deepEqual(await canvas.boundingBox(),rect);assert.deepEqual(errors,[])
  console.log('ICON MENU PASS',width);await page.close()
 }
}finally{await browser.close()}

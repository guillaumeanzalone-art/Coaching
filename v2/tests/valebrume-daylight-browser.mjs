import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {DAY_DURATION} from '../src/rpg-world-daylight.js'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
await mkdir('valebrume-test-results',{recursive:true})
try{
 for(const [width,height] of [[1200,900],[390,844]]){
  const mobile=width<500,page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?equipment-test')
  await page.waitForFunction(()=>worldTest.state()?.lighting)
  const stage=page.locator('.ga-world-stage'),canvas=page.locator('[data-world-canvas]')
  await stage.scrollIntoViewIfNeeded();await page.waitForTimeout(3300)
  const state=()=>page.evaluate(()=>{const s=worldTest.state(),p=s.player;return [p.drawX,p.drawY,p.xp,p.coins,p.kills,p.valebrume.classId]})
  const before=await state(),rect=await canvas.boundingBox()
  let previous=null
  for(const [hour,phase] of [[12,'Jour'],[19,'Crépuscule'],[23,'Nuit'],[6,'Aube']]){
   await page.evaluate(([h,cycle])=>{const t=worldTest.advance(0),d=(h*60000-t%cycle+cycle)%cycle;worldTest.advance(d)},[hour,DAY_DURATION])
   await page.waitForFunction(([h,phase])=>worldTest.state().lighting.hour===h&&document.querySelector('[data-vb-world-time]').dataset.phase===phase,[hour,phase])
   const lighting=await page.evaluate(()=>worldTest.state().lighting)
   assert.equal(lighting.phase,phase);assert.equal(lighting.label,String(hour).padStart(2,'0')+':00')
   const screenshot=await stage.screenshot({path:'valebrume-test-results/daylight-'+hour+'-'+width+'.png'})
   if(previous)assert.notDeepEqual(screenshot,previous)
   previous=screenshot
   assert.deepEqual(await state(),before);assert.deepEqual(await canvas.boundingBox(),rect)
  }
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?retain')
  await page.waitForFunction(()=>worldTest.state()?.lighting?.hour===6)
  assert.equal(await page.locator('[data-vb-world-time]').getAttribute('data-phase'),'Aube')
  assert.deepEqual(errors,[]);await page.close();console.log('DAYLIGHT PASS',width)
 }
}finally{await browser.close()}

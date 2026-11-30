import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
await mkdir('valebrume-test-results',{recursive:true})
try{
 for(const [width,height] of [[1200,900],[390,844]]){
  const mobile=width<500,page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?direction-test&loot-test&warrior')
  await page.waitForFunction(()=>worldTest.state()?.attackReady===true)
  const stage=page.locator('.ga-world-stage'),canvas=page.locator('[data-world-canvas]')
  await stage.scrollIntoViewIfNeeded()
  await page.waitForTimeout(3300)
  const before=await page.evaluate(()=>worldTest.save())
  // Only test fixture forces the existing RNG to award all drops.
  await page.evaluate(()=>{Math.random=()=>0})
  if(mobile)await page.locator('[data-world-aim]').tap();else{await canvas.focus();await page.keyboard.press('a')}
  await page.waitForFunction(()=>worldTest.state().loot.some(l=>l.items.some(d=>d.id==='moss_heart')),null,{timeout:8000})
  const pile=await page.evaluate(()=>worldTest.state().loot.find(l=>l.items.some(d=>d.id==='moss_heart')))
  assert.deepEqual(pile.items.map(d=>d.id),['gel','moss_guard','moss_heart','potion'])
  assert.equal((await page.evaluate(()=>worldTest.save())).coins,before.coins)
  await stage.screenshot({path:'valebrume-test-results/loot-ground-'+width+'.png'})
  await page.waitForFunction(()=>worldTest.state().attackReady===true)
  // Reload before collecting: the defeated monster and every unclaimed reward must survive.
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?retain')
  await page.waitForFunction(()=>worldTest.state()?.loot.some(l=>l.items.some(d=>d.id==='moss_heart')))
  assert.deepEqual((await page.evaluate(()=>worldTest.state().loot[0].items)),pile.items)
  await stage.scrollIntoViewIfNeeded()
  const take=async()=>{if(mobile){await page.locator('[data-world-collect-nearby]').tap();return}const q=await page.evaluate(l=>worldTest.project(l.x,l.y,.4),pile);await page.mouse.click(q.x,q.y)}
  for(let i=0;i<4;i++){
   await take()
   await page.waitForFunction(n=>{const s=worldTest.state();return n===0?s.loot.length===0:s.loot.length===1&&s.loot[0].items.length===n},3-i,{timeout:8000})
   if(i===2){await page.waitForFunction(()=>worldTest.state().pickupEffects.some(e=>e.id==='moss_heart'&&e.rarity===6));await stage.screenshot({path:'valebrume-test-results/loot-unique-'+width+'.png'})}
  }
  const after=await page.evaluate(()=>worldTest.save())
  assert.equal(after.coins,before.coins+pile.coins)
  assert.equal(after.kills,before.kills+1)
  assert.ok(after.valebrume.bag.some(e=>e.id==='moss_heart'))
  assert.ok(after.valebrume.discoveries.slime.moss_heart)
  assert.equal(await page.evaluate(()=>worldTest.state().loot.length),0)
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?retain')
  await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed)
  assert.ok((await page.evaluate(()=>worldTest.save())).valebrume.bag.some(e=>e.id==='moss_heart'))
  assert.deepEqual(errors,[]);await page.close();console.log('LOOT PASS',width)
 }
}finally{await browser.close()}

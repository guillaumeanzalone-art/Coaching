import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {DUNGEON_IDS} from '../src/rpg-world-dungeon.js'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swshader']})
await mkdir('valebrume-test-results',{recursive:true})
const url='http://127.0.0.1:4173/tests/valebrume-browser.html'
try{
 for(const [width,height] of [[1200,900],[390,844]]){
  const mobile=width<500,page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const state=()=>page.evaluate(()=>worldTest.state())
  const save=()=>page.evaluate(()=>worldTest.save())
  const ground=async(x,y,z=.4)=>{const q=await page.evaluate(([x,y,z])=>worldTest.project(x,y,z),[x,y,z]);if(mobile)await page.touchscreen.tap(q.x,q.y);else await page.mouse.click(q.x,q.y)}
  const reloadAt=async(x,y,lastEnemy=false)=>{
   await page.evaluate(({x,y,lastEnemy})=>{
    window.disposeWorld();const s=worldTest.save()
    s.x=x;s.y=y
    if(lastEnemy){const m=s.valebrume.ecology.maps[s.region];const a=m.actors.at(-1);Object.assign(a,{x:11,y:13,drawX:11,drawY:13,homeX:11,homeY:13,hp:1});m.actors=[a]}
    localStorage.setItem('ga-world-beta-v1:browser-test',JSON.stringify(s))
   },{x,y,lastEnemy})
   await page.goto(url+'?retain');await page.waitForFunction(()=>worldTest.state()?.attackReady===true)
   await page.locator('.ga-world-stage').scrollIntoViewIfNeeded()
  }
  await page.goto(url+'?dungeon-test')
  await page.waitForFunction(()=>worldTest.state()?.attackReady===true)
  await page.locator('.ga-world-stage').scrollIntoViewIfNeeded()
  await ground(11,17)
  await page.waitForFunction(id=>worldTest.state().player.region===id,DUNGEON_IDS[0])
  const base=await save()
  assert.equal((await state()).mobs.length,3)
  await page.locator('.ga-world-stage').screenshot({path:'valebrume-test-results/dungeon-entry-'+width+'.png'})
  await reloadAt(20,10);await ground(21,10,0)
  await page.waitForTimeout(700);assert.equal((await state()).player.region,DUNGEON_IDS[0])
  for(const [i,id] of DUNGEON_IDS.entries()){
   assert.equal((await state()).player.region,id)
   assert.equal((await state()).mobs.length,i===2?1:3)
   // Test fixture positions the last remaining foe near the hero to exercise a real attack and clear.
   await reloadAt(10,12,true)
   assert.equal((await state()).mobs.length,1)
   if(mobile)await page.locator('[data-world-aim]').tap();else{await page.locator('[data-world-canvas]').focus();await page.keyboard.press('a')}
   await page.waitForFunction(id=>worldTest.save().valebrume.dungeon.cleared.includes(id),id)
   assert.equal((await state()).mobs.length,0)
   await page.locator('.ga-world-stage').screenshot({path:'valebrume-test-results/dungeon-clear-'+i+'-'+width+'.png'})
   await reloadAt(20,10)
   await ground(21,10)
   await page.waitForFunction(next=>worldTest.state().player.region===next,DUNGEON_IDS[i+1]||'ruins')
  }
  const done=await save()
  assert.equal(done.valebrume.dungeon.completions,1)
  assert.equal(done.xp,base.xp+250);assert.equal(done.coins,base.coins+80)
  assert.equal(done.valebrume.bag.filter(e=>e.id==='arkane_seal').length,1)
  assert.equal(done.valebrume.dungeon.active,false)
  await ground(11,17)
  await page.waitForFunction(id=>worldTest.state().player.region===id,DUNGEON_IDS[0])
  assert.equal((await state()).mobs.length,3)
  assert.equal((await save()).valebrume.dungeon.completions,1)
  assert.deepEqual(errors,[]);await page.close();console.log('DUNGEON PASS',width)
 }
}finally{await browser.close()}

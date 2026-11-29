import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
await mkdir('valebrume-test-results',{recursive:true})
try{
 for(const [role,width,height] of [['archer',1200,900],['warrior',1200,900],['archer',390,844]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<500,isMobile:width<500})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?quest-test&'+role)
  await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed)
  await page.waitForTimeout(3000)
  const canvas=page.locator('[data-world-canvas]'),rect=await canvas.boundingBox()
  const tap=async loc=>width<500?loc.tap():loc.click()
  await tap(page.locator('[data-vb-tab="inventory"]'))
  await tap(page.locator('[data-vb-equip="coat"]'))
  if(role==='archer')await tap(page.locator('[data-vb-equip="recurve"]'))
  await tap(page.locator('[data-vb-close]'))
  await page.screenshot({path:'valebrume-test-results/actor-'+role+'-'+width+'.png'})
  const pixelChecks=await page.evaluate(async()=>{
   const {makeActorFrame}=await import('/src/rpg-world-actors.js')
   const {ACTOR_ACTIONS}=await import('/src/rpg-world-actor-art.js')
   const out=[]
   for(let dir=0;dir<8;dir++)for(const [action,count] of ACTOR_ACTIONS)for(let step=0;step<count;step++){
    const frame=(r,a)=>makeActorFrame(r,dir,step,action,a).toDataURL()
    const wood=frame('archer',{weapon:'bow-wood'}),bow=frame('archer',{weapon:'bow-recurve'})
    out.push(wood!==bow&&bow!==frame('archer',{weapon:'bow-recurve',armor:'travel-coat'})&&frame('warrior',{weapon:'sword'})!==frame('archer',{weapon:'bow-wood'}))
   }
   return out
  })
  assert.equal(pixelChecks.length,80);assert.ok(pixelChecks.every(Boolean))
  await tap(page.locator('[data-vb-tab="quests"]'))
  assert.match(await page.locator('[data-vb-panel]').textContent(),/Parle à Maëlle/)
  assert.deepEqual(await canvas.boundingBox(),rect)
  await tap(page.locator('[data-vb-pin-quest]'))
  assert.ok(await page.locator('[data-world-quest]').isHidden())
  await tap(page.locator('[data-vb-pin-quest]'))
  await tap(page.locator('[data-vb-close]'))
  // NPC click at the projected head; if outside the viewport, approach via normal ground clicks.
  async function guide(){
   const q=await page.evaluate(()=>worldTest.project(12,7,.75))
   await page.mouse.click(q.x,q.y)
  }
  if(width>=500&&role==='archer'){
   await page.waitForFunction(()=>worldTest.state().questMarkers.some(m=>m.npc==='guide'&&m.mark==='!'))
   await guide()
   await page.waitForFunction(()=>worldTest.save().quest===1,null,{timeout:10000})
   await tap(page.locator('[data-vb-tab="quests"]'))
   assert.match(await page.locator('[data-vb-quest-objective]').textContent(),/0\/3/)
   await tap(page.locator('[data-vb-close]'))
   for(let n=1;n<=3;n++){
    await tap(page.locator('.ga-world-hotbar [data-world-attack]'))
    await page.waitForFunction(n=>worldTest.save().kills>=n,n,{timeout:12000})
   }
   await page.waitForFunction(()=>worldTest.state().questMarkers.some(m=>m.npc==='guide'&&m.mark==='?'))
   await tap(page.locator('[data-vb-tab="quests"]'))
   assert.match(await page.locator('[data-vb-quest-objective]').textContent(),/Retourner voir Maëlle/)
   await tap(page.locator('[data-vb-close]'))
   await guide()
   await page.waitForFunction(()=>worldTest.save().quest===2,null,{timeout:10000})
   await tap(page.locator('[data-vb-tab="quests"]'))
   assert.match(await page.locator('[data-vb-panel]').textContent(),/Récompenses obtenues : 100 XP · 40 or · 3 potions/)
   await page.screenshot({path:'valebrume-test-results/quest-completed.png'})
   await tap(page.locator('[data-vb-close]'))
  }
  if(width>=500&&role==='warrior'){
   await tap(page.locator('[data-move="1,-1"]'))
   await page.waitForFunction(()=>worldTest.state().player.x===13&&worldTest.state().player.y===7)
   await tap(page.locator('[data-move="-1,1"]'))
   await page.waitForFunction(()=>worldTest.state().player.x===12&&worldTest.state().player.y===8)
   await tap(page.locator('.ga-world-hotbar [data-world-attack]'))
   await page.waitForFunction(()=>worldTest.state().player.attackStarted>0)
   await page.screenshot({path:'valebrume-test-results/warrior-attack.png'})
  }
  const saved=await page.evaluate(()=>worldTest.save().valebrume.equipped)
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?retain')
  await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed)
  assert.deepEqual(await page.evaluate(()=>worldTest.save().valebrume.equipped),saved)
  assert.deepEqual(errors,[])
  console.log('ACTOR QUEST PASS',role,width)
  await page.close()
 }
}finally{await browser.close()}

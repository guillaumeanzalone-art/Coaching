import {openWorldTab} from './valebrume-menu-helpers.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
await mkdir('valebrume-test-results',{recursive:true})
const url='http://127.0.0.1:4173/tests/valebrume-browser.html'
try{
 for(const [width,height] of [[1200,900],[390,844]]){
  const mobile=width<500,page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  const tap=async loc=>mobile?loc.tap():loc.click()
  await page.goto(url+'?boss-hud-test')
  await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed)
  await page.waitForFunction(()=>worldTest.state().monsterLabels.some(m=>m.rank==='mini')&&worldTest.state().monsterLabels.some(m=>m.rank==='boss')&&worldTest.state().monsterLabels.some(m=>m.rank==='summon'),null,{timeout:15000})
  assert.equal(await page.evaluate(()=>worldTest.state().monsterLabels.filter(m=>m.health).length),0)
  await page.locator('.ga-world-stage').scrollIntoViewIfNeeded();await tap(page.locator('[data-world-aim]'))
  await page.waitForFunction(()=>worldTest.state().monsterLabels.some(m=>m.health?.numeric&&m.health.hp<m.health.max),null,{timeout:10000})
  const health=await page.evaluate(()=>{const s=worldTest.state(),l=s.monsterLabels.find(m=>m.health?.numeric),a=s.mobs.find(m=>m.id===l.id);return {hp:l.health.hp,actual:a.hp,max:l.health.max,actualMax:a.maxHp}})
  assert.equal(health.hp,health.actual);assert.equal(health.max,health.actualMax)
  await page.locator('.ga-world-stage').screenshot({path:'valebrume-test-results/boss-hud-'+width+'.png'})
  const old=await page.evaluate(()=>worldTest.save().valebrume.ecology.maps.town.actors.filter(a=>a.eventBoss).map(a=>a.id).sort())
  await page.goto(url+'?retain')
  await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed)
  assert.deepEqual(await page.evaluate(()=>worldTest.state().player.valebrume.ecology.maps.town.actors.filter(a=>a.eventBoss).map(a=>a.id).sort()),old)
  await page.goto(url+'?network-test')
  await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed)
  await page.locator('.ga-world-stage').scrollIntoViewIfNeeded()
  const canvas=page.locator('[data-world-canvas]'),rect=await canvas.evaluate(e=>({width:e.clientWidth,height:e.clientHeight,x:e.offsetLeft,y:e.offsetTop}))
  const scene=()=>page.evaluate(()=>{const p=worldTest.state().player;return [p.x,p.y,p.drawX,p.drawY,p.attackStarted]})
  const before=await scene()
  await openWorldTab(page,'world',tap)
  const panel=page.locator('[data-vb-panel]')
  assert.equal(await panel.locator('[data-world-node]').count(),21)
  assert.equal(await panel.locator('[data-world-link]').count(),28)
  assert.equal(await panel.locator('[data-world-current]').getAttribute('data-world-node'),'town')
  assert.deepEqual(await canvas.evaluate(e=>({width:e.clientWidth,height:e.clientHeight,x:e.offsetLeft,y:e.offsetTop})),rect)
  assert.deepEqual(await scene(),before)
  await page.locator('.ga-world-stage').screenshot({path:'valebrume-test-results/world-map-'+width+'.png'})
  await tap(panel.locator('[data-vb-close]'))
  async function travel(to){
   for(let attempt=0;attempt<35;attempt++){
    const target=await page.evaluate(async to=>{
     const s=worldTest.state(),p=s.player
     if(p.region===to)return {done:true}
     const {worldRegion}=await import('/src/rpg-world-zones.js'),{findWorldPath}=await import('/src/rpg-world.js')
     const exit=worldRegion(p.region).portals.find(e=>e.to===to);if(!exit)return {error:'missing exit '+p.region+' '+to}
     const r=document.querySelector('[data-world-canvas]').getBoundingClientRect()
     const candidates=Math.hypot(exit.x-p.x,exit.y-p.y)<=1.2?[exit]:findWorldPath(p,exit,p.region).slice(0,4).reverse()
     for(const c of candidates){
      const q=worldTest.project(c.x,c.y,c.x===exit.x&&c.y===exit.y?.45:0)
      if(q.x>=r.left+5&&q.x<=r.right-5&&q.y>=r.top+5&&q.y<=r.bottom-5&&document.elementFromPoint(q.x,q.y)?.matches('[data-world-canvas]'))return {q,x:p.x,y:p.y,region:p.region}
     }
     return {error:'no reachable ground click '+p.region+' '+p.x+','+p.y}
    },to)
    if(target.done)return
    assert.ok(target.q,target.error)
    if(mobile)await page.touchscreen.tap(target.q.x,target.q.y);else await page.mouse.click(target.q.x,target.q.y)
    await page.waitForTimeout(350)
    await page.waitForFunction(()=>worldTest.state().route.length===0,null,{timeout:15000})
   }
   assert.fail('did not reach '+to)
  }
  await travel('capital')
  assert.equal(await page.evaluate(()=>worldTest.state().mobs.length),0)
  assert.deepEqual(await page.evaluate(()=>worldTest.state().view.loadedMaps),['capital'])
  await page.locator('.ga-world-stage').screenshot({path:'valebrume-test-results/capital-'+width+'.png'})
  await travel('fields')
  await travel('town')
  await openWorldTab(page,'world',tap)
  assert.equal(await panel.locator('[data-world-node][data-discovered="true"]').count(),3)
  await tap(panel.locator('[data-vb-close]'))
  assert.deepEqual(await canvas.evaluate(e=>({width:e.clientWidth,height:e.clientHeight,x:e.offsetLeft,y:e.offsetTop})),rect)
  assert.deepEqual(errors,[])
  console.log('WORLD NETWORK BROWSER PASS',width,JSON.stringify(health))
  await page.close()
 }
}finally{await browser.close()}

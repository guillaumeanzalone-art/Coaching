import {openWorldTab} from './valebrume-menu-helpers.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
await mkdir('valebrume-test-results',{recursive:true})
const url='http://127.0.0.1:4173/tests/valebrume-browser.html?prairie-test'
const full=process.argv.includes('--full')
let clicks=0,walkingMs=0
try{
 for(const [width,height] of full?[[1200,900]]:[[1200,900],[390,844]]){
  const mobile=width<500,page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const tap=async loc=>mobile?loc.tap():loc.click()
  const goto=async(q='')=>{await page.goto(url+q);await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed&&worldTest.state()?.view.sectors?.length)}
  const state=()=>page.evaluate(()=>{const s=worldTest.state(),p=s.player;return {x:p.x,y:p.y,drawX:p.drawX,drawY:p.drawY,region:p.region,route:s.route.length,sectors:s.view.sectors,visible:s.view.visibleSectors,attack:p.attackStarted,ids:s.mobs.map(m=>m.id).sort()}})
  const click=async q=>mobile?page.touchscreen.tap(q.x,q.y):page.mouse.click(q.x,q.y)
  const scale=()=>page.evaluate(()=>{const p=worldTest.state().player,a=worldTest.project(p.drawX,p.drawY),b=worldTest.project(p.drawX,p.drawY,1.52);return a.y-b.y})
  const screenshot=async tag=>page.locator('.ga-world-stage').screenshot({path:'valebrume-test-results/prairie-'+width+'-'+tag+'.png'})
  async function travel(x,y,region='town',portal=false){
   for(let i=0;i<240;i++){
    const s=await state();if(s.region!==region){if(portal)return s;throw Error('Unexpected region '+s.region)}if(!portal&&s.x===x&&s.y===y&&s.route===0)return s
    const target=await page.evaluate(async({x,y,portal})=>{
      const s=worldTest.state(),p=s.player,{findWorldPath}=await import('/src/rpg-world.js')
      const route=findWorldPath(p,{x,y},p.region),c=document.querySelector('[data-world-canvas]'),r=c.getBoundingClientRect()
      const candidates=(portal&&Math.hypot(x-p.x,y-p.y)<=1.5?[{x,y,portal:true}]:route.slice(0,6).reverse().map(a=>({...a,portal:portal&&a.x===x&&a.y===y})))
      for(const v of candidates){const q=worldTest.project(v.x,v.y,v.portal?.45:0);if(q.x>r.left+3&&q.x<r.right-3&&q.y>r.top+3&&q.y<r.bottom-3&&document.elementFromPoint(q.x,q.y)===c)return {q,cell:[v.x,v.y]}}
      return {error:'No visible ground point '+p.x+','+p.y+' toward '+x+','+y,route:route.length}
    },{x,y,portal})
    assert.ok(target.q,JSON.stringify(target));const started=Date.now();await click(target.q);clicks++;await page.waitForTimeout(120)
    try{await page.waitForFunction(()=>worldTest.state().route.length===0,null,{timeout:15000})}
    catch(e){await screenshot('travel-timeout-'+x+'-'+y);console.error('PRAIRIE TRAVEL DIAGNOSTIC',JSON.stringify({goal:{x,y,region,portal},clicked:target,state:await state(),errors}));throw e}
    walkingMs+=Date.now()-started
    await page.waitForTimeout(70)
   }
   assert.fail('Travel timeout '+x+','+y)
  }
  await goto()
  const startScale=await scale(),stage=await page.locator('.ga-world-stage').boundingBox(),initial=await state()
  if(full){
   const route=await page.evaluate(async()=>{const {MAIN_ROAD}=await import('/src/rpg-world-prairie.js');return MAIN_ROAD.slice(1)})
   const start=Date.now()
   for(const [x,y] of route.slice(0,-1)){await travel(x,y);assert.equal((await state()).region,'town')}
   await travel(...route.at(-1),'town',true)
   assert.equal((await state()).region,'forest');console.log('PRAIRIE FULL REAL BROWSER elapsed seconds',((Date.now()-start)/1000).toFixed(1),'moving intervals', (walkingMs/1000).toFixed(1),'clicks',clicks)
   await travel(1,10,'forest',true);assert.equal((await state()).region,'town')
   await screenshot('return');continue
  }
  await screenshot('village')
  await openWorldTab(page,'inventory',tap);assert.deepEqual(await page.locator('.ga-world-stage').boundingBox(),stage)
  await tap(page.locator('[data-vb-close]'))
  await page.waitForFunction(()=>worldTest.state().attackReady)
  if(mobile)await tap(page.locator('.ga-world-manual-attack'));else {await page.locator('[data-world-canvas]').focus();await page.keyboard.press('a')}
  await page.waitForFunction(()=>worldTest.state().player.attackStarted>0)
  assert.equal((await state()).route,0)
  await goto('&river');const west=await state(),riverScale=await scale()
  assert.ok(Math.abs(riverScale-startScale)<1e-6)
  await screenshot('bridge-west');await travel(291,54)
  const east=await state();assert.equal(east.region,'town');assert.deepEqual(east.ids,west.ids)
  assert.ok(east.sectors.length<=25);assert.ok(east.visible.length>0&&east.visible.length<east.sectors.length)
  await screenshot('bridge-east')
  await travel(297,92);await screenshot('ford-east');await travel(274,92);await screenshot('ford-west')
  assert.equal((await state()).region,'town');assert.deepEqual((await state()).ids,west.ids)
  const before=await state();await page.reload();await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed)
  // ?prairie-test resets fixtures, so use a normal reload URL that retains the saved world instead.
  await goto('&orchard');const orchard=await state()
  assert.ok(orchard.ids.filter(id=>id.startsWith('slime#')).length>=5);await screenshot('orchard')
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?retain');await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed&&worldTest.state().view.sectors?.length)
  assert.deepEqual((await state()).ids,orchard.ids);assert.equal((await state()).x,orchard.x);assert.equal((await state()).y,orchard.y)
  await goto('&exit');await travel(543,70,'town',true);assert.equal((await state()).region,'forest')
  await travel(1,10,'forest',true);assert.equal((await state()).region,'town');assert.equal((await state()).x,542)
  assert.deepEqual(errors,[]);console.log('PRAIRIE CHECKPOINTS PASS',width,JSON.stringify({bridge:east.x,ford:before.x,scale:riverScale,sectors:east.sectors.length,visible:east.visible.length}))
  await page.close()
 }
}finally{await browser.close()}

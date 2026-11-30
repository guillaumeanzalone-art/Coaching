import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
await mkdir('valebrume-test-results',{recursive:true})
try{
 for(const [width,height,role] of [[1200,900,'warrior'],[390,844,'archer'],[320,568,'warrior']]){
  const mobile=width<500,page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const tap=loc=>mobile?loc.tap():loc.click()
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?quest-test&'+role)
  await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed)
  await page.locator('.ga-world-stage').scrollIntoViewIfNeeded()
  await page.waitForTimeout(3300)
  const stage=page.locator('.ga-world-stage'),canvas=page.locator('[data-world-canvas]'),toggle=page.locator('[data-vb-journal-toggle]'),body=page.locator('[data-vb-journal-body]')
  const rect=await canvas.evaluate(e=>({width:e.clientWidth,height:e.clientHeight,x:e.offsetLeft,y:e.offsetTop}))
  assert.equal(await body.isVisible(),false)
  const info=await page.evaluate(()=>{
   const {player:p}=worldTest.state(),read=s=>document.querySelector(s).textContent,portrait=document.querySelector('[data-vb-hud-portrait]'),pixels=portrait.getContext('2d').getImageData(0,0,44,44).data
   return {name:read('[data-world-name]'),hp:read('[data-world-hp]'),sp:read('[data-world-sp]'),coins:read('[data-world-coins]'),class:read('[data-world-level]'),expected:[p.hp+' / '+p.maxHp,p.sp+' / '+p.maxSp,String(p.coins)],hasPortrait:pixels.some((n,i)=>i%4===3&&n>0),gaugeCount:document.querySelectorAll('.vb-hud-track[role=progressbar]').length}
  })
  assert.equal(info.name,'Anzalone');assert.deepEqual([info.hp,info.sp,info.coins],info.expected);assert.equal(info.class,role==='warrior'?'Guerrier':'Archer');assert.ok(info.hasPortrait);assert.equal(info.gaugeCount,3)
  const geometry=await page.evaluate(()=>{
   const s=document.querySelector('.ga-world-stage').getBoundingClientRect(),l=document.querySelector('.vb-hud-left').getBoundingClientRect(),r=document.querySelector('.vb-hud-right').getBoundingClientRect(),inside=a=>a.left>=s.left&&a.right<=s.right&&a.top>=s.top&&a.bottom<=s.bottom
   return inside(l)&&inside(r)&&l.right<=r.left
  })
  assert.ok(geometry)
  await stage.screenshot({path:'valebrume-test-results/hud-refresh-'+width+'.png'})
  const state=()=>page.evaluate(()=>{const {player:p,route}=worldTest.state();return [p.drawX,p.drawY,p.face,p.attackStarted,route.length]})
  const before=await state()
  await tap(toggle);await body.waitFor({state:'visible'})
  assert.equal(await toggle.getAttribute('aria-expanded'),'true');assert.equal(await page.locator('[data-vb-journal-count]').isVisible(),false)
  assert.deepEqual(await canvas.evaluate(e=>({width:e.clientWidth,height:e.clientHeight,x:e.offsetLeft,y:e.offsetTop})),rect);assert.deepEqual(await state(),before)
  await stage.screenshot({path:'valebrume-test-results/hud-journal-'+width+'.png'})
  await page.keyboard.press('Escape');await body.waitFor({state:'hidden'})
  await tap(toggle);await body.waitFor({state:'visible'});await tap(toggle);await body.waitFor({state:'hidden'})
  assert.deepEqual(await state(),before);assert.deepEqual(await canvas.evaluate(e=>({width:e.clientWidth,height:e.clientHeight,x:e.offsetLeft,y:e.offsetTop})),rect);assert.deepEqual(errors,[])
  await page.close();console.log('HUD REFRESH PASS',width,role)
 }
}finally{await browser.close()}

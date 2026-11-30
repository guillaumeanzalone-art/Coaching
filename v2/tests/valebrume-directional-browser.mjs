import {openWorldTab} from './valebrume-menu-helpers.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
await mkdir('valebrume-test-results',{recursive:true})
const url='http://127.0.0.1:4173/tests/valebrume-browser.html?direction-test'
try{
 for(const [width,height,role] of [[1200,900,'warrior'],[1200,900,'archer'],[390,844,'warrior'],[390,844,'archer']]){
  const mobile=width<500,page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const tap=async loc=>mobile?loc.tap():loc.click()
  const ready=()=>page.waitForFunction(()=>worldTest.state()?.attackReady===true)
  const attack=async()=>{await ready();if(mobile)await tap(page.locator('.ga-world-manual-attack'));else {await page.locator('[data-world-canvas]').focus();await page.keyboard.press('a')}}
  const state=()=>page.evaluate(()=>{const s=worldTest.state(),p=s.player;return {x:p.drawX,y:p.drawY,face:p.face,started:p.attackStarted,route:s.route.length,hp:s.mobs.find(m=>m.name==='Mousselet cible')?.hp,other:s.mobs.find(m=>m.name==='Mousselet arrière')?.hp,shots:s.projectiles.length}})
  const ground=async(x,y,z=0)=>{const q=await page.evaluate(([x,y,z])=>worldTest.project(x,y,z),[x,y,z]);if(mobile)await page.touchscreen.tap(q.x,q.y);else await page.mouse.click(q.x,q.y)}
  await page.goto(url+'&'+role)
  await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed)
  const start=await state()
  await ground(11,13,.55)
  await page.waitForTimeout(800)
  assert.deepEqual(await state(),start,'monster click neither moves nor attacks')
  await attack()
  await page.waitForFunction(()=>worldTest.state().player.attackStarted>0,null,{timeout:8000})
  const first=await state()
  assert.equal(first.face,start.face)
  if(!mobile){await page.keyboard.press('a');await page.keyboard.press('a')}
  await page.waitForFunction(()=>worldTest.state().mobs.find(m=>m.name==='Mousselet cible').hp<500,null,{timeout:8000})
  await page.locator('.ga-world-stage').screenshot({path:'valebrume-test-results/combat-impact-'+role+'-'+width+'.png',timeout:8000})
  await page.waitForTimeout(700)
  const hit=await state()
  console.log('HIT PASS',role,width,hit.hp)
  assert.equal(hit.started,first.started,'no queued attacks');assert.equal(hit.other,500,'only first contact');assert.equal(hit.x,start.x);assert.equal(hit.y,start.y)
  assert.equal(await page.evaluate(()=>worldTest.state().monsterLabels.find(m=>m.health?.numeric)?.health.hp),hit.hp)
  await page.locator('.ga-world-stage').screenshot({path:'valebrume-test-results/directional-'+role+'-'+width+'.png'})
  // A left-facing movement takes the hero out of the original firing line.
  if(mobile){
   const b=await page.locator('[data-world-move-stick]').boundingBox(),cx=b.x+b.width/2,cy=b.y+b.height/2,cdp=await page.context().newCDPSession(page)
   const d=await page.evaluate(()=>{const p=worldTest.state().player,a=worldTest.project(p.drawX,p.drawY),b=worldTest.project(p.drawX-1,p.drawY+1),n=Math.hypot(b.x-a.x,b.y-a.y);return {x:(b.x-a.x)/n,y:(b.y-a.y)/n}})
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]})
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+d.x*25,y:cy+d.y*25,id:1}]})
   try{await page.waitForFunction(()=>worldTest.state().player.face===2)}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}
  }else await page.keyboard.press('ArrowLeft')
  await page.waitForFunction(()=>worldTest.state().route.length===0&&worldTest.state().player.face===2)
  const turned=await state()
  assert.equal(turned.face,2)
  await attack();await page.waitForFunction(t=>worldTest.state().player.attackStarted>t,hit.started);await page.waitForTimeout(800)
  const miss=await state();assert.equal(miss.hp,hit.hp);assert.equal(miss.other,500);assert.equal(miss.face,2)
  // Hold keyboard key past cooldown; repeated keydown must never queue another strike.
  if(!mobile){
   await ready();await page.keyboard.down('a');await page.waitForFunction(t=>worldTest.state().player.attackStarted>t,miss.started)
   const held=await state();await page.waitForTimeout(800);await page.keyboard.down('a');await page.waitForTimeout(800);await page.keyboard.up('a')
   assert.equal((await state()).started,held.started)
  }
  await openWorldTab(page,'inventory',tap);const opened=await state()
  await page.keyboard.press('a');await page.waitForTimeout(250);assert.equal((await state()).started,opened.started)
  await tap(page.locator('[data-vb-close]'))
  await page.evaluate(()=>{const i=document.createElement('input');i.id='typing-test';document.body.append(i);i.focus()})
  await page.keyboard.press('a');assert.equal(await page.locator('#typing-test').inputValue(),'a');assert.equal((await state()).started,opened.started)
  await page.evaluate(()=>{document.querySelector('#typing-test').remove();document.querySelector('[data-world-canvas]').focus()})
  // A distant terrain command is interrupted immediately, without snapping the rendered position.
  await ready()
  await ground(11,16)
  await page.waitForFunction(()=>worldTest.state().route.length>0)
  await attack()
  await page.waitForFunction(t=>worldTest.state().player.attackStarted>t,opened.started,{timeout:8000})
  const stopped=await state();assert.equal(stopped.route,0)
  await page.waitForTimeout(900);const still=await state();assert.equal(still.route,0);assert.equal(still.x,stopped.x);assert.equal(still.y,stopped.y)
  console.log('MOVEMENT AND MISS PASS',role,width)
  await page.goto(url+'&'+role+'&wall')
  await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed)
  await page.locator('[data-world-canvas]').focus()
  const wall=await state();await attack()
  await page.waitForFunction(()=>worldTest.state().player.attackStarted>0)
  await page.waitForTimeout(950)
  assert.equal((await state()).hp,wall.hp,'solid corner blocks damage')
  assert.deepEqual(errors,[])
  console.log('DIRECTIONAL UI PASS',role,width,'hp',hit.hp,'wall',wall.hp)
  await page.close()
 }
}finally{await browser.close()}

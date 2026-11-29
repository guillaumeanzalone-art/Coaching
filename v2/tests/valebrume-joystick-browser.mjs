import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1200,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?aim-test')
  await page.waitForFunction(()=>worldTest.state()?.attackReady)
  const stick=page.locator('[data-world-aim]'),box=await stick.boundingBox(),cx=box.x+box.width/2,cy=box.y+box.height/2
  const cdp=mobile?await page.context().newCDPSession(page):null
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y,id:1}]})
  const down=async()=>{if(mobile)await touch('touchStart',cx,cy);else{await page.mouse.move(cx,cy);await page.mouse.down()}}
  const move=async(x,y)=>mobile?touch('touchMove',x,y):page.mouse.move(x,y,{steps:3})
  const up=async()=>mobile?touch('touchEnd'):page.mouse.up()
  const state=()=>page.evaluate(()=>{const s=worldTest.state(),p=s.player;return {x:p.drawX,y:p.drawY,aim:p.aim,face:p.face,started:p.attackStarted,hp:s.mobs.find(m=>m.name==='Cible oblique').hp,route:s.route.length}})
  const start=await state(),dir=await page.evaluate(()=>{const a=worldTest.project(11,11),b=worldTest.project(14,12),n=Math.hypot(b.x-a.x,b.y-a.y);return {x:(b.x-a.x)/n,y:(b.y-a.y)/n}})
  await down();await move(cx+dir.x*28,cy+dir.y*28)
  await page.waitForFunction(()=>Math.abs(worldTest.state().player.aim.x-3/Math.sqrt(10))<.04&&Math.abs(worldTest.state().player.aim.y-1/Math.sqrt(10))<.04)
  const aimed=await state();assert.equal(aimed.started,start.started);assert.equal(aimed.hp,500);assert.equal(aimed.x,start.x);assert.equal(aimed.y,start.y)
  await page.waitForTimeout(800);assert.equal((await state()).started,start.started)
  await up();await page.waitForFunction(()=>worldTest.state().mobs.find(m=>m.name==='Cible oblique').hp<500,null,{timeout:8000})
  const hit=await state();assert.equal(hit.x,start.x);assert.equal(hit.y,start.y)
  await page.waitForFunction(()=>worldTest.state().attackReady)
  await down();await move(cx-dir.x*28,cy-dir.y*28);await up()
  await page.waitForFunction(t=>worldTest.state().player.attackStarted>t,hit.started)
  await page.waitForTimeout(800);assert.equal((await state()).hp,hit.hp)
  await page.waitForFunction(()=>worldTest.state().attackReady)
  const beforeCancel=await state();await down();await move(cx+28,cy)
  if(mobile)await touch('touchCancel');else{await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await up()}
  await page.waitForTimeout(500);assert.equal((await state()).started,beforeCancel.started)
  assert.deepEqual(errors,[]);console.log('JOYSTICK PASS',mobile?'mobile':'desktop',JSON.stringify({angle:aimed.aim,hp:hit.hp}))
  await page.close()
 }
}finally{await browser.close()}

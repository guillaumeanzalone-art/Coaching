import {openWorldTab} from './valebrume-menu-helpers.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
await mkdir('valebrume-test-results',{recursive:true})
try{
 for(const [name,width,height,mobile] of [['desktop',1200,900,false],['mobile',390,844,true],['small-mobile',320,568,true]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?forge-test')
  await page.waitForFunction(()=>worldTest.state()?.player.valebrume.classConfirmed)
  await page.locator('[data-world-canvas]').scrollIntoViewIfNeeded()
  await page.waitForTimeout(3200)
  const read=()=>page.evaluate(()=>{
   const c=document.querySelector('[data-world-canvas]'),stage=c.parentElement,r=c.getBoundingClientRect(),s=stage.getBoundingClientRect(),p=worldTest.state().player,q=worldTest.project(p.drawX,p.drawY)
   return {canvas:[r.x,r.y,r.width,r.height,c.width,c.height],stage:[s.x,s.y,s.width,s.height],player:[p.x,p.y,p.drawX,p.drawY],screen:[q.x,q.y].map(n=>Math.round(n*100)/100),attack:p.attackStarted,route:worldTest.state().route?.length||0,scroll:[scrollX,scrollY]}
  })
  const baseline=await read()
  const click=async loc=>mobile?loc.tap():loc.click()
  for(const tab of ['inventory','bestiary','forge','skills','farm','quests']){
   await openWorldTab(page,tab,click)
   const panel=page.locator('[data-vb-panel]')
   await panel.waitFor({state:'visible'})
   const geometry=await page.evaluate(()=>{
    const stage=document.querySelector('.ga-world-stage'),hud=document.querySelector('[data-world-hud]'),panel=document.querySelector('[data-vb-panel]'),dock=document.querySelector('.ga-world-dock')
    const r=stage.getBoundingClientRect(),contains=el=>{const q=el.getBoundingClientRect();return q.left>=r.left-.5&&q.right<=r.right+.5&&q.top>=r.top-.5&&q.bottom<=r.bottom+.5}
    return {nested:stage.contains(hud)&&hud.contains(panel)&&hud.contains(dock),absolute:getComputedStyle(hud).position==='absolute',panel:contains(panel),dock:contains(dock),buttons:[...dock.querySelectorAll('button')].filter(b=>b.getClientRects().length).every(contains),scroll:getComputedStyle(panel.querySelector('.vb-panel-content')).overflowY,leaks:[...document.querySelectorAll('[data-vb-nav],[data-vb-panel],[data-vb-choice],[data-world-dialog]')].some(el=>!hud.contains(el))}
   })
   assert.deepEqual(geometry,{nested:true,absolute:true,panel:true,dock:true,buttons:true,scroll:'auto',leaks:false},name+' '+tab)
   assert.deepEqual(await read(),baseline,name+' open '+tab)
   // A click and wheel over the actual panel, then combat keyboard shortcuts while it is open.
   const body=panel.locator('.vb-panel-content'),b=await body.boundingBox()
   await click(panel.locator('.vb-panel-title strong'))
   await page.mouse.move(b.x+b.width/2,b.y+Math.min(25,b.height/2))
   await page.mouse.wheel(0,350)
   await page.keyboard.press('ArrowLeft');await page.keyboard.press('Space');await page.keyboard.press('1')
   await page.waitForTimeout(200)
   assert.deepEqual(await read(),baseline,name+' interaction '+tab)
   if(tab==='forge'){
    const scroll=await body.evaluate(el=>({top:el.scrollTop,max:el.scrollHeight-el.clientHeight}))
    if(scroll.max>0)assert.ok(scroll.top>0,name+' forge scrolls internally')
    await page.screenshot({path:'valebrume-test-results/hud-'+name+'-forge.png'})
   }
   if(tab==='bestiary')await page.keyboard.press('Escape')
   else await click(panel.locator('[data-vb-close]'))
   await panel.waitFor({state:'hidden'})
   assert.deepEqual(await read(),baseline,name+' close '+tab)
  }
  // Outside the windows the canvas remains the pointer target, without an invisible full-screen blocker.
  assert.ok(await page.evaluate(()=>{const c=document.querySelector('[data-world-canvas]'),r=c.getBoundingClientRect();return document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.48)===c}))
  assert.deepEqual(errors,[])
  console.log('HUD PASS',name,JSON.stringify(baseline))
  await page.close()
 }
}finally{await browser.close()}

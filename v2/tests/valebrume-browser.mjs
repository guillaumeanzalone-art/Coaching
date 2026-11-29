import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1200,height:900},deviceScaleFactor:1})
const errors=[];page.on('pageerror',e=>errors.push(e.message))
await mkdir('valebrume-test-results',{recursive:true})
try{
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html')
  await page.waitForFunction(()=>window.worldTest?.state()&&document.querySelector('[data-world-canvas]')?.width>300)
  await page.locator('[data-vb-class="warrior"]').click()
  await page.locator('[data-vb-confirm]').click()
  await page.waitForTimeout(900)
  assert.ok(await page.locator('[data-world-canvas]').evaluate(c=>!!c.getContext('webgl')))
  await page.screenshot({path:'valebrume-test-results/01-village.png'})
  async function clickGround(x,z,y=0){
    const p=await page.evaluate(([x,z,y])=>worldTest.project(x,z,y),[x,z,y])
    await page.mouse.click(p.x,p.y)
  }
  async function move(x,z){
    await clickGround(x,z)
    await page.waitForFunction(([x,z])=>{const p=worldTest.save();return p.x===x&&p.y===z},[x,z],{timeout:12000})
    await page.waitForTimeout(650)
  }
  // Start with Elya; the guide and existing quest remain accessible.
  await clickGround(9,12,.75)
  await page.waitForFunction(()=>document.querySelector('[data-world-journal]')?.textContent.includes('Elya :'),null,{timeout:8000})
  await move(11,11)
  const start=Date.now()
  // Cross the plaza around the fence to the well.
  await clickGround(14,9)
  await page.waitForFunction(()=>window.worldTest.state()?.destination?.x===14&&worldTest.state().destination.y===9,null,{timeout:4000})
  const path=await page.evaluate(()=>worldTest.state().route)
  assert.ok(path.length>1)
  assert.ok(path.every(p=>!(p.y===10&&(p.x===11||p.x===12||p.x===13))))
  await page.waitForFunction(()=>worldTest.save().x===14&&worldTest.save().y===9,null,{timeout:8000})
  await page.screenshot({path:'valebrume-test-results/02-puits.png'})
  // Click the actual monster sprite. The click starts approach and then auto-attack.
  const slime=await page.evaluate(()=>worldTest.state().mobs.find(m=>m.id==='slime'))
  await clickGround(slime.x,slime.y,.6)
  await page.waitForFunction(()=>worldTest.state().player.attackStarted>0,null,{timeout:10000})
  await page.waitForFunction(()=>worldTest.state().mobs.some(m=>m.id==='slime'&&m.hitAt>0&&m.hitAt-worldTest.state().player.attackStarted>=190),null,{timeout:6000})
  await page.screenshot({path:'valebrume-test-results/03-impact.png'})
  await page.waitForFunction(()=>worldTest.state().loot.length>0,null,{timeout:8000})
  const drop=await page.evaluate(()=>worldTest.state().loot[0])
  await page.waitForTimeout(420)
  await page.screenshot({path:'valebrume-test-results/04-butin-au-sol.png'})
  await clickGround(drop.x,drop.y,.3)
  await page.waitForFunction(()=>worldTest.save().coins>0,null,{timeout:8000})
  const elapsed=Date.now()-start
  assert.ok(elapsed<15000,'well → combat → loot took '+elapsed+'ms')
  await page.screenshot({path:'valebrume-test-results/05-butin.png'})
  console.log('Click-only scenario duration:',elapsed,'ms')
  // Keep the previous guide quest and verify saved local progression after remount.
  const before=await page.evaluate(()=>worldTest.save())
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?retain')
  await page.waitForFunction(()=>worldTest.state()?.player.coins>0)
  const after=await page.evaluate(()=>worldTest.state().player)
  assert.equal(after.coins,before.coins);assert.equal(after.xp,before.xp);assert.equal(after.kills,before.kills)
  // Mobile viewport: real touch events on existing direction pad and hotbar.
  const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true})
  mobile.on('pageerror',e=>errors.push(e.message))
  await mobile.goto('http://127.0.0.1:4173/tests/valebrume-browser.html')
  await mobile.waitForFunction(()=>worldTest.state()?.player)
  await mobile.locator('[data-vb-class="warrior"]').tap()
  await mobile.locator('[data-vb-confirm]').tap()
  await mobile.locator('[data-move="-1,1"]').tap()
  await mobile.waitForFunction(()=>worldTest.save().x===10&&worldTest.save().y===12,null,{timeout:8000})
  assert.ok(await mobile.locator('[data-world-skill]').isVisible())
  assert.ok(await mobile.locator('[data-world-home]').isVisible())
  await mobile.screenshot({path:'valebrume-test-results/06-mobile.png'})
  await mobile.close()
  // Compare actual WebGL pixels for two colored test sprites in front of / behind an opaque tree.
  const depth=await page.evaluate(async()=>{
    const {createWorld3D,projectWorld,cameraBasis}=await import('/src/rpg-world-3d.js')
    const c=document.createElement('canvas');c.style.cssText='width:400px;height:400px;position:fixed;left:0;top:0';document.body.appendChild(c)
    const s=createWorld3D(c,{drawActor:(g,x,y,{role})=>{g.fillStyle=role==='red'?'#ff0000':'#0000ff';g.fillRect(3,3,90,94)},trees:[[8,12]],cottages:[],regionTrees:()=>[]})
    const gl=c.getContext('webgl')
    function sample(x,z,role,now){
      s.render({player:{drawX:x,drawY:z,face:0,attackUntil:0},region:'town',actors:[],mobs:[],loot:[],portals:[],destination:null,now,role,walking:false})
      const p=projectWorld(cameraBasis(x,z,400,400),x,.85,z),rgba=new Uint8Array(4)
      gl.readPixels(Math.floor(p.x),399-Math.floor(p.y),1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
      return [...rgba]
    }
    const frontRed=sample(9,13,'red',100),frontBlue=sample(9,13,'blue',116)
    // Separate renderer to ensure camera snaps to the behind position.
    s.dispose();c.remove()
    const c2=document.createElement('canvas');c2.style.cssText='width:400px;height:400px;position:fixed;left:0;top:0';document.body.appendChild(c2)
    const s2=createWorld3D(c2,{drawActor:(g,x,y,{role})=>{g.fillStyle=role==='red'?'#ff0000':'#0000ff';g.fillRect(3,3,90,94)},trees:[[8,12]],cottages:[],regionTrees:()=>[]})
    const gl2=c2.getContext('webgl')
    function behind(role,now){
      s2.render({player:{drawX:7,drawY:11,face:0,attackUntil:0},region:'town',actors:[],mobs:[],loot:[],portals:[],destination:null,now,role,walking:false})
      const p=projectWorld(cameraBasis(7,11,400,400),7,.85,11),rgba=new Uint8Array(4)
      gl2.readPixels(Math.floor(p.x),399-Math.floor(p.y),1,1,gl2.RGBA,gl2.UNSIGNED_BYTE,rgba)
      return [...rgba]
    }
    const backRed=behind('red',100),backBlue=behind('blue',116)
    s2.dispose();c2.remove()
    return {frontRed,frontBlue,backRed,backBlue}
  })
  assert.notDeepEqual(depth.frontRed,depth.frontBlue,'visible foreground sprite changes the framebuffer')
  assert.deepEqual(depth.backRed,depth.backBlue,'tree depth hides sprite at tested rear pixel')
  assert.deepEqual(errors,[])
  console.log('Browser scenario OK:',await page.evaluate(()=>worldTest.save()),'Depth:',depth)
}finally{await browser.close()}

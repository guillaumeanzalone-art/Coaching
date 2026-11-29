import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1200,height:900},deviceScaleFactor:1})
const errors=[];page.on('pageerror',e=>errors.push(e.message))
await mkdir('valebrume-test-results',{recursive:true})
try{
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html')
  await page.waitForFunction(()=>window.worldTest&&document.querySelector('[data-world-canvas]')?.width>300)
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
  // Movement, camera follow, collision path around a real 3D tree.
  await move(9,13)
  await page.screenshot({path:'valebrume-test-results/02-devant-arbre.png'})
  await move(7,11)
  await page.screenshot({path:'valebrume-test-results/03-derriere-arbre.png'})
  // NPC, then click on a monster and collect actual dropped loot.
  await clickGround(12,9)
  await page.waitForFunction(()=>worldTest.save().quest===1,null,{timeout:15000})
  await page.waitForTimeout(650)
  await clickGround(9,10)
  await page.waitForFunction(()=>worldTest.save().kills>=1,null,{timeout:18000})
  await page.waitForTimeout(650)
  await page.screenshot({path:'valebrume-test-results/04-combat.png'})
  await clickGround(9,10)
  await page.waitForFunction(()=>worldTest.save().coins>0,null,{timeout:12000})
  await page.screenshot({path:'valebrume-test-results/05-butin.png'})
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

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
  await tap(page.locator('[data-vb-item="uid:coat"]'));await tap(page.locator('[data-vb-equip="coat"]'));await tap(page.locator('[data-vb-item-close]'))
  if(role==='archer'){await tap(page.locator('[data-vb-item="uid:recurve"]'));await tap(page.locator('[data-vb-equip="recurve"]'));await tap(page.locator('[data-vb-item-close]'))}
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
  if(width>=500&&role==='archer'){
   const occlusion=await page.evaluate(async()=>{
    const {createWorld3D}=await import('/src/rpg-world-3d.js'),{drawWorldActor}=await import('/src/rpg-world-actors.js')
    function difference(x,z){
     const c=document.createElement('canvas');c.style.cssText='position:fixed;left:0;top:0;width:400px;height:400px';document.body.append(c)
     const s=createWorld3D(c,{drawActor:drawWorldActor,trees:[[8,12]],cottages:[],regionTrees:()=>[]}),gl=c.getContext('webgl')
     const bag=[{id:'starter_bow',uid:'b',quantity:1},{id:'wolf_coat',uid:'c',quantity:1}]
     function capture(equipped){
      s.render({player:{drawX:x,drawY:z,face:0,attackUntil:0,valebrume:{classId:'archer',bag,equipped}},region:'town',actors:[],mobs:[],loot:[],portals:[],destination:null,now:100,role:'archer',walking:false})
      const rgba=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,rgba);return rgba
     }
     const bare=capture({}),full=capture({weapon:'b',armor:'c'});let changed=0
     for(let i=0;i<bare.length;i+=4)if(bare[i]!==full[i]||bare[i+1]!==full[i+1]||bare[i+2]!==full[i+2])changed++
     s.dispose();c.remove();return changed
    }
    return {front:difference(9,13),behind:difference(7,11)}
   })
   assert.ok(occlusion.front>0,'equipment changes actual WebGL pixels at game scale')
   assert.ok(occlusion.behind<occlusion.front,'tree depth masks equipment pixels along with body')
   console.log('EQUIPMENT DEPTH',JSON.stringify(occlusion))
  }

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
   await page.waitForFunction(()=>worldTest.state().route.length===0)
   await page.waitForTimeout(700)
   console.log('WARRIOR BEFORE ATTACK',await page.evaluate(()=>{const s=worldTest.state();return {player:[s.player.x,s.player.y,s.player.hp,s.player.sp],near:s.mobs.map(m=>[m.x,m.y,m.hp])}}))
   await tap(page.locator('[data-world-skill]'))
   await page.waitForFunction(()=>worldTest.state().player.attackStarted>0,null,{timeout:10000})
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

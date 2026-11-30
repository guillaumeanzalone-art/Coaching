import test from 'node:test'
import assert from 'node:assert/strict'
import {movementStick,moveOnGrid,createMovementStick} from '../src/rpg-world-movement-stick.js'
import {REGION_MAPS,regionDifficulty} from '../src/rpg-world-zones.js'
import {worldMapHtml} from '../src/rpg-world-map-ui.js'
import {ACTOR_CELL,ACTOR_PALETTE,ACTOR_ACTIONS,actorFrameIndex,actorPixels,actorAtlas,newActorPose} from '../src/rpg-world-actor-art.js'
import {findWorldPath,isWorldWalkable} from '../src/rpg-world.js'

test('stick dead zone and screen up work with rotated camera; diagonal speed normalized',()=>{
 const origin={x:10,y:10},project=(x,y)=>({x:x-y,y:x+y}),pick=(x,y)=>({x:(x+y)/2,y:(y-x)/2})
 assert.equal(movementStick(2,1,30,project,pick,origin),null)
 const d=movementStick(0,-30,30,project,pick,origin)
 assert.ok(d.x<0&&d.y<0);assert.ok(Math.abs(Math.hypot(d.x,d.y)-1)<1e-9)
 const v=movementStick(30,-30,30,project,pick,origin);assert.ok(Math.abs(Math.hypot(v.x,v.y)-1)<1e-9)
 const rotateProject=(x,y)=>({x:y,y:-x}),rotatePick=(x,y)=>({x:-y,y:x})
 const a=movementStick(0,-30,30,rotateProject,rotatePick,origin);assert.ok(a.x>.99&&Math.abs(a.y)<1e-8)
})
test('continuous movement cannot cross blocked cells or diagonal corners',()=>{
 const blocked=(x,y)=>!(x===1&&y===0)&&!(x===0&&y===1)
 const r=moveOnGrid({x:0,y:0},{x:1,y:1},blocked)
 assert.ok(r.x<.5&&r.y<.5)
 const wall=(x,y)=>x!==1
 const p=moveOnGrid({x:0,y:0},{x:4,y:1},wall)
 assert.ok(p.x<.5);assert.ok(p.y>.9)
 const q=moveOnGrid({x:0,y:0},{x:.2,y:.3},()=>true)
 assert.ok(Math.abs(q.x-.2)<1e-9&&Math.abs(q.y-.3)<1e-9)
})
test('independent touch pointer, release and cancellation clear movement immediately',()=>{
 const events=new Map(),knob={style:{}},captures=new Set()
 const button={querySelector:()=>knob,getBoundingClientRect:()=>({left:0,top:0,width:80,height:80}),setPointerCapture:id=>captures.add(id),hasPointerCapture:id=>captures.has(id),releasePointerCapture:id=>captures.delete(id),addEventListener:(k,v)=>events.set(k,v),removeEventListener:k=>events.delete(k)}
 let takes=0,releases=0
 const stick=createMovementStick(button,{onTake:()=>takes++,onRelease:()=>releases++,blocked:()=>false,vector:o=>o})
 const event=(id,x,y)=>({pointerId:id,pointerType:'touch',button:0,clientX:x,clientY:y,preventDefault(){},stopPropagation(){}})
 events.get('pointerdown')(event(1,40,10))
 assert.equal(takes,1);assert.equal(stick.active(),true);assert.ok(stick.direction().y<0)
 events.get('pointermove')(event(2,80,80));assert.ok(stick.direction().y<0)
 events.get('pointerup')(event(2,80,80));assert.equal(stick.active(),true)
 events.get('pointerup')(event(1,40,10));assert.equal(stick.active(),false);assert.equal(stick.direction(),null);assert.equal(releases,1)
 events.get('pointerdown')(event(3,40,10));events.get('pointercancel')(event(3,40,10));assert.equal(stick.active(),false);assert.equal(releases,2)
 stick.dispose();assert.equal(events.size,0)
})
test('every map has advisory difficulty; safe zones and ordinary encounter tiers',()=>{
 for(const [id,z] of Object.entries(REGION_MAPS)){
  assert.ok(z.displayName,id);assert.ok(z.recommendedLevel===null||z.recommendedLevel.length===2&&z.recommendedLevel[0]<=z.recommendedLevel[1],id)
  if(z.safe)assert.equal(z.recommendedLevel,null,id)
 }
 assert.deepEqual(REGION_MAPS.town.recommendedLevel,[1,5]);assert.equal(regionDifficulty(REGION_MAPS.capital),'Zone sûre')
 assert.ok(REGION_MAPS.stonewatch.recommendedLevel[0]>REGION_MAPS.forest.recommendedLevel[0])
 const html=worldMapHtml('town',{});assert.ok(html.includes('Niveau conseillé 1 à 5'));assert.ok(html.includes('Niv. 12–18'));assert.ok(html.includes('Zone sûre'))
})
test('prairie remains continuous between village and eastern forest exit',()=>{
 const path=findWorldPath({x:11,y:11},{x:543,y:70},'town')
 assert.ok(path.length>500);assert.deepEqual(path.at(-1),{x:543,y:70});assert.ok(path.every(p=>isWorldWalkable(p.x,p.y,'town')))
 assert.ok(path.some(p=>p.x>=279&&p.x<=285));assert.ok(REGION_MAPS.town.width>500)
})
test('both original actors have 144 poses, transparent borders, and distinct rear silhouettes',()=>{
 for(const role of ['warrior','archer']){
  for(const layer of ['body','near']){
   const atlas=actorAtlas(role,layer);assert.equal(atlas.width,512);assert.equal(atlas.height,1440)
   for(const [action,count] of ACTOR_ACTIONS)for(let step=0;step<count;step++)for(let dir=0;dir<8;dir++){
    const pix=actorPixels(role,dir,step,action,layer),pose=newActorPose(role,dir,step,action)
    assert.equal(pix.length,ACTOR_CELL[0]*ACTOR_CELL[1]);assert.ok(pix.some(Boolean));assert.ok(pix.every(p=>p<ACTOR_PALETTE.length))
    assert.ok(Number.isFinite(pose.handX)&&Number.isFinite(pose.shoulderY));assert.ok(pix.slice(78*64).every(p=>p===0))
   }
  }
  assert.notDeepEqual(actorPixels(role,0,0,'idle'),actorPixels(role,4,0,'idle'))
  assert.notDeepEqual(actorPixels(role,0,0,'walk'),actorPixels(role,0,2,'walk'))
 }
 assert.notDeepEqual(actorPixels('warrior',1,0,'idle'),actorPixels('archer',1,0,'idle'))
 assert.notEqual(newActorPose('archer',1,1,'attack').drawX,newActorPose('archer',1,2,'attack').drawX)
})

test('new visual impact and release remain at original 210 ms',()=>{assert.equal(actorFrameIndex('attack',209),2);assert.equal(actorFrameIndex('attack',210),3);assert.equal(actorFrameIndex('attack',419),5)})

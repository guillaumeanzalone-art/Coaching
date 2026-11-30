import test from 'node:test'
import assert from 'node:assert/strict'
import {DAY_DURATION,daylight,regionLighting,villageLights,drawFireflies} from '../src/rpg-world-daylight.js'
test('visual clock is deterministic, continuous at phase boundaries and wraps after 24 minutes',()=>{
 assert.equal(DAY_DURATION,1440000)
 assert.equal(daylight(0).label,'00:00');assert.equal(daylight(12*60000).phase,'Jour')
 assert.equal(daylight(19*60000).phase,'Crépuscule');assert.equal(daylight(23*60000).phase,'Nuit')
 assert.deepEqual(daylight(0),daylight(DAY_DURATION))
 for(let i=1;i<=24;i++){const a=daylight(i*60000-1),b=daylight(i*60000);assert.ok(a.light.every((v,j)=>Math.abs(v-b.light[j])<.001))}
 assert.ok(daylight(0).light[0]<daylight(12*60000).light[0]);assert.equal(daylight(0).lantern,1)
 assert.equal(daylight(12*60000).lantern,0)
})
test('interiors keep stable light and lamps reuse actual cottage front positions',()=>{
 assert.deepEqual(regionLighting('home',0).light,regionLighting('home',720000).light)
 const h={x:7,y:3,w:3,h:3},copy=JSON.stringify(h),l=villageLights([h])[0]
 assert.equal(l.windows.length,2);assert.ok(l.windows.every(w=>w.z>h.y+2))
 assert.equal(JSON.stringify(h),copy)
})
test('fireflies are bounded and respect reduced motion and occlusion',()=>{
 let n=0,depth=0
 const ctx={save(){depth++},restore(){depth--},beginPath(){},arc(){},fill(){n++}}
 const scene={occluded:()=>false,project:()=>({x:100,y:100,depth:1})},p={region:'town',drawX:11,drawY:11}
 drawFireflies(ctx,scene,p,daylight(0),100,300,300,false);assert.equal(n,9);assert.equal(depth,0)
 n=0;drawFireflies(ctx,scene,p,daylight(0),100,300,300,true);assert.equal(n,0)
 drawFireflies(ctx,{...scene,occluded:()=>true},p,daylight(0),100,300,300,false);assert.equal(n,0)
 drawFireflies(ctx,scene,p,daylight(720000),100,300,300,false);assert.equal(n,0)
})

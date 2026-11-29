import {test} from 'node:test'
import assert from 'node:assert/strict'
import {joystickAim,projectileContact} from '../src/rpg-world-directional-combat.js'
import {cameraBasis,projectWorld,pickWorldGround} from '../src/rpg-world-3d.js'
test('all 360 degrees are recovered from projected ground on desktop and mobile',()=>{
 const p={x:11,y:11}
 for(const [w,h] of [[1000,650],[390,550],[320,470]]){
  const c=cameraBasis(11,11,w,h,'town'),project=(x,z,y)=>projectWorld(c,x,y,z),pick=(x,y)=>pickWorldGround(c,x,y),a=project(p.x,p.y,0)
  for(let i=0;i<360;i++){
   const t=i*Math.PI/180,x=Math.cos(t),y=Math.sin(t),b=project(p.x+x*3,p.y+y*3,0),d=joystickAim(b.x-a.x,b.y-a.y,p,project,pick)
   assert.ok(d&&Math.abs(d.x-x)<1e-7&&Math.abs(d.y-y)<1e-7,'angle '+i)
  }
  assert.equal(joystickAim(2,2,p,project,pick),null)
 }
})
test('oblique arrow hits first target, cannot be steered, stops at solid cell',()=>{
 const p={x:11,y:11},n=Math.sqrt(10),d={x:3/n,y:1/n},target={x:14,y:12,hp:42}
 assert.equal(projectileContact(p,d,4,[target],()=>true).mob,target)
 assert.equal(projectileContact(p,{x:-d.x,y:-d.y},4,[target],()=>true).mob,null)
 assert.equal(projectileContact(p,d,4,[target],(x,y)=>x!==13).blocked,true)
})

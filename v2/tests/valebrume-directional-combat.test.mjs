import {test} from 'node:test'
import assert from 'node:assert/strict'
import {facingVector,meleeTarget,projectileContact,wallDistance,validAttackKey} from '../src/rpg-world-directional-combat.js'
import {worldHeading} from '../src/rpg-world-actors.js'
const clear=()=>true,origin={x:10,y:10},east=facingVector(7)
const mob=(x,y,hp=42)=>({x,y,drawX:x,drawY:y,hp,species:'slime'})
test('all eight headings use the same orientation as the existing sprite',()=>{
 for(const [x,y] of [[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0]]){
  const d=facingVector(worldHeading(x,y));assert.ok(Math.abs(d.x-x/Math.hypot(x,y))<1e-9);assert.ok(Math.abs(d.y-y/Math.hypot(x,y))<1e-9)
 }
 assert.equal(validAttackKey('Q'),'q');assert.equal(validAttackKey('1'),'a')
})
test('melee only hits in front, at impact position, within actual range, not through walls',()=>{
 const behind=mob(9,10),side=mob(10,11),far=mob(12,10),front=mob(11,10),diagonal=mob(11,11)
 assert.equal(meleeTarget(origin,east,1.5,[behind,side,far],clear),null)
 assert.equal(meleeTarget(origin,east,1.5,[behind,front],clear),front)
 assert.equal(meleeTarget(origin,east,1.5,[diagonal],clear),diagonal)
 assert.equal(meleeTarget(origin,east,1.5,[diagonal],(x,y)=>!(x===11&&y===10)),null)
 front.drawX=9;assert.equal(meleeTarget(origin,east,1.5,[front],clear),null)
})
test('projectile hits nearest collision only, misses off-axis, stops at walls and maximum range',()=>{
 const first=mob(11,10),second=mob(13,10),off=mob(11,10.8),behind=mob(9,10)
 assert.equal(projectileContact(origin,east,4,[second,first,off,behind],clear).mob,first)
 assert.equal(projectileContact(origin,east,4,[off,behind],clear).mob,null)
 assert.equal(projectileContact(origin,east,.5,[first],clear).mob,null)
 const result=projectileContact(origin,east,4,[second],(x,y)=>!(x===12&&y===10));assert.equal(result.mob,null);assert.equal(result.blocked,true);assert.equal(result.distance,1.5)
 assert.equal(wallDistance(origin,facingVector(0),4,(x,y)=>!(x===11&&y===10)),Math.SQRT1_2)
 assert.equal(projectileContact(origin,facingVector(0),4,[mob(11,11)],(x,y)=>!(x===11&&y===10)).mob,null)
})
test('swept projectile uses real current monster position during flight',()=>{
 const a=mob(12,10);assert.equal(projectileContact(origin,east,1,[a],clear).mob,null)
 a.drawY=11;assert.equal(projectileContact({x:11,y:10},east,2,[a],clear).mob,null)
 a.drawY=10;assert.equal(projectileContact({x:11,y:10},east,2,[a],clear).mob,a)
})

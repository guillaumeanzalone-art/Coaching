import test from 'node:test'
import assert from 'node:assert/strict'
import {DODGE,dodgePath,dodgePosition,comboImpact,elementalImpact,elementalDefense,bossPhase} from '../src/rpg-world-advanced-combat.js'
test('dodge respects walls and diagonal corners, preserves its exact destination',()=>{
 const origin={x:2,y:2},path=dodgePath(origin,{x:1,y:0},(x,y)=>x<3)
 assert.ok(path.length>0&&path.length<20)
 assert.ok(path.every(p=>Math.round(p.x)<3))
 assert.deepEqual(dodgePosition(origin,path,0),origin)
 assert.deepEqual(dodgePosition(origin,path,DODGE.duration),path.at(-1))
 const free=dodgePath(origin,{x:0,y:2},()=>true)
 assert.ok(Math.abs(free.at(-1).y-4)<1e-8)
 const corner=dodgePath(origin,{x:1,y:1},(x,y)=>x===2&&y===2||x===3&&y===3)
 assert.ok(corner.every(p=>Math.round(p.x)===2&&Math.round(p.y)===2))
})
test('combo requires alternating confirmed attacks on same foe and never counts double-hit twice',()=>{
 const a=comboImpact(null,{id:1,kind:'basic',target:'a'},100)
 const b=comboImpact(a.state,{id:2,kind:'skill',target:'a'},800)
 assert.equal(b.state.count,2);assert.equal(b.multiplier,1.075)
 const duplicate=comboImpact(b.state,{id:2,kind:'skill',target:'a'},900)
 assert.equal(duplicate.state.count,2);assert.equal(duplicate.multiplier,1)
 const c=comboImpact(b.state,{id:3,kind:'basic',target:'a'},1600)
 assert.equal(c.state.count,3);assert.equal(c.multiplier,1.15)
 assert.equal(comboImpact(c.state,{id:2,kind:'skill',target:'a'},1700).state,c.state)
 assert.equal(comboImpact(c.state,{id:4,kind:'skill',target:'b'},1700).state.count,1)
 assert.equal(comboImpact(c.state,{id:4,kind:'skill',target:'a'},5000).state.count,1)
})
test('elemental marks expire, reactions are bounded, venom weakens physical damage',()=>{
 const a=elementalImpact(null,'frost',100)
 assert.equal(a.slow,2000);assert.equal(a.state.until,4100)
 assert.equal(elementalImpact(a.state,'frost',1000).multiplier,1)
 assert.equal(elementalImpact(a.state,'fire',1000).multiplier,1.2)
 assert.equal(elementalImpact(a.state,'fire',1000,true).multiplier,1.1)
 assert.equal(elementalImpact(a.state,'fire',4100).multiplier,1)
 assert.equal(elementalImpact(a.state,null,4200).state,null)
 const v=elementalImpact(null,'venom',100)
 assert.equal(elementalDefense(v.state,1000),.85);assert.equal(elementalDefense(v.state,4100),1)
})
test('only the dungeon boss changes phase, with readable warning and no damage inflation',()=>{
 const m={dungeonBoss:true,maxHp:360,hp:181,aoeRadius:2,aoeDelay:1250,aoeCooldown:4500,aoeDamage:25}
 const a=bossPhase(m),b=bossPhase({...m,hp:180})
 assert.equal(a.enraged,false);assert.equal(b.enraged,true)
 assert.equal(b.cooldown,3375);assert.equal(b.radius,2.35);assert.equal(b.delay,1100);assert.equal(b.damage,a.damage)
 assert.equal(bossPhase({...m,dungeonBoss:false}),null);assert.equal(bossPhase({...m,hp:0}),null)
})

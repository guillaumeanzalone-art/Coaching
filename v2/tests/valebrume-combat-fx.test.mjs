import test from 'node:test'
import assert from 'node:assert/strict'
import {appendCombatEffect,effectProgress,effectLifetime,hitTint,drawCombatEffects,COMBAT_FX_LIMIT} from '../src/rpg-world-combat-fx.js'
test('effects expire independently and queue is bounded',()=>{
 const list=[];for(let i=0;i<200;i++)appendCombatEffect(list,{kind:'impact',at:i})
 assert.equal(list.length,COMBAT_FX_LIMIT);assert.equal(list.at(-1).at,199)
 assert.equal(effectProgress({kind:'slash',at:100},99),null)
 assert.equal(effectProgress({kind:'slash',at:100},250),.5)
 assert.equal(effectProgress({kind:'slash',at:100},400),null)
 assert.equal(effectLifetime('death'),480)
})
test('hit flash and death tint are transient and do not mutate inputs',()=>{
 const base=[1,1,1]
 assert.deepEqual(hitTint(base,100,100),[1,.72,.56])
 assert.deepEqual(hitTint(base,100,260),base)
 assert.deepEqual(hitTint(base,100,99),base)
 assert.ok(hitTint(base,100,580,100)[0]<1)
 assert.deepEqual(base,[1,1,1])
})
test('all effects render with balanced canvas state, no random or state mutation',()=>{
 let depth=0,strokes=0,lines=0
 const ctx=new Proxy({save(){depth++},restore(){depth--},stroke(){strokes++},lineTo(){lines++}},{get(o,k){return o[k]||(()=>{})}})
 const scene={occluded:()=>false,project:(x,y,z)=>({x:100+x*30,y:100+y*30-z*20,depth:1})}
 const effects=['slash','impact','critical','wall','release','death','earth','heal','damage'].map(kind=>({kind,x:0,y:0,tx:1,ty:0,at:0,color:'#fff',value:'CRIT 15'}))
 const shots=[{role:'archer',x:1,y:0,dir:{x:1,y:0},range:4,remaining:3},{role:'mage',x:1,y:0,dir:{x:1,y:0},range:4,remaining:3}]
 const snapshot=JSON.stringify([effects,shots])
 drawCombatEffects(ctx,scene,effects,shots,80,400,400);assert.equal(depth,0);assert.ok(strokes>20);const full=lines
 lines=0;drawCombatEffects(ctx,scene,effects,shots,80,400,400,true);assert.equal(depth,0);assert.ok(lines<full)
 strokes=0;drawCombatEffects(ctx,{...scene,occluded:()=>true},effects,shots,80,400,400);assert.equal(strokes,0)
 assert.equal(JSON.stringify([effects,shots]),snapshot)
})

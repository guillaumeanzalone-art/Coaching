import test from 'node:test'
import assert from 'node:assert/strict'
import {ITEMS,RARITY_COLORS,rollDrops} from '../src/rpg-world-items.js'
import {lootAppearance,lootLabel,pickupFeedback,pickupPosition,activePickups,drawLootFeedback} from '../src/rpg-world-loot-fx.js'
test('pile uses highest actual rarity and updates after items removed without sorting the real pile',()=>{
 const items=rollDrops('slime',()=>0),pile={items,coins:5},snapshot=JSON.stringify(pile)
 const a=lootAppearance(pile)
 assert.equal(a.id,'moss_heart');assert.equal(a.rarity,6);assert.equal(a.color,RARITY_COLORS[6]);assert.equal(a.beam,true)
 assert.match(lootLabel(pile).name,/Cœur de Mousselet/);assert.equal(JSON.stringify(pile),snapshot)
 assert.equal(lootAppearance({items:items.filter(i=>i.id!=='moss_heart')}).id,'moss_guard')
 assert.equal(lootAppearance({items:[],coins:5}).id,'gold')
})
test('pickup effects reflect confirmed pickups, expire and never mutate loot or hero',()=>{
 const list=[],pile={x:11,y:13},p={drawX:10,drawY:12},drop={id:'moss_heart',quantity:1}
 pickupFeedback(list,pile,null,0,100);assert.equal(list.length,0)
 pickupFeedback(list,pile,drop,5,100);assert.equal(list[0].name,ITEMS.moss_heart.name)
 assert.equal(list[0].rarity,6);assert.equal(activePickups(list,2100).length,0)
 assert.equal(pickupPosition(list[0],p,100).x,11);assert.equal(pickupPosition(list[0],p,500).x,10)
 for(let i=0;i<50;i++)pickupFeedback(list,pile,null,1,i+101)
 assert.equal(list.length,24);assert.equal(activePickups(list,1000).length,0)
 assert.deepEqual(p,{drawX:10,drawY:12});assert.deepEqual(pile,{x:11,y:13})
})
test('rare beams respect occlusion and reduced motion; context state restored',()=>{
 let depth=0,particles=0,beams=0
 const ctx=new Proxy({save(){depth++},restore(){depth--},createLinearGradient(){return {addColorStop(){}}},fill(){beams++},fillRect(){particles++}},{get(o,k){return o[k]||(()=>{})}})
 const scene={occluded:()=>false,project:(x,y,z)=>({x:100+x*2,y:100+y*2-z*20,depth:1})},pile={x:11,y:13,at:0,items:[{id:'moss_heart',quantity:1}]}
 drawLootFeedback(ctx,scene,[pile],[],{},120,320,500);assert.equal(depth,0);assert.equal(beams,1);assert.equal(particles,4)
 particles=0;drawLootFeedback(ctx,scene,[pile],[],{},120,320,500,true);assert.equal(particles,0)
 beams=0;drawLootFeedback(ctx,{...scene,occluded:()=>true},[pile],[],{},120,320,500);assert.equal(beams,0)
})

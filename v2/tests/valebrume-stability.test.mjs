import test from 'node:test'
import assert from 'node:assert/strict'
import {restoreGroundLoot,worldHitAt} from '../src/rpg-world-stability.js'
test('ground loot survives JSON save, partial collection and map changes',()=>{
 const catalogue={gel:{},seal:{}},tables={slime:[{id:'gel'},{id:'seal'}]},walk=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>0&&y>0
 const maps={town:{},forest:{}}
 let drops=restoreGroundLoot(maps.town,walk,catalogue,tables,100)
 drops.push({x:4,y:5,monster:'slime',coins:5,items:[{id:'gel',quantity:1},{id:'seal',quantity:1}],at:100})
 assert.equal(restoreGroundLoot(maps.forest,walk,catalogue,tables,200).length,0)
 const copy=JSON.parse(JSON.stringify(maps))
 drops=restoreGroundLoot(copy.town,walk,catalogue,tables,200)
 assert.equal(drops[0].coins,5);assert.equal(drops[0].items.length,2)
 drops[0].coins=0;drops[0].items.shift()
 const again=restoreGroundLoot(JSON.parse(JSON.stringify(copy.town)),walk,catalogue,tables,300)
 assert.equal(again[0].coins,0);assert.deepEqual(again[0].items,[{id:'seal',quantity:1}])
 again.pop();assert.equal(again.length,0)
})
test('malformed drops are ignored and visible overlapping loot wins inspection',()=>{
 const map={groundLoot:[null,{x:2,y:3,monster:'slime',coins:0,items:[{id:'unknown',quantity:1},{id:'gel',quantity:-1}]},{x:0,y:0,monster:'slime',coins:3}]}
 assert.deepEqual(restoreGroundLoot(map,(x,y)=>x>0&&y>0,{gel:{}},{slime:[{id:'gel'}]},100),[])
 const b={l:0,r:40,t:0,b:40},loot={...b,kind:'loot'},mob={...b,kind:'mob'}
 assert.equal(worldHitAt([loot,mob],20,20),loot)
 assert.equal(worldHitAt([mob],20,20),mob);assert.equal(worldHitAt([loot,mob],50,20),undefined)
})

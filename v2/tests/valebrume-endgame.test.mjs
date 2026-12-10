import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import '../public/valebrume/ultimate/endgame.js'
import '../public/valebrume/ultimate/chapter/pve.js'
import '../public/valebrume/ultimate/encounter-health.js'
import '../public/valebrume/ultimate/blops.js'

const E=globalThis.VBEndgame,B=globalThis.VBBlops,H=globalThis.VBEncounterHealth
const resume=s=>E.normalize(JSON.parse(JSON.stringify(s)))
const roll=(values,...args)=>B.rollKillLoot({type:'boss',blop:'rouge',hp:0},15,0,()=>values.shift(),...args)

test('one distinct brick per victory, placement is idempotent and only complete statues have bonuses',()=>{
 let state=E.normalize(null)
 for(const [id,d] of Object.entries(E.statues)){
  const baseline=E.bonuses(state)[d.stat]
  for(let index=0;index<d.parts;index++){
   assert.equal(E.place(state,id,index),false)
   assert.deepEqual(E.grant(state,id),{id,index})
   state=resume(state)
   assert.equal(E.place(state,id,index),true)
   assert.equal(E.place(state,id,index),false)
   assert.equal(E.bonuses(state)[d.stat],baseline+(index===d.parts-1?d.value:0))
  }
  assert.equal(E.grant(state,id),null)
  assert.equal(E.complete(resume(state),id),true)
 }
})

test('boss identification ignores summons, training actors, wrong floors and non-boss Blops',()=>{
 assert.equal(E.bossId({type:'boss',blop:'violet'},8),'violet')
 assert.equal(E.bossId({type:'boss',twin:'jole'},20),'jole')
 assert.equal(E.bossId({type:'boss',twin:'noan'},20),'noan')
 assert.equal(E.bossId({type:'boss',blop:'rouge',summoned:true},15),null)
 assert.equal(E.bossId({type:'boss',blop:'rouge'},31),null)
 assert.equal(E.bossId({type:'basic',blop:'rouge'},15),null)
 assert.equal(E.bossId({type:'boss',gwer:true},25),'gwer')
 assert.equal(E.bossId({type:'boss',jonathan:true},30),'jonathan')
})

test('coop receipts replay only new distinct boss fragments after reload',()=>{
 const first={id:'00000000-0000-4000-8000-000000000001',brickBosses:['jole','jole']}
 const state=E.normalize(null)
 assert.deepEqual(E.guestBricks(state,first),[{id:'jole',index:0}])
 const next=resume(state)
 assert.deepEqual(E.guestBricks(next,{...first,brickBosses:['jole','noan','fake']}),[{id:'noan',index:0}])
 assert.deepEqual(E.guestBricks(next,first),[])
 assert.deepEqual(E.guestBricks(next,{...first,id:'invalid'}),[])
})

test('Tourments use permanent level, qualifying clears and per-tier records',()=>{
 const state=E.normalize({level:59},15)
 const attempt={torment:1,start:1,depth:22,deepestCleared:14,seconds:97}
 assert.equal(E.unlocked(state,1),false)
 state.level=60;assert.equal(E.unlocked(state,1),true)
 assert.equal(E.unlocked(state,2),false)
 assert.equal(E.record(state,attempt),true)
 assert.equal(E.unlocked(state,2),false)
 assert.equal(E.record(state,{...attempt,start:6,deepestCleared:30}),false)
 assert.equal(E.record(state,{...attempt,training:true,deepestCleared:30}),false)
 assert.equal(E.record(state,{...attempt,deepestCleared:15}),true)
 assert.equal(E.unlocked(resume(state),2),true)
 assert.equal(E.unlocked(state,3),false)
 assert.equal(E.conquered(state,0),15)
 assert.equal(E.record(state,{...attempt,seconds:1}),false)
})

test('Torment modifies only the equipment drop gate, with a unchanged conditional rarity and independent seal',()=>{
 const tier=E.difficulty(10),normal=E.difficulty(0)
 assert.deepEqual([normal.hp,normal.damage,normal.gear],[1,1,1])
 const example={type:'boss',blop:'rouge'}
 assert.equal(H.hp(example,15,{tormentHealth:normal.hp}),H.hp(example,15))
 assert.equal(H.hp(example,15,{tormentHealth:tier.hp}),Math.round(H.hp(example,15)*tier.hp))
 const boosted=roll([.99,.022,.90,.003],2,tier.gear)
 assert.deepEqual(boosted.map(drop=>drop.kind),['hat','seal'])
 assert.deepEqual(roll([.99,.022,.003],2),[{kind:'seal'}])
 assert.equal(roll([.99,.00001,.90,.003],2)[0].rarity,boosted[0].rarity)
 const cardOnce=roll([.99,.99,.99],1,tier.gear)
 assert.deepEqual(cardOnce,[])
 const twin=B.rollKillLoot({type:'boss',hp:0,twin:'jole'},20,0,(()=>{const v=[.99,.02];return ()=>v.shift()})(),1,tier.gear)
 assert.equal(twin[0].templateId,'orangecoca-heirloom')
 assert.equal(B.grade(twin[0]).name,'Unique')
})

test('the native statue crops tile each 96 px statue exactly',()=>{
 const folder=new URL('../public/valebrume/ultimate/endgame-art/',import.meta.url)
 const coverage=new Uint8Array(96**2)
 for(const id of Object.keys(E.statues)){
  coverage.fill(0)
  E.regions(id).forEach(([x,y,w,h],index)=>{
   const crop=readFileSync(new URL(id+'-piece-'+index+'.png',folder))
   assert.equal(crop.readUInt32BE(16),96*w)
   assert.equal(crop.readUInt32BE(20),96*h)
   for(let j=96*y;j<96*(y+h);j++)for(let i=96*x;i<96*(x+w);i++)coverage[j*96+i]++
  })
  assert.ok(coverage.every(n=>n===1))
 }
})

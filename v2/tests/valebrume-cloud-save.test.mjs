import test from 'node:test'
import assert from 'node:assert/strict'
import {prepareHeroSync,heroPayload,canonical,syncDecision} from '../src/rpg-world-cloud-save.js'
const key='hero',slug='fixture',payload=xp=>({region:'town',xp,coins:7,valebrume:{bag:[]}})
const storage=initial=>{const m=new Map(initial);return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),keys:()=>[...m.keys()]}}
const backend=()=>{let revision=0,current=null,fail=false;return {setFail:v=>fail=v,state:()=>({revision,current}),rpc:async(_,args)=>{if(fail)return {error:{message:'offline'}};if(args.p_action==='read')return {data:{status:'ok',revision,payload:current}};if(canonical(args.p_payload)===canonical(current))return {data:{status:'ok',revision}};if(args.p_revision!==revision)return {data:{status:'conflict',revision}};current=JSON.parse(JSON.stringify(args.p_payload));return {data:{status:'ok',revision:++revision}}}}}
const connect=(s,b,extra={})=>prepareHeroSync({storage:s,key,slug,rpc:b.rpc,hash:async v=>canonical(v),...extra})
test('legacy device uploads once; new device restores; unchanged saves do not write',async()=>{
 const b=backend(),a=storage([[key,JSON.stringify(payload(10))]]),s=await connect(a,b)
 assert.equal(s.decision,'local');assert.equal(await s.flush(),true);assert.equal(b.state().revision,1);assert.equal(await s.flush(),true);assert.equal(b.state().revision,1)
 const other=storage(),t=await connect(other,b);assert.equal(t.decision,'cloud');assert.deepEqual(JSON.parse(other.getItem(key)),payload(10))
 other.setItem(key,JSON.stringify(payload(20)));assert.equal(await t.flush(),true)
 const reopen=await connect(a,b);assert.equal(reopen.decision,'cloud');assert.equal(JSON.parse(a.getItem(key)).xp,20);assert.ok(a.keys().some(k=>k.startsWith(key+':recovery:')))
})
test('divergent devices cannot overwrite; explicit resolution preserves conflicting copy',async()=>{
 const b=backend(),a=storage([[key,JSON.stringify(payload(10))]]),s=await connect(a,b);await s.flush()
 const other=storage(),t=await connect(other,b)
 a.setItem(key,JSON.stringify(payload(20)));other.setItem(key,JSON.stringify(payload(30)));await s.flush()
 assert.equal(await t.flush(),false);assert.equal(b.state().current.xp,20)
 const reopen=await connect(other,b);assert.equal(reopen.decision,'conflict');assert.equal(await reopen.flush(),false);assert.equal(JSON.parse(other.getItem(key)).xp,30)
 assert.equal(await reopen.choose('local'),true);assert.ok(other.keys().some(k=>k.startsWith(key+':recovery-cloud:')));assert.equal(await reopen.flush(),true);assert.equal(b.state().current.xp,30)
})
test('offline start preserves local and never uploads against an unknown server revision',async()=>{
 const b=backend(),a=storage([[key,JSON.stringify(payload(3))]]);b.setFail(true)
 const s=await connect(a,b);assert.equal(s.decision,'offline');a.setItem(key,JSON.stringify(payload(4)));b.setFail(false);assert.equal(await s.flush(),false);assert.equal(b.state().revision,0)
 const reopen=await connect(a,b);assert.equal(await reopen.flush(),true);assert.equal(b.state().current.xp,4)
})
test('corrupt local data needs explicit choice, and navigation cancels pending restore',async()=>{
 const b=backend(),a=storage([[key,JSON.stringify(payload(10))]]),s=await connect(a,b);await s.flush()
 a.setItem(key,'broken');const bad=await connect(a,b);assert.equal(bad.decision,'conflict');assert.equal(a.getItem(key),'broken');assert.equal(await bad.choose('cloud'),true);assert.equal(JSON.parse(a.getItem(key)).xp,10)
 const other=storage(),gone=await connect(other,b,{isActive:()=>false});assert.equal(gone.decision,'cloud');assert.equal(other.getItem(key),null)
 assert.deepEqual(heroPayload({...payload(1),unrelated:'do not send'}),payload(1))
 assert.equal(syncDecision({localExists:true,localHash:null,cloudHash:'x',revision:1,meta:{revision:1,hash:'x'}}),'conflict')
})

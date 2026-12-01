import test from 'node:test'
import assert from 'node:assert/strict'
import {createPresence,normalizePeer,mergePeers,peerPosition,PRESENCE_INTERVAL} from '../src/rpg-world-presence.js'
const peer={id:'a'.repeat(32),name:'not trusted',x:10,y:10,face:2,role:'mage',moving:true}
const walk=()=>true
const sample=(region='town')=>({region,x:11,y:11,face:0,role:'warrior',moving:false,confirmed:true,walkable:walk})
test('peer payload is minimal and pseudonym derived; invalid coordinates, roles and identities rejected',()=>{
 assert.equal(normalizePeer(peer).name,'Voyageur AAAAAA')
 for(const v of [{...peer,x:Infinity},{...peer,id:'<script>'},{...peer,face:9},{...peer,role:'admin'}])assert.equal(normalizePeer(v),null)
 const peers=mergePeers(new Map(),[peer],0,()=>false);assert.equal(peers.size,0)
})
test('interpolation moves smoothly but never animates through walls or across long jumps',()=>{
 const first=mergePeers(new Map(),[peer],0,walk)
 const next=mergePeers(first,[{...peer,x:14}],PRESENCE_INTERVAL,walk).get(peer.id)
 assert.deepEqual(peerPosition(next,PRESENCE_INTERVAL+1250,walk),{x:12,y:10})
 const blocked=mergePeers(first,[{...peer,x:14}],PRESENCE_INTERVAL,x=>x!==12).get(peer.id)
 assert.deepEqual(peerPosition(blocked,PRESENCE_INTERVAL+1250,x=>x!==12),{x:14,y:10})
 const far=mergePeers(first,[{...peer,x:30}],PRESENCE_INTERVAL,walk).get(peer.id)
 assert.deepEqual(peerPosition(far,PRESENCE_INTERVAL+1250,walk),{x:30,y:10})
})
test('opt-in, region transitions, private maps and disposal isolate remote heroes',async()=>{
 const calls=[],statuses=[],rpc=async(_,a)=>{calls.push(a);return {data:{status:'ok',peers:a.p_action==='leave'?[]:[peer]}}}
 const p=createPresence({slug:'fixture',rpc,uuid:()=>String(calls.length+1),visible:()=>true,onStatus:s=>statuses.push(s),now:()=>1000})
 p.update(sample());await p.pulse();assert.equal(calls.length,0)
 p.toggle(true);for(let i=0;i<8;i++)await Promise.resolve()
 assert.equal(calls[0].p_action,'join');assert.equal(p.render().length,1)
 p.update(sample('forest'));assert.equal(p.render().length,0);await p.pulse();assert.equal(calls.at(-1).p_region,'forest')
 p.update(sample('dungeon-arkane-1'));assert.equal(p.render().length,0);assert.equal(calls.at(-1).p_action,'leave');await p.pulse();assert.equal(calls.at(-1).p_action,'leave')
 p.update(sample());await p.pulse();assert.equal(calls.at(-1).p_action,'join')
 p.dispose();assert.equal(p.render().length,0);assert.equal(calls.at(-1).p_action,'leave');await p.pulse();assert.equal(calls.at(-1).p_action,'leave')
})
test('late response after opt-out never restores peers; duplicate session stays solo',async()=>{
 let finish;const calls=[];const rpc=async(_,a)=>{calls.push(a);if(a.p_action==='leave')return {data:{status:'left'}};return new Promise(resolve=>{finish=resolve})}
 const p=createPresence({slug:'fixture',rpc,uuid:()=> 'session',visible:()=>true,now:()=>1000})
 p.update(sample());p.toggle(true);p.toggle(false);finish({data:{status:'ok',peers:[peer]}})
 for(let i=0;i<12;i++)await Promise.resolve()
 assert.equal(p.render().length,0);assert.equal(calls.at(-1).p_action,'leave')
 p.toggle(true);finish({data:{status:'busy',peers:[]}});for(let i=0;i<12;i++)await Promise.resolve();assert.equal(p.render().length,0);p.dispose()
})

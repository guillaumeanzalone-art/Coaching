import test from 'node:test'
import assert from 'node:assert/strict'
import {ENVIRONMENT_LIMITS,environmentSites,environmentMotion,chimneyPuffs,lanternFlicker} from '../src/rpg-world-environment-motion.js'
test('fixed world sites are deterministic, terrain-specific and bounded',()=>{
 const surface=(x,z)=>x<0?'water':z>0?'grass':'road'
 const a=environmentSites(0,0,surface),b=environmentSites(.1,.2,surface)
 assert.deepEqual(a,b)
 assert.ok(a.water.length>0&&a.water.length<=ENVIRONMENT_LIMITS.water)
 assert.ok(a.grass.length>0&&a.grass.length<=ENVIRONMENT_LIMITS.grass)
 assert.ok(a.water.every(p=>surface(p.x,p.z)==='water'))
 assert.ok(a.grass.every(p=>surface(p.x,p.z)==='grass'))
 assert.deepEqual(environmentSites(0,0,()=>null),{grass:[],water:[]})
})
test('environment motion changes with time without mutating site positions',()=>{
 const sites=environmentSites(12,10,(x,z)=>x<12?'water':'bank'),before=JSON.stringify(sites)
 const a=environmentMotion(sites,1000),b=environmentMotion(sites,2000)
 assert.notDeepEqual(a,b)
 assert.equal(JSON.stringify(sites),before)
 assert.ok(a.grass.every(p=>Math.abs(p.bend)<=.085&&p.height<=.34))
 assert.ok(a.water.every(p=>p.width>=.18&&p.width<=.52))
 assert.deepEqual(environmentMotion(sites,1000,true),{grass:[],water:[]})
})
test('smoke follows actual chimney anchor and reduced motion disables optional particles',()=>{
 const cottages=[{x:7,y:5,w:3,h:2},{x:15,y:6,w:2,h:2}],p=chimneyPuffs(cottages,1000)
 assert.equal(p.length,6);assert.ok(p.every(s=>s.height>=3.72&&s.height<=5.02&&s.opacity>=0&&s.opacity<=.24&&s.frame>=0&&s.frame<4))
 const x=7+(3-1)/2+3*.97*.24
 assert.ok(p.slice(0,3).every(s=>s.x>=x&&s.x<=x+.53))
 assert.deepEqual(chimneyPuffs(cottages,1000,true),[])
 assert.equal(lanternFlicker(2000,1,true),1)
 for(let t=0;t<10000;t+=100)assert.ok(lanternFlicker(t,1)>=.82-1e-8&&lanternFlicker(t,1)<=1+1e-8)
})

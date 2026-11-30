import test from 'node:test'
import assert from 'node:assert/strict'
import {paintMaterial,paintGroundDetails,regionStyle,houseTrim} from '../src/rpg-world-environment-art.js'
function recordingCanvas(){
 const commands=[];let depth=0
 const g=new Proxy({},{
  get(o,k){if(k==='save')return()=>{depth++;commands.push(['save'])};if(k==='restore')return()=>{depth--;commands.push(['restore'])};return(...args)=>commands.push([k,...args])},
  set(o,k,v){commands.push([k,v]);return true}
 })
 return {g,commands,depth:()=>depth}
}
test('original material textures are deterministic and distinct with balanced canvas state',()=>{
 const keys=['grass','stone','wall','roof','wood','leaf','ruins'],signatures=new Set()
 for(const key of keys){
  const a=recordingCanvas(),b=recordingCanvas()
  paintMaterial(a.g,key);paintMaterial(b.g,key)
  assert.deepEqual(a.commands,b.commands);assert.equal(a.depth(),0)
  assert.ok(a.commands.length>1000&&a.commands.length<30000)
  signatures.add(JSON.stringify(a.commands.slice(0,40)))
 }
 assert.equal(signatures.size,keys.length)
})
test('regional styles generate bounded deterministic floor detail',()=>{
 assert.equal(regionStyle('sable','city'),'sand')
 assert.equal(regionStyle('port','city'),'coast')
 assert.equal(regionStyle('frost','city'),'mountain')
 assert.equal(regionStyle('dungeon-arkane-1','crypt'),'crypt')
 for(const style of ['city','crypt','sand','coast','mountain','woodland']){
  const a=recordingCanvas(),b=recordingCanvas()
  paintGroundDetails(a.g,1024,style);paintGroundDetails(b.g,1024,style)
  assert.deepEqual(a.commands,b.commands);assert.equal(a.depth(),0);assert.ok(a.commands.length<20000)
 }
})
test('architectural details remain compact, finite and aligned with existing geometry',()=>{
 for(const dimensions of [{x:7,z:5,w:2.91,d:1.96,height:2.15,chimney:true},{x:16,z:5,w:2.88,d:2.88,height:2.14,roofRise:.92}]){
  const snapshot=JSON.stringify(dimensions),trim=houseTrim(dimensions,'city',1)
  assert.equal(JSON.stringify(dimensions),snapshot);assert.ok(trim.length<24)
  for(const t of trim){assert.ok([t.x,t.y,t.z,t.w,t.h,t.d,...t.tint].every(Number.isFinite));assert.ok(t.w>0&&t.h>0&&t.d>0);assert.ok(Math.abs(t.x-dimensions.x)+t.w/2<=dimensions.w/2+.5);assert.ok(Math.abs(t.z-dimensions.z)+t.d/2<=dimensions.d/2+.3)}
  const roof=trim.find(t=>t.material==='roof')
  assert.ok(Math.abs(roof.y-(dimensions.height+(dimensions.roofRise??1.22)))<.05)
 }
})
